<script setup>
import { ref, computed, onMounted } from 'vue';
import ModifierModal from '../components/ModifierModal.vue';
import CheckoutModal from '../components/CheckoutModal.vue';
import ReceiptModal from '../components/ReceiptModal.vue';
import { api } from '../lib/api';
import { state, showToast, refreshShift } from '../lib/store';
import { formatIDR, onImgError, isBeverage, PRICES } from '../lib/utils';
import { Sound } from '../lib/sound';

const products = ref([]);
const category = ref('Semua');
const search = ref('');
const cart = ref([]);
const orderType = ref('Dine-In');
const tableNumber = ref('01');
const customerName = ref('');
const customizing = ref(null);
const checkingOut = ref(false);
const receipt = ref(null);
const busy = ref(false);

onMounted(async () => {
  try { products.value = await api.get('/products'); } catch (e) { showToast(e.message, 'error'); }
});

const categories = computed(() => ['Semua', ...new Set(products.value.map((p) => p.category))]);
const countIn = (c) => products.value.filter((p) => p.category === c).length;
const visible = computed(() => products.value.filter((p) =>
  (category.value === 'Semua' || p.category === category.value) &&
  (p.name + p.category).toLowerCase().includes(search.value.toLowerCase().trim())));

// Harga hanya untuk tampilan; server menghitung ulang harga sebenarnya.
const extraCost = (cat, m) => (isBeverage(cat) ? (m.size === 'Large' ? PRICES.LARGE : 0) + (m.milk === 'Oat Milk' ? PRICES.OAT_MILK : 0) + (m.extraShot ? PRICES.EXTRA_SHOT : 0) : 0);

function addToCart(product, mods) {
  const sig = [product.id, mods.size, mods.milk, mods.sugar, mods.ice, mods.extraShot, mods.notes].join('_');
  const found = cart.value.find((i) => i.signature === sig);
  if (found) found.quantity += 1;
  else cart.value.push({ signature: sig, productId: product.id, name: product.name, category: product.category, unitPrice: product.price + extraCost(product.category, mods), quantity: 1, modifiers: mods });
  Sound.beep();
}
function onProductClick(p) {
  if (!p.available) return;
  Sound.click(); customizing.value = p;
}
function onAdd(mods) { addToCart(customizing.value, mods); customizing.value = null; }
function qty(item, d) {
  item.quantity += d; Sound.click();
  if (item.quantity <= 0) cart.value = cart.value.filter((i) => i !== item);
}
function clearCart() { if (cart.value.length && confirm('Kosongkan semua pesanan di keranjang?')) { cart.value = []; Sound.click(); } }

const subtotal = computed(() => cart.value.reduce((s, i) => s + i.unitPrice * i.quantity, 0));
const tax = computed(() => Math.round(subtotal.value * 0.1));
const total = computed(() => subtotal.value + tax.value);
const itemCount = computed(() => cart.value.reduce((s, i) => s + i.quantity, 0));

function openCheckout() {
  if (!cart.value.length) { showToast('Keranjang masih kosong!', 'error'); return; }
  if (!state.shift?.isOpen) { Sound.error(); showToast('Shift kasir belum dibuka. Klik badge shift di kanan atas.', 'error'); return; }
  checkingOut.value = true; Sound.click();
}
async function pay({ paymentMethod, cashReceived }) {
  busy.value = true;
  try {
    const result = await api.post('/transactions', {
      items: cart.value.map((i) => ({ productId: i.productId, quantity: i.quantity, modifiers: i.modifiers })),
      orderType: orderType.value, tableNumber: tableNumber.value,
      customerName: customerName.value || 'Pelanggan', paymentMethod, cashReceived,
    });
    Sound.success();
    checkingOut.value = false; receipt.value = result; cart.value = []; customerName.value = '';
    refreshShift();
  } catch (e) { Sound.error(); showToast(e.message, 'error'); } finally { busy.value = false; }
}
const pills = (i) => {
  if (!isBeverage(i.category)) return [];
  const m = i.modifiers, p = [m.size];
  if (m.milk !== 'Fresh Milk') p.push(m.milk);
  if (m.ice !== 'Normal Ice') p.push(m.ice === 'Hot' ? 'Panas' : m.ice);
  if (m.sugar !== 'Normal') p.push(m.sugar);
  if (m.extraShot) p.push('+Extra Shot');
  return p;
};
</script>

