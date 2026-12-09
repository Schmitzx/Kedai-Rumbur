<script setup>
import { ref } from 'vue';
import Modal from './Modal.vue';
import { api } from '../lib/api';
import { showToast } from '../lib/store';

const emit = defineEmits(['close']);
const cur = ref(''), next = ref(''), busy = ref(false);
async function submit() {
  busy.value = true;
  try {
    const r = await api.post('/auth/change-password', { currentPassword: cur.value, newPassword: next.value });
    showToast(r.message, 'success'); emit('close');
  } catch (e) { showToast(e.message, 'error'); } finally { busy.value = false; }
}
</script>

<template>
  <Modal width="max-w-sm" @close="emit('close')">
    <form class="p-6 space-y-4" @submit.prevent="submit">
      <h3 class="text-lg font-black text-stone-900">Ganti PIN / Password</h3>
      <input v-model="cur" type="password" required placeholder="PIN / password lama" class="w-full px-4 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900" />
      <input v-model="next" type="password" required minlength="4" placeholder="PIN / password baru (min. 4)" class="w-full px-4 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-amber-900" />
      <div class="flex justify-end gap-2">
        <button type="button" class="px-4 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl" @click="emit('close')">Batal</button>
        <button :disabled="busy" class="px-5 py-2.5 bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold rounded-xl disabled:opacity-50">Simpan</button>
      </div>
    </form>
  </Modal>
</template>
