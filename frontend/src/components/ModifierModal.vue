<script setup>
import { reactive, computed } from 'vue';
import Modal from './Modal.vue';
import { formatIDR, onImgError, isBeverage, PRICES } from '../lib/utils';
import { Sound } from '../lib/sound';

const props = defineProps({ product: { type: Object, required: true } });
const emit = defineEmits(['close', 'add']);

const beverage = isBeverage(props.product.category);
const coffee = /espresso|brew/i.test(props.product.category);
const m = reactive({ size: 'Regular', milk: 'Fresh Milk', sugar: 'Normal', ice: 'Normal Ice', extraShot: false, notes: '' });

const extra = computed(() => (m.size === 'Large' ? PRICES.LARGE : 0) + (m.milk === 'Oat Milk' && beverage ? PRICES.OAT_MILK : 0) + (m.extraShot ? PRICES.EXTRA_SHOT : 0));
const unitPrice = computed(() => props.product.price + (beverage ? extra.value : 0));

const groups = [
  { key: 'size', label: 'Ukuran Cup', opts: [['Regular', 'Regular (12oz)', 'Rp 0'], ['Large', 'Large (16oz)', '+Rp 5.000']] },
  { key: 'milk', label: 'Pilihan Susu', opts: [['Fresh Milk', 'Fresh Milk', 'Rp 0'], ['Oat Milk', 'Oat Milk', '+Rp 6.000']] },
  { key: 'sugar', label: 'Tingkat Manis', opts: [['Normal', 'Normal (100%)', ''], ['Less Sugar', 'Less Sugar (50%)', ''], ['No Sugar', 'No Sugar (0%)', '']] },
  { key: 'ice', label: 'Tingkat Es', opts: [['Normal Ice', 'Normal Ice', ''], ['Less Ice', 'Less Ice', ''], ['Hot', 'Panas (Hot)', '']] },
];
const pick = (k, v) => { m[k] = v; Sound.click(); };
const submit = () => emit('add', beverage
  ? { ...m, notes: m.notes.trim() }
  : { size: 'Regular', milk: 'None', sugar: 'None', ice: 'None', extraShot: false, notes: m.notes.trim() });
</script>

<template>
  <Modal @close="emit('close')">
    <div class="p-6">
      <div class="flex items-start justify-between pb-4 border-b border-stone-200">
        <div class="flex items-center gap-3">
          <img :src="product.image" class="w-14 h-14 rounded-xl object-cover border border-stone-200" @error="onImgError" />
          <div>
            <span class="text-xs uppercase font-semibold tracking-wider text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">{{ product.category }}</span>
            <h3 class="text-lg font-bold text-stone-900 mt-0.5">{{ product.name }}</h3>
            <p class="text-sm font-semibold text-amber-950">{{ formatIDR(product.price) }}</p>
          </div>
        </div>
        <button class="text-stone-400 hover:text-stone-600 p-1.5 rounded-lg hover:bg-stone-100" @click="emit('close')">✕</button>
      </div>

      <div class="space-y-4 py-4 max-h-[58vh] overflow-y-auto pr-1">
        <template v-if="beverage">
          <div v-for="g in groups" :key="g.key">
            <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">{{ g.label }}</label>
            <div :class="['grid gap-2', g.opts.length === 3 ? 'grid-cols-3' : 'grid-cols-2']">
              <button v-for="[val, label, price] in g.opts" :key="val" type="button" :class="['flex items-center justify-between p-2.5 rounded-xl border text-left transition-all', m[g.key] === val ? 'border-2 border-amber-900 bg-amber-50/80' : 'border-stone-200 bg-white hover:border-amber-600']" @click="pick(g.key, val)">
                <span :class="['text-xs leading-tight', m[g.key] === val ? 'font-bold text-stone-900' : 'font-medium text-stone-700']">{{ label }}</span>
                <span v-if="price" class="text-[11px] font-bold text-amber-900 ml-1">{{ price }}</span>
              </button>
            </div>
          </div>
          <button v-if="coffee" type="button" :class="['w-full flex items-center justify-between p-2.5 rounded-xl border transition-all', m.extraShot ? 'border-2 border-amber-900 bg-amber-50/80' : 'border-stone-200 bg-white hover:border-amber-600']" @click="m.extraShot = !m.extraShot; Sound.click()">
            <span class="text-sm font-bold text-stone-900">{{ m.extraShot ? '☑' : '☐' }} +1 Extra Espresso Shot</span><span class="text-xs font-bold text-amber-900">+Rp 7.000</span>
          </button>
        </template>
        <div>
          <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1">Catatan Khusus</label>
          <input v-model="m.notes" maxlength="120" placeholder="Contoh: Pisahkan es, jangan terlalu manis..." class="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-amber-800" />
        </div>
      </div>

      <div class="pt-4 border-t border-stone-200 flex items-center justify-between">
        <div><span class="text-xs text-stone-500 block">Harga Satuan</span><span class="text-xl font-black text-amber-950">{{ formatIDR(unitPrice) }}</span></div>
        <button class="px-6 py-2.5 bg-amber-900 hover:bg-amber-950 text-white font-bold rounded-xl shadow-md" @click="submit">+ Tambah ke Keranjang</button>
      </div>
    </div>
  </Modal>
</template>
