const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function run() {
  const conn = await mysql.createConnection({
    host: '127.0.0.1', 
    user: 'user', 
    password: 'userpassword', 
    database: 'my_database'
  });
  
  const knownPassword = 'TestPassword123!';
  const newHash = await bcrypt.hash(knownPassword, 10);
  
  await conn.execute("UPDATE User SET password_hash = ? WHERE email = 'admin@test.com'", [newHash]);
  console.log('Password hash intentionally reset to match: ' + knownPassword);
  
  await conn.end();
  process.exit(0);
}
run().catch(console.error);
