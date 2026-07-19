// JWT 配置
const DEFAULT_JWT_SECRET = 'yan-dev-only-do-not-use-in-production-please-set-JWT_SECRET-env';

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.warn('[WARN] 生产环境未设置 JWT_SECRET 环境变量，正在使用不安全的默认密钥！请立即设置：export JWT_SECRET=<your-strong-secret>');
}

module.exports = {
  JWT_SECRET: process.env.JWT_SECRET || DEFAULT_JWT_SECRET,
  TOKEN_EXPIRE: '7d'
};