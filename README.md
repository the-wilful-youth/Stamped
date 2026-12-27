<p align="center">
  <img src="./public/pwa-192.png" alt="Stamped logo" width="84" height="84" />
</p>

<h1 align="center">Stamped</h1>

<p align="center">
  <strong>A private, map-first atlas of where you've been, where you plan to go, and the pilgrimage sites you've visited.</strong>
</p>

<p align="center">
  <a href="https://github.com/the-wilful-youth/Stamped/actions/workflows/ci.yml"><img src="https://github.com/the-wilful-youth/Stamped/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" /></a>
  <img src="https://img.shields.io/badge/React-19-171720?style=flat&logo=react&logoColor=cfe9f9" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-171720?style=flat&logo=typescript&logoColor=cfe9f9" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-171720?style=flat&logo=supabase&logoColor=7fd6e0" alt="Supabase" />
  <img src="https://img.shields.io/badge/MapLibre-GL-171720?style=flat" alt="MapLibre GL" />
  <img src="https://img.shields.io/badge/PWA-Ready-171720?style=flat" alt="PWA Ready" />
</p>

---

## Features

- **Constellation Map** — Dark MapLibre globe powered by OpenFreeMap tiles with Natural Earth India-POV borders, clustering, status filters, street-level temple highlights, and an accessible list view.
- **Place Search & Visits** — Search via Photon (OpenStreetMap), deduplicate by OSM ID, record multiple visits with flexible date precision (`day`, `month`, `year`, `unknown`), rename, or archive places.
- **To Visit (Wishlist)** — Track places you want to go with priority and notes, and promote them to visited in one click.
- **Journeys (Trips)** — Group destinations into ordered trips, link visits, sort timelines with imprecise dates, and step through trip replay.
- **Memories & Photo Archive** — Multi-file upload with browser-side EXIF parsing, thumbnail generation, lightbox viewer, nearest-destination matching, and private signed URLs.
- **Hot Lists (Sacred India)** — 7 curated pilgrimage lists covering 49 deduplicated sites (12 Jyotirlingas, Char Dham, Chota Char Dham, Panch Kedar, Panch Prayag, 18 Maha Shakti Peethas, Sapta Puri) with source references and progress tracking.
- **Statistics & Export** — View unique places vs. visits, coverage, and export everything (JSON, CSVs, and original photos) as a ZIP archive.
- **Privacy & Auth** — Google OAuth (PKCE), email/password sign-up with scanner-safe `/auth/confirm` links, public `/privacy` page, and self-service account deletion (`delete_my_account()`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router, TanStack Query |
| Mapping & Geo | MapLibre GL, D3-geo, TopoJSON (`india.topo.json`, `world.topo.json`), Photon geocoding |
| Backend | Supabase (Auth, Postgres with Row-Level Security, private Storage) |
| Validation & Media | Zod, `exifr`, browser Canvas thumbnails & ZIP export |
| Quality & Tooling | Vitest, PGlite (WASM Postgres RLS tests), `oxlint`, `vite-plugin-pwa`, GitHub Actions |
| Hosting | Vercel (`vercel.json` with SPA fallback and strict CSP/security headers) |

---

## Quick Start

### Prerequisites

- **Node.js** 20+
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
- **No anonymous access** — all grants are revoked from `anon` and `public`.
- **Private storage** — photos live under `{uid}/{photo_id}/...` and are served through short-lived signed URLs.
- **Input validation** — external geocoding responses are validated with Zod; database constraints reject invalid values.
- **Automated proof** — `supabase/tests/*.test.ts` execute the real migrations against PGlite to verify cross-user isolation, trip ownership, hot list progress, and account deletion.

---

## Project Structure

```text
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
- Country borders: tile borders are hidden and replaced with [Natural Earth](https://www.naturalearthdata.com/) 1:10m Admin 0 Countries, **India point-of-view** edition (`ne_10m_admin_0_countries_ind`, v5.1.1, public domain), simplified with `mapshaper`:

```sh
mapshaper ne_10m_admin_0_countries_ind.shp -filter 'ADM0_A3 === "IND"' -dissolve -simplify 25% keep-shapes \
  -o format=topojson quantization=1e5 public/geo/india.topo.json
mapshaper ne_10m_admin_0_countries_ind.shp -filter 'ADM0_A3 !== "ATA"' -simplify 2% keep-shapes -filter-fields ADM0_A3 \
  -o format=topojson quantization=1e5 public/geo/world.topo.json
```

---

## Deployment (Vercel)

1. Import this repository into Vercel (Vite preset).
2. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. `vercel.json` handles SPA routing (including `/auth/confirm` and `/privacy`), HSTS, frame denial, referrer policy, and CSP headers scoped to Supabase, OpenFreeMap, and Photon.
4. Update your Supabase Site URL / Redirect URLs and Google OAuth Authorized JavaScript origins to match your production domain.
