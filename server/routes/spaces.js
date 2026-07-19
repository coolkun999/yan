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

// ===== 获取 Spaces 列表 =====
router.get('/', optionalAuth, (req, res) => {
  const filter = req.query.filter || 'all'; // all, live, scheduled, my
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 20;
  const offset = page * limit;

  let spaces;
  let total;

  if (filter === 'live') {
    spaces = all(`
      SELECT s.*, u.name as host_name, u.avatar_bg as host_avatar_bg
      FROM spaces s
      JOIN users u ON s.host_id = u.id
      WHERE s.is_live = 1
      ORDER BY s.listeners_count DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);
    total = get('SELECT COUNT(*) as c FROM spaces WHERE is_live = 1')?.c || 0;
  } else if (filter === 'scheduled') {
    spaces = all(`
      SELECT s.*, u.name as host_name, u.avatar_bg as host_avatar_bg
      FROM spaces s
      JOIN users u ON s.host_id = u.id
      WHERE s.is_live = 0 AND s.started_at IS NULL
      ORDER BY s.created_at DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);
    total = get('SELECT COUNT(*) as c FROM spaces WHERE is_live = 0 AND started_at IS NULL')?.c || 0;
  } else if (filter === 'my' && req.userId) {
    spaces = all(`
      SELECT DISTINCT s.*, u.name as host_name, u.avatar_bg as host_avatar_bg
      FROM spaces s
      JOIN users u ON s.host_id = u.id
      LEFT JOIN space_speakers ss ON s.id = ss.space_id
      LEFT JOIN space_listeners sl ON s.id = sl.space_id
      WHERE s.host_id = ? OR ss.user_id = ? OR sl.user_id = ?
      ORDER BY s.created_at DESC
      LIMIT ? OFFSET ?
    `, [req.userId, req.userId, req.userId, limit, offset]);
    total = get(`
      SELECT COUNT(DISTINCT s.id) as c 
      FROM spaces s 
      LEFT JOIN space_speakers ss ON s.id = ss.space_id 
      LEFT JOIN space_listeners sl ON s.id = sl.space_id 
      WHERE s.host_id = ? OR ss.user_id = ? OR sl.user_id = ?
    `, [req.userId, req.userId, req.userId])?.c || 0;
  } else {
    spaces = all(`
      SELECT s.*, u.name as host_name, u.avatar_bg as host_avatar_bg
      FROM spaces s
      JOIN users u ON s.host_id = u.id
      ORDER BY s.is_live DESC, s.listeners_count DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);
    total = get('SELECT COUNT(*) as c FROM spaces')?.c || 0;
  }

  // 获取每个space的speakers
  spaces.forEach(space => {
    const speakers = all(`
      SELECT u.name 
      FROM space_speakers ss 
      JOIN users u ON ss.user_id = u.id 
      WHERE ss.space_id = ?
    `, [space.id]);
    space.speakers = speakers.map(s => s.name);
    
    // 计算时长
    if (space.is_live && space.started_at) {
      const start = new Date(space.started_at).getTime();
      const now = Date.now();
      const diff = now - start;
      const hours = Math.floor(diff / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      space.duration = hours > 0 
        ? `${hours}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`
        : `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
    } else {
      space.duration = '00:00';
    }
  });

  const hasMore = offset + limit < total;
  res.json({ spaces, hasMore, total });
});

