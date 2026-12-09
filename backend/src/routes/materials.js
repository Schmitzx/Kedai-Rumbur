const router = require('express').Router();
const { pool, withTransaction } = require('../db');
const { wrap, HttpError, int, num } = require('../http');
const { requireRole } = require('../auth');

const shape = (m) => ({
  id: m.id, name: m.name, category: m.category, unit: m.unit,
  stock: m.stock, minStock: m.min_stock, costPerUnit: m.cost_per_unit, tag: m.tag || null,
});

function readBody(b) {
  const name = String(b.name || '').trim();
  const category = String(b.category || '').trim();
  const unit = String(b.unit || '').trim();
  if (!name || !category || !unit) throw new HttpError(400, 'Nama, kategori, dan satuan wajib diisi.');
  const stock = num(b.stock, -1), minStock = num(b.minStock, -1), cost = num(b.costPerUnit, -1);
  if (stock < 0 || minStock < 0 || cost < 0) throw new HttpError(400, 'Stok, batas minimum, dan harga modal tidak boleh negatif.');
  return { name, category, unit, stock, minStock, cost };
}

router.get('/', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM materials ORDER BY category, name');
  res.json(rows.map(shape));
}));

router.post('/', requireRole('owner'), wrap(async (req, res) => {
  const m = readBody(req.body);
  const id = await withTransaction(async (conn) => {
    const [r] = await conn.query(
      'INSERT INTO materials (name, category, unit, stock, min_stock, cost_per_unit) VALUES (?,?,?,?,?,?)',
      [m.name, m.category, m.unit, m.stock, m.minStock, m.cost]);
    if (m.stock > 0) {
      await conn.query('INSERT INTO stock_movements (material_id, type, change_qty, balance_after, user_id) VALUES (?,?,?,?,?)',
        [r.insertId, 'adjust', m.stock, m.stock, req.user.id]);
    }
    return r.insertId;
  });
  const [rows] = await pool.query('SELECT * FROM materials WHERE id = ?', [id]);
  res.status(201).json(shape(rows[0]));
}));

router.put('/:id', requireRole('owner'), wrap(async (req, res) => {
  const m = readBody(req.body);
  const id = int(req.params.id);
  await withTransaction(async (conn) => {
    const [old] = await conn.query('SELECT stock FROM materials WHERE id = ? FOR UPDATE', [id]);
    if (!old[0]) throw new HttpError(404, 'Bahan baku tidak ditemukan.');
    await conn.query('UPDATE materials SET name=?, category=?, unit=?, stock=?, min_stock=?, cost_per_unit=? WHERE id=?',
      [m.name, m.category, m.unit, m.stock, m.minStock, m.cost, id]);
    if (Number(old[0].stock) !== m.stock) {
      await conn.query('INSERT INTO stock_movements (material_id, type, change_qty, balance_after, user_id) VALUES (?,?,?,?,?)',
        [id, 'adjust', m.stock - Number(old[0].stock), m.stock, req.user.id]);
    }
  });
  const [rows] = await pool.query('SELECT * FROM materials WHERE id = ?', [id]);
  res.json(shape(rows[0]));
}));

// Restock cepat: tambah stok dari supplier
router.post('/:id/restock', requireRole('owner'), wrap(async (req, res) => {
  const amount = num(req.body.amount, 0);
  if (amount <= 0) throw new HttpError(400, 'Jumlah restock harus lebih dari 0.');
  const id = int(req.params.id);
  await withTransaction(async (conn) => {
    const [old] = await conn.query('SELECT stock FROM materials WHERE id = ? FOR UPDATE', [id]);
    if (!old[0]) throw new HttpError(404, 'Bahan baku tidak ditemukan.');
    const balance = Number(old[0].stock) + amount;
    await conn.query('UPDATE materials SET stock = ? WHERE id = ?', [balance, id]);
    await conn.query('INSERT INTO stock_movements (material_id, type, change_qty, balance_after, user_id) VALUES (?,?,?,?,?)',
      [id, 'restock', amount, balance, req.user.id]);
  });
  const [rows] = await pool.query('SELECT * FROM materials WHERE id = ?', [id]);
  res.json(shape(rows[0]));
}));

// Riwayat pergerakan stok satu bahan (jejak audit)
router.get('/:id/movements', requireRole('owner'), wrap(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT type, change_qty AS changeQty, balance_after AS balanceAfter, created_at AS createdAt FROM stock_movements WHERE material_id = ? ORDER BY id DESC LIMIT 50',
    [int(req.params.id)]);
  res.json(rows);
}));

router.delete('/:id', requireRole('owner'), wrap(async (req, res) => {
  const [r] = await pool.query('DELETE FROM materials WHERE id = ?', [int(req.params.id)]);
  if (!r.affectedRows) throw new HttpError(404, 'Bahan baku tidak ditemukan.');
  res.json({ ok: true });
}));

module.exports = router;
