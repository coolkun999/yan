const express = require('express');
const jwt = require('jsonwebtoken');
const { all, get, run } = require('../db');
const { JWT_SECRET } = require('../config');

const router = express.Router();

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

// ===== 获取社群列表 =====
router.get('/', optionalAuth, (req, res) => {
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 20;
  const offset = page * limit;
  const filter = req.query.filter || 'all'; // all, joined

  let communities;
  let total;

  if (filter === 'joined' && req.userId) {
    communities = all(`
      SELECT c.*, cm.role as user_role
      FROM communities c
      JOIN community_members cm ON c.id = cm.community_id
      WHERE cm.user_id = ?
      ORDER BY c.created_at DESC
      LIMIT ? OFFSET ?
    `, [req.userId, limit, offset]);
    total = get('SELECT COUNT(*) as c FROM community_members WHERE user_id = ?', [req.userId])?.c || 0;
  } else {
    communities = all(`
      SELECT c.*
      FROM communities c
      ORDER BY c.members_count DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);
    total = get('SELECT COUNT(*) as c FROM communities')?.c || 0;
  }

  // 如果用户已登录，检查是否已加入
  if (req.userId) {
    const memberships = all('SELECT community_id FROM community_members WHERE user_id = ?', [req.userId]);
    const memberSet = new Set(memberships.map(m => m.community_id));
    communities.forEach(c => {
      c.joined = memberSet.has(c.id);
    });
  }

  const hasMore = offset + limit < total;
  res.json({ communities, hasMore, total });
});

// ===== 获取单个社群详情 =====
router.get('/:id', optionalAuth, (req, res) => {
  const communityId = parseInt(req.params.id);
  if (isNaN(communityId)) {
    return res.status(400).json({ error: '无效的社群 ID' });
  }

  const community = get('SELECT * FROM communities WHERE id = ?', [communityId]);
  if (!community) {
    return res.status(404).json({ error: '社群不存在' });
  }

  // 检查用户是否已加入
  if (req.userId) {
    const membership = get('SELECT * FROM community_members WHERE community_id = ? AND user_id = ?', [communityId, req.userId]);
    community.joined = !!membership;
    community.user_role = membership ? membership.role : null;
  }

  res.json(community);
});

// ===== 创建社群 =====
router.post('/', requireAuth, (req, res) => {
  const { name, description } = req.body;

  if (!name || name.trim().length === 0) {
    return res.status(400).json({ error: '社群名称不能为空' });
  }
  if (name.length > 50) {
    return res.status(400).json({ error: '社群名称不能超过 50 字' });
  }

  // 生成头像文字
  const avatarText = name.slice(0, 2);
  
  // 随机背景色
  const gradients = [
    'linear-gradient(135deg,#667eea,#764ba2)',
    'linear-gradient(135deg,#4facfe,#00f2fe)',
    'linear-gradient(135deg,#f093fb,#f5576c)',
    'linear-gradient(135deg,#43e97b,#38f9d7)',
    'linear-gradient(135deg,#fa709a,#fee140)',
    'linear-gradient(135deg,#a18cd1,#fbc2eb)',
    'linear-gradient(135deg,#ffecd2,#fcb69f)',
    'linear-gradient(135deg,#a1c4fd,#c2e9fb)',
  ];
  const avatarBg = gradients[Math.floor(Math.random() * gradients.length)];

  try {
    run('INSERT INTO communities (name, description, avatar_bg, avatar_text, creator_id) VALUES (?, ?, ?, ?, ?)', 
      [name.trim(), description || '', avatarBg, avatarText, req.userId]);
    
    const community = get('SELECT * FROM communities WHERE creator_id = ? AND name = ?', [req.userId, name.trim()]);
    
    // 创建者自动成为管理员
    run('INSERT INTO community_members (community_id, user_id, role) VALUES (?, ?, ?)', [community.id, req.userId, 'admin']);
    run('UPDATE communities SET members_count = 1 WHERE id = ?', [community.id]);
    
    community.joined = true;
    community.user_role = 'admin';
    
    res.json(community);
  } catch (err) {
    res.status(500).json({ error: '创建社群失败: ' + err.message });
  }
});

// ===== 加入/退出社群 =====
router.post('/:id/join', requireAuth, (req, res) => {
  const communityId = parseInt(req.params.id);
  const community = get('SELECT * FROM communities WHERE id = ?', [communityId]);
  
  if (!community) {
    return res.status(404).json({ error: '社群不存在' });
  }

  const existing = get('SELECT id FROM community_members WHERE community_id = ? AND user_id = ?', [communityId, req.userId]);

  if (existing) {
    // 退出社群
    run('DELETE FROM community_members WHERE community_id = ? AND user_id = ?', [communityId, req.userId]);
    run('UPDATE communities SET members_count = MAX(0, members_count - 1) WHERE id = ?', [communityId]);
    res.json({ joined: false, members_count: Math.max(0, (community.members_count || 0) - 1) });
  } else {
    // 加入社群
    run('INSERT INTO community_members (community_id, user_id) VALUES (?, ?)', [communityId, req.userId]);
    run('UPDATE communities SET members_count = members_count + 1 WHERE id = ?', [communityId]);
    res.json({ joined: true, members_count: community.members_count + 1 });
  }
});

// ===== 获取社群帖子 =====
router.get('/:id/posts', optionalAuth, (req, res) => {
  const communityId = parseInt(req.params.id);
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 10;
  const offset = page * limit;

  const community = get('SELECT * FROM communities WHERE id = ?', [communityId]);
  if (!community) {
    return res.status(404).json({ error: '社群不存在' });
  }

  const posts = all(`
    SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
    FROM community_posts cp
    JOIN posts p ON cp.post_id = p.id
    JOIN users u ON p.user_id = u.id
    WHERE cp.community_id = ?
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `, [communityId, limit, offset]);

  if (req.userId) {
    const likedPosts = all('SELECT post_id FROM likes WHERE user_id = ?', [req.userId]);
    const likedSet = new Set(likedPosts.map(l => l.post_id));
    posts.forEach(p => { p.liked = likedSet.has(p.id); });
  }

  const total = get('SELECT COUNT(*) as c FROM community_posts WHERE community_id = ?', [communityId])?.c || 0;
  const hasMore = offset + limit < total;

  res.json({ posts, hasMore, total });
});

// ===== 在社群发帖 =====
router.post('/:id/posts', requireAuth, (req, res) => {
  const communityId = parseInt(req.params.id);
  const { content } = req.body;

  if (!content || content.trim().length === 0) {
    return res.status(400).json({ error: '帖子内容不能为空' });
  }

  const community = get('SELECT * FROM communities WHERE id = ?', [communityId]);
  if (!community) {
    return res.status(404).json({ error: '社群不存在' });
  }

  // 检查是否是社群成员
  const membership = get('SELECT id FROM community_members WHERE community_id = ? AND user_id = ?', [communityId, req.userId]);
  if (!membership) {
    return res.status(403).json({ error: '请先加入社群' });
  }

  try {
    // 创建帖子
    run('INSERT INTO posts (user_id, content) VALUES (?, ?)', [req.userId, content.trim()]);
    const post = get('SELECT * FROM posts WHERE user_id = ? AND content = ? ORDER BY created_at DESC LIMIT 1', [req.userId, content.trim()]);
    
    // 关联到社群
    run('INSERT INTO community_posts (community_id, post_id) VALUES (?, ?)', [communityId, post.id]);
    run('UPDATE communities SET posts_count = posts_count + 1 WHERE id = ?', [communityId]);

    // 获取完整的帖子信息
    const fullPost = get(`
      SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `, [post.id]);

    res.json(fullPost);
  } catch (err) {
    res.status(500).json({ error: '发帖失败: ' + err.message });
  }
});

// ===== 获取社群成员 =====
router.get('/:id/members', optionalAuth, (req, res) => {
  const communityId = parseInt(req.params.id);
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 20;
  const offset = page * limit;

  const members = all(`
    SELECT u.id, u.name, u.handle, u.bio, u.avatar_bg, u.verified, cm.role, cm.joined_at
    FROM community_members cm
    JOIN users u ON cm.user_id = u.id
    WHERE cm.community_id = ?
    ORDER BY cm.joined_at DESC
    LIMIT ? OFFSET ?
  `, [communityId, limit, offset]);

  const total = get('SELECT COUNT(*) as c FROM community_members WHERE community_id = ?', [communityId])?.c || 0;
  const hasMore = offset + limit < total;

  res.json({ members, hasMore, total });
});

// ===== 搜索社群 =====
router.get('/search/:keyword', optionalAuth, (req, res) => {
  const keyword = '%' + req.params.keyword + '%';
  
  const communities = all(`
    SELECT * FROM communities
    WHERE name LIKE ? OR description LIKE ?
    ORDER BY members_count DESC
    LIMIT 20
  `, [keyword, keyword]);

  if (req.userId) {
    const memberships = all('SELECT community_id FROM community_members WHERE user_id = ?', [req.userId]);
    const memberSet = new Set(memberships.map(m => m.community_id));
    communities.forEach(c => {
      c.joined = memberSet.has(c.id);
    });
  }

  res.json({ communities });
});

module.exports = router;