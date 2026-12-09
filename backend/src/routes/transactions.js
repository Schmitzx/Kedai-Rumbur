const router = require('express').Router();
const { pool, withTransaction } = require('../db');
const { wrap, HttpError, int } = require('../http');
const { requireRole } = require('../auth');
const bom = require('../bom');
const { shapeTransaction, loadItems, fetchTransactions } = require('../trxShape');

const METHODS = ['Tunai', 'QRIS', 'Transfer Bank', 'E-Wallet'];

/**
 * POST /api/transactions  -> proses pembayaran
 * Server menghitung ULANG harga dari database (klien tidak bisa memalsukan harga),
 * memotong stok bahan baku (BOM) dan mencatat semuanya dalam 1 transaksi database.
 */
router.post('/', wrap(async (req, res) => {
  const b = req.body || {};
  const rawItems = Array.isArray(b.items) ? b.items : [];
  if (!rawItems.length) throw new HttpError(400, 'Keranjang masih kosong.');
  if (!METHODS.includes(b.paymentMethod)) throw new HttpError(400, 'Metode pembayaran tidak valid.');

  const result = await withTransaction(async (conn) => {
    // 1. Shift harus terbuka
    const [shifts] = await conn.query('SELECT id FROM shifts WHERE is_open = 1 ORDER BY id DESC LIMIT 1');
    if (!shifts[0]) throw new HttpError(409, 'Shift kasir belum dibuka. Klik badge shift di pojok kanan atas untuk membuka shift.');
    const shiftId = shifts[0].id;

    // 2. Ambil produk & hitung harga di server
    const ids = [...new Set(rawItems.map((i) => int(i.productId)))];
    const [products] = await conn.query('SELECT * FROM products WHERE id IN (?)', [ids]);
    const pmap = new Map(products.map((p) => [p.id, p]));

    const items = rawItems.map((raw) => {
      const p = pmap.get(int(raw.productId));
      if (!p) throw new HttpError(400, 'Ada menu yang tidak ditemukan.');
      if (!p.available) throw new HttpError(400, `Menu "${p.name}" sedang habis.`);
      const quantity = int(raw.quantity);
      if (quantity < 1 || quantity > 99) throw new HttpError(400, 'Jumlah item tidak valid.');
      const modifiers = bom.normalizeModifiers(p.category, raw.modifiers);
      const unitPrice = p.price + bom.modifierExtraCost(modifiers);
      return { productId: p.id, name: p.name, quantity, modifiers, unitPrice, subtotal: unitPrice * quantity };
    });

    const { subtotal, tax, total } = bom.calcTotals(items.reduce((s, i) => s + i.subtotal, 0));
    const cashReceived = b.paymentMethod === 'Tunai' ? int(b.cashReceived) : total;
    if (b.paymentMethod === 'Tunai' && cashReceived < total) throw new HttpError(400, 'Uang tunai yang diterima kurang dari total tagihan.');
    const change = b.paymentMethod === 'Tunai' ? cashReceived - total : 0;

    // 3. Kunci semua baris bahan baku, hitung & potong stok (BOM)
    const [materials] = await conn.query('SELECT * FROM materials FOR UPDATE');
    const [recipeRows] = await conn.query('SELECT product_id, material_id, quantity FROM recipes WHERE product_id IN (?)', [ids]);
    const deductions = bom.computeDeductions(items, recipeRows, materials);

    // 4. Nomor pesanan harian
    const [[{ cnt }]] = await conn.query('SELECT COUNT(*) AS cnt FROM transactions WHERE DATE(created_at) = CURDATE()');
    const orderNumber = '#' + String(cnt + 1).padStart(2, '0');
    const orderType = b.orderType === 'Dine-In' ? `Dine-In (Meja ${String(b.tableNumber || '01').slice(0, 6)})` : 'Takeaway';
    const customer = String(b.customerName || 'Pelanggan').trim().slice(0, 100) || 'Pelanggan';

    const [ins] = await conn.query(
      `INSERT INTO transactions (order_number, user_id, shift_id, cashier_name, order_type, customer_name,
        subtotal, tax, total, payment_method, cash_received, change_amount) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [orderNumber, req.user.id, shiftId, req.user.name, orderType, customer, subtotal, tax, total, b.paymentMethod, cashReceived, change]);
    const trxId = ins.insertId;
    const code = `TRX-${1000 + trxId}`;
    await conn.query('UPDATE transactions SET code = ? WHERE id = ?', [code, trxId]);

    for (const i of items) {
      const m = i.modifiers;
      await conn.query(
        `INSERT INTO transaction_items (transaction_id, product_id, name, unit_price, quantity, subtotal, size, milk, sugar, ice, extra_shot, notes)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        [trxId, i.productId, i.name, i.unitPrice, i.quantity, i.subtotal, m.size, m.milk, m.sugar, m.ice, m.extraShot ? 1 : 0, m.notes || null]);
    }

    // 5. Simpan pemotongan stok + jejak audit
    const log = [];
    for (const [materialId, amount] of deductions) {
      const mat = materials.find((x) => x.id === materialId);
      if (!mat) continue;
      const newStock = Math.max(0, Number(mat.stock) - amount);
      await conn.query('UPDATE materials SET stock = ? WHERE id = ?', [newStock, materialId]);
      await conn.query(
        'INSERT INTO stock_movements (material_id, type, change_qty, balance_after, transaction_id, user_id) VALUES (?,?,?,?,?,?)',
        [materialId, 'sale', -(Number(mat.stock) - newStock), newStock, trxId, req.user.id]);
      log.push({ materialName: mat.name, amount, unit: mat.unit, remaining: newStock });
    }

    const [[row]] = await conn.query('SELECT * FROM transactions WHERE id = ?', [trxId]);
    const itemMap = await loadItems(conn, [trxId]);
    return { transaction: shapeTransaction(row, itemMap.get(trxId) || []), deductions: log };
  });

  res.status(201).json(result);
}));

// GET /api/transactions?range=today|week|month|all   (owner)
router.get('/', requireRole('owner'), wrap(async (req, res) => {
  res.json(await fetchTransactions(req.query.range, 1000));
}));

// GET /api/transactions/:id  (kode TRX-xxxx atau id angka)
router.get('/:id', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM transactions WHERE code = ? OR id = ?', [req.params.id, int(req.params.id, -1)]);
  if (!rows[0]) throw new HttpError(404, 'Transaksi tidak ditemukan.');
  const items = await loadItems(pool, [rows[0].id]);
  res.json(shapeTransaction(rows[0], items.get(rows[0].id) || []));
}));

module.exports = router;
