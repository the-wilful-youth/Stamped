-- Hot Lists catalogue is public reference data (sites, lists, their sources): let signed-out requests read it,
-- so /api/catalog can serve one CDN-cached copy to everyone. Still writable by no one from the client.
-- User tables (follows, destinations, ...) are untouched and stay owner-only.
do $$
declare t text;
begin
  foreach t in array array['places', 'collections', 'collection_places'] loop
    execute format('create policy read_anon on public.%I for select to anon using (true)', t);
    execute format('grant select on public.%I to anon', t);
  end loop;
end $$;
