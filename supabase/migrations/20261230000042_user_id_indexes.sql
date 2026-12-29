-- Every query on these tables filters by user_id through RLS (user_id = auth.uid()), and account deletion cascades on it,
-- but none had an index starting with user_id, so each request scanned the whole table. Cheap now, essential as data grows.
create index if not exists memories_user_id_idx on public.memories (user_id);
create index if not exists memory_photos_user_id_idx on public.memory_photos (user_id);
create index if not exists photo_links_user_id_idx on public.photo_links (user_id);
create index if not exists trip_checklist_items_user_id_idx on public.trip_checklist_items (user_id);
create index if not exists trip_destinations_user_id_idx on public.trip_destinations (user_id);
create index if not exists trip_shares_user_id_idx on public.trip_shares (user_id);
create index if not exists user_list_items_user_id_idx on public.user_list_items (user_id);
create index if not exists visits_user_id_idx on public.visits (user_id);
