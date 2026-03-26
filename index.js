require('dotenv').config();

const app = require('./src/app');
const { ensureDefaultAdmin } = require('./src/seeders/adminSeed');
const { pool } = require('./src/config/db');

const PORT = Number(process.env.PORT || 3000);

async function main() {
  // 启动时确保默认管理员存在（仅在库内不存在时创建）
  await ensureDefaultAdmin();

  const server = app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server running on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    try {
      server.close(() => {
        // eslint-disable-next-line no-console
        console.log('Server closed');
      });
      await pool.end();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Shutdown error:', e);
    } finally {
      process.exit(0);
    }
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Fatal error:', err);
  process.exit(1);
});

