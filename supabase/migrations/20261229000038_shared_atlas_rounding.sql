-- Public atlas links shared every visited place at full precision, so a pin dropped on a home exposed it to the metre.
-- Places the user created themselves (place_id is null) are now rounded to 2 decimals (about 1 km); catalogue sites stay exact.
-- Same function and grants as 0025 otherwise.
create or replace function public.get_shared_atlas(p_token text) returns json
language sql stable security definer set search_path = '' as $$
  with s as (
    select user_id from public.atlas_shares
    where length(p_token) between 16 and 100
      and token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
      and revoked_at is null
  ), v as (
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
