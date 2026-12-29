-- Shared journey links, like public atlas links in 0038: stops the user created themselves (place_id is null) are
-- rounded to 2 decimals (about 1 km) so a home or guesthouse isn't exposed to the metre; catalogue sites stay exact.
-- Stops removed from the map (archived) are no longer shared, matching what the owner's own trip page shows.
create or replace function public.get_shared_trip(p_token text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', t.name,
    'status', t.status,
    'start_date', t.start_date,
    'end_date', t.end_date,
    'stops', coalesce((
      select json_agg(json_build_object(
        'name', d.name, 'region', d.region, 'country_code', d.country_code, 'lat', case when d.place_id is null then round(d.lat::numeric, 2)::float8 else d.lat end,
        'lon', case when d.place_id is null then round(d.lon::numeric, 2)::float8 else d.lon end, 'planned_date', td.planned_date
      ) order by td.position, td.id)
      from public.trip_destinations td join public.destinations d on d.id = td.destination_id
      where td.trip_id = t.id and d.archived_at is null
    ), '[]'::json)
  )
  from public.trip_shares s join public.trips t on t.id = s.trip_id and t.user_id = s.user_id
  where length(p_token) between 16 and 100
    and s.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and s.revoked_at is null
    and (s.expires_at is null or s.expires_at > now())
    and t.archived_at is null
$$;
