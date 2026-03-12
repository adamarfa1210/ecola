const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'my_database' // use default from env if empty
  });

  try {
    console.log("Creating Lokasi_Pengumpul...");
    await conn.query(`
      CREATE TABLE IF NOT EXISTS \`Lokasi_Pengumpul\` (
          id INT AUTO_INCREMENT PRIMARY KEY,
          id_lokasi VARCHAR(50) UNIQUE NOT NULL, 
          nama_lokasi VARCHAR(255) NOT NULL,
          koordinat VARCHAR(100) NOT NULL 
      )
    `);

    /* Trigger removed. ID Generation LOK00X will be handled via Application Logic */

    console.log("Creating Jadwal_Shift...");
    await conn.query(`
      CREATE TABLE IF NOT EXISTS \`Jadwal_Shift\` (
          id INT AUTO_INCREMENT PRIMARY KEY,
          id_lokasi VARCHAR(50) NOT NULL,
          id_pengumpul VARCHAR(50), 
          shift ENUM('Shift 1', 'Shift 2') NOT NULL,
          FOREIGN KEY (id_lokasi) REFERENCES Lokasi_Pengumpul(id_lokasi) ON DELETE CASCADE,
          FOREIGN KEY (id_pengumpul) REFERENCES User(user_id) ON DELETE SET NULL,
          UNIQUE KEY unique_lokasi_shift (id_lokasi, shift)
      )
    `);

    console.log("Creating Absensi_Pengumpul...");
    await conn.query(`
      CREATE TABLE IF NOT EXISTS \`Absensi_Pengumpul\` (
          id INT AUTO_INCREMENT PRIMARY KEY,
          id_jadwal INT NOT NULL, 
          tanggal DATE NOT NULL,
          waktu_absen TIME,
          status ENUM('Hadir', 'Telat', 'Tidak Hadir', 'Belum Absen') DEFAULT 'Belum Absen',
          FOREIGN KEY (id_jadwal) REFERENCES Jadwal_Shift(id) ON DELETE CASCADE,
          UNIQUE KEY unique_jadwal_tanggal (id_jadwal, tanggal)
      )
    `);

    console.log("All tables and triggers created successfully!");
  } catch (err) {
    console.error("Database schema creation failed:", err);
  } finally {
    await conn.end();
  }
}

run();
