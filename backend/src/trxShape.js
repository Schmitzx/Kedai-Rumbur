/** Pengambilan & pembentukan data transaksi (dipakai transaksi, dashboard, laporan). */
const { pool } = require('./db');

const RANGE_SQL = {
  today: 'DATE(t.created_at) = CURDATE()',
  week: 't.created_at >= (NOW() - INTERVAL 7 DAY)',
  month: 't.created_at >= (NOW() - INTERVAL 30 DAY)',
  all: '1=1',
};
const rangeWhere = (range) => RANGE_SQL[range] || RANGE_SQL.today;

function shapeItem(i) {
  return {
    id: i.product_id, name: i.name, unitPrice: i.unit_price, quantity: i.quantity, subtotal: i.subtotal,
    modifiers: { size: i.size, milk: i.milk, sugar: i.sugar, ice: i.ice, extraShot: !!i.extra_shot, notes: i.notes || '' },
  };
}

function shapeTransaction(t, items) {
  return {
    id: t.code, dbId: t.id, orderNumber: t.order_number, timestamp: t.created_at,
    cashierName: t.cashier_name, orderType: t.order_type, customerName: t.customer_name,
    subtotal: t.subtotal, tax: t.tax, total: t.total, paymentMethod: t.payment_method,
    cashReceived: t.cash_received, change: t.change_amount, status: t.status,
    items: items.map(shapeItem),
  };
}

async function loadItems(conn, ids) {
  if (!ids.length) return new Map();
  const [rows] = await conn.query('SELECT * FROM transaction_items WHERE transaction_id IN (?) ORDER BY id', [ids]);
  const map = new Map();
  rows.forEach((r) => { if (!map.has(r.transaction_id)) map.set(r.transaction_id, []); map.get(r.transaction_id).push(r); });
  return map;
}

async function fetchTransactions(range, limit = 500) {
  const [rows] = await pool.query(
    `SELECT t.* FROM transactions t WHERE ${rangeWhere(range)} ORDER BY t.created_at DESC, t.id DESC LIMIT ?`, [limit]);
  const items = await loadItems(pool, rows.map((r) => r.id));
  return rows.map((t) => shapeTransaction(t, items.get(t.id) || []));
}

module.exports = { rangeWhere, shapeTransaction, loadItems, fetchTransactions };
