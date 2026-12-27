-- Adds a Hot List site as a trip's last stop, linked to the catalogue place so Hot List progress counts it.
-- Like add_trip_place it makes no wishlist entry and no visit: the trip itself puts the place on the map as
-- planned. Reuses the caller's destination already linked to the site; a site already on the trip is left alone.
create function public.add_trip_catalog_stop(p_trip_id uuid, p_place_id uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  dest uuid;
begin
  if not exists (select 1 from public.trips where id = p_trip_id and archived_at is null) then
    raise exception 'trip not found'; -- RLS hides other users' trips, so this also covers them
  end if;
  select id into dest from public.destinations
  where user_id = auth.uid() and place_id = p_place_id and archived_at is null;
  if dest is null then
    insert into public.destinations (name, region, country_code, lat, lon, place_id)
    select p.name, p.region, p.country_code, p.lat, p.lon, p.id from public.places p where p.id = p_place_id
    returning id into dest;
    if dest is null then
      raise exception 'place not found';
    end if;
  end if;
  insert into public.trip_destinations (trip_id, destination_id, position)
  values (p_trip_id, dest, coalesce((select max(position) + 1 from public.trip_destinations where trip_id = p_trip_id), 0))
  on conflict (trip_id, destination_id) do nothing;
  return dest;
end $$;

revoke execute on function public.add_trip_catalog_stop from anon, public;
grant execute on function public.add_trip_catalog_stop to authenticated;
