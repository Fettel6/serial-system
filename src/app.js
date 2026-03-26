const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const healthRoutes = require('./routes/health');
const userRoutes = require('./routes/user');
const adminRoutes = require('./routes/admin');
const siteRoutes = require('./routes/site');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.use('/api/health', healthRoutes);
app.use('/api/site', siteRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);

// 静态资源：上传 Logo
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// 兜底错误处理中间件
app.use(errorHandler);

// 未匹配路由
app.use((req, res) => {
  res.status(404).json({ code: 404, message: 'Not Found' });
});

module.exports = app;

