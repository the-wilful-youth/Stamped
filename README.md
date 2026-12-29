<p align="center">
  <img src="./public/pwa-192.png" alt="Stamped" width="76" height="76" />
</p>

<h1 align="center">Stamped</h1>

<p align="center">
  A private, map-first travel atlas for personal trips and India's pilgrimage and heritage circuits.
</p>

<p align="center">
  <a href="https://www.stamped.projectby.me"><strong>stamped.projectby.me</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/the-wilful-youth/Stamped/actions/workflows/ci.yml"><img src="https://github.com/the-wilful-youth/Stamped/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" /></a>
  &nbsp;·&nbsp;
  <a href="./LICENSE">MIT</a>
</p>

---

Generic map apps are built for reviews and ad feeds, not personal travel history. Stamped is the opposite: your visited places, journeys, notes, and photos stay private in your own Supabase account, backed by Postgres Row-Level Security (RLS) verified against an in-browser Postgres instance on every pull request.

It is designed around Indian geography and pilgrimage traditions—using Natural Earth India-POV borders, curated circuits with honest `verified` / `contested` / `unverified` labels, and multi-tier place search that handles alternate local names.

## Highlights

- **Globe & map modes** — MapLibre GL with **Dark**, **Satellite** (Esri imagery), and **Light** basemaps, India-POV borders, clustering, year scrubber, accessible list view, and geotagged photo layer. Marker *shape* encodes status alongside colour: filled circle (visited), hollow ring (wishlist), pulsing ring (planned), and diamond (sacred).
- **Search built for India** — Queries your cached Hot Lists catalogue locally first (0 ms, including alternate names like *Kashi*, *Banaras*, *Jwala Ji*), then falls back through `/api/geocode` (Ola Maps / LocationIQ when configured) and Photon (OpenStreetMap). Drop a pin anywhere for unmapped spots, with a direct link to edit OpenStreetMap.
- **34 curated Hot Lists** — 450+ sourced sites with town/district labels, shared rows across overlapping circuits, and a user-selectable **"Counts as"** chooser for contested pilgrimage sites (such as *Vaidyanath*, *Nageshwar*, and *Bhimashankar*).
- **Journeys & replay** — Ordered trips with drag/button reordering, checklists, animated stop-by-stop route playback, nearby "On the way" suggestions, trip-date photo matching, and revocable read-only share links (`/share/:token`).
- **Memories & hybrid photo storage** — Browser-side EXIF reading, WebP thumbnails, lazy-loaded iPhone HEIC conversion, duplicate detection, photo inbox + Android Web Share Target, and signed URLs. Optional **Google Drive** sync (`drive.file` scope only) stores full untouched originals in your own `Stamped Photos` folder while thumbnails stay in Supabase.
- **Stats, Seal Book & portability** — Unique places vs. total visits, India state/UT completion map, calendar heatmap, travel extremes, elevation and distance from home base, downloadable passport card and **Seal Book** poster (`/seal-book`), CSV/Takeout import, and full ZIP export.
- **Controlled sharing** — Off by default. Opt-in read-only public atlas links (`/atlas/:token` and custom `/u/:handle`) expose only visited pins and Hot List progress, with self-added pins rounded to ~1 km and `X-Robots-Tag: noindex`.

## Curated Hot Lists (34)

| Group | Lists |
| --- | --- |
| **Hindu pilgrimage** | 12 Jyotirlingas · Char Dham · Chota Char Dham · Panch Kedar · Panch Prayag · Panch Badri · Panch Kailash · Pancharama Kshetras · Pancha Sabhai · Sapta Puri · Ashtavinayak · Panch Bhuta Sthalams · Navagraha Temples · Kumbh Mela Cities · 9 Devi Shrines (North India) · 18 Maha Shakti Peethas · 51 Shakti Peethas · 108 Shakti Peethas (identified) · 108 Divya Desams (103 located) · Arupadai Veedu · Surviving 64 Yogini Temples |
| **Other Indian faiths** | Buddhist Circuit · Jain Tirthas · Panj Takht · Famous Dargahs of India · Churches & Basilicas of India |
| **Heritage & nature** | UNESCO World Heritage Sites (India, 45) · Maratha Military Landscapes (12) · Forts of Rajasthan (9) · Sun Temples of India (6) · Famous Stepwells (8) · High Mountain Passes (10) · Flagship National Parks (12) · Tiger Reserves of India (58) |

