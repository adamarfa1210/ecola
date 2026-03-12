const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function run() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'user',
    password: 'userpassword',
    database: 'my_database'
  });

  const knownPassword = 'adminpassword';
  const hash = await bcrypt.hash(knownPassword, 10);

  try {
    await conn.execute(
      "INSERT INTO User (nama, no_ktp, alamat, no_telepon, username, password_hash, email, peran) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ['Admin Test', '1111111111111111', 'Admin Street', '081111111111', 'admin_test', hash, 'admin@test.com', 'ADMIN']
    );
    console.log("Admin account created.");
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      console.log("Admin account already exists.");
      await conn.execute("UPDATE User SET password_hash = ? WHERE email = ?", [hash, 'admin@test.com']);
      console.log("Admin password updated.");
    } else {
      console.error(err);
    }
  }

  await conn.end();
}
run();
