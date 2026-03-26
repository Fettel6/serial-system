const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const multer = require('multer');
const path = require('path');

const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/HttpError');
const { requireAuth, requireRole } = require('../middleware/auth');
const { formatDateTime } = require('../utils/formatDateTime');
const { adminUpdateSettings, adminUpdateLogo } = require('../services/siteSettingsStore');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '2h';

const router = express.Router();

const VALID_STATUSES = new Set(['生效', '失效']);

const LOGO_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'logo');

const uploadLogo = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, LOGO_UPLOAD_DIR),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeExt = ['.png', '.jpg', '.jpeg'].includes(ext) ? ext : '.png';
      const name = `logo_${Date.now()}_${Math.random().toString(16).slice(2)}${safeExt}`;
      cb(null, name);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const t = file.mimetype;
    if (t === 'image/png' || t === 'image/jpeg') return cb(null, true);
    return cb(new HttpError(400, '仅支持上传 jpg/png 图片'));
  },
});

function normalizePage(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.floor(n);
}

function normalizePageSize(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(Math.floor(n), 100);
}

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) throw new HttpError(400, '用户名和密码不能为空');

    const [rows] = await pool.query(
      'SELECT id, username, password_hash, role FROM admins WHERE username = ? LIMIT 1',
      [username],
    );
    if (rows.length === 0) throw new HttpError(401, '用户名或密码错误');

    const admin = rows[0];
    const ok = await bcrypt.compare(password, admin.password_hash);
    if (!ok) throw new HttpError(401, '用户名或密码错误');

    const payload = { adminId: admin.id, username: admin.username, role: admin.role };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.json({
      token,
      admin: { id: admin.id, username: admin.username, role: admin.role },
    });
  }),
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ admin: req.user });
  }),
);

router.post(
  '/serials',
  requireAuth,
  requireRole(['admin']),
  asyncHandler(async (req, res) => {
    const { serial_number, holder_name, status } = req.body || {};
    if (!serial_number) throw new HttpError(400, 'serial_number不能为空');
    if (!holder_name) throw new HttpError(400, 'holder_name不能为空');

    const finalStatus = status || '生效';
    if (!VALID_STATUSES.has(finalStatus)) throw new HttpError(400, 'status必须为 生效 或 失效');

    try {
      await pool.query(
        'INSERT INTO serial_numbers (serial_number, status, holder_name) VALUES (?, ?, ?)',
        [serial_number, finalStatus, holder_name],
      );
    } catch (err) {
      if (err && err.code === 'ER_DUP_ENTRY') {
        throw new HttpError(409, '序列号已存在', { field: 'serial_number' });
      }
      throw err;
    }

    const [rows] = await pool.query(
      'SELECT serial_number, activation_time, status, holder_name FROM serial_numbers WHERE serial_number = ? LIMIT 1',
      [serial_number],
    );
    const serial = rows[0];
    serial.activation_time = formatDateTime(serial.activation_time);

    res.status(201).json({ serial });
  }),
);

router.get(
  '/serials',
  requireAuth,
  requireRole(['admin']),
  asyncHandler(async (req, res) => {
    const page = normalizePage(req.query.page, 1);
    const pageSize = normalizePageSize(req.query.pageSize, 10);
    const status = req.query.status;
    const keyword = req.query.keyword;

    const where = [];
    const params = [];

    if (status) {
      if (!VALID_STATUSES.has(status)) throw new HttpError(400, 'status必须为 生效 或 失效');
      where.push('status = ?');
      params.push(status);
    }

    if (keyword) {
      where.push('(serial_number LIKE ? OR holder_name LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const offset = (page - 1) * pageSize;

    const [items] = await pool.query(
      `SELECT serial_number, activation_time, status, holder_name
       FROM serial_numbers
       ${whereSql}
       ORDER BY activation_time DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset],
    );

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM serial_numbers ${whereSql}`, params);
    const total = countRows[0]?.total || 0;

    const formatted = items.map((row) => ({
      ...row,
      activation_time: formatDateTime(row.activation_time),
    }));

    res.json({ total, page, pageSize, items: formatted });
  }),
);

router.patch(
  '/serials/:serial_number/status',
  requireAuth,
  requireRole(['admin']),
  asyncHandler(async (req, res) => {
    const serialNumber = req.params.serial_number;
    const { status } = req.body || {};

    if (!serialNumber) throw new HttpError(400, 'serial_number不能为空');
    if (!status || !VALID_STATUSES.has(status)) throw new HttpError(400, 'status必须为 生效 或 失效');

    const [result] = await pool.query('UPDATE serial_numbers SET status = ? WHERE serial_number = ?', [
      status,
      serialNumber,
    ]);

    if (result.affectedRows === 0) throw new HttpError(404, '序列号不存在');

    const [rows] = await pool.query(
      'SELECT serial_number, activation_time, status, holder_name FROM serial_numbers WHERE serial_number = ? LIMIT 1',
      [serialNumber],
    );
    const serial = rows[0];
    serial.activation_time = formatDateTime(serial.activation_time);

    res.json({ serial });
  }),
);

router.delete(
  '/serials/:serial_number',
  requireAuth,
  requireRole(['admin']),
  asyncHandler(async (req, res) => {
    const serialNumber = req.params.serial_number;
    if (!serialNumber) throw new HttpError(400, 'serial_number不能为空');

    const [result] = await pool.query('DELETE FROM serial_numbers WHERE serial_number = ?', [serialNumber]);
    if (result.affectedRows === 0) throw new HttpError(404, '序列号不存在');

    res.json({ deleted: true, serial_number: serialNumber });
  }),
);

// 管理员：更新站点设置（主题色/标题/版权）
router.post(
  '/settings',
  requireAuth,
  requireRole(['admin']),
  asyncHandler(async (req, res) => {
    const { themeColor, siteTitle, copyright } = req.body || {};
    if (!themeColor && !siteTitle && !copyright) {
      throw new HttpError(400, '至少需要提供 themeColor/siteTitle/copyright 其中一个字段');
    }
    const settings = await adminUpdateSettings({ themeColor, siteTitle, copyright });
    res.json({ settings });
  }),
);

// 管理员：上传 Logo
router.post(
  '/settings/logo',
  requireAuth,
  requireRole(['admin']),
  uploadLogo.single('logo'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, '未上传 logo 图片');
    const settings = await adminUpdateLogo({ logoFilename: req.file.filename });
    res.json({ settings });
  }),
);

module.exports = router;

