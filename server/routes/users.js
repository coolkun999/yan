const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { all, get, run } = require('../db');
const { JWT_SECRET } = require('../config');

const router = express.Router();

const avatarStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(__dirname, '..', 'uploads', 'avatars');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, 'avatar_' + req.userId + '_' + Date.now() + ext);
  }
});
const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function (req, file, cb) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('只支持 JPG, PNG, GIF, WebP 图片'), false);
    }
  }
});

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

// ===== 字面量路由（必须放在 /:handle、/:id 等通配路由之前）=====

// 搜索用户
router.get('/search/:keyword', (req, res) => {
  const keyword = '%' + req.params.keyword + '%';
  const users = all('SELECT id, name, handle, bio, location, avatar_bg, verified FROM users WHERE name LIKE ? OR handle LIKE ? LIMIT 20', [keyword, keyword]);
  const result = users.map(u => {
    const followers = get('SELECT COUNT(*) as c FROM follows WHERE following_id = ?', [u.id])?.c || 0;
    const following = get('SELECT COUNT(*) as c FROM follows WHERE follower_id = ?', [u.id])?.c || 0;
    const posts = get('SELECT COUNT(*) as c FROM posts WHERE user_id = ?', [u.id])?.c || 0;
    return { ...u, followers_count: followers, following_count: following, posts_count: posts };
  });
  res.json(result);
});

// 用户列表
router.get('/list', (req, res) => {
  const users = all('SELECT id, name, handle, bio, location, avatar_bg, verified FROM users ORDER BY created_at DESC LIMIT 50');
  const result = users.map(u => {
    const followers = get('SELECT COUNT(*) as c FROM follows WHERE following_id = ?', [u.id])?.c || 0;
    const following = get('SELECT COUNT(*) as c FROM follows WHERE follower_id = ?', [u.id])?.c || 0;
    const posts = get('SELECT COUNT(*) as c FROM posts WHERE user_id = ?', [u.id])?.c || 0;
    return { ...u, followers_count: followers, following_count: following, posts_count: posts };
  });
  res.json({ users: result });
});

// 更新用户资料
router.post('/profile/update', requireAuth, (req, res) => {
  const { name, bio, location } = req.body;
  if (name) run('UPDATE users SET name = ? WHERE id = ?', [name, req.userId]);
  if (bio !== undefined) run('UPDATE users SET bio = ? WHERE id = ?', [bio, req.userId]);
  if (location !== undefined) run('UPDATE users SET location = ? WHERE id = ?', [location, req.userId]);
  const user = get('SELECT id, name, handle, bio, location, avatar_bg, verified, created_at FROM users WHERE id = ?', [req.userId]);
  res.json({ ok: true, user });
});

// 修改密码
router.post('/profile/password', requireAuth, (req, res) => {
  const { old_password, new_password } = req.body;
  if (!old_password || !new_password) {
    return res.status(400).json({ error: '请填写旧密码和新密码' });
  }
  const user = get('SELECT password_hash FROM users WHERE id = ?', [req.userId]);
  if (!user || !bcrypt.compareSync(old_password, user.password_hash)) {
    return res.status(400).json({ error: '旧密码错误' });
  }
  if (new_password.length < 6) {
    return res.status(400).json({ error: '新密码至少6位' });
  }
  const hash = bcrypt.hashSync(new_password, 10);
  run('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.userId]);
  res.json({ ok: true });
});

// 上传头像
router.post('/profile/avatar', requireAuth, avatarUpload.single('avatar'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: '请选择图片' });
  const avatarUrl = '/uploads/avatars/' + req.file.filename;
  run('UPDATE users SET avatar_bg = ? WHERE id = ?', [avatarUrl, req.userId]);
  const user = get('SELECT id, name, handle, bio, location, avatar_bg, verified, created_at FROM users WHERE id = ?', [req.userId]);
  res.json({ ok: true, avatar_url: avatarUrl, user });
});

// ===== 通配路由 =====

