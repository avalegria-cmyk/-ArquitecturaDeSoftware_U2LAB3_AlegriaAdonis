import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';

// Certificado para npm run dev. En Docker, Nginx se encarga de HTTPS
const cert = '../secrets/tls_cert.pem';
const key = '../secrets/tls_key.pem';
const https = existsSync(cert) && existsSync(key)
  ? { cert: readFileSync(cert), key: readFileSync(key) }
  : undefined;

// 8080 es el único origen que acepta la política CORS del gateway
export default defineConfig({
  plugins: [react()],
  server: { port: 8080, strictPort: true, https },
});
