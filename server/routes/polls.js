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

// ===== 获取帖子的投票 =====
router.get('/post/:postId', optionalAuth, (req, res) => {
  const postId = parseInt(req.params.postId);
  if (isNaN(postId)) {
    return res.status(400).json({ error: '无效的帖子 ID' });
  }

  const poll = get('SELECT * FROM polls WHERE post_id = ?', [postId]);
  if (!poll) {
    return res.json({ poll: null });
  }

  const options = all('SELECT * FROM poll_options WHERE poll_id = ? ORDER BY id', [poll.id]);
  
  // 检查用户是否已投票
  let voted = null;
  if (req.userId) {
    const vote = get('SELECT option_id FROM poll_votes WHERE poll_id = ? AND user_id = ?', [poll.id, req.userId]);
    if (vote) {
      voted = vote.option_id;
    }
  }

  // 检查投票是否已结束
  const now = new Date();
  const endsAt = new Date(poll.ends_at);
  const ended = now > endsAt;

  res.json({
    poll: {
      id: poll.id,
      question: poll.question,
      options: options.map(o => ({
        id: o.id,
        text: o.option_text,
        votes: o.votes_count
      })),
      votes_count: poll.votes_count,
      ends_at: poll.ends_at,
      ended: ended,
      voted: voted
    }
  });
});

// ===== 创建投票 =====
router.post('/', requireAuth, (req, res) => {
  const { postId, question, options, duration } = req.body;

  if (!postId || !question || !options || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: '请提供帖子ID、问题和至少2个选项' });
  }

  if (options.length > 4) {
    return res.status(400).json({ error: '最多只能有4个选项' });
  }

  // 检查帖子是否存在且属于当前用户
  const post = get('SELECT * FROM posts WHERE id = ? AND user_id = ?', [postId, req.userId]);
  if (!post) {
    return res.status(404).json({ error: '帖子不存在或无权操作' });
  }

  // 检查帖子是否已有投票
  const existingPoll = get('SELECT id FROM polls WHERE post_id = ?', [postId]);
  if (existingPoll) {
    return res.status(400).json({ error: '该帖子已有投票' });
  }

  // 计算结束时间
  const durationHours = duration || 24;
  const endsAt = new Date(Date.now() + durationHours * 60 * 60 * 1000);

  try {
    // 创建投票
    run('INSERT INTO polls (post_id, question, ends_at) VALUES (?, ?, ?)', [postId, question, endsAt.toISOString()]);
    const poll = get('SELECT * FROM polls WHERE post_id = ?', [postId]);

    // 创建选项
    for (const optionText of options) {
      if (optionText && optionText.trim()) {
        run('INSERT INTO poll_options (poll_id, option_text) VALUES (?, ?)', [poll.id, optionText.trim()]);
      }
    }

    const pollOptions = all('SELECT * FROM poll_options WHERE poll_id = ? ORDER BY id', [poll.id]);

    res.json({
      poll: {
        id: poll.id,
        question: poll.question,
        options: pollOptions.map(o => ({
          id: o.id,
          text: o.option_text,
          votes: o.votes_count
        })),
        votes_count: 0,
        ends_at: poll.ends_at,
        ended: false,
        voted: null
      }
    });
  } catch (err) {
    res.status(500).json({ error: '创建投票失败: ' + err.message });
  }
});

// ===== 投票 =====
router.post('/:pollId/vote', requireAuth, (req, res) => {
  const pollId = parseInt(req.params.pollId);
  const { optionId } = req.body;

  if (!optionId) {
    return res.status(400).json({ error: '请选择一个选项' });
  }

  const poll = get('SELECT * FROM polls WHERE id = ?', [pollId]);
  if (!poll) {
    return res.status(404).json({ error: '投票不存在' });
  }

  // 检查投票是否已结束
  const now = new Date();
  const endsAt = new Date(poll.ends_at);
  if (now > endsAt) {
    return res.status(400).json({ error: '投票已结束' });
  }

  // 检查是否已投票
  const existingVote = get('SELECT id FROM poll_votes WHERE poll_id = ? AND user_id = ?', [pollId, req.userId]);
  if (existingVote) {
    return res.status(400).json({ error: '您已投过票' });
  }

  // 检查选项是否存在
  const option = get('SELECT * FROM poll_options WHERE id = ? AND poll_id = ?', [optionId, pollId]);
  if (!option) {
    return res.status(404).json({ error: '选项不存在' });
  }

  try {
    // 记录投票
    run('INSERT INTO poll_votes (poll_id, option_id, user_id) VALUES (?, ?, ?)', [pollId, optionId, req.userId]);
    
    // 更新选项投票数
    run('UPDATE poll_options SET votes_count = votes_count + 1 WHERE id = ?', [optionId]);
    
    // 更新总投票数
    run('UPDATE polls SET votes_count = votes_count + 1 WHERE id = ?', [pollId]);

    // 获取更新后的投票信息
    const updatedPoll = get('SELECT * FROM polls WHERE id = ?', [pollId]);
    const updatedOptions = all('SELECT * FROM poll_options WHERE poll_id = ? ORDER BY id', [pollId]);

    res.json({
      poll: {
        id: updatedPoll.id,
        question: updatedPoll.question,
        options: updatedOptions.map(o => ({
          id: o.id,
          text: o.option_text,
          votes: o.votes_count
        })),
        votes_count: updatedPoll.votes_count,
        ends_at: updatedPoll.ends_at,
        ended: false,
        voted: optionId
      }
    });
  } catch (err) {
    res.status(500).json({ error: '投票失败: ' + err.message });
  }
});

// ===== 获取投票结果 =====
router.get('/:pollId/results', optionalAuth, (req, res) => {
  const pollId = parseInt(req.params.pollId);

  const poll = get('SELECT * FROM polls WHERE id = ?', [pollId]);
  if (!poll) {
    return res.status(404).json({ error: '投票不存在' });
  }

  const options = all('SELECT * FROM poll_options WHERE poll_id = ? ORDER BY id', [pollId]);
  
  // 检查用户是否已投票
  let voted = null;
  if (req.userId) {
    const vote = get('SELECT option_id FROM poll_votes WHERE poll_id = ? AND user_id = ?', [pollId, req.userId]);
    if (vote) {
      voted = vote.option_id;
    }
  }

  // 检查投票是否已结束
  const now = new Date();
  const endsAt = new Date(poll.ends_at);
  const ended = now > endsAt;

  res.json({
    poll: {
      id: poll.id,
      question: poll.question,
      options: options.map(o => ({
        id: o.id,
        text: o.option_text,
        votes: o.votes_count,
        percentage: poll.votes_count > 0 ? Math.round((o.votes_count / poll.votes_count) * 100) : 0
      })),
      votes_count: poll.votes_count,
      ends_at: poll.ends_at,
      ended: ended,
      voted: voted
    }
  });
});

module.exports = router;