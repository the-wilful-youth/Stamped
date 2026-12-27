# Stamped

A private, map-first atlas of where you've been, where you plan to go and which pilgrimage sites you've visited.
The implementation plan lives in `docs/plan.md`.

## Setup
```sh
npm install
cp .env.example .env.local  # then fill in your Supabase project URL and anon/publishable key
npm run dev                 # http://localhost:5173
npm test                    # includes the RLS security tests (run on PGlite, no Docker needed)
```

### Supabase (hosted) and Google sign-in, once
1. Create a project at supabase.com. From **Project Settings → API**, copy the project URL and the **anon / publishable** key into `.env.local`.
   Never put the `service_role` / secret key in `.env.local`: everything prefixed `VITE_` ships to the browser.
2. Apply the schema: `npx supabase login`, `npx supabase link --project-ref <your-ref>`, `npx supabase db push`.
3. Google Cloud Console → **APIs & Services → OAuth consent screen**: External, add yourself as a test user.
   Then **Credentials → Create OAuth client ID → Web application**:
   - Authorized JavaScript origins: `http://localhost:5173`
   - Authorized redirect URI: `https://<your-ref>.supabase.co/auth/v1/callback`
4. Supabase → **Authentication → Sign In / Providers → Google**: enable it, paste the client ID and secret.
   Turn off providers you don't use (e.g. Email), so Google is the only way in.
5. Supabase → **Authentication → URL Configuration**: Site URL `http://localhost:5173`; add `http://localhost:5173/**` to redirect URLs.

6. First set up custom SMTP (Authentication → Emails → SMTP Settings): Supabase locks template editing without it,
   and its built-in sender is rate-limited and only reaches project team members. Then go to
   Supabase → **Authentication → Emails → Templates** and point links at the app's confirm page, so email scanners
   (common on university/work mail) can't use the one-time token before you click:
   - **Confirm signup:** `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirm your email</a>`
   - **Reset password:** `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a>`

### How user data is kept apart
- Every table has row-level security: a row is visible and writable only when `user_id = auth.uid()`.
- Visits and wishlist entries use composite foreign keys, so they can't point at another user's destination.
- The `destination_status` view is `security_invoker`, so it obeys the caller's RLS (without that, a view leaks every user's rows).
- Signed-out callers (`anon`) have no grants at all. Input is validated by zod (search results) and by CHECK constraints in the database.
- `supabase/tests/rls.test.ts` proves all of this against the real migration.

## Map data attribution
Street-level map tiles: [OpenFreeMap](https://openfreemap.org/) © OpenMapTiles, data © OpenStreetMap contributors. Place search: [Photon](https://photon.komoot.io/) (OpenStreetMap).
The tiles' own country borders are hidden; borders are drawn from the Natural Earth India-POV file below.

`public/geo/india.topo.json` and `public/geo/world.topo.json` come from [Natural Earth](https://www.naturalearthdata.com/) 1:10m Admin 0 Countries,
**India point-of-view** edition (`ne_10m_admin_0_countries_ind`, v5.1.1, public domain), processed with mapshaper:

```sh
mapshaper ne_10m_admin_0_countries_ind.shp -filter 'ADM0_A3 === "IND"' -dissolve -simplify 25% keep-shapes \
  -o format=topojson quantization=1e5 public/geo/india.topo.json
mapshaper ne_10m_admin_0_countries_ind.shp -filter 'ADM0_A3 !== "ATA"' -simplify 2% keep-shapes -filter-fields ADM0_A3 \
  -o format=topojson quantization=1e5 public/geo/world.topo.json
```
