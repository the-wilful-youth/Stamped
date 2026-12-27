-- User-made lists of their own destinations ("Forts of Maharashtra", "Favourite cafés").
-- Same rules as 0002: owner-only RLS, composite FKs so an item can't point at another user's list or place.
create table public.user_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  description text check (length(description) <= 500),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index on public.user_lists (user_id);

create table public.user_list_items (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  list_id uuid not null,
  destination_id uuid not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (list_id, destination_id),
  foreign key (list_id, user_id) references public.user_lists (id, user_id) on delete cascade,
  foreign key (destination_id, user_id) references public.destinations (id, user_id) on delete cascade
);
create index on public.user_list_items (destination_id, user_id);

do $$
declare t text;
begin
  foreach t in array array['user_lists', 'user_list_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy owner on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
