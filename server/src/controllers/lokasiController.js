const pool = require('../config/db');

// Get all locations
exports.getAllLokasi = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Lokasi ORDER BY id DESC');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching lokasi:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Add a new location (Admin only)
exports.addLokasi = async (req, res) => {
  try {
    // Basic authorization check (assuming middleware sets req.user)
    if (req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN' && req.user.role !== 'OWNER') {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }

    const { alamat, koordinat } = req.body;

    if (!alamat || !koordinat) {
      return res.status(400).json({ error: 'Alamat dan koordinat harus diisi' });
    }

    const [result] = await pool.execute(
      'INSERT INTO Lokasi (alamat, koordinat) VALUES (?, ?)',
      [alamat, koordinat]
    );

    res.status(201).json({ id: result.insertId, alamat, koordinat });
  } catch (error) {
    console.error('Error adding lokasi:', error);
    res.status(500).json({ error: 'Server error' });
  }
};
