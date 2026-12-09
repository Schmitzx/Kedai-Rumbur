<script setup>
import Modal from './Modal.vue';
import { formatIDR, formatDateTime } from '../lib/utils';
import { showToast } from '../lib/store';
import { Sound } from '../lib/sound';

// ====== UBAH DATA KEDAI DI SINI (muncul di struk) ======
const SHOP = { name: 'KEDAI RUMBUR', tagline: 'Artisanal Coffee & Roastery', address: 'Jl. Senopati No. 42, Jakarta Selatan', phone: 'Telp: 0812-8899-2345', footer: 'Follow Instagram: @kedairumbur' };
// ========================================================

const props = defineProps({ result: { type: Object, required: true } });
const emit = defineEmits(['close']);
const trx = props.result.transaction;
const fmtQty = (n) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 2 });

function print() { Sound.click(); window.print(); }
function whatsapp() {
  const phone = prompt('Masukkan Nomor WhatsApp Pelanggan (contoh: 08123456789):', '');
  if (!phone) return;
  let p = phone.replace(/[^0-9]/g, ''); if (p.startsWith('0')) p = '62' + p.slice(1);
  const lines = trx.items.map((i) => `- ${i.name} (${i.quantity}x) = ${formatIDR(i.subtotal)}`).join('\n');
  const text = `*STRUK DIGITAL ${SHOP.name}*\nNo: ${trx.id} (${trx.orderNumber})\nWaktu: ${formatDateTime(trx.timestamp)}\nPelanggan: ${trx.customerName}\n-------------\n${lines}\n-------------\nSubtotal: ${formatIDR(trx.subtotal)}\nPB1 10%: ${formatIDR(trx.tax)}\n*TOTAL: ${formatIDR(trx.total)}*\nMetode: ${trx.paymentMethod}\n\nTerima kasih! ☕`;
  showToast('Membuka WhatsApp...', 'success');
  window.open(`https://api.whatsapp.com/send?phone=${p}&text=${encodeURIComponent(text)}`, '_blank');
}
</script>

<template>
  <Modal @close="emit('close')">
    <div class="p-6 max-h-[88vh] overflow-y-auto">
      <div class="text-center pb-4 mb-4 border-b border-stone-200">
        <div class="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-2 text-2xl">✔</div>
        <h3 class="text-lg font-black text-stone-900">Transaksi Berhasil!</h3>
        <p class="text-xs text-stone-500">Struk siap dicetak & stok bahan baku telah otomatis terpotong</p>
      </div>

      <div v-if="result.deductions.length" class="mb-4 p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs space-y-1.5">
        <div class="font-bold text-amber-950">🧪 Otomatisasi Stok Bahan Baku (BOM Deduksi):</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-stone-600">
          <div v-for="d in result.deductions" :key="d.materialName">• <b class="text-stone-900">{{ d.materialName }}</b>: <b class="text-rose-700">-{{ fmtQty(d.amount) }} {{ d.unit }}</b> (sisa {{ fmtQty(d.remaining) }})</div>
        </div>
      </div>

      <div id="printable-thermal-receipt" class="receipt-paper mx-auto border border-stone-300 p-5 rounded-lg max-w-xs text-[11px] text-stone-800">
        <div class="text-center pb-3 border-b border-dashed border-stone-400">
          <h2 class="text-base font-black tracking-wider">{{ SHOP.name }}</h2>
          <p class="text-[10px] text-stone-600">{{ SHOP.tagline }}</p>
          <p class="text-[9px] text-stone-500">{{ SHOP.address }}</p><p class="text-[9px] text-stone-500">{{ SHOP.phone }}</p>
        </div>
        <div class="py-2 border-b border-dashed border-stone-400 text-[10px] space-y-0.5">
          <div class="flex justify-between"><span>No. Nota:</span><b>{{ trx.id }} ({{ trx.orderNumber }})</b></div>
          <div class="flex justify-between"><span>Waktu:</span><span>{{ formatDateTime(trx.timestamp) }}</span></div>
          <div class="flex justify-between"><span>Kasir:</span><span>{{ trx.cashierName }}</span></div>
          <div class="flex justify-between"><span>Pelanggan:</span><span>{{ trx.customerName }} ({{ trx.orderType }})</span></div>
        </div>
        <div class="py-2.5 border-b border-dashed border-stone-400 space-y-2">
          <div v-for="(i, idx) in trx.items" :key="idx">
            <div class="flex justify-between font-bold"><span class="truncate max-w-[170px]">{{ i.name }}</span><span>{{ formatIDR(i.subtotal) }}</span></div>
            <div class="text-[9px] text-stone-500 flex justify-between"><span>{{ i.quantity }} x {{ formatIDR(i.unitPrice) }}</span><span>{{ [i.modifiers.size !== 'Regular' ? i.modifiers.size : '', i.modifiers.milk === 'Oat Milk' ? 'Oat' : '', i.modifiers.extraShot ? '+Shot' : ''].filter(Boolean).join(' • ') }}</span></div>
            <div v-if="i.modifiers.notes" class="text-[8px] italic text-stone-500">Note: {{ i.modifiers.notes }}</div>
          </div>
        </div>
        <div class="py-2 border-b border-dashed border-stone-400 space-y-1">
          <div class="flex justify-between"><span>Subtotal:</span><span>{{ formatIDR(trx.subtotal) }}</span></div>
          <div class="flex justify-between"><span>PB1 / Pajak (10%):</span><span>{{ formatIDR(trx.tax) }}</span></div>
          <div class="flex justify-between text-sm font-black pt-1 border-t border-stone-300"><span>TOTAL:</span><span>{{ formatIDR(trx.total) }}</span></div>
        </div>
        <div class="py-2 border-b border-dashed border-stone-400 space-y-0.5 text-[10px]">
          <div class="flex justify-between"><span>Metode:</span><b>{{ trx.paymentMethod }}</b></div>
          <div class="flex justify-between"><span>Bayar:</span><span>{{ formatIDR(trx.cashReceived) }}</span></div>
          <div class="flex justify-between"><span>Kembalian:</span><span>{{ formatIDR(trx.change) }}</span></div>
        </div>
        <div class="text-center pt-3 text-[9px] text-stone-500 space-y-0.5"><p class="font-bold text-stone-700">Terima Kasih atas Kunjungan Anda!</p><p>{{ SHOP.footer }}</p></div>
      </div>

      <div class="pt-5 flex flex-wrap items-center justify-between gap-2">
        <div class="flex gap-2">
          <button class="px-4 py-2.5 bg-stone-900 hover:bg-black text-white font-bold rounded-xl text-xs" @click="print">🖨 Cetak Struk</button>
          <button class="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs" @click="whatsapp">Kirim WA</button>
        </div>
        <button class="px-5 py-2.5 bg-amber-900 hover:bg-amber-950 text-white font-bold rounded-xl text-xs" @click="emit('close')">Selesai / Transaksi Baru →</button>
      </div>
    </div>
  </Modal>
</template>
