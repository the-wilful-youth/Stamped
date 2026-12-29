# Stamped: implementation plan

> Historical: the original build plan from 27 December 2026, kept for its reasoning. Parts no longer match the code (the Sacred tab became Hot Lists, sharing and offline shipped, HEIC uses `heic-to`). See the README for the current setup.

## Context
The product blueprint ("Where I've Been") describes a private travel atlas: a dark constellation map of India, destinations with separate visit records, a wishlist, trips, a photo archive, Sacred India pilgrimage collections and statistics. The repo is empty, with no commits yet. This plan settles the blueprint's open decisions, fixes three gaps in its data model and puts the build in order, so the first milestone is a working map and not a pile of half-finished modules.

**Decisions confirmed:** the product is called **Stamped**. **Supabase** (auth, Postgres with RLS, private storage) is used from day one. The app is a **React web app and PWA**. Project context is "other": a general build, not graded work.

## Decisions I'm settling (from the blueprint's Appendix C)
| Open item | Decision | Why |
|---|---|---|
| Map rendering | **Changed 2026-12-27:** MapLibre globe with OpenFreeMap vector tiles (street-level POIs), places as a clustered GeoJSON layer; a list view handles accessibility. | You asked for street-level detail (e.g. temples in Dehradun), which needs tiles. |
| Geo data | Natural Earth admin-0, using the **India point-of-view (POV) variant** (`ne_10m_admin_0_countries_ind`), simplified with mapshaper to TopoJSON of about 100 KB or less. | Public domain. The POV file shows India's official boundary; the default file uses de facto lines, which matters legally for maps of India. |
| MapLibre | **In use since M2** (see Map rendering). Tile borders are hidden; India-POV borders from Natural Earth are drawn on top. | Keeps the legal boundary requirement while using OSM tiles. |
| Geocoding | Photon (komoot public instance), behind a `geocode(query)` interface. Results are only suggestions until the user confirms. | Free and OSM-based. Switch to self-hosted Photon if the instance's rate limits become a problem. |
| Clustering | MapLibre's built-in GeoJSON clustering; clicking a cluster zooms until it splits. | Comes with MapLibre, no extra dependency. |
| Thumbnails | Generated **in the browser** (Canvas resize to 400px and 1600px WebP) before upload. | Supabase image transformations are a paid feature. |
| Sharing, offline, user-created collections | Out of v1. The PWA caches the app shell only. | Scope control (blueprint §22.8). |
| Shakti Peetha list | **Changed 2026-12-27:** the Sacred tab became **Hot Lists**: curated lists users follow like tags (12 Jyotirlingas, Char Dham, Chota Char Dham, Panch Kedar, Panch Prayag, 18 Maha Shakti Peethas, and more). Each list and site carries its source. | Your request; the 18-site Shakti list (Ashtadasha Shakti Peetha Stotram) can be swapped for another enumeration later. |

## Gaps in the blueprint's data model, and the fixes
1. **System collections compared with per-user destinations.** `destinations.user_id` is per-user, but Jyotirlinga places are shared by everyone. Fix: add a read-only **`places`** catalogue (system sites with verified coordinates, `alternate_names`, `source_reference` and `verification_status`). `collection_places` points to `places`. A user's `destinations.place_id` (nullable) links to a place the first time they record or save it. Progress is the number of collection places the user has visited through a destination linked to that place. No place is duplicated and no personal notes are shared.
2. **Status should be derived, not stored.** Don't add a `status` column. A SQL view `destination_status` works it out: **visited** if the destination has at least one visit; otherwise **planned** if it's in a trip with status `planned` or `ongoing`; otherwise **wishlist** if it has a wishlist entry. Archived destinations are hidden. A planned place then can't be counted as visited, because no counter exists to get wrong (Appendix B rules 6, 7 and 14).
3. **Ownership checks on links.** RLS on each table isn't enough: a visit could reference *another user's* trip. Fix: composite foreign keys `(trip_id, user_id) → trips(id, user_id)`, and the same for destinations and photos, so ownership is enforced by the schema.

