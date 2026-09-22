import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      // Inside Docker Compose the backend is a separate container, so
      // "localhost" from here means *this* container, not the backend one.
      // docker-compose.yml sets VITE_PROXY_TARGET=http://backend:8000 for
      // that case; running `npm run dev` directly on the host (no Docker)
      // falls back to localhost:8000.
      '/api': process.env.VITE_PROXY_TARGET || 'http://localhost:8000',
    },
  },
})
