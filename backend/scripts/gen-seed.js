/**
 * Generator seed.sql dari data asli kalian (js/data.js versi lama).
 * Dipakai sekali oleh pembuat proyek; hasilnya (database/seed.sql) sudah ikut di folder ini.
 * Jalankan ulang:  node scripts/gen-seed.js <path/ke/data.js>
 */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const { hashPassword } = require('../src/auth');

const src = fs.readFileSync(process.argv[2], 'utf8')
  .replace(/^const /gm, 'var ')
  .replace(/DataService\.init\(\);/, '');
const ctx = { localStorage: { getItem() { return null; } }, Date, JSON, Math };
vm.createContext(ctx);
vm.runInContext(src, ctx);

const q = (v) => (v === null || v === undefined ? 'NULL' : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`);
const num = (id) => Number(String(id).split('-')[1]);
const tagOf = { 'mat-3': 'milk_regular', 'mat-4': 'milk_oat', 'mat-9': 'cup_regular', 'mat-10': 'cup_large', 'mat-1': 'shot_bean' };

let sql = `-- Data awal Kedai Rumbur (dibuat oleh scripts/gen-seed.js)\nUSE rumbur_pos;\nSET NAMES utf8mb4;\nSET time_zone = '+07:00';\n\n`;

sql += `-- PENGGUNA (PIN default: owner=9999, kasir=1234 -> WAJIB diganti saat dipakai sungguhan)\n`;
sql += `INSERT INTO users (id, name, username, password_hash, role) VALUES\n`;
sql += [
  [1, 'Raka (Owner / Manager)', 'owner', hashPassword('9999'), 'owner'],
  [2, 'Bima (Barista)', 'kasir', hashPassword('1234'), 'kasir'],
].map((r) => `  (${r[0]}, ${q(r[1])}, ${q(r[2])}, ${q(r[3])}, ${q(r[4])})`).join(',\n') + ';\n\n';

sql += `-- BAHAN BAKU\nINSERT INTO materials (id, name, category, unit, stock, min_stock, cost_per_unit, tag) VALUES\n`;
sql += ctx.DEFAULT_MATERIALS.map((m) =>
  `  (${num(m.id)}, ${q(m.name)}, ${q(m.category)}, ${q(m.unit)}, ${m.stock}, ${m.minStock}, ${m.costPerUnit}, ${q(tagOf[m.id] || null)})`
).join(',\n') + ';\n\n';

sql += `-- MENU\nINSERT INTO products (id, name, category, price, available, image, description) VALUES\n`;
sql += ctx.DEFAULT_PRODUCTS.map((p) =>
  `  (${num(p.id)}, ${q(p.name)}, ${q(p.category)}, ${p.price}, ${p.available ? 1 : 0}, ${q(p.image)}, ${q(p.description)})`
).join(',\n') + ';\n\n';

sql += `-- RESEP (BOM)\nINSERT INTO recipes (product_id, material_id, quantity) VALUES\n`;
const rows = [];
for (const [pid, list] of Object.entries(ctx.DEFAULT_RECIPES)) {
  list.forEach((r) => rows.push(`  (${num(pid)}, ${num(r.materialId)}, ${r.quantity})`));
}
sql += rows.join(',\n') + ';\n\n';

sql += `-- SHIFT AKTIF (dibuka 5 jam lalu oleh kasir)\n`;
sql += `INSERT INTO shifts (id, opened_by, opened_by_name, opened_at, starting_cash, notes, is_open) VALUES\n`;
sql += `  (1, 2, 'Bima (Barista)', DATE_SUB(NOW(), INTERVAL 5 HOUR), 250000, 'Modal laci pagi pecahan 10k, 20k, 50k', 1);\n\n`;

sql += `-- CONTOH TRANSAKSI HARI INI\n`;
const hoursAgo = [3.5, 2.2, 1.1];
ctx.DEFAULT_TRANSACTIONS.forEach((t, i) => {
  const id = i + 1;
  const mins = Math.round(hoursAgo[i] * 60);
  sql += `INSERT INTO transactions (id, code, order_number, user_id, shift_id, cashier_name, order_type, customer_name, subtotal, tax, total, payment_method, cash_received, change_amount, status, created_at) VALUES\n`;
  sql += `  (${id}, 'TRX-${1000 + id}', '#${String(id).padStart(2, '0')}', 2, 1, ${q(t.cashierName)}, ${q(t.orderType)}, ${q(t.customerName)}, ${t.subtotal}, ${t.tax}, ${t.total}, ${q(t.paymentMethod)}, ${t.cashReceived}, ${t.change}, 'COMPLETED', DATE_SUB(NOW(), INTERVAL ${mins} MINUTE));\n`;
  sql += `INSERT INTO transaction_items (transaction_id, product_id, name, unit_price, quantity, subtotal, size, milk, sugar, ice, extra_shot, notes) VALUES\n`;
  sql += t.items.map((it) => {
    const m = it.modifiers;
    return `  (${id}, ${num(it.id)}, ${q(it.name)}, ${it.price}, ${it.quantity}, ${it.subtotal}, ${q(m.size)}, ${q(m.milk)}, ${q(m.sugar)}, ${q(m.ice)}, ${m.extraShot ? 1 : 0}, ${q(m.notes || null)})`;
  }).join(',\n') + ';\n\n';
});

const out = path.join(__dirname, '..', 'database', 'seed.sql');
fs.writeFileSync(out, sql);
console.log('seed.sql ditulis:', out, `(${sql.length} byte)`);
