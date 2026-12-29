import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

// Set BASE_PATH=/repo-name/ when deploying to GitHub Pages. Cloudflare Pages: leave unset.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  build: { target: 'es2022' }, // main.tsx uses top-level await
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] }, // the font must work offline too
      manifest: {
        name: 'Cycle',
        short_name: 'Cycle',
        description: 'Private period and fertility tracker. Data stays on your device.',
        theme_color: '#a8123e',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
