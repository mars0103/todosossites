import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

// o site final é gerado direto em D:\sites\lacoste (sem apagar assets/raw e prints)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  build: { outDir: '../lacoste', emptyOutDir: false, assetsDir: 'app', assetsInlineLimit: 0 },
});
