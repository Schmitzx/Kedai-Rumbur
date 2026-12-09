<script setup>
import { ref, computed, onMounted } from 'vue';
import { api } from '../lib/api';
import { showToast } from '../lib/store';
import { formatIDR, onImgError } from '../lib/utils';
import { Sound } from '../lib/sound';

const products = ref([]), materials = ref([]), recipes = ref({});
const selectedId = ref(null);
const search = ref('');
const draft = ref([]); // [{materialId, quantity}] resep yang sedang diedit
const dirty = ref(false);
const addMat = ref(''), addQty = ref(1);
const busy = ref(false);

onMounted(async () => {
  try {
    [products.value, materials.value, recipes.value] = await Promise.all([api.get('/products'), api.get('/materials'), api.get('/recipes')]);
    if (products.value.length) select(products.value[0].id);
  } catch (e) { showToast(e.message, 'error'); }
});

function select(id) {
  if (dirty.value && !confirm('Perubahan resep belum disimpan. Pindah menu dan buang perubahan?')) return;
  selectedId.value = id;
  draft.value = JSON.parse(JSON.stringify(recipes.value[id] || []));
  dirty.value = false; addMat.value = ''; addQty.value = 1; Sound.click();
}
const product = computed(() => products.value.find((p) => p.id === selectedId.value));
const matOf = (id) => materials.value.find((m) => m.id === id);
const list = computed(() => products.value.filter((p) => p.name.toLowerCase().includes(search.value.toLowerCase().trim())));
const nameOf = (r) => matOf(r.materialId)?.name || '(bahan dihapus)';
const unitOf = (r) => matOf(r.materialId)?.unit || '';
const costOf = (r) => (matOf(r.materialId)?.costPerUnit || 0) * (Number(r.quantity) || 0);
const hpp = computed(() => Math.round(draft.value.reduce((s, r) => s + costOf(r), 0)));
const margin = computed(() => (product.value?.price > 0 ? Math.round(((product.value.price - hpp.value) / product.value.price) * 100) : 0));
const available = computed(() => materials.value.filter((m) => !draft.value.some((r) => r.materialId === m.id)));

const touch = () => (dirty.value = true);
const removeRow = (id) => { draft.value = draft.value.filter((r) => r.materialId !== id); touch(); Sound.click(); };
function addRow() {
  if (!addMat.value || Number(addQty.value) <= 0) { showToast('Pilih bahan dan isi takaran lebih dari 0.', 'error'); return; }
  draft.value.push({ materialId: Number(addMat.value), quantity: Number(addQty.value) });
  addMat.value = ''; addQty.value = 1; touch(); Sound.click();
}
async function save() {
  busy.value = true;
  try {
    const items = draft.value.map((r) => ({ materialId: r.materialId, quantity: Number(r.quantity) }));
    await api.put(`/recipes/${selectedId.value}`, { items });
    recipes.value[selectedId.value] = items; dirty.value = false;
    Sound.success(); showToast(`Resep "${product.value.name}" berhasil disimpan`, 'success');
  } catch (e) { Sound.error(); showToast(e.message, 'error'); } finally { busy.value = false; }
}
</script>

