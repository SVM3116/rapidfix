import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootAlertTone = path.resolve(__dirname, '../alerttone.mp3')

const cspReportOnlyPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://maps.googleapis.com https://maps.gstatic.com https://www.google.com https://www.gstatic.com https://recaptcha.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://maps.googleapis.com https://maps.gstatic.com https://*.googleapis.com https://*.gstatic.com https://www.google.com https://www.gstatic.com http://localhost:5000 http://127.0.0.1:5000 http://localhost:5001 http://127.0.0.1:5001 http://localhost:8080 http://127.0.0.1:8080 http://localhost:8081 http://127.0.0.1:8081",
  "font-src 'self' data: https://fonts.gstatic.com https://fonts.googleapis.com",
  "connect-src 'self' ws: wss: https://maps.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://fcmregistrations.googleapis.com https://firebaseinstallations.googleapis.com https://nominatim.openstreetmap.org https://www.google.com https://www.gstatic.com http://localhost:5000 http://127.0.0.1:5000 http://localhost:5001 http://127.0.0.1:5001 ws://localhost:5000 ws://127.0.0.1:5000 ws://localhost:5001 ws://127.0.0.1:5001",
  "frame-src 'self' https://*.firebaseapp.com https://*.web.app https://www.google.com https://recaptcha.google.com https://recaptcha.net https://www.openstreetmap.org",
  "worker-src 'self' blob: https://www.gstatic.com",
  "media-src 'self' blob: data: http://localhost:5000 http://127.0.0.1:5000 http://localhost:5001 http://127.0.0.1:5001",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ')

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        id: '/',
        name: 'RapidFix - On-Demand Roadside Assistance & Emergency Fleet',
        short_name: 'RapidFix',
        description: 'Trust-based real-time roadside assistance, emergency breakdown dispatch, and verified technician tracking.',
        theme_color: '#0F172A',
        background_color: '#0F172A',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        categories: ['utilities', 'navigation', 'business'],
        icons: [
          {
            src: '/icons/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/pwa-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        screenshots: [
          {
            src: '/screenshots/desktop.png',
            sizes: '1909x1070',
            type: 'image/png',
            form_factor: 'wide',
            label: 'RapidFix Fleet & Dispatch Operations Dashboard',
          },
          {
            src: '/screenshots/mobile.png',
            sizes: '1320x2868',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'RapidFix Mobile Roadside Assistance',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,mp3}'],
        globIgnores: ['**/node_modules/**/*', 'sw.js', 'workbox-*.js', 'firebase-messaging-sw.js', 'screenshots/**/*', 'icons/**/*', '**/vendor-pdf-*.js'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        importScripts: ['/firebase-messaging-sw.js'],
        navigateFallback: '/index.html',
        navigateFallbackAllowlist: [/^(?!\/__).*/],
        navigateFallbackDenylist: [/^\/api/, /^\/socket\.io/, /^\/uploads/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('pdf-lib')) {
              return 'vendor-pdf';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('socket.io-client')) {
              return 'vendor-socket';
            }
            if (id.includes('firebase')) {
              return 'vendor-firebase';
            }
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/react-router/') ||
              id.includes('/react-router-dom/')
            ) {
              return 'vendor-react';
            }
          }
        },
      },
    },
    chunkSizeWarningLimit: 650,
  },
  server: {
    port: 8080,
    strictPort: true,
    host: true,
    fs: {
      allow: [__dirname, rootAlertTone],
    },
    headers: {
      'Content-Security-Policy-Report-Only': cspReportOnlyPolicy,
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(self), payment=()',
    },
    proxy: {
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
    host: true,
    fs: {
      allow: [__dirname, rootAlertTone],
    },
    headers: {
      'Content-Security-Policy-Report-Only': cspReportOnlyPolicy,
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(self), payment=()',
    },
    proxy: {
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
