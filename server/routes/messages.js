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

// 获取会话列表
router.get('/', requireAuth, (req, res) => {
  const conversations = all(`
    SELECT c.*, 
      CASE WHEN c.user1_id = ? THEN u2.name ELSE u1.name END as other_name,
      CASE WHEN c.user1_id = ? THEN u2.handle ELSE u1.handle END as other_handle,
      CASE WHEN c.user1_id = ? THEN u2.avatar_bg ELSE u1.avatar_bg END as other_avatar_bg,
      CASE WHEN c.user1_id = ? THEN u2.id ELSE u1.id END as other_id
    FROM conversations c
    JOIN users u1 ON c.user1_id = u1.id
    JOIN users u2 ON c.user2_id = u2.id
    WHERE c.user1_id = ? OR c.user2_id = ?
    ORDER BY c.last_message_at DESC
  `, [req.userId, req.userId, req.userId, req.userId, req.userId, req.userId]);

  const unreadCounts = all(`
    SELECT conversation_id, COUNT(*) as c
    FROM messages
    WHERE is_read = 0 AND sender_id != ?
    GROUP BY conversation_id
  `, [req.userId]);
  const unreadMap = {};
  unreadCounts.forEach(r => { unreadMap[r.conversation_id] = r.c; });

  const result = conversations.map(c => ({
    id: c.id,
    other_user: { id: c.other_id, name: c.other_name, handle: c.other_handle, avatar_bg: c.other_avatar_bg },
    last_message: c.last_message,
    last_message_at: c.last_message_at,
    unread_count: unreadMap[c.id] || 0,
  }));

  res.json({ conversations: result });
});

// 创建新会话并发送消息
router.post('/create', requireAuth, (req, res) => {
  const { username, content } = req.body;
  if (!username || !content) {
    return res.status(400).json({ error: '缺少参数' });
  }

  const targetUser = get('SELECT id FROM users WHERE name = ? OR handle = ?', [username, '@' + username]);
  if (!targetUser) {
    return res.status(404).json({ error: '用户不存在' });
  }
  if (targetUser.id === req.userId) {
    return res.status(400).json({ error: '不能给自己发消息' });
  }

  const u1 = Math.min(req.userId, targetUser.id);
  const u2 = Math.max(req.userId, targetUser.id);

  let conv = get('SELECT id FROM conversations WHERE user1_id = ? AND user2_id = ?', [u1, u2]);
  if (!conv) {
    run('INSERT INTO conversations (user1_id, user2_id, last_message, last_message_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)', [u1, u2, content]);
    conv = get('SELECT id FROM conversations WHERE user1_id = ? AND user2_id = ? ORDER BY id DESC LIMIT 1', [u1, u2]);
  }

  run('INSERT INTO messages (conversation_id, sender_id, content) VALUES (?, ?, ?)', [conv.id, req.userId, content]);
  run('UPDATE conversations SET last_message = ?, last_message_at = CURRENT_TIMESTAMP WHERE id = ?', [content, conv.id]);

  res.json({ conversation_id: conv.id, ok: true });
});

// 获取会话消息
router.get('/:conversationId', requireAuth, (req, res) => {
  const convId = parseInt(req.params.conversationId);
  const limit = parseInt(req.query.limit) || 30;
  const beforeId = req.query.before_id ? parseInt(req.query.before_id) : null;

  let sql = 'SELECT m.*, u.name as sender_name, u.handle as sender_handle, u.avatar_bg as sender_avatar_bg FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.conversation_id = ?';
  let params = [convId];

  if (beforeId) {
    sql += ' AND m.id < ?';
    params.push(beforeId);
  }

  sql += ' ORDER BY m.created_at DESC LIMIT ?';
  params.push(limit);

  const messages = all(sql, params);

  run('UPDATE messages SET is_read = 1 WHERE conversation_id = ? AND sender_id != ?', [convId, req.userId]);

  res.json({ messages: messages.reverse() });
});

// 发送消息到已有会话
router.post('/:conversationId', requireAuth, (req, res) => {
  const convId = parseInt(req.params.conversationId);
  const { content } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ error: '消息不能为空' });
  }

  run('INSERT INTO messages (conversation_id, sender_id, content) VALUES (?, ?, ?)', [convId, req.userId, content.trim()]);
  run('UPDATE conversations SET last_message = ?, last_message_at = CURRENT_TIMESTAMP WHERE id = ?', [content.trim(), convId]);

  res.json({ ok: true });
});

// 删除会话
router.delete('/:conversationId', requireAuth, (req, res) => {
  const convId = parseInt(req.params.conversationId);
  run('DELETE FROM messages WHERE conversation_id = ?', [convId]);
  run('DELETE FROM conversations WHERE id = ?', [convId]);
  res.json({ ok: true });
});

// 未读消息数
router.get('/unread-count', requireAuth, (req, res) => {
  const result = get('SELECT COUNT(*) as c FROM messages WHERE is_read = 0 AND sender_id != ?', [req.userId]);
  res.json({ count: result?.c || 0 });
});

module.exports = router;