// 获取用户主页
router.get('/:handle', optionalAuth, (req, res) => {
  const handle = req.params.handle.startsWith('@') ? req.params.handle : '@' + req.params.handle;

  const user = get('SELECT id, name, handle, bio, location, avatar_bg, verified, created_at FROM users WHERE handle = ?', [handle]);

  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  const followers = get('SELECT COUNT(*) as c FROM follows WHERE following_id = ?', [user.id])?.c || 0;
  const following = get('SELECT COUNT(*) as c FROM follows WHERE follower_id = ?', [user.id])?.c || 0;
  const postsCount = get('SELECT COUNT(*) as c FROM posts WHERE user_id = ?', [user.id])?.c || 0;

  let isFollowing = false;
  if (req.userId) {
    const f = get('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?', [req.userId, user.id]);
    isFollowing = !!f;
  }

  res.json({ ...user, followers, following, posts: postsCount, isFollowing });
});

// 获取用户的帖子
router.get('/:handle/posts', optionalAuth, (req, res) => {
  const handle = req.params.handle.startsWith('@') ? req.params.handle : '@' + req.params.handle;
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 10;

  const user = get('SELECT id FROM users WHERE handle = ?', [handle]);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  const posts = all(`
    SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
    FROM posts p
    JOIN users u ON p.user_id = u.id
    WHERE p.user_id = ?
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `, [user.id, limit, page * limit]);

  if (req.userId) {
    const likedPosts = all('SELECT post_id FROM likes WHERE user_id = ?', [req.userId]);
    const likedSet = new Set(likedPosts.map(l => l.post_id));
    posts.forEach(p => { p.liked = likedSet.has(p.id); });
  }

  res.json({ posts });
});

// 关注/取消关注
router.post('/:handle/follow', requireAuth, (req, res) => {
  const handle = req.params.handle.startsWith('@') ? req.params.handle : '@' + req.params.handle;

  const user = get('SELECT id FROM users WHERE handle = ?', [handle]);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }
  if (user.id === req.userId) {
    return res.status(400).json({ error: '不能关注自己' });
  }

  const existing = get('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?', [req.userId, user.id]);

  if (existing) {
    run('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', [req.userId, user.id]);
    res.json({ following: false });
  } else {
    run('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)', [req.userId, user.id]);
    res.json({ following: true });
  }
});

// 获取用户的关注列表
router.get('/:id/following', (req, res) => {
  const userId = parseInt(req.params.id);
  const users = all(`
    SELECT u.id, u.name, u.handle, u.bio, u.avatar_bg, u.verified
    FROM follows f
    JOIN users u ON f.following_id = u.id
    WHERE f.follower_id = ?
    ORDER BY f.created_at DESC
  `, [userId]);
  res.json({ users });
});

// 获取用户的粉丝列表
router.get('/:id/followers', (req, res) => {
  const userId = parseInt(req.params.id);
  const users = all(`
    SELECT u.id, u.name, u.handle, u.bio, u.avatar_bg, u.verified
    FROM follows f
    JOIN users u ON f.follower_id = u.id
    WHERE f.following_id = ?
    ORDER BY f.created_at DESC
  `, [userId]);
  res.json({ users });
});

// 获取用户点赞的帖子
router.get('/:id/likes', optionalAuth, (req, res) => {
  const userId = parseInt(req.params.id);
  const posts = all(`
    SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
    FROM likes l
    JOIN posts p ON l.post_id = p.id
    JOIN users u ON p.user_id = u.id
    WHERE l.user_id = ?
    ORDER BY l.created_at DESC
    LIMIT 50
  `, [userId]);

  if (req.userId) {
    const likedPosts = all('SELECT post_id FROM likes WHERE user_id = ?', [req.userId]);
    const likedSet = new Set(likedPosts.map(l => l.post_id));
    posts.forEach(p => { p.liked = likedSet.has(p.id); });
  }

  res.json({ posts, total: posts.length });
});

module.exports = router;
