import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { loadEnv } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'

// Link previews need an absolute og:image URL. Vercel sets VERCEL_PROJECT_PRODUCTION_URL at build time;
// VITE_SITE_URL overrides it (e.g. a custom domain). Without either, the URL stays relative.
const siteUrl = process.env.VITE_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')

export default defineConfig({
  plugins: [
    {
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl.replace(/\/$/, '')),
      // robots.txt always; sitemap.xml only when the site URL is known, since sitemap entries must be absolute.
      generateBundle() {
        const base = siteUrl.replace(/\/$/, '')
        const pages = ['/', '/privacy', '/terms'] // the only pages visible without signing in
        if (base) {
          const urls = pages.map((p) => `  <url><loc>${base}${p}</loc></url>`).join('\n')
          this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` })
        }
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\n# Same signal as thewilfulyouth.dev: allow search and AI answers, not AI training.\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}` })
      },
    },
    {
      // Dev only: serve /api/geocode with the same handler Vercel runs, using keys from .env.local.
      name: 'dev-geocode-api',
      apply: 'serve',
      configureServer(server) {
        const env = loadEnv(server.config.mode, process.cwd(), '')
        server.middlewares.use('/api/geocode', async (req, res) => {
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const { handleGeocode } = (await server.ssrLoadModule('/api/geocode.ts')) as typeof import('./api/geocode.ts')
          const r: Response = await handleGeocode(`http://${req.headers.host}${req.originalUrl}`, { olaKey: env.OLA_MAPS_API_KEY, locationIqKey: env.LOCATIONIQ_API_KEY }, fetch, headers)
          res.statusCode = r.status
          r.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await r.arrayBuffer()))
        })
        // Same for /api/maps-link (expands Google Maps short links).
        server.middlewares.use('/api/maps-link', async (req, res) => {
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const { handleMapsLink } = (await server.ssrLoadModule('/api/maps-link.ts')) as typeof import('./api/maps-link.ts')
          const r: Response = await handleMapsLink(`http://${req.headers.host}${req.originalUrl}`, fetch, headers)
          res.statusCode = r.status
          r.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await r.arrayBuffer()))
        })
      },
    },
    react(),
    tailwindcss(),
    // Service worker caches the app shell only. The one piece of user data kept offline is the place list, in IndexedDB
    // per user and cleared on sign-out (src/lib/offlineCache.ts); photos and everything else stay online-only.
    VitePWA({
      registerType: 'autoUpdate',
      // The HEIC converter (~3 MB) loads on demand when an iPhone photo is uploaded; never precache it.
      // share-target-sw.js catches the share sheet's POST (generateSW can't add a handler itself, so it's imported).
      workbox: { globIgnores: ['**/heic-to-*.js', 'share-target-sw.js'], importScripts: ['/share-target-sw.js'] },
      manifest: {
        name: 'Stamped',
        short_name: 'Stamped',
        description: 'A private atlas of where you have been.',
        theme_color: '#050508',
        background_color: '#050508',
        display: 'standalone',
        // Android/Chrome only (iOS has no Web Share Target); the in-app picker covers everyone else.
        share_target: {
          action: '/share-target',
          method: 'POST',
          enctype: 'multipart/form-data',
          params: { files: [{ name: 'photos', accept: ['image/*', '.heic', '.heif'] }] },
        },
        icons: [
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // Always the same origin: the saved sign-in lives per origin, and only :5173 is allowed by Google/Supabase redirects.
  // If 5173 is busy, fail loudly instead of moving to 5174 (where you'd look signed out).
  server: { port: 5173, strictPort: true },
  // DB tests boot Postgres (PGlite/WASM) and run every migration per file; in parallel that can pass the 10 s default.
  // e2e/ holds Playwright specs (npm run test:e2e); Vitest would otherwise try to run them.
  test: { environment: 'node', hookTimeout: 30_000, exclude: [...configDefaults.exclude, 'e2e/**'] },
})
