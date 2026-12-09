/**
 * LOGIKA INTI (murni, tanpa database) — mudah diuji & dijelaskan ke dosen:
 *  1. Harga modifier (Large, Oat Milk, Extra Shot)
 *  2. Pajak PB1 10%
 *  3. Bill of Materials: hitung bahan baku apa yang terpotong per transaksi
 */

const PRICES = { LARGE: 5000, OAT_MILK: 6000, EXTRA_SHOT: 7000 };
const EXTRA_SHOT_GRAMS = 9;
const TAX_RATE = 0.1;

const isBeverage = (category) => !/pastry|snack/i.test(String(category || ''));

/** Rapikan modifier dari klien. Makanan/pastry tidak punya modifier. */
function normalizeModifiers(category, raw = {}) {
  if (!isBeverage(category)) {
    return { size: 'Regular', milk: 'None', sugar: 'None', ice: 'None', extraShot: false, notes: String(raw.notes || '').slice(0, 255) };
  }
  return {
    size: raw.size === 'Large' ? 'Large' : 'Regular',
    milk: raw.milk === 'Oat Milk' ? 'Oat Milk' : 'Fresh Milk',
    sugar: ['Normal', 'Less Sugar', 'No Sugar'].includes(raw.sugar) ? raw.sugar : 'Normal',
    ice: ['Normal Ice', 'Less Ice', 'Hot'].includes(raw.ice) ? raw.ice : 'Normal Ice',
    extraShot: raw.extraShot === true,
    notes: String(raw.notes || '').slice(0, 255),
  };
}

function modifierExtraCost(mods) {
  let extra = 0;
  if (mods.size === 'Large') extra += PRICES.LARGE;
  if (mods.milk === 'Oat Milk') extra += PRICES.OAT_MILK;
  if (mods.extraShot) extra += PRICES.EXTRA_SHOT;
  return extra;
}

function calcTotals(subtotal) {
  const tax = Math.round(subtotal * TAX_RATE);
  return { subtotal, tax, total: subtotal + tax };
}

/**
 * Hitung pemotongan stok.
 * @param items       [{ productId, quantity, modifiers:{size,milk,extraShot} }]
 * @param recipeRows  [{ product_id, material_id, quantity }]   (tabel recipes)
 * @param materials   [{ id, tag }]                              (tabel materials)
 * @returns Map<materialId, jumlahYangDipotong>
 */
function computeDeductions(items, recipeRows, materials) {
  const byTag = new Map();
  materials.forEach((m) => m.tag && byTag.set(m.tag, m.id));
  const tagOf = new Map(materials.map((m) => [m.id, m.tag]));

  const recipeByProduct = new Map();
  recipeRows.forEach((r) => {
    if (!recipeByProduct.has(r.product_id)) recipeByProduct.set(r.product_id, []);
    recipeByProduct.get(r.product_id).push(r);
  });

  const out = new Map();
  const add = (materialId, amount) => out.set(materialId, (out.get(materialId) || 0) + amount);

  for (const item of items) {
    const qty = item.quantity || 1;
    const mods = item.modifiers || {};
    for (const row of recipeByProduct.get(item.productId) || []) {
      let target = row.material_id;
      const tag = tagOf.get(target);
      // Aturan substitusi berbasis tag
      if (tag === 'milk_regular' && mods.milk === 'Oat Milk' && byTag.has('milk_oat')) target = byTag.get('milk_oat');
      if (tag === 'cup_regular' && mods.size === 'Large' && byTag.has('cup_large')) target = byTag.get('cup_large');
      add(target, Number(row.quantity) * qty);
    }
    if (mods.extraShot && byTag.has('shot_bean')) add(byTag.get('shot_bean'), EXTRA_SHOT_GRAMS * qty);
  }
  return out;
}

module.exports = { PRICES, EXTRA_SHOT_GRAMS, TAX_RATE, isBeverage, normalizeModifiers, modifierExtraCost, calcTotals, computeDeductions };
