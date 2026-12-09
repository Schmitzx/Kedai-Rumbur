<script setup>
import { ref, computed } from 'vue';
import Modal from './Modal.vue';
import { formatIDR } from '../lib/utils';
import { Sound } from '../lib/sound';

const props = defineProps({ total: Number, busy: Boolean });
const emit = defineEmits(['close', 'pay']);

const methods = [['Tunai', '💵'], ['QRIS', '📱'], ['Transfer Bank', '🏦'], ['E-Wallet', '👛']];
const method = ref('Tunai');
const cash = ref(props.total);
const ref_ = 'QRIS-' + Date.now().toString().slice(-6);
const shortcuts = computed(() => [{ l: 'Uang Pas', a: props.total }, { l: 'Rp 50.000', a: 50000 }, { l: 'Rp 100.000', a: 100000 }, { l: 'Rp 200.000', a: 200000 }].filter((s) => s.a >= props.total || s.l === 'Uang Pas'));
const enough = computed(() => Number(cash.value) >= props.total);
const change = computed(() => Math.max(0, Number(cash.value) - props.total));
const canPay = computed(() => !props.busy && (method.value !== 'Tunai' || enough.value));
const pay = () => emit('pay', { paymentMethod: method.value, cashReceived: method.value === 'Tunai' ? Number(cash.value) : props.total });
</script>

<template>
  <Modal @close="emit('close')">
    <div class="p-6 space-y-4">
      <div class="flex items-start justify-between">
        <div><h3 class="text-lg font-black text-stone-900">Pembayaran</h3><p class="text-xs text-stone-500">Pilih metode & selesaikan transaksi</p></div>
        <div class="text-right"><span class="text-[10px] font-bold text-stone-400 uppercase block">Total Tagihan</span><span class="text-2xl font-black text-amber-950">{{ formatIDR(total) }}</span></div>
      </div>

      <div class="grid grid-cols-4 gap-2">
        <button v-for="[n, ic] in methods" :key="n" type="button" :class="['p-3 rounded-xl border flex flex-col items-center gap-1 text-xs font-bold transition-all', method === n ? 'bg-amber-900 border-amber-900 text-white shadow-md' : 'bg-white border-stone-200 text-stone-700 hover:border-amber-700/50']" @click="method = n; Sound.click()">
          <span class="text-lg">{{ ic }}</span>{{ n }}
        </button>
      </div>

      <div v-if="method === 'Tunai'" class="space-y-3">
        <div class="grid grid-cols-4 gap-2">
          <button v-for="s in shortcuts" :key="s.l" type="button" :class="['py-2.5 px-2 rounded-xl text-xs font-bold border transition-all', Number(cash) === s.a ? 'bg-amber-100 border-amber-800 text-amber-950' : 'bg-warm-50 border-stone-200 hover:border-amber-600']" @click="cash = s.a; Sound.click()">{{ s.l }}</button>
        </div>
        <div class="relative"><span class="absolute left-3.5 top-3 text-stone-400 font-bold text-sm">Rp</span>
          <input v-model="cash" type="number" min="0" class="w-full pl-11 pr-4 py-2.5 border border-stone-300 rounded-xl font-bold text-lg focus:outline-none focus:border-amber-800" /></div>
        <div :class="['p-4 rounded-xl border', enough ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50/70 border-rose-200']">
          <span :class="['text-xs font-bold uppercase block', enough ? 'text-emerald-800' : 'text-rose-800']">{{ enough ? 'Uang Kembalian' : 'Uang Pembayaran Kurang' }}</span>
          <span :class="['text-2xl font-black', enough ? 'text-emerald-700' : 'text-rose-600']">{{ formatIDR(enough ? change : total - (Number(cash) || 0)) }}</span>
        </div>
      </div>

      <div v-else-if="method === 'QRIS'" class="text-center space-y-3">
        <div class="w-44 h-44 bg-stone-900 rounded-xl p-2 mx-auto flex flex-col justify-between items-center text-white">
          <div class="text-[9px] font-bold tracking-widest uppercase bg-stone-800 w-full py-0.5 rounded">QRIS • STANDAR PEMBAYARAN</div>
          <div class="bg-white p-2 rounded-lg"><svg class="w-24 h-24 text-stone-950" viewBox="0 0 24 24" fill="currentColor"><path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm8-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm11-2h2v2h-2v-2zm3 0h2v2h-2v-2zm-3 3h2v2h-2v-2zm3 0h2v2h-2v-2zm-3 3h2v2h-2v-2zm3 0h2v2h-2v-2zm-6-6h2v5h-2v-5zm6-5h2v2h-2V7z" /></svg></div>
          <div class="text-[10px] font-black text-amber-300">KEDAI RUMBUR</div>
        </div>
        <p class="text-xs font-bold text-stone-700">Scan memakai GoPay, OVO, BCA, atau m-Banking</p>
        <p class="text-[11px] text-stone-400">Ref: {{ ref_ }} • Nominal: <b class="text-stone-900">{{ formatIDR(total) }}</b></p>
        <button :disabled="busy" class="px-4 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold rounded-lg border border-emerald-300" @click="pay">⚡ Simulasikan Pembayaran QRIS Sukses</button>
        <p class="text-[10px] text-stone-400">*Mode demo: QR ini simulasi. Integrasi payment gateway resmi merupakan pengembangan lanjutan.</p>
      </div>

      <div v-else-if="method === 'Transfer Bank'" class="space-y-2">
        <div class="p-3 rounded-xl border border-amber-800/40 bg-amber-50/50"><span class="text-xs font-extrabold block">BCA Virtual Account</span><span class="text-sm font-mono font-bold tracking-wider">8277 0812 3991 002</span></div>
        <div class="p-3 rounded-xl border border-stone-200"><span class="text-xs font-bold block">Mandiri VA</span><span class="text-sm font-mono font-bold text-stone-600 tracking-wider">8901 0812 3991 002</span></div>
        <p class="text-[11px] text-stone-400">Total tagihan <b>{{ formatIDR(total) }}</b>. Kasir memastikan transfer masuk sebelum menyelesaikan transaksi.</p>
      </div>

      <div v-else class="space-y-2">
        <div class="grid grid-cols-4 gap-2 text-center text-xs font-bold">
          <span class="p-2 border rounded-xl text-sky-600">GoPay</span><span class="p-2 border rounded-xl text-purple-600">OVO</span><span class="p-2 border rounded-xl text-blue-500">DANA</span><span class="p-2 border rounded-xl text-orange-600">Shopee</span>
        </div>
        <p class="text-[11px] text-stone-400">Pelanggan membayar lewat aplikasi dompet digital; kasir mengonfirmasi lalu menyelesaikan transaksi.</p>
      </div>

      <div class="flex justify-between gap-2 pt-2 border-t border-stone-200">
        <button class="px-4 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl" @click="emit('close')">Batal</button>
        <button :disabled="!canPay" class="px-6 py-2.5 bg-amber-900 hover:bg-amber-950 text-white font-bold text-sm rounded-xl shadow-md disabled:opacity-40" @click="pay">{{ busy ? 'Memproses...' : '✔ Selesaikan Transaksi' }}</button>
      </div>
    </div>
  </Modal>
</template>
