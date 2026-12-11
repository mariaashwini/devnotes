import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Fail instead of moving to another port: the backend's CORS only allows
  // FRONTEND_URL (http://localhost:5173).
  server: { port: 5173, strictPort: true },
})
