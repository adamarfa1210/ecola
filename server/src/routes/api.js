const express = require('express');
const router = express.Router();
const { register, registerPengumpul, login, googleLogin, getMe, getScreeningUsers, deleteUser } = require('../controllers/authController');
const { getLatestPrice, getPriceHistory, addPrice } = require('../controllers/hargaController');
const { getAllLokasi, addLokasi } = require('../controllers/lokasiController');
const { getPengumpulStatus, createPenugasan, getMyPenugasan, absen } = require('../controllers/penugasanController');
const { authMiddleware } = require('../middleware/auth');

// Public routes
router.post('/auth/register', register);
router.post('/auth/register-pengumpul', registerPengumpul);
router.post('/auth/login', login);
router.post('/auth/google', googleLogin);

// Protected routes
router.get('/user/me', authMiddleware, getMe);
router.get('/user/screening', authMiddleware, getScreeningUsers);
router.delete('/user/:userId', authMiddleware, deleteUser);

// Harga routes
router.get('/harga/latest', getLatestPrice); // Public route
router.get('/harga/history', getPriceHistory); // Public route
router.post('/harga', authMiddleware, addPrice); // Protected route (Admin only)

// Lokasi routes
router.get('/lokasi', authMiddleware, getAllLokasi);
router.post('/lokasi', authMiddleware, addLokasi);

// Penugasan routes
router.get('/penugasan/status', authMiddleware, getPengumpulStatus);
router.post('/penugasan', authMiddleware, createPenugasan);
router.get('/penugasan/my', authMiddleware, getMyPenugasan);
router.post('/penugasan/absen', authMiddleware, absen);

module.exports = router;
