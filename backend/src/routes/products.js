const router = require('express').Router();
const { pool } = require('../db');
const { wrap, HttpError, int } = require('../http');
const { requireRole } = require('../auth');

const shape = (p) => ({
  id: p.id, name: p.name, category: p.category, price: p.price,
  available: !!p.available, image: p.image || '', description: p.description || '',
});

function readBody(b) {
  const name = String(b.name || '').trim();
  const category = String(b.category || '').trim();
  const price = int(b.price, -1);
  if (!name) throw new HttpError(400, 'Nama menu wajib diisi.');
  if (!category) throw new HttpError(400, 'Kategori wajib diisi.');
  if (price < 0) throw new HttpError(400, 'Harga tidak valid.');
  const image = String(b.image || '');
  if (image.length > 4 * 1024 * 1024) throw new HttpError(400, 'Foto terlalu besar.');
  return { name, category, price, available: b.available === false ? 0 : 1, image: image || null, description: String(b.description || '').slice(0, 255) };
}

router.get('/', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM products ORDER BY category, name');
  res.json(rows.map(shape));
}));

router.post('/', requireRole('owner'), wrap(async (req, res) => {
  const p = readBody(req.body);
  const [r] = await pool.query(
    'INSERT INTO products (name, category, price, available, image, description) VALUES (?,?,?,?,?,?)',
    [p.name, p.category, p.price, p.available, p.image, p.description]);
  const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [r.insertId]);
  res.status(201).json(shape(rows[0]));
}));

router.put('/:id', requireRole('owner'), wrap(async (req, res) => {
  const p = readBody(req.body);
  const [r] = await pool.query(
    'UPDATE products SET name=?, category=?, price=?, available=?, image=?, description=? WHERE id=?',
    [p.name, p.category, p.price, p.available, p.image, p.description, int(req.params.id)]);
  if (!r.affectedRows) throw new HttpError(404, 'Menu tidak ditemukan.');
  const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [int(req.params.id)]);
  res.json(shape(rows[0]));
}));

// Ubah status Tersedia/Habis saja
router.patch('/:id/availability', requireRole('owner'), wrap(async (req, res) => {
  const [r] = await pool.query('UPDATE products SET available=? WHERE id=?', [req.body.available ? 1 : 0, int(req.params.id)]);
  if (!r.affectedRows) throw new HttpError(404, 'Menu tidak ditemukan.');
  res.json({ ok: true });
}));

router.delete('/:id', requireRole('owner'), wrap(async (req, res) => {
  const [r] = await pool.query('DELETE FROM products WHERE id = ?', [int(req.params.id)]);
  if (!r.affectedRows) throw new HttpError(404, 'Menu tidak ditemukan.');
  res.json({ ok: true });
}));

module.exports = router;
