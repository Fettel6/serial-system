const bcrypt = require('bcrypt');
const { pool } = require('../config/db');

async function ensureDefaultAdmin() {
  const enable = process.env.SEED_DEFAULT_ADMIN;
  const shouldSeed = enable === undefined ? 'true' : String(enable);
  if (shouldSeed !== 'true') return;

  const username = process.env.ADMIN_DEFAULT_USERNAME || 'admin';
  const password = process.env.ADMIN_DEFAULT_PASSWORD || '123456';
  const role = process.env.ADMIN_DEFAULT_ROLE || 'admin';

  const [rows] = await pool.query('SELECT id FROM admins WHERE username = ? LIMIT 1', [username]);
  if (rows.length > 0) return;

  const passwordHash = await bcrypt.hash(password, 10);
  await pool.query(
    'INSERT INTO admins (username, password_hash, role) VALUES (?, ?, ?)',
    [username, passwordHash, role],
  );
}

module.exports = { ensureDefaultAdmin };

