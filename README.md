# 言 (Yan) - 社交平台

一个简洁的中文社交平台，类似 Twitter/微博。

## 功能

- ✅ 用户注册/登录（邮箱+密码）
- ✅ 发帖/删帖
- ✅ 点赞/取消点赞
- ✅ 回复帖子
- ✅ 关注/取消关注用户
- ✅ 用户主页
- ✅ 搜索用户
- ✅ 响应式设计（支持移动端）

## 技术栈

### 前端
- 纯 HTML/CSS/JavaScript（无框架）
- Leaflet 地图（OpenStreetMap）
- 响应式设计

### 后端
- **当前生产部署：Django** (端口 8888)
- 本地开发可选：Node.js + Express (server/)
- SQLite 数据库
- JWT 认证
- bcrypt 密码加密

### 部署
- Nginx 反向代理
- 阿里云服务器 47.102.158.179
- 前端路径：/var/www/html/yan/
- 访问地址：https://www.kunshagj.com/yan/

## 快速开始

### 本地开发（Node.js）

```bash
# 安装后端依赖
cd server
npm install

# 启动后端（端口 3000）
node index.js

# 前端直接用浏览器打开 index.html
# 或者用 Live Server 等工具
```

### 部署到服务器

```bash
# 上传前端文件到服务器
node upload-to-server.js
```

## 项目结构

```
yan/
├── index.html          # 主页面
├── css/
│   └── style.css       # 样式
├── js/
│   ├── api.js          # API 客户端
│   ├── auth.js         # 认证系统
│   └── app.js          # 主应用逻辑
├── server/             # Node.js 后端（本地开发用）
│   ├── index.js        # Express 服务器
│   ├── db.js           # SQLite 数据库
│   ├── routes/
│   │   ├── auth.js     # 认证路由
│   │   ├── posts.js    # 帖子路由
│   │   └── users.js    # 用户路由
│   └── package.json
├── upload-to-server.js # 上传脚本
├── yan-nginx.conf      # Nginx 配置（Django 后端）
└── README.md
```

## 部署配置

| 配置项 | 当前值 |
|--------|--------|
| 前端路径 | /var/www/html/yan/ |
| API 端口 | 8888 (Django) |
| Nginx 配置 | yan-nginx.conf |
| 访问地址 | https://www.kunshagj.com/yan/ |

## 测试账号

| 邮箱 | 密码 |
|------|------|
| wangkun2099@gmail.com | 123456 |
| lin@example.com | 123456 |
| tech@example.com | 123456 |

## 更新日志

### v1.0.0 (2026-06-03)
- 初始版本
- 用户系统
- 帖子 CRUD
- 点赞/回复
- 关注系统
