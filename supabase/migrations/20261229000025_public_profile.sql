-- Opt-in, revocable read-only link to the owner's atlas: visited pins and followed Hot List completion only.
-- Same design as trip_shares (0017): only a SHA-256 of the 128-bit browser-made token is stored, the raw token
-- lives only in the URL shown once, and anon reaches nothing but the security-definer function below.

create table public.atlas_shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'), -- hex SHA-256 of the UTF-8 token
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
-- One live link per user: turning sharing off is a single revoke.
create unique index atlas_shares_one_live on public.atlas_shares (user_id) where revoked_at is null;

alter table public.atlas_shares enable row level security;
create policy owner on public.atlas_shares for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.atlas_shares from anon, public;
grant select, insert, delete on public.atlas_shares to authenticated;
grant update (revoked_at) on public.atlas_shares to authenticated; -- revoking is the only edit

-- Returns exactly: pins (name, region, country, lat/lon of each visited, unarchived place, sorted by name so
-- the order says nothing about when) and lists (name, visited, total of each followed Hot List, contested sites
-- counted as the owner's site_choices). No ids, dates, notes, photos, trips, wishlist, planned or profile data.
-- Wrong or revoked tokens return null, indistinguishably.
create function public.get_shared_atlas(p_token text) returns json
language sql stable security definer set search_path = '' as $$
  with s as (
    select user_id from public.atlas_shares
    where length(p_token) between 16 and 100
      and token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
      and revoked_at is null
  ), v as (
    select d.name, d.region, d.country_code, d.lat, d.lon, d.place_id
    from public.destinations d join s on s.user_id = d.user_id
    where d.archived_at is null and exists (select 1 from public.visits x where x.destination_id = d.id)
  )
  select json_build_object(
    'pins', coalesce((
      select json_agg(json_build_object('name', name, 'region', region, 'country_code', country_code, 'lat', lat, 'lon', lon) order by name, lat, lon)
      from v
    ), '[]'::json),
    'lists', coalesce((
      select json_agg(json_build_object(
        'name', c.name,
        'total', (select count(*) from public.collection_places cp where cp.collection_id = c.id),
        'visited', (
          select count(*) from public.collection_places cp
          left join public.site_choices sc on sc.user_id = s.user_id and sc.place_id = cp.place_id
          where cp.collection_id = c.id and coalesce(sc.chosen_id, cp.place_id) in (select place_id from v where place_id is not null)
        )
      ) order by c.name)
      from public.collection_follows f join public.collections c on c.id = f.collection_id
      where f.user_id = s.user_id
    ), '[]'::json)
  )
  from s
$$;

revoke execute on function public.get_shared_atlas from public;
grant execute on function public.get_shared_atlas to anon, authenticated;
