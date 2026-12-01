import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 8080 es el único origen que acepta la política CORS del gateway
export default defineConfig({
  plugins: [react()],
  server: { port: 8080, strictPort: true },
});
