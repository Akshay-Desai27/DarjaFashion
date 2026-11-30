import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { pwaBuild } from './scripts/pwa-build.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), pwaBuild()],
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false } } },
})
