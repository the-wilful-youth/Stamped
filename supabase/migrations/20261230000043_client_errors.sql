-- First-party error reports: when the app crashes for a signed-in user, the browser records what broke, so production
-- errors stop being invisible without a third-party service. Write-only for users (no one can read reports back through
-- the API); the owner reads them in the Supabase dashboard. Deleted with the account. Listed in the privacy policy.
create table public.client_errors (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('render', 'error', 'rejection')),
  message text not null check (length(message) between 1 and 500),
  stack text check (length(stack) <= 4000),
  path text not null check (length(path) <= 200),
  user_agent text check (length(user_agent) <= 300)
);
create index client_errors_user_id_idx on public.client_errors (user_id);
create index client_errors_created_at_idx on public.client_errors (created_at desc);

alter table public.client_errors enable row level security;
create policy insert_own on public.client_errors for insert to authenticated with check (user_id = (select auth.uid()));
revoke all on public.client_errors from anon, authenticated;
grant insert (kind, message, stack, path, user_agent) on public.client_errors to authenticated; -- user_id comes from the default
