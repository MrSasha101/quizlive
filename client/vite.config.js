import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// У режимі розробки запити до API та Socket.IO проксуються на бекенд (порт 3000).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': { target: 'http://localhost:3000', ws: true },
    },
  },
});
