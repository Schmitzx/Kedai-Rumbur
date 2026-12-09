/**
 * Autentikasi tanpa library tambahan (hanya modul bawaan Node 'crypto').
 *  - Password disimpan sebagai hash scrypt ("salt:hash"), bukan teks asli.
 *  - Token login berupa JWT HS256 yang ditandatangani JWT_SECRET.
 */
const crypto = require('crypto');

const TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 jam (1 hari kerja)

// ---------- Password ------------------------------------------------------
function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(plain, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(String(plain), salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return expected.length === candidate.length && crypto.timingSafeEqual(candidate, expected);
}

// ---------- JWT (HS256) ---------------------------------------------------
const b64url = (input) =>
  Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET belum diisi / terlalu pendek (min. 16 karakter). Cek file backend/.env');
  }
  return secret;
}

function signToken(payload, ttl = TOKEN_TTL_SECONDS) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttl }));
  const sig = crypto.createHmac('sha256', getSecret()).update(`${header}.${body}`).digest();
  return `${header}.${body}.${b64url(sig)}`;
}

function verifyToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = b64url(crypto.createHmac('sha256', getSecret()).update(`${header}.${body}`).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64').toString('utf8'));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// ---------- Middleware Express -------------------------------------------
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload) return res.status(401).json({ message: 'Sesi berakhir, silakan login kembali.' });
  req.user = { id: payload.id, name: payload.name, username: payload.username, role: payload.role };
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Anda tidak punya akses ke fitur ini.' });
    }
    next();
  };
}

// ---------- Pembatas percobaan login (anti tebak PIN) -----------------------
const attempts = new Map(); // key -> { count, resetAt }
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 60 * 1000;

function loginLimiter(req, res, next) {
  const key = `${req.ip}|${String(req.body?.username || '').toLowerCase()}`;
  const now = Date.now();
  const entry = attempts.get(key);
  if (entry && entry.resetAt > now && entry.count >= MAX_ATTEMPTS) {
    return res.status(429).json({ message: 'Terlalu banyak percobaan login. Coba lagi 1 menit lagi.' });
  }
  req.loginKey = key;
  next();
}
const registerFailedLogin = (key) => {
  const now = Date.now();
  const e = attempts.get(key);
  if (!e || e.resetAt <= now) attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  else e.count += 1;
};
const clearFailedLogin = (key) => attempts.delete(key);

module.exports = {
  hashPassword, verifyPassword, signToken, verifyToken,
  requireAuth, requireRole, loginLimiter, registerFailedLogin, clearFailedLogin,
};
