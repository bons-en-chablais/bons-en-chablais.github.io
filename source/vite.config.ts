import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// base './' : l'app fonctionne aussi bien sur GitHub Pages (sous-dossier) qu'à la racine d'un domaine.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Playbook Handball',
        short_name: 'Playbook',
        description: 'Créez et animez vos systèmes de jeu offensifs et défensifs de handball.',
        lang: 'fr',
        theme_color: '#0b3fb8',
        background_color: '#f1f5f9',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // le playbook du club : réseau d'abord, dernière version connue hors ligne
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/club/playbook.json'),
            handler: 'NetworkFirst',
            options: { cacheName: 'club-playbook', networkTimeoutSeconds: 4, expiration: { maxEntries: 2 } },
          },
        ],
      },
    }),
  ],
});
