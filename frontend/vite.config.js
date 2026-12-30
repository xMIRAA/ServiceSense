import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      // The website and the backend share one address, like on the live site
      '/api': loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL || 'http://localhost:5000',
    },
  },
}));
