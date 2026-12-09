/** Uji logika inti tanpa database:  npm test */
process.env.JWT_SECRET = 'rahasia-untuk-pengujian-123456';
const assert = require('assert');
const bom = require('../src/bom');
const auth = require('../src/auth');

// Bahan & resep sama dengan seed (id disesuaikan)
const materials = [
  { id: 1, tag: 'shot_bean' }, { id: 3, tag: 'milk_regular' }, { id: 4, tag: 'milk_oat' },
  { id: 9, tag: 'cup_regular' }, { id: 10, tag: 'cup_large' }, { id: 11, tag: null },
];
const recipes = [ // Caffe Latte = produk 1
  { product_id: 1, material_id: 1, quantity: 18 }, { product_id: 1, material_id: 3, quantity: 150 },
  { product_id: 1, material_id: 9, quantity: 1 }, { product_id: 1, material_id: 11, quantity: 1 },
];
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✔', name); };

console.log('BOM & harga');
ok('Latte Regular + Fresh Milk: 18g kopi, 150ml susu, 1 cup 12oz, 1 lid', () => {
  const d = bom.computeDeductions([{ productId: 1, quantity: 1, modifiers: { size: 'Regular', milk: 'Fresh Milk' } }], recipes, materials);
  assert.deepStrictEqual([...d], [[1, 18], [3, 150], [9, 1], [11, 1]]);
});
ok('Latte Large + Oat Milk: susu & cup diganti (sesuai README: -18g, -150ml Oat, -1 Cup 16oz)', () => {
  const d = bom.computeDeductions([{ productId: 1, quantity: 1, modifiers: { size: 'Large', milk: 'Oat Milk' } }], recipes, materials);
  assert.strictEqual(d.get(4), 150); assert.strictEqual(d.get(10), 1);
  assert.ok(!d.has(3) && !d.has(9)); assert.strictEqual(d.get(1), 18);
});
ok('Extra Shot menambah 9g biji kopi per porsi', () => {
  const d = bom.computeDeductions([{ productId: 1, quantity: 2, modifiers: { extraShot: true } }], recipes, materials);
  assert.strictEqual(d.get(1), 18 * 2 + 9 * 2);
});
ok('Harga modifier: Large+Oat+Shot = 18.000 tambahan', () => {
  assert.strictEqual(bom.modifierExtraCost({ size: 'Large', milk: 'Oat Milk', extraShot: true }), 18000);
});
ok('Pajak PB1 10%: 31.000 -> total 34.100 (cocok dengan TRX-1002)', () => {
  assert.deepStrictEqual(bom.calcTotals(31000), { subtotal: 31000, tax: 3100, total: 34100 });
});
ok('Pastry tidak punya modifier berbayar', () => {
  const m = bom.normalizeModifiers('Snacks / Pastry', { size: 'Large', milk: 'Oat Milk', extraShot: true });
  assert.strictEqual(bom.modifierExtraCost(m), 0);
});

console.log('Autentikasi');
ok('Hash password benar/salah', () => {
  const h = auth.hashPassword('9999');
  assert.ok(auth.verifyPassword('9999', h)); assert.ok(!auth.verifyPassword('1234', h));
});
ok('PIN seed owner (9999) cocok dengan hash di seed.sql', () => {
  const sql = require('fs').readFileSync(__dirname + '/../database/seed.sql', 'utf8');
  const hash = sql.match(/'owner', '([0-9a-f:]+)'/)[1];
  assert.ok(auth.verifyPassword('9999', hash));
});
ok('JWT valid, dirusak, dan kedaluwarsa', () => {
  const t = auth.signToken({ id: 1, role: 'owner' });
  assert.strictEqual(auth.verifyToken(t).role, 'owner');
  assert.strictEqual(auth.verifyToken(t.slice(0, -2) + 'xx'), null);
  assert.strictEqual(auth.verifyToken(auth.signToken({ id: 1 }, -10)), null);
});
console.log(`\n${n} pengujian lulus.`);
