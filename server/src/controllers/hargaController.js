const pool = require('../config/db');

// GET /api/harga/latest
async function getLatestPrice(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT harga, diperbarui FROM `Harga Terbaru` ORDER BY diperbarui DESC LIMIT 1'
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Belum ada data harga.' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('getLatestPrice error:', error);
    res.status(500).json({ error: 'Gagal mengambil harga terbaru.' });
  }
}

// GET /api/harga/history
async function getPriceHistory(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT harga, diperbarui FROM `Harga Terbaru` ORDER BY diperbarui ASC'
    );
    res.json(rows);
  } catch (error) {
    console.error('getPriceHistory error:', error);
    res.status(500).json({ error: 'Gagal mengambil riwayat harga.' });
  }
}

// POST /api/harga
async function addPrice(req, res) {
  try {
    // Hanya Admin yang boleh mengubah harga
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Akses ditolak. Harga hanya dapat diubah oleh Admin.' });
    }

    const { harga } = req.body;
    if (!harga || isNaN(harga) || Number(harga) <= 0) {
      return res.status(400).json({ error: 'Harga tidak valid.' });
    }

    await pool.query('INSERT INTO `Harga Terbaru` (harga) VALUES (?)', [harga]);

    const [newHarga] = await pool.query(
      'SELECT harga, diperbarui FROM `Harga Terbaru` ORDER BY diperbarui DESC LIMIT 1'
    );

    res.status(201).json({ message: 'Harga berhasil diperbarui.', data: newHarga[0] });
  } catch (error) {
    console.error('addPrice error:', error);
    res.status(500).json({ error: 'Gagal memperbarui harga.' });
  }
}

module.exports = { getLatestPrice, getPriceHistory, addPrice };
