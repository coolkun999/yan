const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { all, get, run } = require('../db');
const { JWT_SECRET } = require('../config');

const router = express.Router();

// 配置multer存储
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'media-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB限制（支持视频）
  },
  fileFilter: function (req, file, cb) {
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const allowedVideoTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
    if (allowedImageTypes.includes(file.mimetype) || allowedVideoTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('只支持 JPG, PNG, GIF, WebP 图片和 MP4, WebM, MOV, AVI, MKV 视频'), false);
    }
  }
});

// 可选认证
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      req.userId = decoded.userId;
    } catch (e) { /* 忽略 */ }
  }
  next();
}

// 强制认证
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '请先登录' });
  }
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token 无效' });
  }
}

// ===== 获取帖子列表 =====
router.get('/', optionalAuth, (req, res) => {
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 10;
  const offset = page * limit;

  const posts = all(`
    SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
    FROM posts p
    JOIN users u ON p.user_id = u.id
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `, [limit, offset]);

  if (req.userId) {
    const likedPosts = all('SELECT post_id FROM likes WHERE user_id = ?', [req.userId]);
    const likedSet = new Set(likedPosts.map(l => l.post_id));
    posts.forEach(p => { p.liked = likedSet.has(p.id); });
  }

  const total = get('SELECT COUNT(*) as c FROM posts')?.c || 0;
  const hasMore = offset + limit < total;

  res.json({ posts, hasMore, total });
});

// ===== 搜索帖子 =====
router.get('/search', optionalAuth, (req, res) => {
  const q = req.query.q;
  if (!q) return res.json({ posts: [], total: 0 });

  const keyword = '%' + q + '%';
  const posts = all(`
    SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
    FROM posts p
    JOIN users u ON p.user_id = u.id
    WHERE p.content LIKE ?
    ORDER BY p.created_at DESC
    LIMIT 50
  `, [keyword]);

  if (req.userId) {
    const likedPosts = all('SELECT post_id FROM likes WHERE user_id = ?', [req.userId]);
    const likedSet = new Set(likedPosts.map(l => l.post_id));
    posts.forEach(p => { p.liked = likedSet.has(p.id); });
  }

  res.json({ posts, total: posts.length });
});

// ===== 搜索用户（通过 posts 路由） =====
router.get('/user-search', (req, res) => {
  const q = req.query.q;
  if (!q) return res.json({ users: [] });

  const keyword = '%' + q + '%';
  const users = all('SELECT id, name, handle, bio, location, avatar_bg, verified FROM users WHERE name LIKE ? OR handle LIKE ? LIMIT 20', [keyword, keyword]);

  const result = users.map(u => {
    const followers = get('SELECT COUNT(*) as c FROM follows WHERE following_id = ?', [u.id])?.c || 0;
    const following = get('SELECT COUNT(*) as c FROM follows WHERE follower_id = ?', [u.id])?.c || 0;
    const posts = get('SELECT COUNT(*) as c FROM posts WHERE user_id = ?', [u.id])?.c || 0;
    return { ...u, followers_count: followers, following_count: following, posts_count: posts };
  });

  res.json({ users: result });
});

// ===== 获取单个帖子 =====
router.get('/:id', optionalAuth, (req, res) => {
  const postId = parseInt(req.params.id);
  if (isNaN(postId)) return res.status(400).json({ error: '无效的帖子 ID' });

  const post = get(`
    SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
    FROM posts p
    JOIN users u ON p.user_id = u.id
    WHERE p.id = ?
  `, [postId]);

  if (!post) {
    return res.status(404).json({ error: '帖子不存在' });
  }

  const replies = all(`
    SELECT r.*, u.name, u.handle, u.avatar_bg, u.verified
    FROM replies r
    JOIN users u ON r.user_id = u.id
    WHERE r.post_id = ?
    ORDER BY r.created_at DESC
  `, [postId]);

  if (req.userId) {
    const likedPosts = all('SELECT post_id FROM likes WHERE user_id = ?', [req.userId]);
    const likedSet = new Set(likedPosts.map(l => l.post_id));
    post.liked = likedSet.has(post.id);
  }

  res.json({ post, replies });
});

