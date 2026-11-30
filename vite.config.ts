import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base so the build works at any path (GitHub Pages serves it under /<repo>/).
// PREVIEW=1 builds a version without the offline service worker, for hosts that don't allow one.
const preview = process.env.PREVIEW === '1';

export default defineConfig({
  base: './',
  build: preview ? { outDir: 'dist-preview' } : undefined,
  plugins: [
    react(),
    !preview && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Proficio: C1 & C2 exam coach',
        short_name: 'Proficio',
        description: 'Placement test, personal pace plan and daily study for C1 Advanced and C2 Proficiency.',
        theme_color: '#2C6E74',
        background_color: '#F3F6F5',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
});
