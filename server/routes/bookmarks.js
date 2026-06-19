const express = require('express');
const jwt = require('jsonwebtoken');
const { all, get, run } = require('../db');
const { JWT_SECRET } = require('../config');

const router = express.Router();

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

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      req.userId = decoded.userId;
    } catch (e) {}
  }
  next();
}

// 获取书签列表
router.get('/', requireAuth, (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const pageSize = parseInt(req.query.page_size) || 10;
  const offset = (page - 1) * pageSize;

  const posts = all(`
    SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
    FROM bookmarks b
    JOIN posts p ON b.post_id = p.id
    JOIN users u ON p.user_id = u.id
    WHERE b.user_id = ?
    ORDER BY b.created_at DESC
    LIMIT ? OFFSET ?
  `, [req.userId, pageSize, offset]);

  const total = get('SELECT COUNT(*) as c FROM bookmarks WHERE user_id = ?', [req.userId])?.c || 0;
  const hasMore = offset + pageSize < total;

  const likedPosts = all('SELECT post_id FROM likes WHERE user_id = ?', [req.userId]);
  const likedSet = new Set(likedPosts.map(l => l.post_id));
  posts.forEach(p => { p.liked = likedSet.has(p.id); });

  res.json({ posts, hasMore, total });
});

// 添加/取消书签
router.post('/:postId', requireAuth, (req, res) => {
  const postId = parseInt(req.params.postId);
  const existing = get('SELECT id FROM bookmarks WHERE user_id = ? AND post_id = ?', [req.userId, postId]);

  if (existing) {
    run('DELETE FROM bookmarks WHERE user_id = ? AND post_id = ?', [req.userId, postId]);
    res.json({ bookmarked: false });
  } else {
    run('INSERT INTO bookmarks (user_id, post_id) VALUES (?, ?)', [req.userId, postId]);
    res.json({ bookmarked: true });
  }
});

module.exports = router;