// ===== 发帖 =====
router.post('/', requireAuth, upload.array('media', 9), (req, res) => {
  const { content, location } = req.body;
  let media = [];

  // 处理上传的文件
    if (req.files && req.files.length > 0) {
    media = req.files.map(file => ({
      url: '/uploads/' + file.filename,
      type: file.mimetype,
      name: file.filename,
      isVideo: file.mimetype.startsWith('video/')
    }));
  } else if (req.body.media) {
    // 如果是JSON格式的media数据
    try {
      media = typeof req.body.media === 'string' ? JSON.parse(req.body.media) : req.body.media;
    } catch (e) {
      media = [];
    }
  }

  if (!content || content.trim().length === 0) {
    if (!media || media.length === 0) {
      return res.status(400).json({ error: '帖子内容不能为空' });
    }
    // 纯媒体动态：content 兜底为空字符串，避免后续 .length / .trim() 抛 TypeError
  }
  const safeContent = (content || '').trim();
  if (safeContent.length > 2000) {
    return res.status(400).json({ error: '帖子内容不能超过 2000 字' });
  }

  try {
    run('INSERT INTO posts (user_id, content, media, location) VALUES (?, ?, ?, ?)', [req.userId, safeContent, JSON.stringify(media), location || '']);
    const post = get(`
      SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.user_id = ? AND p.content = ?
      ORDER BY p.created_at DESC
      LIMIT 1
    `, [req.userId, safeContent]);
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: '发帖失败: ' + err.message });
  }
});

// ===== 删帖 =====
router.delete('/:id', requireAuth, (req, res) => {
  const post = get('SELECT * FROM posts WHERE id = ?', [parseInt(req.params.id)]);

  if (!post) {
    return res.status(404).json({ error: '帖子不存在' });
  }
  if (post.user_id !== req.userId) {
    return res.status(403).json({ error: '只能删除自己的帖子' });
  }

  run('DELETE FROM likes WHERE post_id = ?', [parseInt(req.params.id)]);
  run('DELETE FROM replies WHERE post_id = ?', [parseInt(req.params.id)]);
  run('DELETE FROM bookmarks WHERE post_id = ?', [parseInt(req.params.id)]);
  run('DELETE FROM posts WHERE id = ?', [parseInt(req.params.id)]);

  res.json({ success: true });
});

// ===== 点赞/取消点赞 =====
router.post('/:id/like', requireAuth, (req, res) => {
  const postId = parseInt(req.params.id);
  const post = get('SELECT * FROM posts WHERE id = ?', [postId]);

  if (!post) {
    return res.status(404).json({ error: '帖子不存在' });
  }

  const existing = get('SELECT id FROM likes WHERE user_id = ? AND post_id = ?', [req.userId, postId]);

  if (existing) {
    run('DELETE FROM likes WHERE user_id = ? AND post_id = ?', [req.userId, postId]);
    run('UPDATE posts SET likes_count = MAX(0, likes_count - 1) WHERE id = ?', [postId]);
    res.json({ liked: false, likes_count: Math.max(0, (post.likes_count || 0) - 1) });
  } else {
    run('INSERT INTO likes (user_id, post_id) VALUES (?, ?)', [req.userId, postId]);
    run('UPDATE posts SET likes_count = likes_count + 1 WHERE id = ?', [postId]);
    res.json({ liked: true, likes_count: post.likes_count + 1 });
  }
});

// ===== 获取点赞用户列表 =====
router.get('/:id/likers', optionalAuth, (req, res) => {
  const postId = parseInt(req.params.id);
  const users = all(`
    SELECT u.id, u.name, u.handle, u.bio, u.avatar_bg, u.verified
    FROM likes l
    JOIN users u ON l.user_id = u.id
    WHERE l.post_id = ?
    ORDER BY l.created_at DESC
  `, [postId]);

  res.json({ users });
});

// ===== 回复帖子 =====
router.post('/:id/reply', requireAuth, (req, res) => {
  const { content } = req.body;
  const postId = parseInt(req.params.id);

  if (!content || content.trim().length === 0) {
    return res.status(400).json({ error: '回复内容不能为空' });
  }

  const post = get('SELECT * FROM posts WHERE id = ?', [postId]);
  if (!post) {
    return res.status(404).json({ error: '帖子不存在' });
  }

  try {
    run('INSERT INTO replies (post_id, user_id, content) VALUES (?, ?, ?)', [postId, req.userId, content.trim()]);
    run('UPDATE posts SET replies_count = replies_count + 1 WHERE id = ?', [postId]);

    const reply = get(`
      SELECT r.*, u.name, u.handle, u.avatar_bg, u.verified
      FROM replies r
      JOIN users u ON r.user_id = u.id
      WHERE r.post_id = ? AND r.user_id = ? AND r.content = ?
      ORDER BY r.created_at DESC
      LIMIT 1
    `, [postId, req.userId, content.trim()]);

    res.json(reply);
  } catch (err) {
    res.status(500).json({ error: '回复失败: ' + err.message });
  }
});

module.exports = router;
