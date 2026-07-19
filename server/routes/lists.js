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

// ===== 获取用户创建的列表 =====
router.get('/my', requireAuth, (req, res) => {
  const lists = all(`
    SELECT l.*, 
      (SELECT COUNT(*) FROM list_members WHERE list_id = l.id) as members_count,
      (SELECT COUNT(*) FROM list_followers WHERE list_id = l.id) as followers_count
    FROM lists l
    WHERE l.creator_id = ?
    ORDER BY l.created_at DESC
  `, [req.userId]);

  res.json({ lists });
});

// ===== 获取用户关注的列表 =====
router.get('/following', requireAuth, (req, res) => {
  const lists = all(`
    SELECT l.*, u.name as creator_name, u.handle as creator_handle,
      (SELECT COUNT(*) FROM list_members WHERE list_id = l.id) as members_count,
      (SELECT COUNT(*) FROM list_followers WHERE list_id = l.id) as followers_count,
      1 as is_following
    FROM list_followers lf
    JOIN lists l ON lf.list_id = l.id
    JOIN users u ON l.creator_id = u.id
    WHERE lf.user_id = ?
    ORDER BY lf.created_at DESC
  `, [req.userId]);

  res.json({ lists });
});

// ===== 获取推荐列表 =====
router.get('/discover', optionalAuth, (req, res) => {
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 20;
  const offset = page * limit;

  let lists;
  let total;

  if (req.userId) {
    lists = all(`
      SELECT l.*, u.name as creator_name, u.handle as creator_handle,
        (SELECT COUNT(*) FROM list_members WHERE list_id = l.id) as members_count,
        (SELECT COUNT(*) FROM list_followers WHERE list_id = l.id) as followers_count,
        CASE WHEN lf.id IS NOT NULL THEN 1 ELSE 0 END as is_following
      FROM lists l
      JOIN users u ON l.creator_id = u.id
      LEFT JOIN list_followers lf ON l.id = lf.list_id AND lf.user_id = ?
      WHERE l.is_public = 1
      ORDER BY members_count DESC
      LIMIT ? OFFSET ?
    `, [req.userId, limit, offset]);
  } else {
    lists = all(`
      SELECT l.*, u.name as creator_name, u.handle as creator_handle,
        (SELECT COUNT(*) FROM list_members WHERE list_id = l.id) as members_count,
        (SELECT COUNT(*) FROM list_followers WHERE list_id = l.id) as followers_count,
        0 as is_following
      FROM lists l
      JOIN users u ON l.creator_id = u.id
      WHERE l.is_public = 1
      ORDER BY members_count DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);
  }

  total = get('SELECT COUNT(*) as c FROM lists WHERE is_public = 1')?.c || 0;
  const hasMore = offset + limit < total;

  res.json({ lists, hasMore, total });
});

// ===== 获取单个列表 =====
router.get('/:id', optionalAuth, (req, res) => {
  const listId = parseInt(req.params.id);
  if (isNaN(listId)) {
    return res.status(400).json({ error: '无效的列表 ID' });
  }

  const list = get(`
    SELECT l.*, u.name as creator_name, u.handle as creator_handle, u.avatar_bg as creator_avatar_bg,
      (SELECT COUNT(*) FROM list_members WHERE list_id = l.id) as members_count,
      (SELECT COUNT(*) FROM list_followers WHERE list_id = l.id) as followers_count
    FROM lists l
    JOIN users u ON l.creator_id = u.id
    WHERE l.id = ?
  `, [listId]);

  if (!list) {
    return res.status(404).json({ error: '列表不存在' });
  }

  // 检查用户是否关注了该列表
  if (req.userId) {
    const following = get('SELECT id FROM list_followers WHERE list_id = ? AND user_id = ?', [listId, req.userId]);
    list.is_following = !!following;
    
    // 检查用户是否是列表成员
    const member = get('SELECT id FROM list_members WHERE list_id = ? AND user_id = ?', [listId, req.userId]);
    list.is_member = !!member;
  }

  res.json(list);
});

// ===== 创建列表 =====
router.post('/', requireAuth, (req, res) => {
  const { name, description, isPublic } = req.body;

  if (!name || name.trim().length === 0) {
    return res.status(400).json({ error: '列表名称不能为空' });
  }
  if (name.length > 50) {
    return res.status(400).json({ error: '列表名称不能超过 50 字' });
  }

  try {
    run('INSERT INTO lists (name, description, creator_id, is_public) VALUES (?, ?, ?, ?)', 
      [name.trim(), description || '', req.userId, isPublic !== false ? 1 : 0]);
    
    const list = get('SELECT * FROM lists WHERE creator_id = ? AND name = ?', [req.userId, name.trim()]);
    
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: '创建列表失败: ' + err.message });
  }
});

// ===== 更新列表 =====
router.put('/:id', requireAuth, (req, res) => {
  const listId = parseInt(req.params.id);
  const { name, description, isPublic } = req.body;

  const list = get('SELECT * FROM lists WHERE id = ?', [listId]);
  if (!list) {
    return res.status(404).json({ error: '列表不存在' });
  }
  if (list.creator_id !== req.userId) {
    return res.status(403).json({ error: '只能编辑自己的列表' });
  }

  try {
    const updates = [];
    const params = [];
    
    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name.trim());
    }
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    if (isPublic !== undefined) {
      updates.push('is_public = ?');
      params.push(isPublic ? 1 : 0);
    }
    
    if (updates.length > 0) {
      params.push(listId);
      run(`UPDATE lists SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    const updatedList = get('SELECT * FROM lists WHERE id = ?', [listId]);
    res.json(updatedList);
  } catch (err) {
    res.status(500).json({ error: '更新列表失败: ' + err.message });
  }
});

// ===== 删除列表 =====
router.delete('/:id', requireAuth, (req, res) => {
  const listId = parseInt(req.params.id);

  const list = get('SELECT * FROM lists WHERE id = ?', [listId]);
  if (!list) {
    return res.status(404).json({ error: '列表不存在' });
  }
  if (list.creator_id !== req.userId) {
    return res.status(403).json({ error: '只能删除自己的列表' });
  }

  try {
    run('DELETE FROM list_members WHERE list_id = ?', [listId]);
    run('DELETE FROM list_followers WHERE list_id = ?', [listId]);
    run('DELETE FROM lists WHERE id = ?', [listId]);
    res.json({ success: true, message: '列表已删除' });
  } catch (err) {
    res.status(500).json({ error: '删除列表失败: ' + err.message });
  }
});

// ===== 关注/取消关注列表 =====
router.post('/:id/follow', requireAuth, (req, res) => {
  const listId = parseInt(req.params.id);

  const list = get('SELECT * FROM lists WHERE id = ?', [listId]);
  if (!list) {
    return res.status(404).json({ error: '列表不存在' });
  }

  const existing = get('SELECT id FROM list_followers WHERE list_id = ? AND user_id = ?', [listId, req.userId]);

  if (existing) {
    // 取消关注
    run('DELETE FROM list_followers WHERE list_id = ? AND user_id = ?', [listId, req.userId]);
    res.json({ is_following: false });
  } else {
    // 关注
    run('INSERT INTO list_followers (list_id, user_id) VALUES (?, ?)', [listId, req.userId]);
    res.json({ is_following: true });
  }
});

// ===== 添加成员到列表 =====
router.post('/:id/members', requireAuth, (req, res) => {
  const listId = parseInt(req.params.id);
  const { userId } = req.body;

  const list = get('SELECT * FROM lists WHERE id = ?', [listId]);
  if (!list) {
    return res.status(404).json({ error: '列表不存在' });
  }
  if (list.creator_id !== req.userId) {
    return res.status(403).json({ error: '只能管理自己的列表' });
  }

  const user = get('SELECT id FROM users WHERE id = ?', [userId]);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  const existing = get('SELECT id FROM list_members WHERE list_id = ? AND user_id = ?', [listId, userId]);
  if (existing) {
    return res.status(400).json({ error: '用户已在列表中' });
  }

  try {
    run('INSERT INTO list_members (list_id, user_id, added_by) VALUES (?, ?, ?)', [listId, userId, req.userId]);
    run('UPDATE lists SET members_count = members_count + 1 WHERE id = ?', [listId]);
    res.json({ success: true, message: '已添加到列表' });
  } catch (err) {
    res.status(500).json({ error: '添加失败: ' + err.message });
  }
});

// ===== 从列表移除成员 =====
router.delete('/:id/members/:userId', requireAuth, (req, res) => {
  const listId = parseInt(req.params.id);
  const userId = parseInt(req.params.userId);

  const list = get('SELECT * FROM lists WHERE id = ?', [listId]);
  if (!list) {
    return res.status(404).json({ error: '列表不存在' });
  }
  if (list.creator_id !== req.userId) {
    return res.status(403).json({ error: '只能管理自己的列表' });
  }

  const existing = get('SELECT id FROM list_members WHERE list_id = ? AND user_id = ?', [listId, userId]);
  if (!existing) {
    return res.status(404).json({ error: '用户不在列表中' });
  }

  try {
    run('DELETE FROM list_members WHERE list_id = ? AND user_id = ?', [listId, userId]);
    run('UPDATE lists SET members_count = MAX(0, members_count - 1) WHERE id = ?', [listId]);
    res.json({ success: true, message: '已从列表移除' });
  } catch (err) {
    res.status(500).json({ error: '移除失败: ' + err.message });
  }
});

// ===== 获取列表成员 =====
router.get('/:id/members', optionalAuth, (req, res) => {
  const listId = parseInt(req.params.id);
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 20;
  const offset = page * limit;

  const members = all(`
    SELECT u.id, u.name, u.handle, u.bio, u.avatar_bg, u.verified, lm.created_at as added_at
    FROM list_members lm
    JOIN users u ON lm.user_id = u.id
    WHERE lm.list_id = ?
    ORDER BY lm.created_at DESC
    LIMIT ? OFFSET ?
  `, [listId, limit, offset]);

  const total = get('SELECT COUNT(*) as c FROM list_members WHERE list_id = ?', [listId])?.c || 0;
  const hasMore = offset + limit < total;

  res.json({ members, hasMore, total });
});

// ===== 获取列表的帖子 =====
router.get('/:id/posts', optionalAuth, (req, res) => {
  const listId = parseInt(req.params.id);
  const page = parseInt(req.query.page) || 0;
  const limit = parseInt(req.query.limit) || 10;
  const offset = page * limit;

  const list = get('SELECT * FROM lists WHERE id = ?', [listId]);
  if (!list) {
    return res.status(404).json({ error: '列表不存在' });
  }

  const posts = all(`
    SELECT p.*, u.name, u.handle, u.avatar_bg, u.verified
    FROM posts p
    JOIN users u ON p.user_id = u.id
    WHERE p.user_id IN (SELECT user_id FROM list_members WHERE list_id = ?)
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `, [listId, limit, offset]);

  if (req.userId) {
    const likedPosts = all('SELECT post_id FROM likes WHERE user_id = ?', [req.userId]);
    const likedSet = new Set(likedPosts.map(l => l.post_id));
    posts.forEach(p => { p.liked = likedSet.has(p.id); });
  }

  const total = get('SELECT COUNT(*) as c FROM posts WHERE user_id IN (SELECT user_id FROM list_members WHERE list_id = ?)', [listId])?.c || 0;
  const hasMore = offset + limit < total;

  res.json({ posts, hasMore, total });
});

// ===== 搜索列表 =====
router.get('/search/:keyword', optionalAuth, (req, res) => {
  const keyword = '%' + req.params.keyword + '%';
  
  const lists = all(`
    SELECT l.*, u.name as creator_name, u.handle as creator_handle,
      (SELECT COUNT(*) FROM list_members WHERE list_id = l.id) as members_count,
      (SELECT COUNT(*) FROM list_followers WHERE list_id = l.id) as followers_count
    FROM lists l
    JOIN users u ON l.creator_id = u.id
    WHERE l.name LIKE ? OR l.description LIKE ?
    ORDER BY members_count DESC
    LIMIT 20
  `, [keyword, keyword]);

  if (req.userId) {
    const followedLists = all('SELECT list_id FROM list_followers WHERE user_id = ?', [req.userId]);
    const followedSet = new Set(followedLists.map(f => f.list_id));
    lists.forEach(l => {
      l.is_following = followedSet.has(l.id);
    });
  }

  res.json({ lists });
});

module.exports = router;