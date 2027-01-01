import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
const app = process.env.APP;
export default defineConfig({
  root: resolve(__dirname, app), base: './', plugins: [react()],
  build: { outDir: resolve(__dirname, 'dist-' + app), emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 4000 },
});
