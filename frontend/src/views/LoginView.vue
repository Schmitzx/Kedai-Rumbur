<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { login, showToast } from '../lib/store';
import { Sound } from '../lib/sound';

const router = useRouter();
const role = ref('kasir');
const username = ref('kasir');
const password = ref('1234');
const show = ref(false);
const busy = ref(false);

function setRole(r) {
  role.value = r; Sound.click();
  username.value = r; // username demo = 'kasir' / 'owner'
  password.value = r === 'kasir' ? '1234' : '9999';
}
async function submit() {
  busy.value = true;
  try {
    const u = await login(username.value, password.value);
    Sound.success(); showToast(`Selamat datang, ${u.name}!`, 'success');
    router.push(u.role === 'owner' ? '/dashboard' : '/pos');
  } catch (e) { Sound.error(); showToast(e.message, 'error'); } finally { busy.value = false; }
}
function demo(r) { setRole(r); submit(); }
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#FAF7F2] via-[#F5EBE0] to-[#EED9C4]">
    <div class="w-full max-w-md bg-white border border-stone-200/90 rounded-3xl p-8 shadow-xl shadow-stone-900/5 relative overflow-hidden">
      <div class="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-900 via-amber-700 to-amber-950"></div>
      <div class="text-center mb-6">
        <div class="w-16 h-16 bg-amber-950 text-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-3xl shadow-md">☕</div>
        <h1 class="text-2xl font-black tracking-tight text-stone-900">KEDAI RUMBUR</h1>
        <p class="text-xs font-semibold text-stone-500 uppercase tracking-widest mt-0.5">POS & Inventory Management</p>
      </div>

      <div class="bg-[#F5EFE6] p-1 rounded-2xl flex items-center mb-5 border border-stone-200">
        <button type="button" :class="['w-1/2 py-2.5 rounded-xl font-bold text-xs transition-all', role === 'kasir' ? 'bg-amber-900 text-white shadow-sm' : 'text-stone-600 hover:text-stone-900']" @click="setRole('kasir')">Kasir (Barista)</button>
        <button type="button" :class="['w-1/2 py-2.5 rounded-xl font-bold text-xs transition-all', role === 'owner' ? 'bg-amber-900 text-white shadow-sm' : 'text-stone-600 hover:text-stone-900']" @click="setRole('owner')">Owner / Manager</button>
      </div>

      <form class="space-y-4" @submit.prevent="submit">
        <div>
          <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">Username</label>
          <input v-model="username" required autocomplete="username" class="w-full px-4 py-2.5 bg-warm-50 border border-stone-300 rounded-xl text-sm font-semibold focus:outline-none focus:border-amber-900 focus:ring-1 focus:ring-amber-900" placeholder="owner / kasir" />
        </div>
        <div>
          <label class="block text-xs font-bold text-stone-700 uppercase tracking-wide mb-1.5">PIN / Password</label>
          <div class="relative">
            <input v-model="password" :type="show ? 'text' : 'password'" required autocomplete="current-password" class="w-full px-4 py-2.5 bg-warm-50 border border-stone-300 rounded-xl text-sm font-black tracking-widest focus:outline-none focus:border-amber-900 focus:ring-1 focus:ring-amber-900" />
            <button type="button" class="absolute right-3 top-2.5 text-stone-400 hover:text-stone-600 text-sm" @click="show = !show">{{ show ? '🙈' : '👁' }}</button>
          </div>
        </div>
        <button :disabled="busy" class="w-full py-3 bg-amber-950 hover:bg-black text-white font-extrabold text-sm rounded-xl shadow-lg shadow-amber-950/20 active-scale transition-all disabled:opacity-50">
          {{ busy ? 'Memeriksa...' : 'Masuk Sistem' }}
        </button>
      </form>

      <div class="mt-6 pt-5 border-t border-stone-200/80">
        <p class="text-[11px] font-bold text-stone-400 uppercase tracking-wider text-center mb-2.5">Akses Cepat Demo (1-Klik)</p>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" class="py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 rounded-xl text-xs font-bold" @click="demo('kasir')">☕ Masuk sbg Kasir</button>
          <button type="button" class="py-2 px-3 bg-warm-100 hover:bg-warm-200 text-stone-900 border border-warm-200 rounded-xl text-xs font-bold" @click="demo('owner')">👑 Masuk sbg Owner</button>
        </div>
        <p class="text-[10px] text-stone-400 text-center mt-3">Tombol demo hanya membantu mengisi username & PIN bawaan. Autentikasi tetap diverifikasi server.</p>
      </div>
    </div>
  </div>
</template>
