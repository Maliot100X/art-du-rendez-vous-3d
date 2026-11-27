import { defineConfig } from 'vite';

// hosts the local preview is served through (dev only — never committed to a deploy)
const ALLOWED_HOSTS = [
  process.env.PREVIEW_HOST,
  '01z83hktyw-3000.agent37.app',
  '.freebuff.site',
].filter(Boolean);

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: ALLOWED_HOSTS,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: ALLOWED_HOSTS,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
  },
});
