-- CSV import: like add_place, but keeps a month or year visit's precision (add_place is day-only).
-- Always creates a new destination (imports have no OpenStreetMap id); the client confirms near-duplicates first.
create function public.import_place(
  p_name text, p_region text, p_country_code text, p_lat double precision, p_lon double precision,
  p_status text, p_visit_date date, p_precision public.date_precision
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  dest uuid;
begin
  if p_status not in ('visited', 'wishlist') then
    raise exception 'status must be visited or wishlist';
  end if;
  insert into public.destinations (name, region, country_code, lat, lon)
  values (btrim(p_name), nullif(btrim(p_region), ''), upper(p_country_code), p_lat, p_lon)
  returning id into dest;
  if p_status = 'visited' then
    insert into public.visits (destination_id, start_date, end_date, date_precision)
    values (dest, p_visit_date, p_visit_date, case when p_visit_date is null then 'unknown' else p_precision end);
  else
    insert into public.wishlist_entries (destination_id) values (dest);
  end if;
  return dest;
end $$;

revoke execute on function public.import_place from anon, public;
grant execute on function public.import_place to authenticated;
