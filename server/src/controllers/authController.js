const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const pool = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const SALT_ROUNDS = 10;
// Catatan: user_id di-generate otomatis oleh MySQL TRIGGER before_insert_user

// POST /api/auth/register
async function register(req, res) {
  try {
    const {
      name,         // → nama
      ktp_number,   // → no_ktp
      phone_number, // → no_telepon
      address,      // → alamat
      latitude,
      longitude,
      email,
      password,
      confirm_password,
    } = req.body;

    // --- Validasi Input ---
    if (!name || !ktp_number || !phone_number || !address || latitude === undefined || longitude === undefined || !email || !password || !confirm_password) {
      return res.status(400).json({ error: 'Semua field harus diisi.' });
    }

    if (!/^\d+$/.test(ktp_number)) {
      return res.status(400).json({ error: 'Nomor KTP hanya boleh berisi angka.' });
    }

    if (password !== confirm_password) {
      return res.status(400).json({ error: 'Password dan konfirmasi password tidak cocok.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password minimal 8 karakter.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Format email tidak valid.' });
    }

    // Cek apakah email sudah terdaftar
    const [existingUser] = await pool.query('SELECT id FROM `User` WHERE email = ?', [email]);
    if (existingUser.length > 0) {
      return res.status(409).json({ error: 'Email sudah terdaftar.' });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    // Koordinat: simpan sebagai "lat,lng"
    const koordinat = `${latitude},${longitude}`;

    // Gunakan email sebagai username (unique)
    const username = email;

    // Role default: USER
    const peran = 'USER';

    // Insert ke User table — user_id di-generate otomatis oleh DB trigger
    const [result] = await pool.query(
      `INSERT INTO \`User\` (nama, no_ktp, alamat, no_telepon, koordinat, username, password_hash, email, peran, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '')`,
      [name, ktp_number, address, phone_number, koordinat, username, password_hash, email, peran]
    );

    // Ambil user_id yang sudah di-generate oleh trigger menggunakan email (karena email unik)
    const [[inserted]] = await pool.query(
      'SELECT user_id FROM `User` WHERE email = ?', [email]
    );

    res.status(201).json({
      message: 'Registrasi berhasil!',
      user: { user_id: inserted.user_id, name, email, role: peran },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

// POST /api/auth/register-pengumpul
async function registerPengumpul(req, res) {
  try {
    const {
      name,
      ktp_number,
      phone_number,
      address,
      email,
      password,
      confirm_password,
      role = 'PENGUMPUL', // Default to PENGUMPUL for backward compatibility
    } = req.body;

    // --- Validasi Input ---
    if (!name || !ktp_number || !phone_number || !address || !email || !password || !confirm_password || !role) {
      return res.status(400).json({ error: 'Semua field harus diisi.' });
    }

    const allowedRoles = ['PENGUMPUL', 'ADMIN', 'SUPER_ADMIN'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ error: 'Role tidak valid.' });
    }

    if (!/^\d+$/.test(ktp_number)) {
      return res.status(400).json({ error: 'Nomor KTP hanya boleh berisi angka.' });
    }

    if (password !== confirm_password) {
      return res.status(400).json({ error: 'Password dan konfirmasi password tidak cocok.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password minimal 8 karakter.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Format email tidak valid.' });
    }

    // Cek apakah email sudah terdaftar
    const [existingUser] = await pool.query('SELECT id FROM `User` WHERE email = ?', [email]);
    if (existingUser.length > 0) {
      return res.status(409).json({ error: 'Email sudah terdaftar.' });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    // Koordinat: diset null
    const koordinat = null;

    // Gunakan email sebagai username (unique)
    const username = email;

    // Gunakan role yang dipilih
    const peran = role;

    // Insert ke User table — user_id di-generate otomatis oleh DB trigger
    const [result] = await pool.query(
      `INSERT INTO \`User\` (nama, no_ktp, alamat, no_telepon, koordinat, username, password_hash, email, peran, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '')`,
      [name, ktp_number, address, phone_number, koordinat, username, password_hash, email, peran]
    );

    // Ambil user_id yang sudah di-generate oleh trigger menggunakan email (karena email unik)
    const [[inserted]] = await pool.query(
      'SELECT user_id FROM `User` WHERE email = ?', [email]
    );

    res.status(201).json({
      message: `Registrasi ${peran} berhasil!`,
      user: { user_id: inserted.user_id, name, email, role: peran },
    });
  } catch (error) {
    console.error('Register Pengumpul error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ error: 'Email, password, dan role harus diisi.' });
    }

    // Cari user berdasarkan email di tabel User
    const [rows] = await pool.query('SELECT * FROM `User` WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    const user = rows[0];

    // Check for pending deletion
    if (user.is_deleted === 1) {
      // Proactively delete DB entry
      await pool.query('CALL delete_user_and_resequence(?)', [user.user_id]);
      return res.status(401).json({ error: 'Akun tidak ditemukan.' });
    }

    // Verifikasi role (peran) yang dipilih
    if (user.peran !== role) {
      return res.status(401).json({ error: 'Role yang dipilih tidak sesuai dengan akun Anda.' });
    }

    // Verifikasi password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    // Generate JWT token (gunakan user_id sebagai identifier utama)
    const token = jwt.sign(
      { id: user.user_id, email: user.email, role: user.peran, name: user.nama },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      message: 'Login berhasil!',
      token,
      user: {
        id: user.user_id,
        name: user.nama,
        email: user.email,
        role: user.peran,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

// GET /api/user/me
async function getMe(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT user_id, nama, no_ktp, no_telepon, alamat, koordinat, email, peran FROM `User` WHERE user_id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan.' });
    }

    const u = rows[0];

    // Parse koordinat kembali ke latitude & longitude
    let latitude = null, longitude = null;
    if (u.koordinat) {
      const parts = u.koordinat.split(',');
      latitude = parseFloat(parts[0]);
      longitude = parseFloat(parts[1]);
    }

    res.json({
      user: {
        id: u.user_id,
        name: u.nama,
        ktp_number: u.no_ktp,
        phone_number: u.no_telepon,
        address: u.alamat,
        latitude,
        longitude,
        email: u.email,
        role: u.peran,
      },
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
}

// POST /api/auth/google
async function googleLogin(req, res) {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token Google diperlukan.' });
    }

    // Verifikasi token dari Google
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, name, picture } = payload;

    // Cari user berdasarkan email
    const [rows] = await pool.query('SELECT * FROM `User` WHERE email = ?', [email]);

    if (rows.length > 0) {
      // User sudah terdaftar: Login
      const user = rows[0];

      const jwtToken = jwt.sign(
        { id: user.user_id, email: user.email, role: user.peran, name: user.nama },
        JWT_SECRET,
        { expiresIn: '1d' }
      );

      return res.json({
        message: 'Login Google berhasil!',
        isNewUser: false,
        token: jwtToken,
        user: {
          id: user.user_id,
          name: user.nama,
          email: user.email,
          role: user.peran,
        },
      });
    } else {
      // User belum terdaftar: Kirim data Google ke frontend untuk registrasi
      return res.json({
        message: 'Email belum terdaftar. Silakan lengkapi profil.',
        isNewUser: true,
        googleData: {
          email,
          name,
          picture,
        },
      });
    }
  } catch (error) {
    console.error('Google Login Error:', error);
    res.status(401).json({ error: 'Verifikasi Google gagal.' });
  }
}

// GET /api/user/screening
async function getScreeningUsers(req, res) {
  try {
    // Hanya Super Admin yang bisa mengakses
    if (req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Akses ditolak. Anda bukan Super Admin.' });
    }

    const { search } = req.query;
    
    let query = `
      SELECT id, user_id, nama, email, peran 
      FROM \`User\` 
      WHERE peran IN ('PENGUMPUL', 'ADMIN', 'SUPER_ADMIN') AND is_deleted = 0
    `;
    const params = [];

    // Jika ada parameter pencarian (bisa nama atau user_id)
    if (search && search.trim() !== '') {
      query += ` AND (nama LIKE ? OR user_id LIKE ?)`;
      const searchTerm = `%${search.trim()}%`;
      params.push(searchTerm, searchTerm);
    }

    // Urutkan berdasarkan ID terbaru
    query += ` ORDER BY id DESC`;

    const [rows] = await pool.query(query, params);

    res.json({ users: rows });
  } catch (error) {
    console.error('getScreeningUsers error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan pada server saat mengambil data screening.' });
  }
}

// DELETE /api/user/:userId
async function deleteUser(req, res) {
  try {
    // Hanya Super Admin yang bisa menghapus user
    if (req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Akses ditolak. Hanya Super Admin yang dapat menghapus akun.' });
    }

    const { userId } = req.params;

    // Check if user exists before deleting
    const [rows] = await pool.query('SELECT id, peran, is_deleted FROM `User` WHERE user_id = ?', [userId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan.' });
    }

    const targetUser = rows[0];

    if (targetUser.peran === 'SUPER_ADMIN') {
      // Soft delete for Super Admins
      if (targetUser.is_deleted) {
         return res.status(400).json({ error: 'Akun Super Admin ini sudah dalam proses penghapusan.' });
      }
      await pool.query('UPDATE `User` SET is_deleted = 1 WHERE user_id = ?', [userId]);
      return res.json({ message: 'User (Super Admin) telah dijadwalkan untuk dihapus secara aman.' });
    } else {
      // Call custom Stored Procedure to safely delete and resequence Auto Increment ID
      await pool.query('CALL delete_user_and_resequence(?)', [userId]);
      return res.json({ message: 'User berhasil dihapus dan urutan ID telah disesuaikan.' });
    }
  } catch (error) {
    console.error('DeleteUser error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan pada server saat menghapus.' });
  }
}

module.exports = { register, registerPengumpul, login, googleLogin, getMe, getScreeningUsers, deleteUser };
