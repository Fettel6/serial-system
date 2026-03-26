// 统一错误返回格式
module.exports = function errorHandler(err, req, res, next) {
  // eslint-disable-next-line no-unused-vars
  const _ = next;

  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? '服务器错误' : err.message || '请求失败';
  const details = err.details;

  res.status(statusCode).json({
    code: statusCode,
    message,
    ...(details ? { details } : {}),
  });
};

