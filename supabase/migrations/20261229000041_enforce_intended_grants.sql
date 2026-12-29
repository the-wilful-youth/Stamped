-- Supabase's default privileges grant ALL on every new public table to anon and authenticated. The original migrations
-- revoked from anon and public but never from authenticated, so their narrower grants were additions, not limits:
-- in production a signed-in user could UPDATE any column of their own share links (e.g. repoint a token), and had
-- write privileges on the catalogue (RLS, which has no write policy there, still blocked the writes).
-- Found when the squashed baseline (a dump of a real Supabase database) replaced PGlite-only migrations in the tests.
-- From now on every new table needs `revoke all ... from anon, authenticated` before its grants.

revoke all on public.places, public.collections, public.collection_places from authenticated;
grant select on public.places, public.collections, public.collection_places to authenticated;

revoke all on public.destination_status from authenticated;
grant select on public.destination_status to authenticated;

revoke all on public.trip_shares from authenticated;
grant select, insert, delete on public.trip_shares to authenticated;
grant update (revoked_at) on public.trip_shares to authenticated; -- revoking is the only edit; a link can't be repointed

revoke all on public.atlas_shares from authenticated;
grant select, insert, delete on public.atlas_shares to authenticated;
grant update (revoked_at, handle) on public.atlas_shares to authenticated;

-- Defence in depth: ALL also carries TRUNCATE (which ignores RLS), REFERENCES and TRIGGER. The API can't issue them, and
-- no client role needs them.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- Trigger functions are never called directly by client roles.
revoke execute on function public.check_site_choice() from public, anon, authenticated;

-- Root-cause fix: fail closed for all future objects created in public by postgres, instead of inheriting
-- Supabase's default GRANT ALL to anon and authenticated.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
