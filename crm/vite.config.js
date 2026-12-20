import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Lokal ishlab chiqishda /api so'rovlari scripts/dev-server.mjs ga yo'naltiriladi.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8787' } },
})
