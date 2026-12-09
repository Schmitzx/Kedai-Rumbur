<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import Modal from '../components/Modal.vue';
import { api } from '../lib/api';
import { state, showToast } from '../lib/store';
import { Sound } from '../lib/sound';

const route = useRoute();
const materials = ref([]);
const search = ref('');
const cat = ref('Semua');
const lowOnly = ref(route.query.low === '1');
const canEdit = computed(() => state.user.role === 'owner');

const restock = ref(null); const restockQty = ref(100);
const form = ref(null); // bahan yang sedang ditambah/diedit
const busy = ref(false);

const load = async () => { try { materials.value = await api.get('/materials'); } catch (e) { showToast(e.message, 'error'); } };
onMounted(load);

const isLow = (m) => m.stock <= m.minStock;
const categories = computed(() => ['Semua', ...new Set(materials.value.map((m) => m.category))]);
const lowCount = computed(() => materials.value.filter(isLow).length);
const list = computed(() => materials.value.filter((m) =>
  (cat.value === 'Semua' || m.category === cat.value) &&
  (!lowOnly.value || isLow(m)) &&
  m.name.toLowerCase().includes(search.value.toLowerCase().trim())));

const fmt = (n) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });

async function doRestock() {
  busy.value = true;
  try {
    await api.post(`/materials/${restock.value.id}/restock`, { amount: Number(restockQty.value) });
    Sound.success(); showToast(`Stok ${restock.value.name} bertambah ${fmt(restockQty.value)} ${restock.value.unit}`, 'success');
    restock.value = null; await load();
  } catch (e) { Sound.error(); showToast(e.message, 'error'); } finally { busy.value = false; }
}
const openAdd = () => (form.value = { id: null, name: '', category: 'Biji Kopi', unit: 'g', stock: 0, minStock: 0, costPerUnit: 0 });
const openEdit = (m) => (form.value = { ...m });
async function saveForm() {
  busy.value = true;
  const f = form.value;
  const body = { name: f.name, category: f.category, unit: f.unit, stock: Number(f.stock), minStock: Number(f.minStock), costPerUnit: Number(f.costPerUnit) };
  try {
    f.id ? await api.put(`/materials/${f.id}`, body) : await api.post('/materials', body);
    Sound.success(); showToast('Bahan baku berhasil disimpan', 'success'); form.value = null; await load();
  } catch (e) { Sound.error(); showToast(e.message, 'error'); } finally { busy.value = false; }
}
async function remove(m) {
  if (!confirm(`Hapus bahan "${m.name}"? Bahan ini juga akan terhapus dari semua resep.`)) return;
  try { await api.del(`/materials/${m.id}`); showToast('Bahan baku dihapus', 'info'); await load(); } catch (e) { showToast(e.message, 'error'); }
}
</script>

