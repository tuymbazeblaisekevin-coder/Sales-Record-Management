const express = require('express');
const router  = express.Router();
const {
  login, register, getMe, getUsers,
  updateUser, deleteUser, adminResetUserPassword,
  setSecurityQuestion, getSecurityQuestion, resetPassword, changePassword,
} = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/auth');

// ── Public ────────────────────────────────────────────────────────────
router.post('/login',    login);
router.post('/register', register);
router.get ('/security-question/:username', getSecurityQuestion);
router.post('/reset-password', resetPassword);

// ── Protected (any logged-in user) ───────────────────────────────────
router.get('/me',              protect, getMe);
router.put('/security-question', protect, setSecurityQuestion);
router.put('/change-password',   protect, changePassword);

// ── Admin only ────────────────────────────────────────────────────────
router.get ('/users',                      protect, adminOnly, getUsers);
router.put ('/users/:id',                  protect, adminOnly, updateUser);
router.delete('/users/:id',               protect, adminOnly, deleteUser);
router.put ('/users/:id/reset-password',  protect, adminOnly, adminResetUserPassword);

module.exports = router;
