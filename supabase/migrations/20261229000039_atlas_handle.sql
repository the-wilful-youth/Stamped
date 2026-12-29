-- Optional custom address for the public atlas: /u/<handle> as well as the secret /atlas/<token> link.
-- A handle is guessable by design, so it only works while the owner's link is on, and shows exactly what the token shows.
-- It lives on the live atlas_shares row: turning the link off frees the handle, and someone else may then take it.

alter table public.atlas_shares
  add column handle text check (
    handle ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$' and handle !~ '--'
    and handle not in ('admin', 'api', 'help', 'official', 'root', 'settings', 'stamped', 'staff', 'support', 'team')
  );
create unique index atlas_shares_live_handle on public.atlas_shares (handle) where revoked_at is null;
grant update (handle) on public.atlas_shares to authenticated;

-- The atlas body from 0038, keyed by owner. Not callable by clients: only the two lookups below reach it.
create function public.shared_atlas_for(p_user uuid) returns json
language sql stable security definer set search_path = '' as $$
  with s as (select p_user as user_id), v as (
    select d.name, d.region, d.country_code, d.place_id,
      case when d.place_id is null then round(d.lat::numeric, 2)::float8 else d.lat end as lat,
      case when d.place_id is null then round(d.lon::numeric, 2)::float8 else d.lon end as lon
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
revoke execute on function public.shared_atlas_for from public, anon, authenticated;

create or replace function public.get_shared_atlas(p_token text) returns json
language sql stable security definer set search_path = '' as $$
  select public.shared_atlas_for(user_id) from public.atlas_shares
  where length(p_token) between 16 and 100
    and token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and revoked_at is null
$$;

-- Unknown, malformed and turned-off handles all return null.
create function public.get_public_atlas(p_handle text) returns json
language sql stable security definer set search_path = '' as $$
  select public.shared_atlas_for(user_id) from public.atlas_shares
  where length(p_handle) <= 30 and handle = lower(p_handle) and revoked_at is null
$$;
revoke execute on function public.get_public_atlas from public;
grant execute on function public.get_public_atlas to anon, authenticated;
