-- Indexes for foreign keys that had none. Without them, "photos of this place/trip" lookups and the
-- cascades/set-nulls run on delete scan the whole table. (Supabase's linter flags unindexed FKs too.)
create index on public.photo_links (destination_id) where destination_id is not null;
create index on public.photo_links (visit_id) where visit_id is not null;
create index on public.photo_links (trip_id) where trip_id is not null;
create index on public.visits (trip_id) where trip_id is not null;
create index on public.memories (destination_id) where destination_id is not null;
create index on public.memories (trip_id) where trip_id is not null;
create index on public.memory_photos (photo_id);
