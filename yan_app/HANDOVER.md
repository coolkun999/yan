# 「言」APP 项目交接文档

## 一、项目概述
- **项目名称：** 言（Yan）- 中文社交平台
- **Web 端：** https://www.kunshagj.com/yan/
- **Flutter Web APP：** https://www.kunshagj.com/yan/app/
- **API 地址：** https://www.kunshagj.com/yan/api/

## 二、本地项目路径
- **Flutter 项目：** `D:\yan\yan_app\`
- **服务器代码：** `D:\yan\server\`（本地副本）
- **Web 前端：** `D:\yan\`（index.html 等）

## 三、服务器信息
- **服务器 IP：** 47.102.158.179
- **SSH 用户：** root
- **SSH 密码：** wangkun1982W
- **SSH 密钥：** 已配置 `~/.ssh/id_ed25519`，可免密登录
- **服务器代码路径：** `/var/www/yan/server/`
- **Web 文件路径：** `/var/www/html/yan/`
- **Flutter Web 路径：** `/var/www/html/yan/app/`

## 四、服务器配置
- **Node.js 进程管理：** PM2
  - 进程名：`yan-server`
  - 已配置开机自启（systemd）
  - 查看状态：`pm2 list`
  - 查看日志：`pm2 logs yan-server`
  - 重启：`pm2 restart yan-server`
- **Nginx 配置文件：** `/etc/nginx/conf.d/yan.conf`
- **数据库：** SQLite，路径 `/var/www/yan/server/yan.db`

## 五、API 接口（已实现）
| 接口 | 说明 | 状态 |
|------|------|------|
| POST /api/auth/register | 注册 | ✅ |
| POST /api/auth/login | 登录 | ✅ |
| GET /api/auth/me | 获取当前用户 | ✅ |
| GET /api/posts/ | 帖子列表 | ✅ |
| POST /api/posts/ | 发帖（支持图片） | ✅ |
| POST /api/posts/:id/like | 点赞 | ✅ |
| POST /api/posts/:id/reply | 回复 | ✅ |
| GET /api/users/:handle | 用户资料 | ✅ |
| GET /api/users/search/:keyword | 搜索用户 | ✅ |
| POST /api/users/:handle/follow | 关注 | ✅ |
| GET /api/messages/ | 会话列表 | ✅ |
| POST /api/messages/create | 创建会话 | ✅ |
| POST /api/messages/:id | 发送消息 | ✅ |
| GET /api/notifications/ | 通知列表 | ✅ |
| GET /api/bookmarks/ | 书签列表 | ✅ |
| POST /api/bookmarks/:id | 添加/取消书签 | ✅ |
| POST /api/reposts/:id | 转帖 | ✅ |

## 六、Flutter APP 已完成功能
- ✅ 注册/登录（JWT 认证，token 持久化）
- ✅ 主页帖子流（API 数据 + 图片显示）
- ✅ 发帖（支持文字 + 图片上传）
- ✅ 点赞/转帖/书签
- ✅ 探索页（热门话题）
- ✅ 通知页（API 数据）
- ✅ 消息页（会话列表 + 发消息）
- ✅ 个人资料页
- ✅ 关注/粉丝
- ✅ 搜索用户
- ✅ 设置页（主题切换）
- ✅ APP 升级检查页面
- ✅ 底部导航栏
- ✅ 顶部栏（头像 | 言 | 升级文字）

## 七、待完成/需优化
- 帖子详情页图片显示
- 消息聊天详情页优化
- APP 启动页（Splash Screen）
- 推送通知
- 更多 UI 细节打磨

## 八、关键文件说明
| 文件 | 说明 |
|------|------|
| `lib/main.dart` | 入口，主题和路由初始化 |
| `lib/app.dart` | 路由配置 |
| `lib/core/network/api_client.dart` | API 客户端（Dio） |
| `lib/core/theme/app_theme.dart` | 主题定义 |
| `lib/features/auth/presentation/auth_provider.dart` | 认证状态管理 |
| `lib/features/feed/presentation/feed_provider.dart` | 帖子数据管理 |
| `lib/features/feed/presentation/feed_page.dart` | 主页 |
| `lib/features/post/presentation/compose_page.dart` | 发帖页 |
| `lib/features/messages/presentation/messages_page.dart` | 消息页 |
| `server/index.js` | 服务器入口 |
| `server/routes/` | API 路由文件 |

## 九、构建命令
```bash
# Web 版
flutter build web --base-href /yan/app/

# APK
flutter build apk --release

# 部署 Web 到服务器
scp -r build/web/* root@47.102.158.179:/var/www/html/yan/app/

# 部署 APK 到服务器
scp build/app/outputs/flutter-apk/app-release.apk root@47.102.158.179:/var/www/html/yan/app/downloads/
```
