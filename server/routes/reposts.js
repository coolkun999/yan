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

// 转发帖子
router.post('/:postId', requireAuth, (req, res) => {
  const postId = parseInt(req.params.postId);
  const post = get('SELECT * FROM posts WHERE id = ?', [postId]);
  if (!post) return res.status(404).json({ error: '帖子不存在' });

  const existing = get('SELECT id FROM reposts WHERE user_id = ? AND post_id = ?', [req.userId, postId]);
  if (existing) {
    return res.status(400).json({ error: '已经转发过了' });
  }

  run('INSERT INTO reposts (user_id, post_id) VALUES (?, ?)', [req.userId, postId]);
  run('UPDATE posts SET retweets_count = retweets_count + 1 WHERE id = ?', [postId]);
  res.json({ reposted: true, retweets_count: post.retweets_count + 1 });
});

// 取消转发
router.delete('/:postId', requireAuth, (req, res) => {
  const postId = parseInt(req.params.postId);
  const existing = get('SELECT id FROM reposts WHERE user_id = ? AND post_id = ?', [req.userId, postId]);
  if (!existing) {
    return res.status(400).json({ error: '未转发过' });
  }

  run('DELETE FROM reposts WHERE user_id = ? AND post_id = ?', [req.userId, postId]);
  run('UPDATE posts SET retweets_count = MAX(0, retweets_count - 1) WHERE id = ?', [postId]);
  res.json({ reposted: false });
});

module.exports = router;
