-- M2: destinations, visits, wishlist. Every user table is owner-only through RLS;
-- composite foreign keys stop a row from pointing at another user's destination.
-- shortcut: trips/photos/collections tables from the plan's full 0001 schema arrive with M3–M5, which need them.

create type public.date_precision as enum ('day', 'month', 'year', 'unknown');

create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 200),
  region text check (length(region) <= 200),
  country_code char(2) not null check (country_code ~ '^[A-Z]{2}$'),
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  osm_ref text check (osm_ref ~ '^[NWR][0-9]{1,20}$'), -- OpenStreetMap id from search, e.g. N123
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (id, user_id)
);
create index on public.destinations (user_id);
create unique index destinations_user_osm on public.destinations (user_id, osm_ref) where archived_at is null;

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  destination_id uuid not null,
  start_date date,
  end_date date,
  date_precision public.date_precision not null default 'unknown',
  note text check (length(note) <= 2000),
  created_at timestamptz not null default now(),
  foreign key (destination_id, user_id) references public.destinations (id, user_id) on delete cascade,
  check (end_date >= start_date),
  check ((date_precision = 'unknown') = (start_date is null))
);
create index on public.visits (destination_id, user_id);

create table public.wishlist_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  destination_id uuid not null,
  priority smallint check (priority between 1 and 3),
  reason text check (length(reason) <= 500),
  created_at timestamptz not null default now(),
  unique (user_id, destination_id),
  foreign key (destination_id, user_id) references public.destinations (id, user_id) on delete cascade
);

alter table public.destinations enable row level security;
alter table public.visits enable row level security;
alter table public.wishlist_entries enable row level security;

create policy owner on public.destinations for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy owner on public.visits for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy owner on public.wishlist_entries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Status is derived, never stored (plan, gap 2). security_invoker makes the view obey the caller's RLS;
-- without it the view runs as its owner and would return every user's rows.
create view public.destination_status with (security_invoker = true) as
select
  d.id, d.name, d.region, d.country_code, d.lat, d.lon,
  case when exists (select 1 from public.visits v where v.destination_id = d.id) then 'visited' else 'wishlist' end as status,
  false as sacred -- shortcut: sacred comes from collections in M4; 'planned' comes from trips in M5
from public.destinations d
where d.archived_at is null
  and (exists (select 1 from public.visits v where v.destination_id = d.id)
    or exists (select 1 from public.wishlist_entries w where w.destination_id = d.id));

-- One call saves a searched place as visited or wishlisted, atomically. Reuses the destination if this
-- user already saved the same OpenStreetMap place, so a second visit doesn't duplicate the pin.
create function public.add_place(
  p_name text, p_region text, p_country_code text, p_lat double precision, p_lon double precision,
  p_osm_ref text, p_status text, p_visit_date date default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  dest uuid;
begin
  if p_status not in ('visited', 'wishlist') then
    raise exception 'status must be visited or wishlist';
  end if;
  if p_osm_ref is not null then
    select id into dest from public.destinations
    where user_id = auth.uid() and osm_ref = p_osm_ref and archived_at is null;
  end if;
  if dest is null then
    insert into public.destinations (name, region, country_code, lat, lon, osm_ref)
    values (btrim(p_name), p_region, upper(p_country_code), p_lat, p_lon, p_osm_ref)
    returning id into dest;
  end if;
  if p_status = 'visited' then
    insert into public.visits (destination_id, start_date, end_date, date_precision)
    values (dest, p_visit_date, p_visit_date, case when p_visit_date is null then 'unknown' else 'day' end::public.date_precision);
  else
    insert into public.wishlist_entries (destination_id) values (dest)
    on conflict (user_id, destination_id) do nothing;
  end if;
  return dest;
end $$;

-- Explicit grants: signed-in users only. anon (the public key without a session) gets nothing.
revoke all on public.destinations, public.visits, public.wishlist_entries, public.destination_status from anon, public;
grant select, insert, update, delete on public.destinations, public.visits, public.wishlist_entries to authenticated;
grant select on public.destination_status to authenticated;
revoke execute on function public.add_place from anon, public;
grant execute on function public.add_place to authenticated;