## Stack
Vite, React, TypeScript, Tailwind, React Router, TanStack Query (server state), zod (input validation at form and API boundaries), maplibre-gl, topojson-client, d3-geo (tests only), exifr, @supabase/supabase-js, vite-plugin-pwa. Tests: Vitest (domain logic), Playwright (end-to-end), and a SQL RLS test script run against a local Supabase instance (CLI and Docker).

## Repo layout (trimmed from blueprint §20)
```
src/
  app/            App.tsx, routes.tsx, providers (QueryClient, Auth)
  features/       constellation/ destinations/ wishlist/ trips/ memories/ sacred/ stats/ settings/
  lib/            supabase.ts, geo/ (projection, topojson load), exif.ts, geocode.ts, thumbs.ts
  domain/         status.ts, dates.ts (date precision), progress.ts, stats.ts (pure functions with tests)
  styles/         tokens.css (palette from blueprint §3.3)
public/geo/india.topo.json
supabase/migrations/  supabase/seed/places_jyotirlinga.sql  supabase/tests/rls.sql
```
Each feature folder keeps its own queries next to its components. There is no separate `services/` layer until a second consumer needs one.

## Schema (migration 0001)
These are the blueprint §14 tables with the changes above: `profiles`, `places` (system), `destinations` (+`place_id`), `visits` (`start_date`, `end_date`, `date_precision` enum: day/month/year/unknown), `trips`, `trip_destinations`, `photos`, `photo_links` (photo → destination/visit/trip, `association_source` enum: manual/exif_confirmed), `memories`, `collections`, `collection_places` (→ `places`), `wishlist_entries` (unique on `user_id, destination_id`), `categories`, `destination_categories`, plus the view `destination_status`.
- CHECK constraints: latitude between -90 and 90, longitude between -180 and 180, `end_date >= start_date`.
- Soft delete through `archived_at`. Deleting a destination cascades its visits and links, but **not** photos or trips.
- RLS is on for every user table: `user_id = auth.uid()`. `places`, `collections` and `collection_places` are readable by everyone and writable by nobody from the client.
- Storage bucket `photos` is private, with paths `{uid}/{photo_id}/{original|400|1600}.webp`. The storage policy checks that the first path segment equals `auth.uid()`. Images are served through signed URLs that expire after 1 hour.

## Milestones
Each milestone ends with something usable. Don't start the next one until the current one's checks pass.

**M0: Groundwork**
- Vite scaffold, Tailwind tokens, ESLint/Prettier, Supabase CLI local stack, `.env.example` (anon key only; the service-role key never goes in frontend code).
- Download Natural Earth India POV data, simplify it, commit the TopoJSON with an attribution note.

**M1: Constellation map (local fixture)**
- App shell with the sidebar (bottom tab bar on mobile), and a D3-projected silhouette with no internal state outlines.
- Canvas markers drawn from a JSON fixture. Zoom and pan, quadtree hit-testing on click or tap, preview panel, filter chips, and a reduced-motion variant.
- Markers differ by **shape as well as colour**: filled circle = visited, ring = wishlist, soft pulse = planned, diamond = sacred.
- A list view that mirrors the map, for keyboard and screen-reader users.
- **World view:** `public/geo/world.topo.json` (same Natural Earth India-POV source, Antarctica dropped, about 140 KB) is loaded only when needed. The map is an orthographic globe: drag turns it, wheel/pinch zooms, hovering a marker shows its name, clicking flies to it. India / World are camera presets (centre and zoom); it opens on World if any destination is outside India, otherwise on India.
- *Done when:* fixture coordinates land in the right places (check Delhi, Kanyakumari, Guwahati and Leh), places abroad sit on their countries in World view, and zoom runs smoothly with 2,000 fixture points.

