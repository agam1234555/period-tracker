import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

// Set BASE_PATH=/repo-name/ when deploying to GitHub Pages. Cloudflare Pages: leave unset.
export default defineConfig(({ mode }) => ({
  base: process.env.BASE_PATH ?? '/',
  build: { target: 'es2022' }, // main.tsx uses top-level await
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      disable: mode === 'native', // the Android app already has every file inside the APK
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] }, // the font must work offline too
      manifest: {
        name: 'Cycle',
        short_name: 'Cycle',
        description: 'Private period and fertility tracker. Data stays on your device.',
        theme_color: '#f8f3ff',
        background_color: '#f8f3ff',
        display: 'standalone',
        start_url: '.',
        screenshots: [ // shown in Android's install window
          { src: 'screenshots/today.webp', sizes: '824x1648', type: 'image/webp', form_factor: 'narrow', label: 'Today: where you are and when the next period is likely' },
          { src: 'screenshots/calendar.webp', sizes: '824x1648', type: 'image/webp', form_factor: 'narrow', label: 'Calendar with logged and predicted days' },
          { src: 'screenshots/insights.webp', sizes: '824x1648', type: 'image/webp', form_factor: 'narrow', label: 'Past periods with start and end dates' },
        ],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
}))
