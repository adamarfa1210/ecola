const pool = require('../config/db');

// Get all Pengumpul from User table and their assignment status for a specific date
exports.getPengumpulStatus = async (req, res) => {
  try {
    const { tanggal } = req.query;
    if (!tanggal) {
      return res.status(400).json({ error: 'Tanggal diperlukan' });
    }

    // Query 1: Get all pengumpul
    const [pengumpul] = await pool.query(
      'SELECT user_id, nama FROM User WHERE peran = ?',
      ['PENGUMPUL']
    );

    // Query 2: Get assignments for the date
    const [penugasan] = await pool.query(
      'SELECT pengumpul_id, shift FROM Penugasan WHERE tanggal = ?',
      [tanggal]
    );

    const assignedSet = new Set(penugasan.map(p => p.pengumpul_id));

    const result = pengumpul.map(p => ({
      ...p,
      status: assignedSet.has(p.user_id) ? 'Tidak Kosong' : 'Kosong',
      assigned_shift: penugasan.find(pen => pen.pengumpul_id === p.user_id)?.shift || null
    }));

    res.json(result);
  } catch (error) {
    console.error('Error fetching pengumpul status:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Admin creating a new assignment
exports.createPenugasan = async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN' && req.user.role !== 'OWNER') {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }

    const { id_lokasi, pengumpul_id, tanggal, shift } = req.body;

    if (!id_lokasi || !pengumpul_id || !tanggal || !shift) {
      return res.status(400).json({ error: 'Semua field harus diisi' });
    }

    // Check if the pengumpul is already assigned on that date
    const [existing] = await pool.query(
      'SELECT id FROM Penugasan WHERE pengumpul_id = ? AND tanggal = ?',
      [pengumpul_id, tanggal]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'Pengumpul sudah ditugaskan pada tanggal ini.' });
    }

    await pool.execute(
      'INSERT INTO Penugasan (id_lokasi, pengumpul_id, tanggal, shift) VALUES (?, ?, ?, ?)',
      [id_lokasi, pengumpul_id, tanggal, shift]
    );

    res.status(201).json({ message: 'Penugasan berhasil dibuat' });
  } catch (error) {
    console.error('Error creating penugasan:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Pengumpul checking their assignment for today
exports.getMyPenugasan = async (req, res) => {
  try {
    const user_id = req.user.id; // From authMiddleware

    // Get today's assignment
    const today = new Date().toISOString().split('T')[0];

    const [rows] = await pool.query(
      `SELECT p.*, l.alamat, l.koordinat 
       FROM Penugasan p 
       JOIN Lokasi l ON p.id_lokasi = l.id 
       WHERE p.pengumpul_id = ? AND p.tanggal = ?`,
      [user_id, today]
    );

    if (rows.length === 0) {
      return res.json({ assigned: false });
    }

    res.json({
      assigned: true,
      data: rows[0]
    });
  } catch (error) {
    console.error('Error fetching my penugasan:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Pengumpul performing attendance
exports.absen = async (req, res) => {
  try {
    const user_id = req.user.id;
    const { penugasan_id } = req.body;

    if (!penugasan_id) {
        return res.status(400).json({ error: 'Penugasan ID diperlukan' });
    }

    // Verify ownership
    const [penugasanRows] = await pool.query(
      'SELECT * FROM Penugasan WHERE id = ? AND pengumpul_id = ?',
      [penugasan_id, user_id]
    );

    if (penugasanRows.length === 0) {
      return res.status(404).json({ error: 'Penugasan tidak ditemukan.' });
    }

    const penugasan = penugasanRows[0];
    
    if (penugasan.status_kehadiran !== 'Belum Absen') {
        return res.status(400).json({ error: 'Anda sudah melakukan absen sebelumnya.' });
    }

    const now = new Date();
    // Parse the date of assignment to local date
    const dtTugas = new Date(penugasan.tanggal);
    // Be careful with timezones. Assuming local server time matches local business time.

    let shiftStartHour = 0;
    
    if (penugasan.shift === '1') {
        shiftStartHour = 9;
    } else if (penugasan.shift === '2') {
        shiftStartHour = 14;
    }

    // Create Date objects for logic checking
    const targetDate = new Date(dtTugas.getFullYear(), dtTugas.getMonth(), dtTugas.getDate());
    
    // Check if the assignment is for today
    if (now.getDate() !== targetDate.getDate() || now.getMonth() !== targetDate.getMonth() || now.getFullYear() !== targetDate.getFullYear()) {
         return res.status(400).json({ error: 'Bukan hari penugasan Anda.' });
    }

    const currentHour = now.getHours();
    
    let status = 'Belum Absen';

    if (penugasan.shift === '1') {
        if (currentHour < 8) {
            return res.status(400).json({ error: 'Belum masuk waktu absen. (mulai jam 08:00)' });
        } else if (currentHour >= 8 && currentHour < 9) { // 08:00:00 - 08:59:59
            status = 'Hadir';
        } else if (currentHour >= 9 && currentHour < 13) { // 09:00:00 - 12:59:59
            status = 'Telat';
        } else {
             return res.status(400).json({ error: 'Waktu absen shift 1 telah berakhir.' });
             // Theoretically should be updated to 'Tidak Hadir' by a cron job or checked on map,
             // but if they click now, they are rejected.
        }
    } else if (penugasan.shift === '2') {
        if (currentHour < 13) {
            return res.status(400).json({ error: 'Belum masuk waktu absen. (mulai jam 13:00)' });
        } else if (currentHour >= 13 && currentHour < 14) { // 13:00:00 - 13:59:59
            status = 'Hadir';
        } else if (currentHour >= 14 && currentHour < 17) { // 14:00:00 - 16:59:59
            status = 'Telat';
        } else {
             return res.status(400).json({ error: 'Waktu absen shift 2 telah berakhir.' });
        }
    }

    await pool.execute(
      'UPDATE Penugasan SET status_kehadiran = ?, waktu_absen = ? WHERE id = ?',
      [status, now, penugasan_id]
    );

    res.json({ message: 'Absen berhasil', status });

  } catch (error) {
    console.error('Error processing absen:', error);
    res.status(500).json({ error: 'Server error' });
  }
};
