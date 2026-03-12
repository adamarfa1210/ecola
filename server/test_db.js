const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function run() {
  const conn = await mysql.createConnection({host:'127.0.0.1', user:'user', password:'userpassword', database:'my_database'});
  const [rows] = await conn.execute("SELECT email, password_hash, peran, is_deleted FROM User WHERE email = 'admin_b@test.com'");
  console.log('User status:', rows[0]);
  if (rows.length > 0) {
    const match = await bcrypt.compare('TestPassword123!', rows[0].password_hash);
    console.log('Does TestPassword123! match?', match);
  }
  process.exit(0);
}
run().catch(console.error);
