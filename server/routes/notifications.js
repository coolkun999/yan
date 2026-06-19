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

// 获取通知列表
router.get('/', requireAuth, (req, res) => {
  const notifications = all(`
    SELECT n.*, u.name as from_name, u.handle as from_handle, u.avatar_bg as from_avatar_bg
    FROM notifications n
    LEFT JOIN users u ON n.from_user_id = u.id
    WHERE n.user_id = ?
    ORDER BY n.created_at DESC
    LIMIT 50
  `, [req.userId]);

  res.json({ notifications });
});

// 标记所有通知为已读
router.post('/read', requireAuth, (req, res) => {
  run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.userId]);
  res.json({ ok: true });
});

// 获取未读通知数
router.get('/unread-count', requireAuth, (req, res) => {
  const result = get('SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND is_read = 0', [req.userId]);
  res.json({ count: result?.c || 0 });
});

module.exports = router;
