const router = require('express').Router();
const { pool } = require('../db');
const { wrap } = require('../http');
const { requireRole } = require('../auth');
const { rangeWhere, fetchTransactions, loadItems, shapeTransaction } = require('../trxShape');


// GET /api/dashboard
router.get('/dashboard', requireRole('owner'), wrap(async (req, res) => {
  const [[today]] = await pool.query(
    `SELECT COALESCE(SUM(total),0) AS revenue, COUNT(*) AS cnt FROM transactions
     WHERE DATE(created_at) = CURDATE() AND status = 'COMPLETED'`);
  const [[yest]] = await pool.query(
    `SELECT COALESCE(SUM(total),0) AS revenue FROM transactions
     WHERE DATE(created_at) = CURDATE() - INTERVAL 1 DAY AND status = 'COMPLETED'`);
  const [[low]] = await pool.query('SELECT COUNT(*) AS cnt FROM materials WHERE stock <= min_stock');
  const [top] = await pool.query(
    `SELECT ti.name, SUM(ti.quantity) AS qty FROM transaction_items ti
     JOIN transactions t ON t.id = ti.transaction_id
     WHERE t.created_at >= (NOW() - INTERVAL 30 DAY) GROUP BY ti.name ORDER BY qty DESC LIMIT 5`);
  const [recent] = await pool.query('SELECT * FROM transactions ORDER BY created_at DESC, id DESC LIMIT 5');
  const items = await loadItems(pool, recent.map((r) => r.id));

  res.json({
    revenueToday: today.revenue,
    countToday: today.cnt,
    aov: today.cnt ? Math.round(today.revenue / today.cnt) : 0,
    trendVsYesterday: yest.revenue > 0 ? Math.round(((today.revenue - yest.revenue) / yest.revenue) * 100) : null,
    lowStockCount: low.cnt,
    topProducts: top.map((t) => ({ name: t.name, qty: Number(t.qty) })),
    recent: recent.map((t) => shapeTransaction(t, items.get(t.id) || [])),
  });
}));

// GET /api/reports?range=today|week|month|all
router.get('/reports', requireRole('owner'), wrap(async (req, res) => {
  const range = req.query.range;
  const [[sum]] = await pool.query(
    `SELECT COALESCE(SUM(total),0) AS totalSales, COUNT(*) AS totalTrx FROM transactions t WHERE ${rangeWhere(range)} AND status = 'COMPLETED'`);
  const [pay] = await pool.query(
    `SELECT payment_method AS method, COALESCE(SUM(total),0) AS amount FROM transactions t
     WHERE ${rangeWhere(range)} AND status = 'COMPLETED' GROUP BY payment_method`);
  const breakdown = { Tunai: 0, QRIS: 0, 'Transfer Bank': 0, 'E-Wallet': 0 };
  pay.forEach((p) => { breakdown[p.method] = p.amount; });
  res.json({
    totalSales: sum.totalSales,
    totalTrx: sum.totalTrx,
    aov: sum.totalTrx ? Math.round(sum.totalSales / sum.totalTrx) : 0,
    paymentBreakdown: breakdown,
    transactions: await fetchTransactions(range, 1000),
  });
}));

module.exports = router;
