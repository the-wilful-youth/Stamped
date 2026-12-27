-- When the user last downloaded a ZIP of their atlas; drives the in-app backup reminder.
-- Covered by the existing owner-only RLS policy on profiles (0002). Null = never exported.
alter table public.profiles add column last_export_at timestamptz;
