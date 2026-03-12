const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: 'user',
    password: 'userpassword',
    database: 'my_database'
  });

  const knownPassword = 'TestPassword123!';
  const hash = await bcrypt.hash(knownPassword, 10);

  const users = [
    {
      email: 'user@test.com',
      nama: 'Test User UMKM',
      no_ktp: '1234567890123450',
      alamat: 'Jl. Test No. 123',
      no_telepon: '081234567890',
      peran: 'USER',
      username: 'user_test'
    },
    {
      email: 'pengumpul@test.com',
      nama: 'Test Pengumpul',
      no_ktp: '1234567890123451',
      alamat: 'Jl. Pengumpul No. 456',
      no_telepon: '081298765432',
      peran: 'PENGUMPUL',
      username: 'pengumpul_test'
    }
  ];

  for (const u of users) {
    // Check if exists
    const [rows] = await conn.execute("SELECT id FROM User WHERE email = ?", [u.email]);
    if (rows.length > 0) {
      // Update
      await conn.execute("UPDATE User SET password_hash = ?, peran = ? WHERE email = ?", [hash, u.peran, u.email]);
      console.log(`Updated password for ${u.email}`);
    } else {
      // Insert
      // Note: id and user_id are handled by triggers in this project
      // According to walkthrough.md: id = MAX(id) + 1, user_id is from role prefix + id
      // Since columns are: id, nama, no_ktp, alamat, no_telepon, koordinat, user_id, username, password_hash, email, no_rekening, peran
      // We don't provide id and user_id as they are auto-generated.
      try {
        await conn.execute(
          "INSERT INTO User (nama, no_ktp, alamat, no_telepon, username, password_hash, email, peran) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [u.nama, u.no_ktp, u.alamat, u.no_telepon, u.username, hash, u.email, u.peran]
        );
        console.log(`Created account for ${u.email}`);
      } catch (err) {
        console.error(`Failed to create ${u.email}:`, err.message);
      }
    }
  }

  await conn.end();
  process.exit(0);
}
run().catch(console.error);
