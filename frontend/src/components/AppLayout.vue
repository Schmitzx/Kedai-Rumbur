<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import ShiftModal from './ShiftModal.vue';
import ChangePasswordModal from './ChangePasswordModal.vue';
import { state, logout, refreshShift, showToast } from '../lib/store';
import { Sound } from '../lib/sound';

const router = useRouter();
const route = useRoute();
const showShift = ref(false);
const showPwd = ref(false);

const nav = [
  { to: '/dashboard', label: 'Dashboard Owner', icon: '📊', owner: true },
  { to: '/pos', label: 'Kasir / POS Terminal', icon: '🧾' },
  { to: '/menu', label: 'Kelola Menu Kopi', icon: '☕', owner: true },
  { to: '/inventory', label: 'Manajemen Stok', icon: '📦' },
  { to: '/bom', label: 'Pemetaan Resep (BOM)', icon: '🧪', owner: true },
  { to: '/reports', label: 'Laporan & Analitik', icon: '📈', owner: true },
];
const items = computed(() => nav.filter((n) => !n.owner || state.user.role === 'owner'));
const isOwner = computed(() => state.user.role === 'owner');
const avatar = computed(() => (isOwner.value ? '👑' : '☕'));

onMounted(refreshShift);

function doLogout() {
  if (!confirm('Keluar dari sistem Kedai Rumbur POS?')) return;
  logout(); Sound.click(); showToast('Anda telah keluar dari sistem.', 'info'); router.push('/login');
}
const linkClass = (to) =>
  route.path === to
    ? 'bg-amber-900 text-white shadow-md shadow-amber-900/20'
    : 'text-stone-600 hover:text-amber-950 hover:bg-warm-100';
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header class="h-16 bg-white border-b border-stone-200 px-5 flex items-center justify-between sticky top-0 z-30">
      <div class="flex items-center gap-4">
        <router-link to="/" class="flex items-center gap-2.5">
          <div class="w-9 h-9 bg-amber-950 text-amber-100 rounded-xl flex items-center justify-center text-lg">☕</div>
          <div>
            <span class="font-black text-stone-950 text-base tracking-tight leading-none block">KEDAI RUMBUR</span>
            <span class="text-[10px] text-stone-400 font-semibold tracking-wider uppercase">Artisanal Coffee & Roastery</span>
          </div>
        </router-link>
        <div class="hidden sm:flex items-center gap-2 pl-4 border-l border-stone-200">
          <span class="text-xs font-bold text-stone-700">Cabang Utama</span>
          <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>Buka
          </span>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button
          :class="['text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 transition-colors',
            state.shift?.isOpen ? 'bg-emerald-100 text-emerald-900 border-emerald-200 hover:bg-emerald-200' : 'bg-rose-100 text-rose-900 border-rose-200 hover:bg-rose-200']"
          title="Klik untuk membuka / menutup shift kasir" @click="showShift = true">
          <span :class="['w-2 h-2 rounded-full animate-pulse', state.shift?.isOpen ? 'bg-emerald-500' : 'bg-rose-500']"></span>
          {{ state.shift?.isOpen ? 'Shift Kasir Aktif' : 'Shift Ditutup — Klik untuk Buka' }}
        </button>
        <div class="flex items-center gap-2 pl-2 border-l border-stone-200">
          <div class="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-sm border border-amber-200">{{ avatar }}</div>
          <div class="hidden sm:block text-left leading-tight">
            <div class="text-xs font-bold text-stone-900">{{ state.user.name }}</div>
            <div :class="['text-[10px] uppercase font-bold', isOwner ? 'text-amber-800' : 'text-emerald-700']">{{ isOwner ? 'Owner / Manager' : 'Kasir (Barista)' }}</div>
          </div>
        </div>
        <button class="p-2 text-stone-400 hover:text-amber-900 hover:bg-amber-50 rounded-xl text-sm" title="Ganti PIN / password" @click="showPwd = true">🔑</button>
        <button class="p-2 text-stone-400 hover:text-rose-700 hover:bg-rose-50 rounded-xl text-sm" title="Keluar / Logout" @click="doLogout">⎋ Keluar</button>
      </div>
    </header>

    <div class="flex-1 flex overflow-hidden">
      <aside class="w-60 bg-white border-r border-stone-200 flex-shrink-0 hidden md:flex flex-col justify-between p-3">
        <div class="space-y-1">
          <div class="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">Menu Operasional</div>
          <router-link v-for="n in items" :key="n.to" :to="n.to" @click="Sound.click()"
            :class="['w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all', linkClass(n.to)]">
            <span class="text-base">{{ n.icon }}</span><span>{{ n.label }}</span>
          </router-link>
          <div class="pt-2 mt-2 border-t border-stone-100"></div>
          <button class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-xs text-stone-600 hover:text-amber-950 hover:bg-warm-100" @click="showShift = true">
            <span class="text-base">💵</span><span>Kas Laci Kasir</span>
          </button>
        </div>
        <p class="px-3 py-2 text-[10px] text-stone-400">Kedai Rumbur POS v2.0<br />Vue 3 • Express • MySQL</p>
      </aside>

      <main class="flex-1 overflow-y-auto" style="height: calc(100vh - 4rem)">
        <!-- Menu navigasi untuk layar kecil -->
        <nav class="md:hidden flex gap-1 overflow-x-auto p-2 bg-white border-b border-stone-200">
          <router-link v-for="n in items" :key="n.to" :to="n.to" :class="['whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-bold', linkClass(n.to)]">{{ n.icon }} {{ n.label }}</router-link>
        </nav>
        <router-view />
      </main>
    </div>

    <ShiftModal v-if="showShift" @close="showShift = false" />
    <ChangePasswordModal v-if="showPwd" @close="showPwd = false" />
  </div>
</template>
