/**
 * Koneksi MySQL (pool). Semua query memakai parameter "?" -> aman dari SQL Injection.
 */
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'rumbur_pos',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  decimalNumbers: true, // DECIMAL dikembalikan sebagai angka, bukan string
  dateStrings: true,    // tanggal dikembalikan sebagai teks "YYYY-MM-DD HH:mm:ss" (WIB)
});

// Semua koneksi memakai zona waktu WIB agar "hari ini" sesuai jam toko.
pool.pool.on('connection', (conn) => conn.query("SET time_zone = '+07:00'"));

/** Jalankan beberapa query dalam 1 transaksi database (semua berhasil atau semua batal). */
async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, withTransaction };
