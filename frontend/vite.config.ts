import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: import.meta.dirname,
  envDir: false,
  server: {
    host: 'localhost',
    proxy: { '/api': process.env.PORTAL_API_ORIGIN || 'http://127.0.0.1:3000' },
    fs: { allow: [import.meta.dirname, fileURLToPath(new URL('../backend/domain', import.meta.url))] },
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
