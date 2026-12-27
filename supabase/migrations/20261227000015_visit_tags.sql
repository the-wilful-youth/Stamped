-- Per-visit tags (solo, family, trek…) and companions. Owner-only RLS on visits already covers both columns.

-- Tags: at most 10, each 1–30 chars, lower-case, trimmed, no duplicates. The client normalises; this is the backstop.
create function public.valid_visit_tags(t text[]) returns boolean
language sql immutable set search_path = '' as $$
  select cardinality(t) <= 10
    and not exists (select 1 from unnest(t) x where x is null or length(x) not between 1 and 30 or x <> lower(btrim(x)))
    and cardinality(t) = (select count(distinct x) from unnest(t) x)
$$;

alter table public.visits
  add column tags text[] not null default '{}' constraint visits_tags_valid check (public.valid_visit_tags(tags)),
  add column companions text constraint visits_companions_len check (length(companions) <= 200);
