const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'ecola-secret-key-change-in-production';

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Akses ditolak. Token tidak ditemukan.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if user is pending deletion
    const [statusRows] = await pool.query('SELECT is_deleted FROM `User` WHERE user_id = ?', [decoded.id]);
    if (statusRows.length > 0 && statusRows[0].is_deleted === 1) {
      // User has been soft deleted, perform real delete now and kick them out
      await pool.query('CALL delete_user_and_resequence(?)', [decoded.id]);
      return res.status(401).json({ error: 'Akses ditolak. Akun Anda telah dihapus.' });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token tidak valid atau sudah kadaluarsa.' });
  }
}

module.exports = { authMiddleware, JWT_SECRET };
