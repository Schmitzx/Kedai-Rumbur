<script setup>
import { onMounted, onUnmounted } from 'vue';
defineProps({ width: { type: String, default: 'max-w-lg' } });
const emit = defineEmits(['close']);
const onKey = (e) => e.key === 'Escape' && emit('close');
onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <div class="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4" @mousedown.self="emit('close')">
    <div :class="['w-full bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden', width]">
      <slot />
    </div>
  </div>
</template>