<template>
  <section class="p-6 space-y-5 max-w-7xl mx-auto">
    <div>
      <h1 class="text-2xl font-black text-stone-900 tracking-tight">Pemetaan Resep (Bill of Materials)</h1>
      <p class="text-xs text-stone-500 mt-0.5">Atur komposisi bahan per menu. Resep inilah yang dipakai sistem untuk memotong stok otomatis & menghitung HPP.</p>
    </div>
    <div class="grid lg:grid-cols-3 gap-4">
      <!-- Daftar menu -->
      <div class="bg-white border border-stone-200 rounded-2xl p-3 shadow-sm space-y-2 max-h-[75vh] overflow-y-auto">
        <input v-model="search" placeholder="Cari menu..." class="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900" />
        <button v-for="p in list" :key="p.id" :class="['w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all', p.id === selectedId ? 'border-amber-900 bg-amber-50' : 'border-transparent hover:bg-stone-50']" @click="select(p.id)">
          <img :src="p.image" class="w-11 h-11 rounded-lg object-cover bg-stone-100" @error="onImgError" />
          <div class="min-w-0"><p class="text-sm font-bold text-stone-900 truncate">{{ p.name }}</p><p class="text-[11px] text-stone-500">{{ p.category }} • {{ (recipes[p.id] || []).length }} bahan</p></div>
        </button>
      </div>

      <!-- Detail resep -->
      <div v-if="product" class="lg:col-span-2 space-y-4">
        <div class="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <img :src="product.image" class="w-16 h-16 rounded-xl object-cover" @error="onImgError" />
          <div class="flex-1"><h2 class="text-lg font-black text-stone-900">{{ product.name }}</h2><p class="text-sm font-bold text-amber-950">Harga jual {{ formatIDR(product.price) }}</p></div>
          <div class="grid grid-cols-2 gap-3 text-center">
            <div class="bg-stone-50 rounded-xl px-4 py-2"><p class="text-[10px] font-bold text-stone-500 uppercase">HPP / porsi</p><p class="font-black text-stone-900">{{ formatIDR(hpp) }}</p></div>
            <div :class="['rounded-xl px-4 py-2', margin >= 50 ? 'bg-emerald-50' : margin >= 30 ? 'bg-amber-50' : 'bg-rose-50']"><p class="text-[10px] font-bold text-stone-500 uppercase">Gross Margin</p><p class="font-black">{{ margin }}%</p></div>
          </div>
        </div>

        <div class="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-x-auto">
          <table class="w-full text-sm">
            <thead><tr class="text-left text-stone-400 uppercase text-[10px] tracking-wider bg-stone-50"><th class="px-4 py-3">Bahan</th><th>Takaran / porsi</th><th class="text-right">Biaya</th><th></th></tr></thead>
            <tbody>
              <tr v-for="r in draft" :key="r.materialId" class="border-t border-stone-100">
                <td class="px-4 py-2.5 font-bold text-stone-900">{{ nameOf(r) }}</td>
                <td><input v-model="r.quantity" type="number" min="0.01" step="any" class="w-24 px-2 py-1 border border-stone-300 rounded-lg text-sm font-bold focus:outline-none focus:border-amber-900" @input="touch" /> <span class="text-xs text-stone-500">{{ unitOf(r) }}</span></td>
                <td class="text-right text-stone-600">{{ formatIDR(Math.round(costOf(r))) }}</td>
                <td class="text-right px-4"><button class="text-rose-500 hover:text-rose-800 text-xs font-bold" @click="removeRow(r.materialId)">Hapus</button></td>
              </tr>
              <tr v-if="!draft.length"><td colspan="4" class="py-8 text-center text-stone-400">Menu ini belum punya resep — stok tidak akan terpotong.</td></tr>
            </tbody>
          </table>
          <div class="flex flex-wrap items-center gap-2 p-3 border-t border-stone-200 bg-stone-50/60">
            <select v-model="addMat" class="flex-1 min-w-[180px] px-3 py-2 border border-stone-300 rounded-xl text-sm bg-white focus:outline-none focus:border-amber-900">
              <option value="">+ Tambah bahan ke resep...</option>
              <option v-for="m in available" :key="m.id" :value="m.id">{{ m.name }} ({{ m.unit }})</option>
            </select>
            <input v-model="addQty" type="number" min="0.01" step="any" class="w-24 px-3 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900" />
            <button class="px-4 py-2 bg-stone-900 hover:bg-black text-white text-xs font-bold rounded-xl" @click="addRow">Tambah</button>
          </div>
        </div>

        <div class="flex justify-end items-center gap-3">
          <span v-if="dirty" class="text-xs font-bold text-amber-700">● Ada perubahan belum disimpan</span>
          <button :disabled="!dirty || busy" class="px-6 py-2.5 bg-amber-900 hover:bg-amber-950 text-white font-bold text-sm rounded-xl shadow-md disabled:opacity-40" @click="save">Simpan Perubahan Resep</button>
        </div>
      </div>
    </div>
  </section>
</template>
