/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

// Averro ERP Suite — Vite configuration
// Dev server binds 0.0.0.0:3000 (sandbox preview gateway requirement).
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          'chartjs': ['chart.js', 'vue-chartjs'],
          'tiptap': ['@tiptap/core', '@tiptap/starter-kit', '@tiptap/vue-3'],
          'three-3d': ['three'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    restoreMocks: true,
    // Playwright e2e specs have their own runner (`npm run test:e2e`)
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
  },
})
