import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Semua request /api diteruskan ke backend PHP, sehingga cookie session
// tetap satu origin dengan frontend (tanpa CORS) saat pengembangan.
const apiProxy = {
  '/api': {
    target: 'http://127.0.0.1:8000',
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'SakuKuRata',
        short_name: 'SakuKuRata',
        description: 'Catat pemasukan dan pengeluaran dari banyak dompet, bahkan saat offline.',
        lang: 'id',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ecfdf5',
        theme_color: '#047857',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Hanya file tampilan (app shell) yang disimpan di cache.
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        navigateFallback: '/index.html',
        // Alamat /api (termasuk foto struk) tidak pernah dijawab dari cache atau diganti index.html.
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        // Sengaja kosong: request API dan foto struk TIDAK di-cache service worker.
        runtimeCaching: [],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: { port: 5173, proxy: apiProxy },
  preview: { port: 4173, proxy: apiProxy },
  // Hasil build langsung ke document root backend/public tanpa menghapus index.php/.htaccess.
  // (Jalankan dari folder frontend: npm run build)
  build: {
    outDir: '../backend/public',
    emptyOutDir: false,
  },
});
