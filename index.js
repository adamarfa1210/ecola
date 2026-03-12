const express = require('express');
const mysql = require('mysql2');

const app = express();
const port = 3000;

// Konfigurasi Database (dari environment variabel di docker-compose)
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'rootpassword',
  database: process.env.DB_NAME || 'my_database',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

app.get('/', (req, res) => {
  res.json({
    message: "Halo dari Node.js dalam Docker!",
    status: "Service is Running",
    stack: "Node.js (Express) + MySQL"
  });
});

// Endpoint untuk cek koneksi database
app.get('/db-test', (req, res) => {
  db.query('SELECT 1 + 1 AS result', (err, results) => {
    if (err) {
      return res.status(500).json({ error: "Gagal terhubung ke database!", details: err });
    }
    res.json({ message: "Koneksi ke Database Berhasil!", result: results[0].result });
  });
});

app.listen(port, () => {
  console.log(`Node app listening at http://localhost:${port}`);
});
