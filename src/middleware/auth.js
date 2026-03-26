const jwt = require('jsonwebtoken');
const HttpError = require('../utils/HttpError');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_change_me';

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return next(new HttpError(401, '未登录'));
  }

  const token = match[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch (e) {
    return next(new HttpError(401, '登录已过期或无效'));
  }
}

function requireRole(roles) {
  const allow = new Set(Array.isArray(roles) ? roles : [roles]);
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(new HttpError(403, '无权限'));
    }
    if (!allow.has(req.user.role)) {
      return next(new HttpError(403, '无权限'));
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };

