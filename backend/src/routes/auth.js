const router = require('express').Router();
const { pool } = require('../db');
const { wrap, HttpError } = require('../http');
const {
  verifyPassword, hashPassword, signToken, requireAuth,
  loginLimiter, registerFailedLogin, clearFailedLogin,
} = require('../auth');

const publicUser = (u) => ({ id: u.id, name: u.name, username: u.username, role: u.role });

// POST /api/auth/login  { username, password }
router.post('/login', loginLimiter, wrap(async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!username || !password) throw new HttpError(400, 'Username dan PIN/password wajib diisi.');

  const [rows] = await pool.query('SELECT * FROM users WHERE username = ? AND active = 1', [username]);
  const user = rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    registerFailedLogin(req.loginKey);
    throw new HttpError(401, 'Username atau PIN/password salah.');
  }
  clearFailedLogin(req.loginKey);
  const u = publicUser(user);
  res.json({ token: signToken(u), user: u });
}));

// GET /api/auth/me
router.get('/me', requireAuth, wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ? AND active = 1', [req.user.id]);
  if (!rows[0]) throw new HttpError(401, 'Akun tidak ditemukan.');
  res.json({ user: publicUser(rows[0]) });
}));

// POST /api/auth/change-password { currentPassword, newPassword }
router.post('/change-password', requireAuth, wrap(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || String(newPassword).length < 4) throw new HttpError(400, 'PIN/password baru minimal 4 karakter.');
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!rows[0] || !verifyPassword(String(currentPassword || ''), rows[0].password_hash)) {
    throw new HttpError(400, 'PIN/password lama salah.');
  }
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(newPassword), req.user.id]);
  res.json({ message: 'PIN/password berhasil diganti.' });
}));

module.exports = router;