Every list entry records a primary source and marks disputed or approximate coordinates honestly rather than guessing.

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser / PWA (React 19 + MapLibre)"]
    UI["Features & Domain Logic"]
    IDB["Offline Place Cache (IndexedDB)"]
  end

  subgraph Edge["Vercel"]
    Cat["/api/catalog<br/>CDN-cached catalogue"]
    Geo["/api/geocode<br/>Origin check + rate limit"]
  end

  subgraph Backend["Supabase (ap-south-1)"]
    Auth["Auth (Google OAuth / Email)"]
    DB["Postgres + RLS<br/>(baseline + catalogue JSON)"]
    Store["Private Storage<br/>(thumbnails & photos)"]
  end

  Ext["External APIs<br/>OpenFreeMap · Esri · Photon<br/>Ola Maps · LocationIQ"]
  Drive["Google Drive (opt-in)<br/>drive.file originals"]

  UI <--> Auth
  UI <--> DB
  UI <--> Store
  UI <--> IDB
  UI --> Cat --> DB
  UI --> Geo --> Ext
  UI -.-> Drive
```

### Engineering choices worth noting

- **Real Postgres tests in CI without Docker** — `supabase/tests/*.test.ts` execute every migration against PGlite (WASM Postgres) to prove cross-user isolation, composite FK ownership, shared-link scoping, and coordinate rounding.
- **Privacy by default on shared links** — Tokens are stored as SHA-256 hashes, handles live only while the link is active, user-created pins are rounded to `~1 km` server-side (`get_shared_atlas` / `get_public_atlas`), and shared routes send `X-Robots-Tag: noindex`.
- **Zero-trust external data** — Every third-party geocoding payload is validated with Zod before use, server keys stay strictly outside `VITE_*`, and `vercel.json` enforces a tight Content-Security-Policy.
- **Accessible beyond colour** — Map markers vary by shape as well as hue, progress bars always pair with text counts, and every core flow works via keyboard.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router, TanStack Query |
| Mapping & Geo | MapLibre GL, OpenFreeMap, Esri `World_Imagery`, `topojson-client`, Photon |
| Backend & Edge | Supabase (Auth, Postgres RLS, Storage), Vercel Edge Functions (`api/catalog.ts`, `api/geocode.ts`) |
| Media & Validation | Zod, `exifr`, Canvas WebP resizing, `heic-to` (lazy-loaded) |
| Testing & CI | Vitest, PGlite, Playwright E2E, `oxlint --deny-warnings`, GitHub Actions |

## Project layout

```text
api/            Vercel Edge Functions (catalog cache, geocode proxy) + tests
e2e/            Playwright end-to-end tests
public/geo/     India-POV TopoJSON outlines (country, world, states/UTs)
src/
  app/          Shell, routing, auth gate, settings, legal pages
  domain/       Pure domain logic + unit tests (filters, dates, stats, discovery, replay)
  features/     constellation, destinations, wishlist, trips, memories, hotlists,
                mylists, sealbook, share, stats, discovery, import, settings
  lib/          Supabase client, geo, geocoding, EXIF, thumbnails, Google Drive, offline cache
scripts/        Hot Lists catalogue sync (check, SQL, apply)
supabase/
  catalog/      Hot Lists, one JSON file per list: the source of truth, edited in place
  migrations/   Schema: one squashed baseline plus later changes (RLS, RPCs, views, grants)
  tests/        PGlite RLS & database behaviour tests
```

## Local development

Requires **Node.js 22+** and a free [Supabase](https://supabase.com) project.

```sh
git clone https://github.com/the-wilful-youth/Stamped.git
cd Stamped
npm install
cp .env.example .env.local
```

Add your Supabase URL and **publishable / anon** key to `.env.local` (never `service_role`):

```env
VITE_SUPABASE_URL=https://<your-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-publishable-key>
```

Apply migrations, load the Hot Lists catalogue, and start the app:

```sh
npx supabase login
npx supabase link --project-ref <your-ref>
npx supabase db push --remote
npm run catalog:apply -- --yes   # needs DATABASE_URL in .env.local (see supabase/catalog/README.md)
npm run dev
```

Catalogue changes (a site's coordinates, a new list) go in `supabase/catalog/*.json`, never a migration. Schema changes
are hand-written migrations. Supabase grants `ALL` on new tables to `anon` and `authenticated` by default, so a new table
must `revoke all ... from anon, authenticated` before granting what it needs.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite at `http://localhost:5173` (also serves `/api/geocode` locally using `.env.local`) |
| `npm test` | Run unit tests and PGlite Postgres RLS/migration tests |
| `npm run test:coverage` | The same, with a coverage report (logic in `src/domain`, `src/lib`, `api`, `scripts`: about 84% of statements; components are covered by the E2E tests instead) |
| `npm run test:e2e` | Playwright E2E tests (signed-in tests run when `E2E_EMAIL` and `E2E_PASSWORD` are set; a teardown deletes the test account's archived places) |
| `npm run lint` | Lint with `oxlint` |
| `npm run catalog:check` | Validate the Hot Lists JSON files (no database) |
| `npm run catalog:apply` | Dry run of syncing the catalogue to `DATABASE_URL`; add `-- --yes` to apply |
| `npm run build` | Type-check (`tsc -b`) and build production bundle + PWA assets |

### Optional environment variables

| Variable | Scope | Purpose |
| --- | --- | --- |
| `VITE_SITE_URL` | Build / Vercel | Absolute origin for Open Graph tags and `sitemap.xml` on a custom domain |
| `VITE_ARCGIS_API_KEY` | Client (referrer-restricted) | ArcGIS basemap key for Esri satellite tiles |
| `OLA_MAPS_API_KEY` | Server only | Indian place-search provider for `/api/geocode` |
| `LOCATIONIQ_API_KEY` | Server only | Fallback geocoder for `/api/geocode` |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Server only | Distributed rate limit for `/api/geocode` and `/api/maps-link` (without it, each server instance limits on its own) |
| `DATABASE_URL` | Local only | Session-pooler connection string for `npm run catalog:apply` |

## Authentication setup

1. **Google OAuth**: Create a Web OAuth client in Google Cloud Console with redirect URI `https://<your-ref>.supabase.co/auth/v1/callback` and authorized JS origins (`http://localhost:5173` and your live domain). Enable Google in Supabase (**Authentication → Sign In / Providers**) and paste the Client ID and Secret.
2. **Optional Google Drive originals**: Enable **Google Drive API** and add only the non-sensitive `https://www.googleapis.com/auth/drive.file` scope to your OAuth consent screen.
3. **URL configuration**: Set Site URL and Redirect URLs in Supabase (**Authentication → URL Configuration**) for localhost and production.
4. **Email auth (optional)**: Requires custom SMTP on hosted Supabase to edit templates. Point signup and recovery templates at `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` (or `type=recovery`) so mail scanners cannot consume one-time tokens.

## Security

Report security or privacy issues privately—see [SECURITY.md](./SECURITY.md).

## Data & attribution

- **Base tiles**: [OpenFreeMap](https://openfreemap.org/) © OpenMapTiles, data © OpenStreetMap contributors.
- **Satellite imagery**: Esri, Maxar, Earthstar Geographics (`server.arcgisonline.com`).
- **Place search & towns**: [Photon](https://photon.komoot.io/) and one-time town lookups via [Nominatim](https://nominatim.org/), data © OpenStreetMap contributors (ODbL).
- **Country borders**: [Natural Earth](https://www.naturalearthdata.com/) 1:10m Admin 0 Countries, **India point-of-view** edition (`ne_10m_admin_0_countries_ind`, v5.1.1, public domain), simplified with `mapshaper`.
- **State/UT boundaries**: [DataMeet India community](http://datameet.org/) `States/Admin2` at commit `b3fbbde` ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- **HEIC decoding**: [`heic-to`](https://github.com/hoppergee/heic-to) (LGPL-3.0, bundling libheif), lazy-loaded only when a HEIC file is uploaded.

## Staging

Run migrations and end-to-end tests against a separate Supabase project before production. One-time setup:

1. Create a second free Supabase project (for example `stamped-staging`), with Google sign-in off and email sign-in on.
2. Apply the schema and catalogue to it: `npx supabase link --project-ref <staging-ref>`, `npx supabase db push --remote`, then `npm run catalog:apply -- --yes` with `DATABASE_URL` set to the staging connection string. Re-link to production afterwards.
3. In the staging dashboard, add a user under **Authentication → Users** to be the test account.
4. In GitHub (**Settings → Secrets and variables → Actions**), add `STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`, `STAGING_E2E_EMAIL` and `STAGING_E2E_PASSWORD`. The `e2e` CI job then runs the full Playwright suite on every pull request; until then it skips.

Deploy schema changes to staging first, run the tests, then push to production with the same command.

## Error reports

When the app crashes for a signed-in user, the browser files a report in the write-only `client_errors` table: the message, stack, page path (share tokens removed) and browser. Read them in the Supabase dashboard (**Table Editor → client_errors**, newest first). Users can't read reports back, and they're deleted with the account.

## Deployment

Deploy to Vercel with the Vite preset. `vercel.json` configures SPA fallback routing, HSTS, frame denial, `noindex` on shared routes, and the Content-Security-Policy. `robots.txt` and `sitemap.xml` are generated at build time.

`.github/workflows/keep-alive.yml` pings the public catalogue weekly to keep a free-tier Supabase project active when `SUPABASE_URL` and `SUPABASE_ANON_KEY` are configured in repository Actions secrets.

## License

[MIT](./LICENSE) © 2026 Anurag Bhowmick
