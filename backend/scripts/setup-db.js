/**
 * Membuat database + tabel + data awal secara otomatis.
 *   npm run db:setup
 * PERINGATAN: menghapus & membuat ulang semua tabel (data lama hilang).
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    charset: 'utf8mb4',
  });
  try {
    await conn.query("SET time_zone = '+07:00'"); // jam WIB agar data "hari ini" benar
    for (const file of ['schema.sql', 'seed.sql']) {
      const sql = fs.readFileSync(path.join(__dirname, '..', 'database', file), 'utf8');
      console.log(`> Menjalankan ${file} ...`);
      await conn.query(sql);
    }
    console.log('\nSELESAI. Database "rumbur_pos" siap dipakai.');
    console.log('Login awal -> owner / 9999  dan  kasir / 1234');
  } catch (err) {
    console.error('\nGAGAL:', err.message);
    console.error('Cek: apakah MySQL di Laragon sudah START? Apakah isi backend/.env sudah benar?');
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
})();
