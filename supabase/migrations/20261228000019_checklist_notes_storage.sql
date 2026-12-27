-- Features batch: place quick-notes ("best time to visit"), trip packing/checklist items,
-- and backward-compatible photo storage provider fields for opt-in Google Drive originals.

alter table public.destinations
  add column if not exists best_time_notes text check (length(best_time_notes) <= 1000);

alter table public.photos
  add column if not exists storage_provider text not null default 'supabase' check (storage_provider in ('supabase', 'gdrive')),
  add column if not exists drive_file_id text check (length(drive_file_id) <= 200);

create table if not exists public.trip_checklist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  trip_id uuid not null,
  text text not null check (length(btrim(text)) between 1 and 200),
  done boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  foreign key (trip_id, user_id) references public.trips (id, user_id) on delete cascade
);
create index if not exists trip_checklist_items_trip_idx on public.trip_checklist_items (trip_id, position);

alter table public.trip_checklist_items enable row level security;
drop policy if exists owner on public.trip_checklist_items;
create policy owner on public.trip_checklist_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.trip_checklist_items from anon, public;
grant select, insert, update, delete on public.trip_checklist_items to authenticated;
