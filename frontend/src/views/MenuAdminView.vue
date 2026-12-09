<script setup>
import { ref, computed, onMounted } from 'vue';
import Modal from '../components/Modal.vue';
import { api } from '../lib/api';
import { showToast } from '../lib/store';
import { formatIDR, onImgError } from '../lib/utils';
import { Sound } from '../lib/sound';

const products = ref([]);
const search = ref('');
const form = ref(null);
const busy = ref(false);
const CATS = ['Espresso Based', 'Manual Brew', 'Non-Coffee', 'Snacks / Pastry'];

const load = async () => { try { products.value = await api.get('/products'); } catch (e) { showToast(e.message, 'error'); } };
onMounted(load);
const list = computed(() => products.value.filter((p) => (p.name + p.category).toLowerCase().includes(search.value.toLowerCase().trim())));

const openAdd = () => (form.value = { id: null, name: '', category: CATS[0], price: 20000, available: true, image: '', description: '' });
const openEdit = (p) => (form.value = { ...p });

// Kompres foto di browser (maks 640px, JPEG) sebelum dikirim ke server
function compress(file, maxW = 640, quality = 0.85) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('File yang dipilih bukan gambar.'));
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, maxW / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Gagal memproses gambar.'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}
async function onFile(e) {
  try { form.value.image = await compress(e.target.files[0]); Sound.click(); showToast('Foto berhasil dipilih', 'success'); }
  catch (err) { showToast(err.message, 'error'); }
}

async function save() {
  busy.value = true;
  const f = form.value;
  const body = { name: f.name, category: f.category, price: Number(f.price), available: f.available, image: f.image, description: f.description };
  try {
    f.id ? await api.put(`/products/${f.id}`, body) : await api.post('/products', body);
    Sound.success(); showToast('Menu berhasil disimpan', 'success'); form.value = null; await load();
  } catch (e) { Sound.error(); showToast(e.message, 'error'); } finally { busy.value = false; }
}
async function toggle(p) {
  try { await api.patch(`/products/${p.id}/availability`, { available: !p.available }); p.available = !p.available; Sound.click(); }
  catch (e) { showToast(e.message, 'error'); }
}
async function remove(p) {
  if (!confirm(`Hapus menu "${p.name}"? Resepnya ikut terhapus (riwayat transaksi tetap tersimpan).`)) return;
  try { await api.del(`/products/${p.id}`); showToast('Menu dihapus', 'info'); await load(); } catch (e) { showToast(e.message, 'error'); }
}
</script>

<template>
  <section class="p-6 space-y-5 max-w-7xl mx-auto">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-black text-stone-900 tracking-tight">Kelola Katalog Menu</h1>
        <p class="text-xs text-stone-500 mt-0.5">Tambah, ubah, hapus menu, unggah foto, dan atur status Tersedia / Habis (langsung berlaku di kasir)</p>
      </div>
      <div class="flex gap-2">
        <input v-model="search" placeholder="Cari menu..." class="px-3.5 py-2 border border-stone-300 rounded-xl text-sm bg-white w-52 focus:outline-none focus:border-amber-900" />
        <button class="px-4 py-2 bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold rounded-xl shadow-md" @click="openAdd">+ Tambah Menu</button>
      </div>
    </div>

    <div class="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-x-auto">
      <table class="w-full text-sm">
        <thead><tr class="text-left text-stone-400 uppercase text-[10px] tracking-wider bg-stone-50"><th class="px-4 py-3">Menu</th><th>Kategori</th><th class="text-right">Harga</th><th>Status</th><th class="text-right px-4">Aksi</th></tr></thead>
        <tbody>
          <tr v-for="p in list" :key="p.id" class="border-t border-stone-100">
            <td class="px-4 py-2.5"><div class="flex items-center gap-3"><img :src="p.image" class="w-12 h-12 rounded-xl object-cover bg-stone-100" @error="onImgError" /><div><p class="font-bold text-stone-900">{{ p.name }}</p><p class="text-[11px] text-stone-500 max-w-xs truncate">{{ p.description }}</p></div></div></td>
            <td class="text-xs text-stone-600">{{ p.category }}</td>
            <td class="text-right font-extrabold text-amber-950">{{ formatIDR(p.price) }}</td>
            <td><button :class="['px-2.5 py-1 rounded-full text-[10px] font-bold', p.available ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-rose-100 text-rose-800 hover:bg-rose-200']" title="Klik untuk ubah status" @click="toggle(p)">{{ p.available ? 'TERSEDIA' : 'HABIS' }}</button></td>
            <td class="text-right px-4 whitespace-nowrap">
              <button class="px-2 py-1 text-xs font-bold text-stone-500 hover:text-stone-900" @click="openEdit(p)">Edit</button>
              <button class="px-2 py-1 text-xs font-bold text-rose-500 hover:text-rose-800" @click="remove(p)">Hapus</button>
            </td>
          </tr>
          <tr v-if="!list.length"><td colspan="5" class="py-10 text-center text-stone-400">Menu tidak ditemukan.</td></tr>
        </tbody>
      </table>
    </div>

    <Modal v-if="form" @close="form = null">
      <form class="p-6 space-y-3 max-h-[88vh] overflow-y-auto" @submit.prevent="save">
        <h3 class="text-lg font-black text-stone-900">{{ form.id ? 'Edit' : 'Tambah' }} Menu</h3>
        <input v-model="form.name" required placeholder="Nama menu" class="w-full px-4 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900" />
        <div class="grid grid-cols-2 gap-3">
          <select v-model="form.category" class="px-4 py-2.5 border border-stone-300 rounded-xl text-sm bg-white focus:outline-none focus:border-amber-900"><option v-for="c in CATS" :key="c">{{ c }}</option></select>
          <input v-model="form.price" type="number" min="0" step="500" required placeholder="Harga (Rp)" class="px-4 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900" />
        </div>
        <textarea v-model="form.description" rows="2" maxlength="255" placeholder="Deskripsi singkat" class="w-full px-4 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900"></textarea>
        <div>
          <p class="text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Foto Produk</p>
          <div v-if="form.image" class="relative">
            <img :src="form.image" class="w-full h-44 object-cover rounded-xl border border-stone-200" @error="onImgError" />
            <div class="absolute bottom-2 right-2 flex gap-2">
              <label class="px-3 py-1.5 bg-white/90 hover:bg-white text-xs font-bold rounded-lg cursor-pointer shadow">Ganti<input type="file" accept="image/*" class="hidden" @change="onFile" /></label>
              <button type="button" class="px-3 py-1.5 bg-rose-600 text-white text-xs font-bold rounded-lg shadow" @click="form.image = ''">Hapus</button>
            </div>
          </div>
          <label v-else class="flex flex-col items-center justify-center h-32 border-2 border-dashed border-stone-300 rounded-xl text-stone-500 hover:border-amber-800 hover:bg-amber-50/40 cursor-pointer">
            <span class="text-2xl">📷</span><span class="text-xs font-bold">Klik untuk unggah foto (dari komputer / kamera HP)</span>
            <input type="file" accept="image/*" class="hidden" @change="onFile" />
          </label>
        </div>
        <label class="flex items-center gap-2 text-sm font-bold text-stone-800"><input v-model="form.available" type="checkbox" class="w-4 h-4 accent-amber-900" /> Tersedia dijual</label>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="px-4 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl" @click="form = null">Batal</button>
          <button :disabled="busy" class="px-5 py-2.5 bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold rounded-xl disabled:opacity-50">Simpan Menu</button>
        </div>
      </form>
    </Modal>
  </section>
</template>
