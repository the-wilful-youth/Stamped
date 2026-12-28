<p align="center">
  <img src="./public/pwa-192.png" alt="Stamped logo" width="84" height="84" />
</p>

<h1 align="center">Stamped</h1>

<p align="center">
  <strong>A private, map-first atlas of where you've been, where you plan to go, and the pilgrimage sites you've visited.</strong>
</p>

<p align="center">
  <a href="https://github.com/the-wilful-youth/Stamped/actions/workflows/ci.yml"><img src="https://github.com/the-wilful-youth/Stamped/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
</p>

<p align="center">React 19 · TypeScript · Supabase (Postgres + RLS) · MapLibre GL · PWA</p>

---

## Features

- **Constellation map**: a dark MapLibre globe on OpenFreeMap tiles, with Natural Earth India-POV borders, clustering, status filters and an accessible list view. Marker shape carries meaning, not just colour: filled for visited, hollow for wishlist, a pulsing ring for planned, and a diamond (in the status colour) for sacred sites, with a legend. Filter by visit tag, scrub through the years you travelled, and toggle your geotagged photos as a map layer.
- **Adding places**: search via Photon (OpenStreetMap), ranked toward the region you're viewing. For places OpenStreetMap doesn't know, **drop a pin** on the map (or pin the map centre from the keyboard); Photon's reverse lookup suggests a name, region and country, you can edit the name, and a link opens the OpenStreetMap editor at that spot so the place can be added for everyone.
- **Visits**: multiple visits per place with date precision (`day`, `month`, `year`, `unknown`), notes, tags (solo, family, trek…) and who you went with; rename and archive.
- **To Visit**: a wishlist with priority and a reason per place.
- **Journeys**: ordered trips with drag or button reordering, route previews on each card, visits linked to trips, a timeline that handles imprecise dates, and replay on the map with the route drawn and its straight-line distance. "On the way" suggests Hot List sites and wishlist places near the route, and photos taken during the trip's dates are offered for linking (never linked without a click). Share one journey through a revocable, read-only link (off by default; only the trip's name, dates and stops are visible).
- **Memories and photos**: multi-file upload with EXIF read in the browser, WebP previews, iPhone HEIC support (converted in the browser for previews; the original is kept), a side-by-side duplicate prompt, a GPS-based place suggestion (never linked without confirmation), a gallery and lightbox, private signed URLs, and an "On this day" card for past visits on today's date.
- **Hot Lists**: 8 curated pilgrimage lists covering 57 sites (12 Jyotirlingas, Char Dham, Chota Char Dham, Panch Kedar, Panch Prayag, 18 Maha Shakti Peethas, Sapta Puri, Ashtavinayak), each site with its source and a verified/contested/unverified label. Follow lists like tags and track progress. For contested sites (e.g. Vaidyanath, Nageshwar, Bhimashankar), choose which location counts for you. Build your own lists of saved places with the same progress view.
- **Statistics and export**: unique places vs visits, states, countries, visits by year and list progress, each with its definition; travel extremes (northern-, southern-, eastern-, westernmost places), straight-line journey km and your longest travel streak; top tags; a downloadable "passport card" image drawn in the browser; print-friendly trip and stats pages; a full ZIP export (JSON, CSVs, original photos) with a reminder after 6 months; and CSV import with a preview before anything is saved.
- **Account and privacy**: Google OAuth (PKCE) or email/password with scanner-safe `/auth/confirm` links, public `/privacy` and `/terms` pages, a photo storage meter, self-service account deletion, and an offline copy of your place list (per user, cleared on sign-out) so the list still opens without a connection.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router, TanStack Query |
| Mapping & Geo | MapLibre GL, topojson-client (`india.topo.json`, `world.topo.json`), Photon search and reverse lookup |
| Backend | Supabase (Auth, Postgres with Row-Level Security, private Storage) |
| Validation & Media | Zod, `exifr`, browser Canvas thumbnails & ZIP export |
| Quality & Tooling | Vitest, PGlite (WASM Postgres RLS tests), Playwright (end-to-end), `oxlint`, `vite-plugin-pwa`, GitHub Actions |
| Hosting | Vercel: static SPA with strict CSP/security headers, plus one Edge Function (`api/catalog.ts`) that serves the Hot Lists catalogue from the CDN cache |