<template>
  <section class="p-6 space-y-5 max-w-7xl mx-auto">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-black text-stone-900 tracking-tight">Manajemen Stok Bahan Baku</h1>
        <p class="text-xs text-stone-500 mt-0.5">Stok berkurang otomatis setiap transaksi (sesuai resep/BOM). {{ canEdit ? '' : 'Mode lihat saja — hanya Owner yang dapat mengubah stok.' }}</p>
      </div>
      <button v-if="canEdit" class="px-4 py-2 bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold rounded-xl shadow-md" @click="openAdd">+ Tambah Bahan Baku</button>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <input v-model="search" placeholder="Cari bahan baku..." class="px-3.5 py-2 border border-stone-300 rounded-xl text-sm bg-white w-60 focus:outline-none focus:border-amber-900" />
      <button v-for="c in categories" :key="c" :class="['px-3 py-1.5 rounded-xl text-xs font-bold transition-all', cat === c ? 'bg-amber-900 text-white' : 'bg-warm-100 hover:bg-warm-200 text-stone-700']" @click="cat = c">{{ c }}</button>
      <button :class="['px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ml-auto', lowOnly ? 'bg-rose-700 text-white border-rose-700' : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100']" @click="lowOnly = !lowOnly">
        ⚠ Stok Menipis ({{ lowCount }})
      </button>
    </div>

    <div class="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-x-auto">
      <table class="w-full text-sm">
        <thead><tr class="text-left text-stone-400 uppercase text-[10px] tracking-wider bg-stone-50">
          <th class="px-4 py-3">Bahan Baku</th><th>Kategori</th><th class="text-right">Stok</th><th class="text-right">Batas Min.</th><th class="text-right">Harga Modal</th><th>Status</th><th v-if="canEdit" class="text-right px-4">Aksi</th></tr></thead>
        <tbody>
          <tr v-for="m in list" :key="m.id" :class="['border-t border-stone-100', isLow(m) ? 'bg-rose-50/40' : '']">
            <td class="px-4 py-3 font-bold text-stone-900">{{ m.name }}</td>
            <td class="text-stone-500 text-xs">{{ m.category }}</td>
            <td :class="['text-right font-black', isLow(m) ? 'text-rose-700' : 'text-stone-900']">{{ fmt(m.stock) }} <span class="text-xs font-semibold text-stone-400">{{ m.unit }}</span></td>
            <td class="text-right text-stone-500">{{ fmt(m.minStock) }} {{ m.unit }}</td>
            <td class="text-right text-stone-500">Rp {{ fmt(m.costPerUnit) }}/{{ m.unit }}</td>
            <td><span :class="['px-2 py-0.5 rounded-full text-[10px] font-bold', isLow(m) ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800']">{{ isLow(m) ? 'MENIPIS' : 'AMAN' }}</span></td>
            <td v-if="canEdit" class="text-right px-4 whitespace-nowrap">
              <button class="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold rounded-lg" @click="restock = m; restockQty = 100">+ Restock</button>
              <button class="px-2 py-1 text-xs font-bold text-stone-500 hover:text-stone-900" @click="openEdit(m)">Edit</button>
              <button class="px-2 py-1 text-xs font-bold text-rose-500 hover:text-rose-800" @click="remove(m)">Hapus</button>
            </td>
          </tr>
          <tr v-if="!list.length"><td colspan="7" class="py-10 text-center text-stone-400">Tidak ada bahan baku yang cocok.</td></tr>
        </tbody>
      </table>
    </div>

    <Modal v-if="restock" width="max-w-sm" @close="restock = null">
      <form class="p-6 space-y-4" @submit.prevent="doRestock">
        <div><h3 class="text-lg font-black text-stone-900">Restock Cepat</h3><p class="text-xs text-stone-500">{{ restock.name }} — stok saat ini {{ fmt(restock.stock) }} {{ restock.unit }}</p></div>
        <div class="flex gap-2">
          <button v-for="q in [50, 100, 500, 1000]" :key="q" type="button" class="flex-1 py-1.5 text-xs font-bold bg-warm-100 hover:bg-warm-200 rounded-lg" @click="restockQty = q">+{{ q }}</button>
        </div>
        <div class="relative"><input v-model="restockQty" type="number" min="1" step="any" required class="w-full px-4 py-2.5 border border-stone-300 rounded-xl font-bold focus:outline-none focus:border-amber-900" /><span class="absolute right-4 top-3 text-xs font-bold text-stone-400">{{ restock.unit }}</span></div>
        <div class="flex justify-end gap-2">
          <button type="button" class="px-4 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl" @click="restock = null">Batal</button>
          <button :disabled="busy" class="px-5 py-2.5 bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold rounded-xl disabled:opacity-50">Tambah Stok</button>
        </div>
      </form>
    </Modal>

    <Modal v-if="form" @close="form = null">
      <form class="p-6 space-y-3" @submit.prevent="saveForm">
        <h3 class="text-lg font-black text-stone-900">{{ form.id ? 'Edit' : 'Tambah' }} Bahan Baku</h3>
        <input v-model="form.name" required placeholder="Nama bahan (mis. Biji Kopi Arabica)" class="w-full px-4 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900" />
        <div class="grid grid-cols-2 gap-3">
          <input v-model="form.category" required list="mat-cats" placeholder="Kategori" class="px-4 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900" />
          <datalist id="mat-cats"><option v-for="c in categories.slice(1)" :key="c" :value="c" /></datalist>
          <select v-model="form.unit" class="px-4 py-2.5 border border-stone-300 rounded-xl text-sm bg-white focus:outline-none focus:border-amber-900"><option>g</option><option>ml</option><option>pcs</option><option>botol</option></select>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <label class="text-[11px] font-bold text-stone-600">Stok<input v-model="form.stock" type="number" min="0" step="any" required class="mt-1 w-full px-3 py-2 border border-stone-300 rounded-xl text-sm font-normal focus:outline-none focus:border-amber-900" /></label>
          <label class="text-[11px] font-bold text-stone-600">Batas Minimum<input v-model="form.minStock" type="number" min="0" step="any" required class="mt-1 w-full px-3 py-2 border border-stone-300 rounded-xl text-sm font-normal focus:outline-none focus:border-amber-900" /></label>
          <label class="text-[11px] font-bold text-stone-600">Harga Modal / unit<input v-model="form.costPerUnit" type="number" min="0" step="any" required class="mt-1 w-full px-3 py-2 border border-stone-300 rounded-xl text-sm font-normal focus:outline-none focus:border-amber-900" /></label>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="px-4 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl" @click="form = null">Batal</button>
          <button :disabled="busy" class="px-5 py-2.5 bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold rounded-xl disabled:opacity-50">Simpan</button>
        </div>
      </form>
    </Modal>
  </section>
</template>
