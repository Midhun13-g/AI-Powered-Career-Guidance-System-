import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Where the dev server forwards API calls. Proxying keeps the browser
// same-origin, so the app also works when the dev server is opened from another
// device on the LAN (http://192.168.x.x:5173) instead of being blocked by the
// backend's CORS policy.
const backendTarget = (process.env.VITE_API_PROXY_TARGET || 'http://localhost:8080').replace(/\/+$/, '');

const proxy = {
  target: backendTarget,
  changeOrigin: true,
  // The browser sees the dev server as same-origin, so present a loopback
  // Origin the backend always trusts whatever address the page was opened with
  // (localhost, a LAN IP, a hostname).
  headers: { origin: 'http://localhost:5173' },
};

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': proxy,
      '/uploads': proxy,
      '/health': proxy,
    },
  },
});
