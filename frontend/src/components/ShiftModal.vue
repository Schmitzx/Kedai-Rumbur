<script setup>
import { ref, computed } from 'vue';
import Modal from './Modal.vue';
import { api } from '../lib/api';
import { state, showToast, refreshShift } from '../lib/store';
import { formatIDR, formatDateTime } from '../lib/utils';
import { Sound } from '../lib/sound';

const emit = defineEmits(['close']);
const shift = computed(() => state.shift);
const isOpen = computed(() => !!shift.value?.isOpen);
const startingCash = ref(250000);
const notes = ref('');
const actual = ref(shift.value?.expectedCash ?? 0);
const busy = ref(false);

const diff = computed(() => (Number(actual.value) || 0) - (shift.value?.expectedCash || 0));
const diffBox = computed(() =>
  diff.value === 0 ? ['bg-emerald-50 border-emerald-200 text-emerald-800', 'Rp 0 (Sesuai / Pass)']
  : diff.value > 0 ? ['bg-sky-50 border-sky-200 text-sky-800', `+${formatIDR(diff.value)} (Kelebihan Kas)`]
  : ['bg-rose-50 border-rose-200 text-rose-800', `${formatIDR(diff.value)} (Kekurangan Kas)`]);

async function openShift() {
  busy.value = true;
  try {
    await api.post('/shifts/open', { startingCash: Number(startingCash.value) || 0, notes: notes.value });
    await refreshShift(); Sound.success();
    showToast(`Shift dibuka dengan modal ${formatIDR(startingCash.value)}`, 'success');
    emit('close');
  } catch (e) { Sound.error(); showToast(e.message, 'error'); } finally { busy.value = false; }
}
async function closeShift() {
  if (!confirm(`Yakin menutup shift? Uang fisik dilaporkan: ${formatIDR(actual.value)}`)) return;
  busy.value = true;
  try {
    await api.post('/shifts/close', { actualCash: Number(actual.value) || 0 });
    await refreshShift(); Sound.success();
    showToast('Shift berhasil ditutup dan direkap.', 'success');
    emit('close');
  } catch (e) { Sound.error(); showToast(e.message, 'error'); } finally { busy.value = false; }
}
</script>

<template>
  <Modal width="max-w-md" @close="emit('close')">
    <!-- BUKA SHIFT -->
    <form v-if="!isOpen" class="p-6 space-y-4" @submit.prevent="openShift">
      <div>
        <h3 class="text-lg font-black text-stone-900">Buka Shift Kasir</h3>
        <p class="text-xs text-stone-500">Masukkan modal awal (cash float) yang ada di laci kasir.</p>
      </div>
      <div v-if="shift && !shift.isOpen" class="text-xs bg-stone-50 border border-stone-200 rounded-xl p-3 text-stone-600">
        Shift terakhir ditutup {{ formatDateTime(shift.closedAt) }} — selisih kas:
        <b :class="shift.discrepancy < 0 ? 'text-rose-700' : 'text-emerald-700'">{{ formatIDR(shift.discrepancy) }}</b>
      </div>
      <div>
        <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Modal Awal Laci (Rp)</label>
        <input v-model="startingCash" type="number" min="0" step="1000" required class="w-full px-4 py-2.5 border border-stone-300 rounded-xl font-bold focus:outline-none focus:border-amber-900" />
      </div>
      <div>
        <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Catatan (opsional)</label>
        <input v-model="notes" type="text" placeholder="Contoh: Pecahan 20k x 5, 10k x 10" class="w-full px-4 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900" />
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" class="px-4 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl" @click="emit('close')">Batal</button>
        <button type="submit" :disabled="busy" class="px-5 py-2.5 bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold rounded-xl disabled:opacity-50">Buka Shift & Aktifkan Laci</button>
      </div>
    </form>

    <!-- TUTUP SHIFT -->
    <div v-else class="p-6 space-y-4">
      <div>
        <h3 class="text-lg font-black text-stone-900">Tutup Shift & Rekonsiliasi Kas</h3>
        <p class="text-xs text-stone-500">Dibuka {{ formatDateTime(shift.openedAt) }} oleh {{ shift.openedBy }}</p>
      </div>
      <div class="rounded-2xl border border-stone-200 divide-y divide-stone-100 text-sm">
        <div class="flex justify-between p-3"><span class="text-stone-600">Modal awal laci</span><b>{{ formatIDR(shift.startingCash) }}</b></div>
        <div class="flex justify-between p-3"><span class="text-stone-600">Penjualan tunai</span><b>{{ formatIDR(shift.cashSales) }}</b></div>
        <div class="flex justify-between p-3"><span class="text-stone-600">Penjualan non-tunai (QRIS/Transfer/E-Wallet)</span><b>{{ formatIDR(shift.nonCashSales) }}</b></div>
        <div class="flex justify-between p-3 bg-amber-50/60"><span class="font-bold text-amber-950">Seharusnya ada di laci</span><b class="text-amber-950">{{ formatIDR(shift.expectedCash) }}</b></div>
      </div>
      <div>
        <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Uang Fisik Riil di Laci (Rp)</label>
        <input v-model="actual" type="number" min="0" class="w-full px-4 py-2.5 border border-stone-300 rounded-xl font-bold text-lg focus:outline-none focus:border-amber-900" />
      </div>
      <div :class="['p-3 rounded-xl border text-xs font-bold flex items-center justify-between', diffBox[0]]">
        <span>Selisih Kas</span><span>{{ diffBox[1] }}</span>
      </div>
      <div class="flex justify-between gap-2 pt-1">
        <button class="px-3 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl" @click="emit('close')">Kembali</button>
        <button :disabled="busy" class="px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-xl disabled:opacity-50" @click="closeShift">Konfirmasi Tutup Shift</button>
      </div>
    </div>
  </Modal>
</template>