// ===== 获取单个 Space =====
router.get('/:id', optionalAuth, (req, res) => {
  const spaceId = parseInt(req.params.id);
  if (isNaN(spaceId)) {
    return res.status(400).json({ error: '无效的 Space ID' });
  }

  const space = get(`
    SELECT s.*, u.name as host_name, u.avatar_bg as host_avatar_bg
    FROM spaces s
    JOIN users u ON s.host_id = u.id
    WHERE s.id = ?
  `, [spaceId]);

  if (!space) {
    return res.status(404).json({ error: 'Space 不存在' });
  }

  // 获取speakers
  const speakers = all(`
    SELECT u.id, u.name, u.handle, u.avatar_bg
    FROM space_speakers ss
    JOIN users u ON ss.user_id = u.id
    WHERE ss.space_id = ?
  `, [spaceId]);
  space.speakers = speakers;

  // 获取listeners数量
  space.listeners_count = get('SELECT COUNT(*) as c FROM space_listeners WHERE space_id = ?', [spaceId])?.c || 0;

  // 计算时长
  if (space.is_live && space.started_at) {
    const start = new Date(space.started_at).getTime();
    const now = Date.now();
    const diff = now - start;
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    space.duration = hours > 0 
      ? `${hours}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`
      : `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
  } else {
    space.duration = '00:00';
  }

  // 检查用户状态
  if (req.userId) {
    space.is_host = space.host_id === req.userId;
    const speaker = get('SELECT id FROM space_speakers WHERE space_id = ? AND user_id = ?', [spaceId, req.userId]);
    space.is_speaker = !!speaker;
    const listener = get('SELECT id FROM space_listeners WHERE space_id = ? AND user_id = ?', [spaceId, req.userId]);
    space.is_listener = !!listener;
  }

  res.json(space);
});

// ===== 创建 Space =====
router.post('/', requireAuth, (req, res) => {
  const { title } = req.body;

  if (!title || title.trim().length === 0) {
    return res.status(400).json({ error: 'Space 标题不能为空' });
  }

  try {
    run('INSERT INTO spaces (title, host_id) VALUES (?, ?)', [title.trim(), req.userId]);
    const space = get('SELECT * FROM spaces WHERE host_id = ? AND title = ? ORDER BY created_at DESC LIMIT 1', [req.userId, title.trim()]);
    
    // 主持人自动成为speaker
    run('INSERT INTO space_speakers (space_id, user_id, role) VALUES (?, ?, ?)', [space.id, req.userId, 'host']);
    
    res.json(space);
  } catch (err) {
    res.status(500).json({ error: '创建 Space 失败: ' + err.message });
  }
});

// ===== 开始直播 =====
router.post('/:id/start', requireAuth, (req, res) => {
  const spaceId = parseInt(req.params.id);
  const space = get('SELECT * FROM spaces WHERE id = ?', [spaceId]);

  if (!space) {
    return res.status(404).json({ error: 'Space 不存在' });
  }
  if (space.host_id !== req.userId) {
    return res.status(403).json({ error: '只有主持人可以开始直播' });
  }
  if (space.is_live) {
    return res.status(400).json({ error: 'Space 已在直播中' });
  }

  try {
    run('UPDATE spaces SET is_live = 1, started_at = CURRENT_TIMESTAMP WHERE id = ?', [spaceId]);
    res.json({ success: true, message: '直播已开始' });
  } catch (err) {
    res.status(500).json({ error: '开始直播失败: ' + err.message });
  }
});

// ===== 结束直播 =====
router.post('/:id/end', requireAuth, (req, res) => {
  const spaceId = parseInt(req.params.id);
  const space = get('SELECT * FROM spaces WHERE id = ?', [spaceId]);

  if (!space) {
    return res.status(404).json({ error: 'Space 不存在' });
  }
  if (space.host_id !== req.userId) {
    return res.status(403).json({ error: '只有主持人可以结束直播' });
  }

  try {
    run('UPDATE spaces SET is_live = 0, ended_at = CURRENT_TIMESTAMP WHERE id = ?', [spaceId]);
    res.json({ success: true, message: '直播已结束' });
  } catch (err) {
    res.status(500).json({ error: '结束直播失败: ' + err.message });
  }
});

// ===== 加入 Space（作为听众）=====
router.post('/:id/join', requireAuth, (req, res) => {
  const spaceId = parseInt(req.params.id);
  const space = get('SELECT * FROM spaces WHERE id = ?', [spaceId]);

  if (!space) {
    return res.status(404).json({ error: 'Space 不存在' });
  }

  // 检查是否已经在space中
  const existingSpeaker = get('SELECT id FROM space_speakers WHERE space_id = ? AND user_id = ?', [spaceId, req.userId]);
  const existingListener = get('SELECT id FROM space_listeners WHERE space_id = ? AND user_id = ?', [spaceId, req.userId]);

  if (existingSpeaker || existingListener) {
    return res.json({ success: true, message: '已在 Space 中' });
  }

  try {
    run('INSERT INTO space_listeners (space_id, user_id) VALUES (?, ?)', [spaceId, req.userId]);
    run('UPDATE spaces SET listeners_count = listeners_count + 1 WHERE id = ?', [spaceId]);
    res.json({ success: true, message: '已加入 Space' });
  } catch (err) {
    res.status(500).json({ error: '加入 Space 失败: ' + err.message });
  }
});

// ===== 离开 Space =====
router.post('/:id/leave', requireAuth, (req, res) => {
  const spaceId = parseInt(req.params.id);
  const space = get('SELECT * FROM spaces WHERE id = ?', [spaceId]);

  if (!space) {
    return res.status(404).json({ error: 'Space 不存在' });
  }

  try {
    // 检查是否是speaker
    const speaker = get('SELECT id FROM space_speakers WHERE space_id = ? AND user_id = ?', [spaceId, req.userId]);
    if (speaker) {
      run('DELETE FROM space_speakers WHERE space_id = ? AND user_id = ?', [spaceId, req.userId]);
    }

    // 检查是否是listener
    const listener = get('SELECT id FROM space_listeners WHERE space_id = ? AND user_id = ?', [spaceId, req.userId]);
    if (listener) {
      run('DELETE FROM space_listeners WHERE space_id = ? AND user_id = ?', [spaceId, req.userId]);
      run('UPDATE spaces SET listeners_count = MAX(0, listeners_count - 1) WHERE id = ?', [spaceId]);
    }

    res.json({ success: true, message: '已离开 Space' });
  } catch (err) {
    res.status(500).json({ error: '离开 Space 失败: ' + err.message });
  }
});

// ===== 邀请成为 Speaker =====
router.post('/:id/invite-speaker', requireAuth, (req, res) => {
  const spaceId = parseInt(req.params.id);
  const { userId } = req.body;
  const space = get('SELECT * FROM spaces WHERE id = ?', [spaceId]);

  if (!space) {
    return res.status(404).json({ error: 'Space 不存在' });
  }
  if (space.host_id !== req.userId) {
    return res.status(403).json({ error: '只有主持人可以邀请 speaker' });
  }

  const user = get('SELECT id FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  // 检查是否已经是speaker
  const existing = get('SELECT id FROM space_speakers WHERE space_id = ? AND user_id = ?', [spaceId, userId]);
  if (existing) {
    return res.status(400).json({ error: '该用户已是 speaker' });
  }

  try {
    // 从listeners移除
    const listener = get('SELECT id FROM space_listeners WHERE space_id = ? AND user_id = ?', [spaceId, userId]);
    if (listener) {
      run('DELETE FROM space_listeners WHERE space_id = ? AND user_id = ?', [spaceId, userId]);
      run('UPDATE spaces SET listeners_count = MAX(0, listeners_count - 1) WHERE id = ?', [spaceId]);
    }

    // 添加为speaker
    run('INSERT INTO space_speakers (space_id, user_id, role) VALUES (?, ?, ?)', [spaceId, userId, 'speaker']);
    res.json({ success: true, message: '已邀请成为 Speaker' });
  } catch (err) {
    res.status(500).json({ error: '邀请失败: ' + err.message });
  }
});

// ===== 获取 Space 的听众列表 =====
router.get('/:id/listeners', optionalAuth, (req, res) => {
  const spaceId = parseInt(req.params.id);
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 50;
  const offset = page * limit;

  const listeners = all(`
    SELECT u.id, u.name, u.handle, u.avatar_bg, u.verified, sl.joined_at
    FROM space_listeners sl
    JOIN users u ON sl.user_id = u.id
    WHERE sl.space_id = ?
    ORDER BY sl.joined_at DESC
    LIMIT ? OFFSET ?
  `, [spaceId, limit, offset]);

  const total = get('SELECT COUNT(*) as c FROM space_listeners WHERE space_id = ?', [spaceId])?.c || 0;
  const hasMore = offset + limit < total;

  res.json({ listeners, hasMore, total });
});

module.exports = router;