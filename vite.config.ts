import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      /* 'prompt' instead of 'autoUpdate': a silent reload could throw away a half-typed expense. */
      registerType: 'prompt',
      /* Registration happens in src/components/UpdatePrompt.tsx via virtual:pwa-register. */
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Saldo',
        short_name: 'Saldo',
        description: 'Controle pessoal de despesas, receitas e investimentos.',
        lang: 'pt-BR',
        dir: 'ltr',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        theme_color: '#f4f4f1',
        background_color: '#f4f4f1',
        categories: ['finance', 'productivity'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        /* The lazily loaded Firebase chunk is ~800 kB; without this it would be left out and break offline. */
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        cleanupOutdatedCaches: true,
        /* SPA: any navigation falls back to the precached shell... */
        navigateFallback: '/index.html',
        /* ...except Firebase's reserved paths (auth handler on Firebase hosting). */
        navigateFallbackDenylist: [/^\/__/],
        /*
         * Only Google Fonts is cached at runtime. Firestore, identitytoolkit, securetoken and every
         * other googleapis host match no route, so the service worker never touches them: Firestore
         * has its own offline persistence and auth tokens must never come from a cache.
         */
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 24, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  build: {
    /* The Firebase SDK is a lazily loaded chunk of ~800 kB; the app itself is ~200 kB. */
    chunkSizeWarningLimit: 900,
  },
})
