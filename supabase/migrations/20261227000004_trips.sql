-- M5: trip helpers. Plain table writes cover the rest (RLS from 0002 applies).

-- Saves the stop order in one statement, so a failed save can't leave half the stops renumbered.
-- p_stop_ids must list every stop of the trip, in the new order.
create function public.reorder_trip_stops(p_trip_id uuid, p_stop_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if (select count(*) from public.trip_destinations where trip_id = p_trip_id) <> cardinality(p_stop_ids)
    or cardinality(p_stop_ids) <> (select count(distinct x) from unnest(p_stop_ids) x) then
    raise exception 'stop list is out of date; reload the trip';
  end if;
  update public.trip_destinations td set position = o.ord
  from unnest(p_stop_ids) with ordinality as o(id, ord)
  where td.id = o.id and td.trip_id = p_trip_id;
  if not found then raise exception 'trip not found'; end if;
end $$;

-- Adds a searched place as the trip's last stop. Unlike add_place it makes no wishlist entry: the trip
-- itself puts the place on the map as planned. Reuses the destination for the same OpenStreetMap place.
create function public.add_trip_place(
  p_trip_id uuid, p_name text, p_region text, p_country_code text, p_lat double precision, p_lon double precision, p_osm_ref text
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  dest uuid;
begin
  if p_osm_ref is not null then
    select id into dest from public.destinations
    where user_id = auth.uid() and osm_ref = p_osm_ref and archived_at is null;
  end if;
  if dest is null then
    insert into public.destinations (name, region, country_code, lat, lon, osm_ref)
    values (btrim(p_name), p_region, upper(p_country_code), p_lat, p_lon, p_osm_ref)
    returning id into dest;
  end if;
  insert into public.trip_destinations (trip_id, destination_id, position)
  values (p_trip_id, dest, coalesce((select max(position) + 1 from public.trip_destinations where trip_id = p_trip_id), 0))
  on conflict (trip_id, destination_id) do nothing;
  return dest;
end $$;

revoke execute on function public.reorder_trip_stops, public.add_trip_place from anon, public;
grant execute on function public.reorder_trip_stops, public.add_trip_place to authenticated;
