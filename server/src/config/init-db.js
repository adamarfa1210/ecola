const pool = require('./db');

/**
 * Tidak membuat ulang tabel User karena tabel sudah dibuat sebelumnya oleh user.
 * Fungsi ini hanya memverifikasi koneksi ke database.
 */
async function initializeDatabase() {
  try {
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
