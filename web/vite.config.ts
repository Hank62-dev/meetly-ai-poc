import { cpSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

/** Bộ xử lý nền mặc định tải WASM từ CDN ngoài; phục vụ từ chính web để CSP khỏi phải mở. */
const mediapipe: Plugin = {
  name: 'mediapipe-wasm',
  buildStart: () => cpSync(path('./node_modules/@mediapipe/tasks-vision/wasm'), path('./public/mediapipe/wasm'), { recursive: true }),
}

export default defineConfig({
  plugins: [mediapipe, react()],
  resolve: { alias: { '@': path('./src') } },
  server: {
    // Cùng origin với web: điện thoại chỉ cần một tunnel HTTPS và không vướng CORS.
    proxy: { '/api': 'http://localhost:5080' },
  },
})
