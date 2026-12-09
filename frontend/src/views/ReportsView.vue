<script setup>
import { ref, watch, onMounted } from 'vue';
import { api } from '../lib/api';
import { showToast } from '../lib/store';
import { formatIDR, formatDateTime } from '../lib/utils';
import { Sound } from '../lib/sound';

const range = ref('today');
const r = ref(null);
const ranges = [['today', 'Hari Ini'], ['week', '7 Hari Terakhir'], ['month', '30 Hari Terakhir'], ['all', 'Semua']];

async function load() {
  try { r.value = await api.get(`/reports?range=${range.value}`); } catch (e) { showToast(e.message, 'error'); }
}
onMounted(load);
watch(range, load);

const pct = (amt) => {
  const total = Object.values(r.value.paymentBreakdown).reduce((a, b) => a + b, 0) || 1;
  return Math.round((amt / total) * 100);
};
const badge = (m) => (m === 'Tunai' ? 'bg-emerald-100 text-emerald-800' : m === 'QRIS' ? 'bg-sky-100 text-sky-800' : 'bg-purple-100 text-purple-800');

function exportCSV() {
  const list = r.value?.transactions || [];
  if (!list.length) { showToast('Tidak ada transaksi untuk diekspor', 'error'); return; }
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  let csv = 'ID Transaksi,Waktu,Kasir,Pelanggan,Tipe Pesanan,Metode Bayar,Subtotal,Pajak,Total,Detail Pesanan\n';
  list.forEach((t) => {
    const items = t.items.map((i) => `${i.name} (${i.quantity}x)`).join('; ');
    csv += [esc(t.id), esc(t.timestamp), esc(t.cashierName), esc(t.customerName), esc(t.orderType), esc(t.paymentMethod), t.subtotal, t.tax, t.total, esc(items)].join(',') + '\n';
  });
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url; a.download = `Laporan_Penjualan_Kedai_Rumbur_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  Sound.success(); showToast('Laporan CSV berhasil diunduh!', 'success');
}
</script>

<template>
  <section class="p-6 space-y-6 max-w-7xl mx-auto">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-black text-stone-900 tracking-tight">Laporan & Analitik Penjualan</h1>
        <p class="text-xs text-stone-500 mt-0.5">Rekap penjualan, metode pembayaran, dan ekspor data</p>
      </div>
      <div class="flex items-center gap-2">
        <select v-model="range" class="px-3 py-2 border border-stone-300 rounded-xl text-xs font-bold bg-white focus:outline-none focus:border-amber-900">
          <option v-for="[v, l] in ranges" :key="v" :value="v">{{ l }}</option>
        </select>
        <button class="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-md" @click="exportCSV">⬇ Ekspor CSV</button>
      </div>
    </div>

    <div v-if="!r" class="text-center text-stone-400 py-20">Memuat data...</div>
    <template v-else>
      <div class="grid sm:grid-cols-3 gap-4">
        <div class="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm"><p class="text-xs font-bold text-stone-500 uppercase">Total Penjualan</p><p class="text-2xl font-black mt-1">{{ formatIDR(r.totalSales) }}</p></div>
        <div class="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm"><p class="text-xs font-bold text-stone-500 uppercase">Jumlah Transaksi</p><p class="text-2xl font-black mt-1">{{ r.totalTrx }} transaksi</p></div>
        <div class="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm"><p class="text-xs font-bold text-stone-500 uppercase">Rata-rata per Pesanan</p><p class="text-2xl font-black mt-1">{{ formatIDR(r.aov) }}</p></div>
      </div>

      <div class="grid lg:grid-cols-3 gap-4">
        <div class="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
          <h3 class="font-black text-stone-900 mb-4">Metode Pembayaran</h3>
          <div v-for="(amt, m) in r.paymentBreakdown" :key="m" class="mb-3">
            <div class="flex justify-between text-xs font-bold mb-1"><span>{{ m }}</span><span>{{ formatIDR(amt) }} ({{ pct(amt) }}%)</span></div>
            <div class="h-2.5 bg-stone-100 rounded-full overflow-hidden"><div class="h-full bg-amber-800 rounded-full" :style="{ width: pct(amt) + '%' }"></div></div>
          </div>
        </div>
        <div class="lg:col-span-2 bg-white border border-stone-200 rounded-2xl p-5 shadow-sm overflow-x-auto">
          <h3 class="font-black text-stone-900 mb-3">Daftar Transaksi</h3>
          <table class="w-full text-xs">
            <thead><tr class="text-left text-stone-400 uppercase text-[10px] tracking-wider">
              <th class="py-2">No. Nota</th><th>Waktu</th><th>Kasir</th><th>Item</th><th>Bayar</th><th class="text-right">Total</th></tr></thead>
            <tbody>
              <tr v-for="t in r.transactions" :key="t.id" class="border-t border-stone-100 align-top">
                <td class="py-2.5 font-bold">{{ t.id }}</td>
                <td class="text-stone-500">{{ formatDateTime(t.timestamp) }}</td>
                <td>{{ t.cashierName }}</td>
                <td class="text-stone-600 max-w-[240px]">{{ t.items.map((i) => `${i.name} (${i.quantity}x)`).join(', ') }}</td>
                <td><span :class="['px-2 py-0.5 rounded-full font-bold text-[10px]', badge(t.paymentMethod)]">{{ t.paymentMethod }}</span></td>
                <td class="text-right font-extrabold">{{ formatIDR(t.total) }}</td>
              </tr>
              <tr v-if="!r.transactions.length"><td colspan="6" class="py-8 text-center text-stone-400">Tidak ada transaksi pada periode yang dipilih</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </section>
</template>
