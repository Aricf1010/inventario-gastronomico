import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo, las solicitudes a /api se envían a la API de Express.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:4000' }
  }
});
