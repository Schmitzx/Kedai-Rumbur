/**
 * KEDAI RUMBUR — server Express.
 *  - /api/*   : REST API (login, menu, stok, BOM, transaksi, shift, laporan)
 *  - selain itu: menyajikan hasil build Vue (frontend/dist) sehingga 1 server = 1 website.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { pool } = require('./db');
const { requireAuth } = require('./auth');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('\n[ERROR] JWT_SECRET di backend/.env belum diisi (min. 16 karakter).\n');
  process.exit(1);
}

const app = express();
const isProd = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.set('trust proxy', 1); // aman bila di belakang Nginx / reverse proxy
app.use(cors({ origin: (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean) }));
app.use(express.json({ limit: '6mb' })); // foto menu (data-URL) bisa beberapa ratus KB
app.use((req, res, next) => { // header keamanan dasar
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// ---- API ------------------------------------------------------------------
app.get('/api/health', async (req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'terhubung' }); }
  catch (e) { res.status(500).json({ status: 'error', database: 'GAGAL terhubung', detail: e.code }); }
});
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', requireAuth, require('./routes/products'));
app.use('/api/materials', requireAuth, require('./routes/materials'));
app.use('/api/recipes', requireAuth, require('./routes/recipes'));
app.use('/api/transactions', requireAuth, require('./routes/transactions'));
app.use('/api/shifts', requireAuth, require('./routes/shifts'));
app.use('/api', requireAuth, require('./routes/reports')); // /dashboard & /reports (khusus owner)
app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }));

// ---- Frontend (hasil build Vue) --------------------------------------------
const dist = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: isProd ? '7d' : 0, index: false }));
  app.get('*', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(dist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => res.send(
    '<h2>Rumbur API berjalan ✔</h2><p>Frontend belum di-build. Jalankan <code>npm run build</code> di folder <b>frontend</b>, ' +
    'atau buka <a href="http://localhost:5173">http://localhost:5173</a> bila <code>npm run dev</code> aktif.</p>'));
}

// ---- Penanganan error -----------------------------------------------------
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Data terlalu besar (maks. 6 MB).' });
  if (err.status) return res.status(err.status).json({ message: err.message });
  console.error('[ERROR]', err);
  res.status(500).json({ message: isProd ? 'Terjadi kesalahan pada server.' : `Kesalahan server: ${err.message}` });
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log('\n☕ ===================================================');
  console.log('   KEDAI RUMBUR — POS & Inventory (BOM)');
  console.log(`   Server berjalan di http://localhost:${PORT}`);
  console.log('======================================================\n');
  pool.query('SELECT 1').then(() => console.log('✔ MySQL terhubung'))
    .catch((e) => console.error(`✘ MySQL GAGAL terhubung (${e.code}). Pastikan MySQL Laragon START & jalankan "npm run db:setup".`));
});

module.exports = app;