**M2: Auth and destinations**
- Migration 0001, Supabase **Google** auth (hosted project), and add/edit/archive for destinations: by Photon search, by clicking the map (inverse projection) or by manual entry.
- Add a visit, with date precision; multiple visits per destination; a wishlist entry with priority and reason; the destination detail page.
- Replace the fixture with `destination_status` queries.
- Starting map view as a profile setting (`profiles.preferred_map_view`: india, world or auto = fit to my places).
- *Done when:* the RLS test passes (user B cannot read or write user A's rows, or attach A's trip to B's visit), and a wishlist place never shows as visited.

**M3: Photos and memories**
- Multi-file upload with a progress bar and retry. EXIF data is read in the browser with exifr.
- When a photo has GPS data, suggest the nearest destination within about 2 km, or offer to create a new one. **Nothing is linked until the user confirms.**
- Gallery (thumbnails, lazy loading), lightbox (1600px image, original on demand), captions, favourites, an "Unassigned" view, memories with or without photos, and SHA-256 duplicate warnings.
- *Done when:* a photo without EXIF data uploads fine, and a signed URL fails after logout and for user B.

**M4: Hot Lists (was Sacred India)**
- Seed `places` and `collections` with the 12 Jyotirlingas: coordinates checked against at least one primary or official source per site, with `source_reference` filled in.
- Mark the contested sites as such, with alternatives recorded: Vaidyanath (Deoghar or Parli), Nageshwar (Dwarka or Aundha) and Bhimashankar (Maharashtra or Assam). **Don't publish coordinates I made up or copied without checking.**
- The other Hot Lists (Char Dham, Chota Char Dham, Panch Kedar, Panch Prayag, 18 Maha Shakti Peethas, …) the same way; shared sites are one `places` row. Users follow lists (`collection_follows`).
- Collection page with a map of its sites, visited and remaining lists, and progress computed by `domain/progress.ts` from visits.
- *Done when:* the progress unit tests pass, including one site that belongs to two collections.

**M5: Trips and timeline**
- CRUD for trips, ordered destinations with drag to reorder, and visits linked to trips.
- A timeline sorted by date that handles imprecise dates: a year-only date sorts at the start of its year, labelled "2019"; unknown dates go last.
- Basic replay (play, pause, previous, next) that steps through the map focus.
- *Done when:* a planned date in `trip_destinations` never shows up as a visit date.

**M6: Statistics, export, polish**
- Statistics from SQL views: unique destinations compared with visits, states, countries, by year, collection progress. Each metric shows its definition.
- Export as a ZIP containing `data.json`, CSVs, original photos and a manifest. I'll check whether JSZip is needed or whether `CompressionStream` is enough for it.
- PWA install, accessibility pass (axe), and a performance check with 2,000 destinations and 1,000 photos.

## Risks to watch
- **Supabase free tier:** about 1 GB of storage, and projects pause after a week of inactivity. Thousands of photos will outgrow it. Check current pricing before M3.
- **iPhone HEIC photos:** only Safari can decode them. Plan: store the original, and generate thumbnails with `heic2any` loaded lazily only when a HEIC file appears.
- **Photon public instance:** rate limits and fair-use rules. Debounce searches to 300ms or more, and keep the provider swappable.
- **Map boundaries:** use only the India POV file, and say so in the About and attribution text.

## Verification
- `npm run test`: Vitest covers status derivation, date precision sorting, progress, statistics, coordinate validation, EXIF parsing (with fixture images that have and lack GPS data) and nearest-destination matching.
- `supabase start && supabase db reset && psql -f supabase/tests/rls.sql`: cross-user access is denied on every table and in storage.
- `npx playwright test`: the 10 end-to-end scenarios from blueprint §21.3, starting with: create destination → mark visited → second visit → add photo → wishlist another destination → trip → Jyotirlinga visit → progress updates → planned place excluded from statistics → export contents checked.
- Manual: `npm run dev`, check the map against real coordinates, use the reduced-motion toggle, and test the installed PWA on a phone.

## Needed from you
- Run `supabase db push` for migrations 0002–0007 against the hosted project.
