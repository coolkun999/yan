// JWT 配置
module.exports = {
  JWT_SECRET: process.env.JWT_SECRET || 'yan-secret-key-change-in-production',
  TOKEN_EXPIRE: '7d'
};