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

// 屏蔽用户
router.post('/:userId/block', requireAuth, (req, res) => {
  const targetId = parseInt(req.params.userId);
  if (targetId === req.userId) return res.status(400).json({ error: '不能屏蔽自己' });
  const existing = get('SELECT id FROM blocks WHERE user_id = ? AND blocked_id = ?', [req.userId, targetId]);
  if (existing) return res.json({ blocked: true });
  run('INSERT INTO blocks (user_id, blocked_id) VALUES (?, ?)', [req.userId, targetId]);
  run('DELETE FROM follows WHERE (follower_id = ? AND following_id = ?) OR (follower_id = ? AND following_id = ?)', [req.userId, targetId, targetId, req.userId]);
  res.json({ blocked: true });
});

// 取消屏蔽
router.delete('/:userId/block', requireAuth, (req, res) => {
  const targetId = parseInt(req.params.userId);
  run('DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?', [req.userId, targetId]);
  res.json({ blocked: false });
});

// 隐藏帖子
router.post('/hide-post', requireAuth, (req, res) => {
  const { postId } = req.body;
  if (!postId) return res.status(400).json({ error: '缺少 postId' });
  const existing = get('SELECT id FROM hidden_posts WHERE user_id = ? AND post_id = ?', [req.userId, postId]);
  if (existing) return res.json({ hidden: true });
  run('INSERT INTO hidden_posts (user_id, post_id) VALUES (?, ?)', [req.userId, postId]);
  res.json({ hidden: true });
});

// 举报
router.post('/report', requireAuth, (req, res) => {
  const { type, targetId, reason } = req.body;
  if (!type || !targetId) return res.status(400).json({ error: '缺少参数' });
  run('INSERT INTO reports (user_id, type, target_id, reason) VALUES (?, ?, ?, ?)', [req.userId, type, targetId, reason || '']);
  res.json({ success: true, message: '举报已提交' });
});

// 对帖子不感兴趣
router.post('/not-interested', requireAuth, (req, res) => {
  const { postId } = req.body;
  if (!postId) return res.status(400).json({ error: '缺少 postId' });
  const existing = get('SELECT id FROM not_interested WHERE user_id = ? AND post_id = ?', [req.userId, postId]);
  if (existing) return res.json({ success: true });
  run('INSERT INTO not_interested (user_id, post_id) VALUES (?, ?)', [req.userId, postId]);
  res.json({ success: true, message: '已标记不感兴趣' });
});

module.exports = router;
