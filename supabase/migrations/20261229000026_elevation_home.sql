-- Elevation for catalogue places ("Highest place visited") and an optional home base on profiles (distance stats).

-- ── Elevation (metres above sea level) ─────────────────────────────────────
-- Catalogue-only: user-added places have no elevation. Null = unknown; only sourced values are filled in.
-- Values were read on 2026-12-29. WP = English Wikipedia article (infobox elevation_m unless noted);
-- WD = Wikidata elevation above sea level (P2044). Sources disagree by up to a few hundred metres for some shrines;
-- the note says which figure was taken.
alter table public.places add column elevation_m integer check (elevation_m between -500 and 9000);

update public.places p set elevation_m = v.m from (values
  ('kedarnath', 3583),            -- WP: Kedarnath Temple (infobox and body; WD town Q740167 says 3553)
  ('badrinath', 3133),            -- WP: Badrinath Temple body text "3133 m" (infobox says 3100; WD town Q588804 says 3300)
  ('yamunotri', 3291),            -- WP: Yamunotri Temple (infobox and body)
  ('gangotri', 3415),             -- WP: Gangotri Temple infobox; WD town Q818612 agrees (body cites Britannica ~3100)
  ('tungnath', 3680),             -- WP: Tungnath (infobox); WP: Rudranath's Panch Kedar list agrees
  ('rudranath', 3550),            -- WP: Rudranath, Panch Kedar list "3,550 m". Its infobox says 2290, which conflicts; 3550 taken
  ('madhyamaheshwar', 3497),      -- WP: Madhyamaheshwar body text (Panch Kedar list in WP: Rudranath says 3,490)
  ('kalpeshwar', 2200),           -- WP: Kalpeshwar body text; Panch Kedar list in WP: Rudranath agrees
  ('kashmira-amarnath', 3888),    -- WP: Amarnath Temple (infobox); WD Q455167 agrees
  ('muktinath-shalagrama', 3762), -- WP: Muktinath (infobox; body says ~3,800)
  ('manasa-manasarovar', 4586),   -- WP: Lake Manasarovar (infobox; WD Q233627 says 4556)
  ('vishnuprayag', 1372),         -- WP: Vishnuprayag body text
  ('karnaprayag', 1451),          -- WD: Karnaprayag Q2314414
  ('rudraprayag', 895),           -- WD: Rudraprayag Q2087566
  ('devprayag', 813)              -- WD: Devprayag Q27832
) as v(slug, m)
where p.slug = v.slug;

-- ── Home base ──────────────────────────────────────────────────────────────
-- Private: covered by the owner-only RLS policy on profiles (0002); nothing shared or public reads profiles.
-- All three set together or all null.
alter table public.profiles
  add column home_name text check (length(btrim(home_name)) between 1 and 200),
  add column home_lat double precision check (home_lat between -90 and 90),
  add column home_lon double precision check (home_lon between -180 and 180),
  add constraint profiles_home_all_or_none check ((home_name is null) = (home_lat is null) and (home_lat is null) = (home_lon is null));