---

## Quick Start

### Prerequisites

- **Node.js** 22 or newer (CI runs Node 26)
- A free **[Supabase](https://supabase.com)** project (no Docker required for tests — RLS suites run on PGlite)

### Local Setup

```sh
git clone https://github.com/the-wilful-youth/Stamped.git
cd Stamped
npm install
cp .env.example .env.local
```

Fill in `.env.local` with your Supabase project URL and **anon / publishable** key (never the `service_role` / secret key — all `VITE_` variables ship to the browser):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-publishable-key>
```

Then start the app:

```sh
npm run dev      # http://localhost:5173
```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on `http://localhost:5173` (strict port) |
| `npm test` | Run unit tests and PGlite Postgres RLS/migration tests |
| `npm run test:e2e` | Playwright end-to-end tests against the dev server. Signed-out tests always run; signed-in ones run when `E2E_EMAIL` and `E2E_PASSWORD` (a dedicated email/password test account) are set in `.env.local`. They add and remove data in the Supabase project `.env.local` points at. |
| `npm run lint` | Lint source files with `oxlint` |
| `npm run build` | Type-check (`tsc -b`) and build production bundle + PWA assets |
| `npm run preview` | Preview the production build locally |

---

## Supabase & Authentication Setup

1. **Create a project** at [supabase.com](https://supabase.com) and copy the project URL and **publishable** key from **Project Settings → API Keys** into `.env.local`.
2. **Apply database migrations** to your hosted project:
   ```sh
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push --remote
   ```
3. **Configure Google OAuth** in [Google Cloud Console](https://console.cloud.google.com/):
   - **OAuth consent screen**: External, add yourself as a test user while in Testing mode.
   - **Credentials → OAuth client ID → Web application**:
     - Authorized JavaScript origins: `http://localhost:5173` (plus your production domain)
     - Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
4. **Enable Google in Supabase** under **Authentication → Sign In / Providers → Google**, paste your Client ID and Client Secret, and save. Disable unused providers if you only want Google sign-in.
5. **Set URL Configuration** under **Authentication → URL Configuration**:
   - Site URL: `http://localhost:5173` (update to your live domain on launch)
   - Redirect URLs: `http://localhost:5173/**` (plus `https://<your-domain>/**`)
6. **Email sign-up & password reset (optional)** — hosted Supabase locks template editing until custom SMTP is configured (**Authentication → Emails → SMTP Settings**, e.g., Brevo or Resend). Once enabled, point both email templates at `/auth/confirm` so mail scanners cannot consume one-time tokens before a user clicks:
   - **Confirm signup:**
     ```html
     <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirm your email</a>
     ```
   - **Reset password:**
     ```html
     <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a>
     ```

---

## Security & Data Isolation

- **Row-Level Security (RLS)** is enabled on every user table (`user_id = auth.uid()`).
- **Composite foreign keys** prevent visits, wishlist entries, or trip links from referencing another user's rows.
- **`security_invoker` views** ensure `destination_status` always respects the caller's RLS policies.
- **No anonymous access to user data**: grants are revoked from `anon` and `public` on every user table. The one exception is the Hot Lists catalogue (`places`, `collections`, `collection_places`), public reference data that signed-out requests may read but nobody can write, so `/api/catalog` can serve one CDN-cached copy.
- **Private storage** — photos live under `{uid}/{photo_id}/...` and are served through short-lived signed URLs.
- **Input validation** — external geocoding responses are validated with Zod; database constraints reject invalid values.
- **Automated proof** — `supabase/tests/*.test.ts` execute the real migrations against PGlite to verify cross-user isolation, trip ownership, hot list progress, and account deletion.

---

## Project Structure

```text
api/              Vercel Edge Function: CDN-cached Hot Lists catalogue
e2e/              Playwright end-to-end tests
src/
  app/            App shell, routing, auth gate, sign-in, settings, privacy
  domain/         Pure domain logic & tests (filters, dates, timeline, progress, stats)
  features/       constellation/ destinations/ wishlist/ trips/ memories/ hotlists/ stats/ settings/
  lib/            Supabase client, geo/borders, Photon geocoding, EXIF, thumbnails, ZIP
public/
  geo/            India-POV TopoJSON outlines (india.topo.json, world.topo.json)
supabase/
  migrations/     Ordered Postgres schema, RLS policies, views, and seed data
  tests/          PGlite RLS & database behaviour tests
docs/
  plan.md         Architecture decisions and implementation milestones
```

---

## Map Data & Attribution

- Street-level tiles: [OpenFreeMap](https://openfreemap.org/) © OpenMapTiles, data © OpenStreetMap contributors.
- Place search: [Photon](https://photon.komoot.io/) (OpenStreetMap).
- Hot List site towns (`places.city`, migration 0036): reverse-geocoded once with [Nominatim](https://nominatim.org/), data © OpenStreetMap contributors (ODbL).
- Country borders: tile borders are hidden and replaced with [Natural Earth](https://www.naturalearthdata.com/) 1:10m Admin 0 Countries, **India point-of-view** edition (`ne_10m_admin_0_countries_ind`, v5.1.1, public domain), simplified with `mapshaper`:

```sh
mapshaper ne_10m_admin_0_countries_ind.shp -filter 'ADM0_A3 === "IND"' -dissolve -simplify 25% keep-shapes \
  -o format=topojson quantization=1e5 public/geo/india.topo.json
mapshaper ne_10m_admin_0_countries_ind.shp -filter 'ADM0_A3 !== "ATA"' -simplify 2% keep-shapes -filter-fields ADM0_A3 \
  -o format=topojson quantization=1e5 public/geo/world.topo.json
```
- State/UT boundaries (Statistics → States and union territories): [DataMeet India community](http://datameet.org/) [`States/Admin2`](https://github.com/datameet/maps/tree/master/States) at commit `b3fbbde`, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 28 states + 8 UTs as of Jan 2020 (Ladakh separate, DNH & DD merged), J&K/Ladakh per the Survey of India map; simplified with `mapshaper`:

```sh
mapshaper Admin2.shp -filter-fields ST_NM -rename-fields name=ST_NM -rename-layers states -simplify 0.8% keep-shapes \
  -o format=topojson quantization=1e5 public/geo/india-states.topo.json
```

- iPhone HEIC conversion: [`heic-to`](https://github.com/hoppergee/heic-to) (LGPL-3.0, bundling libheif). It's loaded only when a HEIC photo is uploaded, as a separate file; keep its licence notice when distributing the app.

---

## Deployment (Vercel)

1. Import this repository into Vercel (Vite preset).
2. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the Edge Function reads them too). For a custom domain, also set `VITE_SITE_URL=https://<your-domain>` so link previews and `sitemap.xml` use absolute URLs; on the default Vercel domain this is detected automatically.
3. `vercel.json` handles SPA routing (including `/auth/confirm`, `/privacy` and `/terms`), HSTS, frame denial, the referrer policy and a CSP limited to Supabase, OpenFreeMap and Photon. If you change Supabase projects, update its URL in the CSP.
4. `robots.txt` and `sitemap.xml` are generated at build time.
5. Update your Supabase Site URL and Redirect URLs, and the Google OAuth Authorized JavaScript origins, to match the production domain.
6. Set `CONTACT_EMAIL` in `src/app/legal.ts`; the Contact sections of `/privacy` and `/terms` stay hidden while it's empty.
7. Optional keep-alive: `.github/workflows/keep-alive.yml` pings the public catalogue weekly so a free-tier Supabase project isn't paused for inactivity. Add repository secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY` (GitHub → Settings → Secrets and variables → Actions). Check Supabase's current pause policy to confirm an API request counts as activity.
