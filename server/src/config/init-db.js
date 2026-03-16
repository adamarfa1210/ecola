const pool = require('./db');

const RETRY_INTERVAL_MS = 2000;
const MAX_RETRIES = 30; // ~60 detik total

/**
 * Menunggu MySQL siap (berguna saat docker compose up -d, karena server bisa start sebelum db).
 */
async function waitForDatabase() {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const connection = await pool.getConnection();
      await connection.query('SELECT 1');
      connection.release();
      return;
    } catch (err) {
      if (attempt === MAX_RETRIES) throw err;
      console.log(`⏳ Menunggu database... (${attempt}/${MAX_RETRIES})`);
      await new Promise(r => setTimeout(r, RETRY_INTERVAL_MS));
    }
  }
}

/**
 * Tidak membuat ulang tabel User karena tabel sudah dibuat sebelumnya oleh user.
 * Fungsi ini hanya memverifikasi koneksi ke database.
 */
async function initializeDatabase() {
  try {
    await waitForDatabase();
    const connection = await pool.getConnection();
    // Verifikasi tabel User tersedia
    await connection.query('SELECT 1 FROM `User` LIMIT 1');
    console.log('✅ Database connected: tabel User siap digunakan.');
    connection.release();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    throw error;
  }
}

module.exports = initializeDatabase;