<template>
  <div class="flex flex-col lg:flex-row lg:h-[calc(100vh-4rem)]">
    <!-- KATALOG -->
    <div class="flex-1 flex flex-col min-w-0 lg:overflow-hidden">
      <div class="p-4 space-y-3 bg-white/60 border-b border-stone-200">
        <div v-if="!state.shift?.isOpen" class="text-xs font-bold bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-3 py-2">
          ⚠ Shift kasir belum dibuka — transaksi tidak bisa diproses. Klik badge merah di kanan atas untuk membuka shift.
        </div>
        <input v-model="search" placeholder="🔍 Cari menu atau kategori..." class="w-full px-4 py-2.5 border border-stone-300 rounded-xl text-sm bg-white focus:outline-none focus:border-amber-900" />
        <div class="flex gap-2 overflow-x-auto pb-1">
          <button v-for="c in categories" :key="c" :class="['category-tab px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap flex items-center gap-2 transition-all', category === c ? 'bg-amber-900 text-white shadow-md' : 'bg-warm-100 hover:bg-warm-200 text-stone-700']" @click="category = c; Sound.click()">
            {{ c }}<span v-if="c !== 'Semua'" :class="['text-xs px-1.5 py-0.5 rounded-full', category === c ? 'bg-amber-800 text-amber-100' : 'bg-warm-200 text-stone-600']">{{ countIn(c) }}</span>
          </button>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto p-4">
        <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          <div v-for="p in visible" :key="p.id" :class="['product-card group relative bg-white border rounded-2xl p-3.5 flex flex-col justify-between shadow-sm', p.available ? 'cursor-pointer border-stone-200/80 hover:border-amber-700/60 hover:shadow-md' : 'opacity-60 cursor-not-allowed bg-stone-50 border-stone-200']" @click="onProductClick(p)">
            <div>
              <div class="relative w-full h-32 rounded-xl overflow-hidden mb-3 bg-stone-100">
                <img :src="p.image" :alt="p.name" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" @error="onImgError" />
                <span class="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-stone-900/70 text-stone-100">{{ p.category }}</span>
                <div v-if="!p.available" class="absolute inset-0 bg-stone-900/60 flex items-center justify-center"><span class="bg-rose-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg">HABIS</span></div>
              </div>
              <h3 class="font-bold text-stone-800 text-sm leading-tight line-clamp-2">{{ p.name }}</h3>
              <p class="text-xs text-stone-500 line-clamp-1 mt-1">{{ p.description }}</p>
            </div>
            <div class="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between">
              <span class="font-extrabold text-amber-950 text-sm">{{ formatIDR(p.price) }}</span>
              <span v-if="p.available" class="w-8 h-8 rounded-full bg-amber-100 text-amber-900 group-hover:bg-amber-900 group-hover:text-white flex items-center justify-center font-bold transition-colors">+</span>
            </div>
          </div>
        </div>
        <div v-if="!visible.length" class="py-16 text-center text-stone-400"><p class="text-base font-medium">Menu tidak ditemukan</p><p class="text-xs mt-1">Coba kata kunci lain atau pilih kategori Semua</p></div>
      </div>
    </div>

    <!-- KERANJANG -->
    <aside class="w-full lg:w-[380px] bg-white border-l border-stone-200 flex flex-col lg:overflow-hidden">
      <div class="p-4 border-b border-stone-200 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="font-black text-stone-900 flex items-center gap-2">Pesanan Saat Ini <span class="bg-amber-900 text-white text-xs px-2 py-0.5 rounded-full">{{ itemCount }}</span></h2>
          <button class="text-xs font-bold text-stone-400 hover:text-rose-700" @click="clearCart">Kosongkan</button>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <select v-model="orderType" class="col-span-1 px-2 py-2 border border-stone-300 rounded-xl text-xs font-bold bg-white focus:outline-none focus:border-amber-900"><option>Dine-In</option><option>Takeaway</option></select>
          <input v-if="orderType === 'Dine-In'" v-model="tableNumber" placeholder="Meja" class="px-2 py-2 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-amber-900" />
          <input v-model="customerName" placeholder="Nama pelanggan" :class="['px-2 py-2 border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-amber-900', orderType === 'Dine-In' ? '' : 'col-span-2']" />
        </div>
      </div>

      <div class="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[160px]">
        <div v-if="!cart.length" class="h-full flex flex-col items-center justify-center text-center p-6 text-stone-400">
          <div class="w-16 h-16 rounded-full bg-warm-100 flex items-center justify-center text-3xl mb-3">🛒</div>
          <p class="font-bold text-stone-700 text-sm">Keranjang Pesanan Kosong</p>
          <p class="text-xs mt-1 max-w-[200px]">Pilih menu untuk menambahkan pesanan baru</p>
        </div>
        <div v-for="i in cart" :key="i.signature" class="p-3.5 bg-white border border-stone-200/90 rounded-2xl space-y-2 hover:border-amber-700/40 transition-all">
          <div class="flex items-start justify-between gap-2">
            <div><h4 class="font-bold text-stone-900 text-sm leading-tight">{{ i.name }}</h4><p class="text-xs font-semibold text-amber-950 mt-0.5">{{ formatIDR(i.unitPrice) }}</p></div>
            <button class="text-stone-300 hover:text-rose-600 p-1" title="Hapus item" @click="cart = cart.filter((x) => x !== i)">🗑</button>
          </div>
          <div v-if="pills(i).length" class="flex flex-wrap gap-1"><span v-for="p in pills(i)" :key="p" class="text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200/60 px-2 py-0.5 rounded-md">{{ p }}</span></div>
          <p v-if="i.modifiers.notes" class="text-[11px] text-amber-800 italic bg-amber-50/80 px-2.5 py-1 rounded-lg border border-amber-200/60">"{{ i.modifiers.notes }}"</p>
          <div class="flex items-center justify-between pt-1.5 border-t border-stone-100">
            <div class="flex items-center gap-1.5 bg-stone-50 border border-stone-200 rounded-lg p-0.5">
              <button class="w-6 h-6 rounded hover:bg-stone-200/80 font-bold" @click="qty(i, -1)">−</button>
              <span class="w-6 text-center text-xs font-bold">{{ i.quantity }}</span>
              <button class="w-6 h-6 rounded hover:bg-stone-200/80 font-bold" @click="qty(i, 1)">+</button>
            </div>
            <span class="font-extrabold text-stone-900 text-sm">{{ formatIDR(i.unitPrice * i.quantity) }}</span>
          </div>
        </div>
      </div>

      <div class="p-4 border-t border-stone-200 space-y-1.5 bg-warm-50">
        <div class="flex justify-between text-sm text-stone-600"><span>Subtotal</span><span class="font-semibold">{{ formatIDR(subtotal) }}</span></div>
        <div class="flex justify-between text-sm text-stone-600"><span>Pajak PB1 (10%)</span><span class="font-semibold">{{ formatIDR(tax) }}</span></div>
        <div class="flex justify-between text-lg font-black text-stone-900 pt-1.5 border-t border-stone-200"><span>Total</span><span>{{ formatIDR(total) }}</span></div>
        <button :disabled="!cart.length" class="w-full mt-2 py-3 px-4 bg-amber-950 hover:bg-black text-white rounded-xl shadow-lg flex items-center justify-between disabled:opacity-40 disabled:cursor-not-allowed transition-all" @click="openCheckout">
          <span class="font-extrabold text-sm">Proses Pembayaran</span>
          <span class="bg-amber-900/70 border border-amber-800/80 px-2.5 py-1 rounded-xl text-amber-200 font-mono font-bold text-xs">{{ formatIDR(total) }}</span>
        </button>
      </div>
    </aside>

    <ModifierModal v-if="customizing" :product="customizing" @close="customizing = null" @add="onAdd" />
    <CheckoutModal v-if="checkingOut" :total="total" :busy="busy" @close="checkingOut = false" @pay="pay" />
    <ReceiptModal v-if="receipt" :result="receipt" @close="receipt = null" />
  </div>
</template>
