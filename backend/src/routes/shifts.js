const router = require('express').Router();
const { pool, withTransaction } = require('../db');
const { wrap, HttpError, int } = require('../http');

const shape = (s, cashSales = 0, nonCashSales = 0) => ({
  id: s.id, isOpen: !!s.is_open, openedBy: s.opened_by_name, openedAt: s.opened_at,
  startingCash: s.starting_cash, notes: s.notes || '', closedAt: s.closed_at,
  actualCash: s.actual_cash, discrepancy: s.discrepancy,
  cashSales, nonCashSales, totalSales: cashSales + nonCashSales,
  expectedCash: s.is_open ? s.starting_cash + cashSales : s.expected_cash,
});

async function sales(conn, shiftId) {
  const [rows] = await conn.query(
    `SELECT payment_method AS m, COALESCE(SUM(total),0) AS s FROM transactions
     WHERE shift_id = ? AND status = 'COMPLETED' GROUP BY payment_method`, [shiftId]);
  let cash = 0, non = 0;
  rows.forEach((r) => (r.m === 'Tunai' ? (cash += r.s) : (non += r.s)));
  return { cash, non };
}

// GET /api/shifts/current -> shift terbuka, atau shift terakhir (sudah ditutup), atau null
router.get('/current', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM shifts ORDER BY is_open DESC, id DESC LIMIT 1');
  if (!rows[0]) return res.json(null);
  const s = await sales(pool, rows[0].id);
  res.json(shape(rows[0], s.cash, s.non));
}));

router.post('/open', wrap(async (req, res) => {
  const cash = int(req.body.startingCash, -1);
  if (cash < 0) throw new HttpError(400, 'Modal awal laci tidak valid.');
  const id = await withTransaction(async (conn) => {
    const [open] = await conn.query('SELECT id FROM shifts WHERE is_open = 1 FOR UPDATE');
    if (open[0]) throw new HttpError(409, 'Masih ada shift yang terbuka. Tutup dulu shift sebelumnya.');
    const [r] = await conn.query(
      'INSERT INTO shifts (opened_by, opened_by_name, starting_cash, notes) VALUES (?,?,?,?)',
      [req.user.id, req.user.name, cash, String(req.body.notes || '').slice(0, 255) || null]);
    return r.insertId;
  });
  const [rows] = await pool.query('SELECT * FROM shifts WHERE id = ?', [id]);
  res.status(201).json(shape(rows[0]));
}));

router.post('/close', wrap(async (req, res) => {
  const actual = int(req.body.actualCash, -1);
  if (actual < 0) throw new HttpError(400, 'Uang fisik di laci tidak valid.');
  const id = await withTransaction(async (conn) => {
    const [open] = await conn.query('SELECT * FROM shifts WHERE is_open = 1 ORDER BY id DESC LIMIT 1 FOR UPDATE');
    if (!open[0]) throw new HttpError(409, 'Tidak ada shift yang terbuka.');
    const s = await sales(conn, open[0].id);
    const expected = open[0].starting_cash + s.cash;
    await conn.query(
      'UPDATE shifts SET is_open = 0, closed_at = NOW(), expected_cash = ?, actual_cash = ?, discrepancy = ? WHERE id = ?',
      [expected, actual, actual - expected, open[0].id]);
    return open[0].id;
  });
  const [rows] = await pool.query('SELECT * FROM shifts WHERE id = ?', [id]);
  const s = await sales(pool, id);
  res.json(shape(rows[0], s.cash, s.non));
}));

module.exports = router;
