-- M2 leftovers + M3–M5 tables in one place, so feature migrations only add functions/seeds.
-- Same rules as 0001: owner-only RLS, composite FKs so a row can't point at another user's row.

-- ── Profiles (starting map view) ───────────────────────────────────────────
create type public.map_view_pref as enum ('india', 'world', 'auto');

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  preferred_map_view public.map_view_pref not null default 'auto',
  updated_at timestamptz not null default now()
);

-- ── Trips (M5) ─────────────────────────────────────────────────────────────
create type public.trip_status as enum ('planned', 'ongoing', 'completed');

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 200),
  status public.trip_status not null default 'planned',
  start_date date,
  end_date date,
  notes text check (length(notes) <= 2000),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (id, user_id),
  check (end_date >= start_date)
);
create index on public.trips (user_id);

-- Planned stops. planned_date is a plan, never a visit date (M5 done-when).
create table public.trip_destinations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null,
  destination_id uuid not null,
  position integer not null default 0,
  planned_date date,
  unique (trip_id, destination_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade,
  foreign key (destination_id, user_id) references public.destinations (id, user_id) on delete cascade
);
create index on public.trip_destinations (destination_id, user_id);

alter table public.visits add constraint visits_id_user unique (id, user_id);
alter table public.visits add column trip_id uuid;
alter table public.visits add foreign key (trip_id, user_id) references public.trips (id, user_id) on delete set null (trip_id);

-- ── Photos and memories (M3) ───────────────────────────────────────────────
create type public.association_source as enum ('manual', 'exif_confirmed');

-- Files live in the private `photos` bucket at {user_id}/{photo_id}/{original|400|1600}.webp (see storage block below).
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  original_name text check (length(original_name) <= 300),
  original_ext text not null default 'jpg' check (original_ext ~ '^[a-z0-9]{1,5}$'), -- original is stored as original.<ext>
  mime_type text check (length(mime_type) <= 100),
  size_bytes bigint check (size_bytes >= 0),
  width integer check (width > 0),
  height integer check (height > 0),
  taken_at timestamptz,
  lat double precision check (lat between -90 and 90),
  lon double precision check (lon between -180 and 180),
  sha256 text check (sha256 ~ '^[0-9a-f]{64}$'),
  caption text check (length(caption) <= 2000),
  favourite boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  check ((lat is null) = (lon is null))
);
create index on public.photos (user_id, sha256); -- duplicate warning, not a block

create table public.photo_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  photo_id uuid not null,
  destination_id uuid,
  visit_id uuid,
  trip_id uuid,
  source public.association_source not null default 'manual',
  created_at timestamptz not null default now(),
  check (num_nonnulls(destination_id, visit_id, trip_id) = 1),
  foreign key (photo_id, user_id) references public.photos (id, user_id) on delete cascade,
  foreign key (destination_id, user_id) references public.destinations (id, user_id) on delete cascade,
  foreign key (visit_id, user_id) references public.visits (id, user_id) on delete cascade,
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index on public.photo_links (photo_id);
create unique index photo_links_dest on public.photo_links (photo_id, destination_id) where destination_id is not null;

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text check (length(title) <= 200),
  body text check (length(body) <= 10000),
  memory_date date,
  destination_id uuid,
  trip_id uuid,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  check (num_nonnulls(nullif(btrim(title), ''), nullif(btrim(body), '')) >= 1),
  foreign key (destination_id, user_id) references public.destinations (id, user_id) on delete set null (destination_id),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete set null (trip_id)
);

create table public.memory_photos (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  memory_id uuid not null,
  photo_id uuid not null,
  primary key (memory_id, photo_id),
  foreign key (memory_id, user_id) references public.memories (id, user_id) on delete cascade,
  foreign key (photo_id, user_id) references public.photos (id, user_id) on delete cascade
);

-- ── Curated catalogue: Hot Lists (M4) ──────────────────────────────────────
-- System data shared by everyone, read-only from the client. Seeds live in their own migration.
create table public.places (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  name text not null check (length(btrim(name)) between 1 and 200),
  alternate_names text[] not null default '{}',
  region text,
  country_code char(2) not null check (country_code ~ '^[A-Z]{2}$'),
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  verification_status text not null check (verification_status in ('verified', 'contested', 'unverified')),
  source_reference text not null check (length(btrim(source_reference)) > 0),
  notes text
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  name text not null,
  description text,
  source_reference text not null, -- which enumeration/tradition this list follows
  kind text not null default 'sacred' check (kind in ('sacred', 'other')),
  sort integer not null default 0
);

create table public.collection_places (
  collection_id uuid not null references public.collections on delete cascade,
  place_id uuid not null references public.places on delete cascade,
  position integer not null default 0,
  primary key (collection_id, place_id)
);
create index on public.collection_places (place_id);

-- A user "following" a list, like a tag they opted into.
create table public.collection_follows (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  collection_id uuid not null references public.collections on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, collection_id)
);

alter table public.destinations add column place_id uuid references public.places on delete set null;
create unique index destinations_user_place on public.destinations (user_id, place_id) where archived_at is null and place_id is not null;

-- ── RLS ────────────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['profiles', 'trips', 'trip_destinations', 'photos', 'photo_links', 'memories', 'memory_photos', 'collection_follows'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy owner on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  foreach t in array array['places', 'collections', 'collection_places'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy read_all on public.%I for select to authenticated using (true)', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

-- ── Status view: now with planned (trips) and sacred (catalogue) ──────────
-- Same columns as 0001 in the same order (create or replace requires it); place_id appended.
create or replace view public.destination_status with (security_invoker = true) as
with flags as (
  select d.*,
    exists (select 1 from public.visits v where v.destination_id = d.id) as has_visit,
    exists (
      select 1 from public.trip_destinations td join public.trips t on t.id = td.trip_id
      where td.destination_id = d.id and t.status in ('planned', 'ongoing') and t.archived_at is null
    ) as has_plan,
    exists (select 1 from public.wishlist_entries w where w.destination_id = d.id) as has_wish
  from public.destinations d
  where d.archived_at is null
)
select
  f.id, f.name, f.region, f.country_code, f.lat, f.lon,
  case when f.has_visit then 'visited' when f.has_plan then 'planned' else 'wishlist' end as status,
  coalesce(f.place_id is not null and exists (
    select 1 from public.collection_places cp join public.collections c on c.id = cp.collection_id
    where cp.place_id = f.place_id and c.kind = 'sacred'
  ), false) as sacred,
  f.place_id
from flags f
where f.has_visit or f.has_plan or f.has_wish;

-- ── Storage: private photos bucket, first path segment must be the caller ─
-- Guarded so the PGlite test (no storage schema) can run the same migrations.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict (id) do nothing;
    execute $p$create policy photos_owner on storage.objects for all to authenticated
      using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
      with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
  end if;
end $$;
