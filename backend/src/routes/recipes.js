const router = require('express').Router();
const { pool, withTransaction } = require('../db');
const { wrap, HttpError, int, num } = require('../http');
const { requireRole } = require('../auth');

// Semua resep sekaligus: { "1": [{materialId, quantity}], "2": [...] }
router.get('/', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT product_id, material_id, quantity FROM recipes ORDER BY id');
  const out = {};
  rows.forEach((r) => { (out[r.product_id] ||= []).push({ materialId: r.material_id, quantity: r.quantity }); });
  res.json(out);
}));

// Ganti seluruh resep satu produk
router.put('/:productId', requireRole('owner'), wrap(async (req, res) => {
  const productId = int(req.params.productId);
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const seen = new Set();
  const clean = items.map((i) => ({ materialId: int(i.materialId), quantity: num(i.quantity, -1) }));
  for (const i of clean) {
    if (!i.materialId || i.quantity <= 0) throw new HttpError(400, 'Setiap bahan harus punya takaran lebih dari 0.');
    if (seen.has(i.materialId)) throw new HttpError(400, 'Ada bahan yang dobel di resep.');
    seen.add(i.materialId);
  }
  await withTransaction(async (conn) => {
    const [p] = await conn.query('SELECT id FROM products WHERE id = ?', [productId]);
    if (!p[0]) throw new HttpError(404, 'Menu tidak ditemukan.');
    await conn.query('DELETE FROM recipes WHERE product_id = ?', [productId]);
    for (const i of clean) {
      await conn.query('INSERT INTO recipes (product_id, material_id, quantity) VALUES (?,?,?)', [productId, i.materialId, i.quantity]);
    }
  });
  res.json({ ok: true, items: clean });
}));

module.exports = router;
