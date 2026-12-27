-- Contested Hot List sites: alternative locations a tradition identifies instead, and each user's choice of
-- which one counts toward their progress. Alternatives are places with alternative_of set; they belong to no
-- list directly, so they never inflate a list's total.
alter table public.places add column alternative_of uuid references public.places on delete cascade;
create index on public.places (alternative_of) where alternative_of is not null;

-- Coordinates checked 2026-12-28 against the sources given. Harsiddhi Temple, Ujjain (alternative for the
-- Ujjain Shakti Peetha) is left out: no Wikipedia, Wikidata or OSM coordinate exists for it yet.
insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes, alternative_of)
select v.slug, v.name, v.alt_names, v.region, 'IN', v.lat, v.lon, v.status, v.source, v.notes, p.id
from (values
  ('parli-vaijnath', 'Shri Vaijnath Temple, Parli', '{"Parli Vaijnath"}'::text[], 'Maharashtra', 18.8428, 76.5354, 'verified',
   'Wikidata Q60617890; Wikipedia: Shri Vaijnath Temple; OSM way 1436676180 agrees within 70 m', 'Claimed as the Vaidyanath Jyotirlinga.', 'vaidyanath'),
  ('baijnath-himachal', 'Baijnath Temple, Kangra', '{"Baijnath Mandir"}'::text[], 'Himachal Pradesh', 32.0510, 76.6455, 'verified',
   'Wikidata Q4843233; OSM way 302545937 agrees', 'Claimed as the Vaidyanath Jyotirlinga. (The English Wikipedia coordinate for this temple is about 30 km off; not used.)', 'vaidyanath'),
  ('aundha-nagnath', 'Aundha Nagnath Temple, Hingoli', '{"Aundha Nagnath"}'::text[], 'Maharashtra', 19.5371, 77.0415, 'verified',
   'Wikidata Q15194007; Wikipedia: Aundha Nagnath Temple', 'Claimed as the Nageshwar Jyotirlinga.', 'nageshwar'),
  ('jageshwar-uttarakhand', 'Jageshwar Temple Complex, Almora', '{"Jageshwar Dham"}'::text[], 'Uttarakhand', 29.6375, 79.8543, 'verified',
   'OSM way 484251650; Wikidata Q2565859 agrees', 'Claimed as the Nageshwar Jyotirlinga.', 'nageshwar'),
  ('bhimeswar-dham-assam', 'Bhimeswar Dham, Kamrup', '{"Bhimashankar, Assam"}'::text[], 'Assam', 26.0971, 91.6961, 'unverified',
   'Wikidata Q19882332; Wikipedia: Bhimeswar Dham (no OSM element; coordinate precision is low)', 'The Assam claimant for the Bhimashankar Jyotirlinga. Exact location is uncertain.', 'bhimashankar'),
  ('vaishno-devi-bhawan', 'Vaishno Devi Temple (Bhawan), Reasi', '{"Mata Vaishno Devi"}'::text[], 'Jammu and Kashmir', 33.0301, 74.9481, 'verified',
   'OSM way 166322199 (linked to Wikidata Q611371, which agrees)', 'Some identify the stotra''s "Vaishnavi at Jwala" with Vaishno Devi.', 'jwalamukhi')
) as v(slug, name, alt_names, region, lat, lon, status, source, notes, primary_slug)
join public.places p on p.slug = v.primary_slug;

-- Which location counts for a contested site, per user. No row = the listed (primary) site counts.
create table public.site_choices (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  place_id uuid not null references public.places on delete cascade,  -- the site as listed
  chosen_id uuid not null references public.places on delete cascade, -- the listed site or one of its alternatives
  primary key (user_id, place_id)
);

-- A choice must be the site itself or one of its own alternatives.
create function public.check_site_choice() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.chosen_id <> new.place_id and not exists (
    select 1 from public.places where id = new.chosen_id and alternative_of = new.place_id
  ) then
    raise exception 'chosen site is not an alternative of this site';
  end if;
  return new;
end $$;
create trigger site_choices_valid before insert or update on public.site_choices
  for each row execute function public.check_site_choice();

alter table public.site_choices enable row level security;
create policy owner on public.site_choices for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.site_choices from anon, public;
grant select, insert, update, delete on public.site_choices to authenticated;
