import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Compatible with GitHub Pages project subpaths (e.g. https://user.github.io/echo-music/)
// as well as custom domains. Override via VITE_BASE_PATH if needed.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react()],
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
