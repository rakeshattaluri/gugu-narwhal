import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/gugu-narwhal/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: "Aarna's Adventures with Gugu",
        short_name: 'Gugu',
        description: 'Learn counting, math, letter sounds and sight words with Gugu the Narwhal',
        theme_color: '#6ec6ff',
        background_color: '#bfe9ff',
        display: 'fullscreen',
        orientation: 'landscape',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,mp3}'] },
    }),
  ],
  test: { environment: 'node' },
} as any);
