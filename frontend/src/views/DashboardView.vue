<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../lib/api';
import { showToast } from '../lib/store';
import { formatIDR, formatDateTime } from '../lib/utils';

const router = useRouter();
const d = ref(null);
const barColors = ['bg-amber-900', 'bg-amber-800', 'bg-amber-700', 'bg-amber-600', 'bg-stone-500'];
const maxQty = computed(() => Math.max(1, ...(d.value?.topProducts || []).map((p) => p.qty)));

onMounted(async () => {
  try { d.value = await api.get('/dashboard'); } catch (e) { showToast(e.message, 'error'); }
});
const badge = (m) => (m === 'Tunai' ? 'bg-emerald-100 text-emerald-800' : m === 'QRIS' ? 'bg-sky-100 text-sky-800' : 'bg-purple-100 text-purple-800');
</script>

<template>
  <section class="p-6 space-y-6 max-w-7xl mx-auto">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-black text-stone-900 tracking-tight">Dashboard Ringkasan Usaha</h1>
        <p class="text-xs text-stone-500 mt-0.5">Pemantauan omzet, pergerakan stok, dan performa menu kopi (data langsung dari database)</p>
      </div>
      <button class="px-4 py-2 bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold rounded-xl shadow-md" @click="router.push('/pos')">+ Buka Kasir POS</button>
    </div>

    <div v-if="!d" class="text-center text-stone-400 py-20">Memuat data...</div>
    <template v-else>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
          <p class="text-xs font-bold text-stone-500 uppercase tracking-wide">Pendapatan Hari Ini</p>
          <p class="text-2xl font-black text-stone-900 mt-1">{{ formatIDR(d.revenueToday) }}</p>
          <p v-if="d.trendVsYesterday !== null" :class="['text-xs font-bold mt-1', d.trendVsYesterday >= 0 ? 'text-emerald-700' : 'text-rose-700']">
            {{ d.trendVsYesterday >= 0 ? '▲ +' : '▼ ' }}{{ d.trendVsYesterday }}% dibanding kemarin
          </p>
          <p v-else class="text-xs text-stone-400 mt-1">Belum ada data kemarin untuk dibandingkan</p>
        </div>
        <div class="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
          <p class="text-xs font-bold text-stone-500 uppercase tracking-wide">Total Transaksi</p>
          <p class="text-2xl font-black text-stone-900 mt-1">{{ d.countToday }} pesanan</p>
          <p class="text-xs text-stone-400 mt-1">Pesanan selesai hari ini</p>
        </div>
        <div class="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
          <p class="text-xs font-bold text-stone-500 uppercase tracking-wide">Rata-rata Nilai Pesanan (AOV)</p>
          <p class="text-2xl font-black text-stone-900 mt-1">{{ formatIDR(d.aov) }}</p>
          <p class="text-xs text-stone-400 mt-1">Pendapatan ÷ jumlah transaksi</p>
        </div>
        <div class="bg-rose-50 border border-rose-200 rounded-2xl p-5 shadow-sm cursor-pointer hover:bg-rose-100 transition-colors" @click="router.push({ path: '/inventory', query: { low: '1' } })">
          <p class="text-xs font-bold text-rose-800 uppercase tracking-wide">⚠ Peringatan Stok Menipis</p>
          <p class="text-2xl font-black text-rose-700 mt-1">{{ d.lowStockCount }} bahan baku</p>
          <p class="text-xs text-rose-700/80 mt-1 font-semibold">Klik untuk lihat daftar →</p>
        </div>
      </div>

      <div class="grid lg:grid-cols-5 gap-4">
        <div class="lg:col-span-2 bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
          <h3 class="font-black text-stone-900">Menu Terlaris</h3>
          <p class="text-xs text-stone-500 mb-4">30 hari terakhir (jumlah porsi terjual)</p>
          <p v-if="!d.topProducts.length" class="text-sm text-stone-400 py-6 text-center">Belum ada penjualan.</p>
          <div v-for="(p, i) in d.topProducts" :key="p.name" class="mb-3">
            <div class="flex justify-between text-xs font-bold text-stone-800 mb-1"><span>{{ p.name }}</span><span>{{ p.qty }}</span></div>
            <div class="h-2.5 bg-stone-100 rounded-full overflow-hidden">
              <div :class="['h-full rounded-full', barColors[i]]" :style="{ width: Math.round((p.qty / maxQty) * 100) + '%' }"></div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-3 bg-white border border-stone-200 rounded-2xl p-5 shadow-sm overflow-x-auto">
          <h3 class="font-black text-stone-900">Aktivitas Transaksi Terakhir</h3>
          <p class="text-xs text-stone-500 mb-3">5 transaksi terbaru</p>
          <table class="w-full text-xs">
            <thead><tr class="text-left text-stone-400 uppercase text-[10px] tracking-wider">
              <th class="py-2">No. Nota</th><th>Waktu</th><th>Pesanan</th><th>Bayar</th><th class="text-right">Total</th></tr></thead>
            <tbody>
              <tr v-for="t in d.recent" :key="t.id" class="border-t border-stone-100">
                <td class="py-2.5 font-bold text-stone-900">{{ t.id }}</td>
                <td class="text-stone-500">{{ formatDateTime(t.timestamp) }}</td>
                <td class="text-stone-600 max-w-[220px] truncate">{{ t.items.map((i) => `${i.name} (${i.quantity}x)`).join(', ') }}</td>
                <td><span :class="['px-2 py-0.5 rounded-full font-bold text-[10px]', badge(t.paymentMethod)]">{{ t.paymentMethod }}</span></td>
                <td class="text-right font-extrabold text-stone-900">{{ formatIDR(t.total) }}</td>
              </tr>
              <tr v-if="!d.recent.length"><td colspan="5" class="py-6 text-center text-stone-400">Belum ada transaksi</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </section>
</template>
