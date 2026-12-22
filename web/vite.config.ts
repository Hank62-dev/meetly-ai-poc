import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    // Cùng origin với web: điện thoại chỉ cần một tunnel HTTPS và không vướng CORS.
    proxy: { '/api': 'http://localhost:5080' },
  },
})
