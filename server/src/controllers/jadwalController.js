const pool = require('../config/db');

// --- ADMIN ROUTES ---

// Get all locations and their shifts
exports.getAllLokasi = async (req, res) => {
  try {
    const [lokasiRows] = await pool.query('SELECT * FROM Lokasi_Pengumpul ORDER BY id DESC');
    const [shiftRows] = await pool.query(`
      SELECT js.id, js.id_lokasi, js.shift, js.id_pengumpul, u.nama 
      FROM Jadwal_Shift js 
      LEFT JOIN User u ON js.id_pengumpul = u.user_id
    `);

    // Group shifts by lokasi
    const locations = lokasiRows.map(lok => {
      const shifts = shiftRows.filter(s => s.id_lokasi === lok.id_lokasi);
      return {
        ...lok,
        shifts: {
          'Shift 1': shifts.find(s => s.shift === 'Shift 1') || null,
          'Shift 2': shifts.find(s => s.shift === 'Shift 2') || null
        }
      };
    });

    res.json(locations);
  } catch (error) {
    console.error('Error fetching lokasi:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Add new location
exports.addLokasi = async (req, res) => {
  try {
    const { nama_lokasi, koordinat } = req.body;
    if (!nama_lokasi || !koordinat) {
      return res.status(400).json({ error: 'Nama lokasi dan koordinat harus diisi' });
    }

    // Insert location. The backend script didn't generate ID, so we do it here.
    const [maxIdResult] = await pool.query('SELECT COALESCE(MAX(id), 0) as max_id FROM Lokasi_Pengumpul');
    const nextId = maxIdResult[0].max_id + 1;
    const id_lokasi = 'LOK' + String(nextId).padStart(3, '0');

    await pool.execute(
      'INSERT INTO Lokasi_Pengumpul (id_lokasi, nama_lokasi, koordinat) VALUES (?, ?, ?)',
      [id_lokasi, nama_lokasi, koordinat]
    );

    res.status(201).json({ message: 'Lokasi berhasil ditambahkan', id_lokasi, nama_lokasi });
  } catch (error) {
    console.error('Error adding lokasi:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get available PENGUMPUL (not assigned to any shift)
exports.getAvailablePengumpul = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.user_id, u.nama 
      FROM User u 
      WHERE u.peran = 'PENGUMPUL' AND u.user_id NOT IN (
        SELECT id_pengumpul FROM Jadwal_Shift WHERE id_pengumpul IS NOT NULL
      )
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching available pengumpul:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Assign Pengumpul to a shift
exports.assignShift = async (req, res) => {
  try {
    const { id_lokasi, id_pengumpul, shift } = req.body;
    if (!id_lokasi || !id_pengumpul || !shift) {
      return res.status(400).json({ error: 'Lokasi, Pengumpul, dan Shift harus diisi' });
    }

    // Check if shift already assigned
    const [existing] = await pool.query(
      'SELECT id FROM Jadwal_Shift WHERE id_lokasi = ? AND shift = ?',
      [id_lokasi, shift]
    );

    if (existing.length > 0) {
      // Update existing
      await pool.execute(
        'UPDATE Jadwal_Shift SET id_pengumpul = ? WHERE id_lokasi = ? AND shift = ?',
        [id_pengumpul, id_lokasi, shift]
      );
    } else {
      // Insert new
      await pool.execute(
        'INSERT INTO Jadwal_Shift (id_lokasi, id_pengumpul, shift) VALUES (?, ?, ?)',
        [id_lokasi, id_pengumpul, shift]
      );
    }
    res.json({ message: 'Berhasil menugaskan pengumpul' });
  } catch (error) {
    console.error('Error assigning shift:', error);
    res.status(500).json({ error: 'Server error' });
  }
};


// --- PENGUMPUL ROUTES ---

// Get my shift info for today
exports.getMyShift = async (req, res) => {
  try {
    const username = req.user.username; // Need to get user_id from username or modify authMiddleware. Wait, auth is using req.user from JWT which contains id, email, role. Let's query user_id.
    const [userRows] = await pool.query('SELECT user_id FROM User WHERE id = ?', [req.user.id]);
    if (userRows.length === 0) return res.status(404).json({ error: 'User not found' });
    const user_id = userRows[0].user_id;

    const [shiftRows] = await pool.query(`
      SELECT js.id as id_jadwal, js.shift, l.nama_lokasi, l.koordinat 
      FROM Jadwal_Shift js
      JOIN Lokasi_Pengumpul l ON js.id_lokasi = l.id_lokasi
      WHERE js.id_pengumpul = ?
    `, [user_id]);

    if (shiftRows.length === 0) {
      return res.json({ assigned: false });
    }

    const shiftData = shiftRows[0];
    const today = new Date().toISOString().split('T')[0];

    // Check today's attendance
    const [absenRows] = await pool.query(
      'SELECT status, waktu_absen FROM Absensi_Pengumpul WHERE id_jadwal = ? AND tanggal = ?',
      [shiftData.id_jadwal, today]
    );

    return res.json({
      assigned: true,
      data: {
        ...shiftData,
        absensi_today: absenRows.length > 0 ? absenRows[0] : null
      }
    });
  } catch (error) {
    console.error('Error fetching my shift:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Collector clock-in
exports.absen = async (req, res) => {
  try {
    const { id_jadwal } = req.body;
    if (!id_jadwal) return res.status(400).json({ error: 'id_jadwal diperlukan' });

    const [shiftRows] = await pool.query('SELECT shift FROM Jadwal_Shift WHERE id = ?', [id_jadwal]);
    if (shiftRows.length === 0) return res.status(404).json({ error: 'Jadwal tidak valid' });
    const shift = shiftRows[0].shift;

    const now = new Date();
    // Convert to UTC+7 (Jakarta Time) for safe local hour checking, assuming server timezone might be UTC
    const localHour = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Jakarta"})).getHours();
    const today = now.toISOString().split('T')[0];

    let status = 'Hadir';

    if (shift === 'Shift 1') {
      if (localHour < 8) return res.status(400).json({ error: 'Belum masuk waktu absen (Mulai 08:00)' });
      if (localHour >= 9) status = 'Telat';
      if (localHour >= 13) return res.status(400).json({ error: 'Waktu absen Shift 1 telah berakhir' });
    } else if (shift === 'Shift 2') {
      if (localHour < 13) return res.status(400).json({ error: 'Belum masuk waktu absen (Mulai 13:00)' });
      if (localHour >= 14) status = 'Telat';
      if (localHour >= 16) return res.status(400).json({ error: 'Waktu absen Shift 2 telah berakhir' });
    }

    // Upsert attendance
    // Use INSERT ... ON DUPLICATE KEY UPDATE just in case
    await pool.execute(
      `INSERT INTO Absensi_Pengumpul (id_jadwal, tanggal, waktu_absen, status) 
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE waktu_absen = ?, status = ?`,
      [id_jadwal, today, now.toTimeString().split(' ')[0], status, now.toTimeString().split(' ')[0], status]
    );

    res.json({ message: 'Absen berhasil', status });
  } catch (error) {
    console.error('Error absen:', error);
    res.status(500).json({ error: 'Server error' });
  }
};
