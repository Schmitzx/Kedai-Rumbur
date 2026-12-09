<script setup>
import { useRouter } from 'vue-router';
import { state, logout, showToast } from './lib/store';

const router = useRouter();
// Token kedaluwarsa -> otomatis kembali ke halaman login
window.addEventListener('rumbur:unauthorized', () => {
  logout();
  showToast('Sesi berakhir, silakan login kembali.', 'error');
  router.push('/login');
});
const colors = {
  success: 'bg-emerald-800 text-white border-emerald-700',
  error: 'bg-rose-800 text-white border-rose-700',
  info: 'bg-stone-900 text-white border-stone-800',
};
</script>

<template>
  <router-view />
  <transition name="fade">
    <div v-if="state.toast.show" :class="['fixed bottom-6 right-6 z-[60] px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border max-w-sm', colors[state.toast.type]]">
      <span class="text-lg">{{ state.toast.type === 'success' ? '✔' : state.toast.type === 'error' ? '⚠' : 'ℹ' }}</span>
      <span class="text-sm font-semibold">{{ state.toast.msg }}</span>
    </div>
  </transition>
</template>

<style>
.fade-enter-active, .fade-leave-active { transition: all .25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(12px); }
</style>
