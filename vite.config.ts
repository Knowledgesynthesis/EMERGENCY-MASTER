import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // registered in UpdateBanner via useRegisterSW
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Emergency Master',
        short_name: 'Emergency',
        description: 'Emergency medicine for children and adults: generated monitors, ECGs, radiographs, CT and ultrasound, decision rules, doses, a simulated shift, cases and questions. Checked against primary sources.',
        theme_color: '#127268',
        background_color: '#061a18',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\.\w+(\?.*)?$/],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
});
