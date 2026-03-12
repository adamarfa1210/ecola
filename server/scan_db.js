const pool = require('./src/config/db');

async function run() {
  const [tables] = await pool.query('SHOW TABLES');
  console.log("=== TABLES ===");
  console.log(tables.map(t => Object.values(t)[0]));
  
  for (let t of tables) {
     const tableName = Object.values(t)[0];
     const [columns] = await pool.query(`DESCRIBE \`${tableName}\``);
     console.log(`\n--- Table: ${tableName} ---`);
     console.log(columns.map(c => `${c.Field} (${c.Type})`).join(', '));
  }
  process.exit(0);
}
run();
