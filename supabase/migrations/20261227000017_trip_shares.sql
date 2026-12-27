-- Opt-in, revocable read-only links to one journey. Off by default: no row, no link.
-- Only a SHA-256 hash of each token is stored, so a database leak or backup can't be turned into working links.
-- The raw token (128 random bits, made in the browser) exists only in the URL shown once to the owner.

create table public.trip_shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'), -- hex SHA-256 of the UTF-8 token
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  expires_at timestamptz,
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index on public.trip_shares (trip_id, user_id);

alter table public.trip_shares enable row level security;
create policy owner on public.trip_shares for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.trip_shares from anon, public;
grant select, insert, delete on public.trip_shares to authenticated;
grant update (revoked_at) on public.trip_shares to authenticated; -- revoking is the only edit; a link can't be repointed

-- The only way in for a link holder. security definer so anon needs no table access at all; it returns
-- the journey's name, status, dates and ordered stops, nothing else (no ids, notes, visits or photos).
-- Wrong, revoked, expired or archived all return null, indistinguishably.
create function public.get_shared_trip(p_token text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', t.name,
    'status', t.status,
    'start_date', t.start_date,
    'end_date', t.end_date,
    'stops', coalesce((
      select json_agg(json_build_object(
        'name', d.name, 'region', d.region, 'country_code', d.country_code, 'lat', d.lat, 'lon', d.lon, 'planned_date', td.planned_date
      ) order by td.position, td.id)
      from public.trip_destinations td join public.destinations d on d.id = td.destination_id
      where td.trip_id = t.id
    ), '[]'::json)
  )
  from public.trip_shares s join public.trips t on t.id = s.trip_id and t.user_id = s.user_id
  where length(p_token) between 16 and 100
    and s.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and s.revoked_at is null
    and (s.expires_at is null or s.expires_at > now())
    and t.archived_at is null
$$;

revoke execute on function public.get_shared_trip from public;
grant execute on function public.get_shared_trip to anon, authenticated;
