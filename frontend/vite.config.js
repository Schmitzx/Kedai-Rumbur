import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Saat "npm run dev": semua permintaan /api diteruskan ke Express (port 3000).
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } },
  },
});
