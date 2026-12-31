import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // GitHub Pages serves this project below the repository name. Keep local
  // development and the existing Vercel deployment at the origin root.
  base: process.env.GITHUB_ACTIONS === 'true' ? '/CommutePlus/' : '/',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/data/demo/')) return 'demo-data';
          if (id.includes('/node_modules/qrcode/')) return 'ticket-qr';
        },
      },
    },
  },
});
