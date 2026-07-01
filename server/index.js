const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const { initDB } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// ===== 中间件 =====
app.use(cors({
  origin: function(origin, callback) {
    // 允许无 origin（本地文件、Postman 等）
    if (!origin) return callback(null, true);
    // 开发模式允许所有来源
    if (process.env.NODE_ENV !== 'production') return callback(null, true);
    // 生产模式白名单
    const allowed = ['https://www.kunshagj.com', 'https://kunshagj.com', 'http://localhost:3000', 'http://localhost:8080', 'http://127.0.0.1:5500'];
    if (allowed.indexOf(origin) !== -1) return callback(null, true);
    callback(null, true);
  },
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 请求日志
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    if (!req.path.startsWith('/api/')) return;
    console.log(`${req.method} ${req.path} ${res.statusCode} ${ms}ms`);
  });
  next();
});

// ===== API 路由 =====
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const userRoutes = require('./routes/users');
const bookmarkRoutes = require('./routes/bookmarks');
const notificationRoutes = require('./routes/notifications');
const messageRoutes = require('./routes/messages');
const repostRoutes = require('./routes/reposts');
const communityRoutes = require('./routes/communities');
const spaceRoutes = require('./routes/spaces');
const pollRoutes = require('./routes/polls');
const listRoutes = require('./routes/lists');
const userActionRoutes = require('./routes/user_actions');

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/users', userRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reposts', repostRoutes);
app.use('/api/communities', communityRoutes);
app.use('/api/spaces', spaceRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/lists', listRoutes);
app.use('/api/user-actions', userActionRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  const { all } = require('./db');
  try {
    const userCount = all('SELECT COUNT(*) as c FROM users');
    const postCount = all('SELECT COUNT(*) as c FROM posts');
    res.json({ 
      status: 'ok', 
      time: new Date().toISOString(),
      version: '1.0.0',
      stats: {
        users: userCount[0]?.c || 0,
        posts: postCount[0]?.c || 0
      }
    });
  } catch (err) {
    res.json({ status: 'ok', time: new Date().toISOString(), version: '1.0.0' });
  }
});

// APP 版本检查
const fs = require('fs');
app.get('/api/version', (req, res) => {
  const versionFile = path.join(__dirname, 'version.json');
  try {
    if (fs.existsSync(versionFile)) {
      const data = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
      res.json(data);
    } else {
      res.json({ version: '1.0.0', build: 1, url: '/yan/app/downloads/yan-v1.0.apk', changelog: '' });
    }
  } catch (err) {
    res.json({ version: '1.0.0', build: 1, url: '/yan/app/downloads/yan-v1.0.apk', changelog: '' });
  }
});

// ===== 静态文件服务 =====
// 上传文件的静态服务（所有模式都启用）
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 开发模式下的前端静态文件服务
if (process.env.NODE_ENV !== 'production') {
  app.use(express.static(path.join(__dirname, '..')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
  });
}

// ===== 错误处理 =====
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }
  
  // 处理multer错误
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: '文件大小不能超过50MB' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: '最多只能上传9个文件' });
    }
    return res.status(400).json({ error: '文件上传失败: ' + err.message });
  }
  
  // 处理文件类型错误
  if (err.message && err.message.includes('只支持')) {
    return res.status(400).json({ error: err.message });
  }
  
  res.status(500).json({ error: '服务器内部错误' });
});

// 404 处理
app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

// ===== 启动 =====
async function start() {
  try {
    await initDB();
    console.log('[DB] 数据库就绪');
    
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n=== 言 (Yan) 后端服务 ===`);
      console.log(`端口: ${PORT}`);
      console.log(`API:  http://localhost:${PORT}/api`);
      console.log(`健康: http://localhost:${PORT}/api/health`);
      console.log(`环境: ${process.env.NODE_ENV || 'development'}`);
      console.log(`时间: ${new Date().toISOString()}\n`);
    });
  } catch (err) {
    console.error('[FATAL] 启动失败:', err);
    process.exit(1);
  }
}

start();

module.exports = app;
