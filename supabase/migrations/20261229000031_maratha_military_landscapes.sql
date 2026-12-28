-- Hot List: Maratha Military Landscapes of India, the 12 forts of UNESCO World Heritage property 1739
-- (inscribed 2025, 47th session of the World Heritage Committee, decision 47 COM 8B.16): 11 in Maharashtra, Gingee in Tamil Nadu.
-- "Forts of Maharashtra" has no canonical list, so this list follows the UNESCO components instead.
-- Component coordinates: the UNESCO component table as transcribed in Wikipedia "Maratha Military Landscapes of India"
-- (whc.unesco.org refuses automated fetches, so it was not read directly). Each was checked 2026-12-29 against the
-- fort's Wikidata coordinate and OpenStreetMap element; all agree within 0.6 km.
-- The UNESCO Hot List already holds the whole property as one place pinned at Salher (maratha-military-landscapes);
-- here each fort is its own place, so Salher has two pins at about the same point.

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
('salher-fort', 'Salher Fort', '{"Salher"}', 'Maharashtra', 'IN', 20.7225, 73.9425, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q7404420 and OSM node 9196751405 agree', 'Nashik district. Hill fort.'),
('shivneri-fort', 'Shivneri Fort', '{"Shivneri"}', 'Maharashtra', 'IN', 19.1967, 73.8583, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q3520074 and OSM way 198116052 agree', 'Pune district. Hill fort, birthplace of Chhatrapati Shivaji Maharaj.'),
('lohagad-fort', 'Lohagad', '{"Lohagad Fort"}', 'Maharashtra', 'IN', 18.7100, 73.4767, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q6667935 and OSM node 810377785 agree', 'Pune district. Hill fort.'),
('khanderi-fort', 'Khanderi Fort', '{"Khanderi","Kanhoji Angre Island"}', 'Maharashtra', 'IN', 18.7039, 72.8133, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q3827817 and OSM way 281255137 agree', 'Raigad district. Island fort.'),
('raigad-fort', 'Raigad Fort', '{"Raigad"}', 'Maharashtra', 'IN', 18.2361, 73.4444, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q3626515 and OSM way 604528475 agree', 'Raigad district. Hill fort, Shivaji''s capital.'),
('rajgad-fort', 'Rajgad Fort', '{"Rajgad"}', 'Maharashtra', 'IN', 18.2461, 73.6825, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q7286112 and OSM way 1569578752 agree', 'Pune district. Hill fort.'),
('pratapgad-fort', 'Pratapgad', '{"Pratapgad Fort"}', 'Maharashtra', 'IN', 17.9358, 73.5786, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q3582929 and OSM way 1569578753 agree', 'Satara district. Hill-forest fort.'),
('suvarnadurg-fort', 'Suvarnadurg', '{"Suvarnadurg Fort"}', 'Maharashtra', 'IN', 17.8164, 73.0844, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q2099096 and OSM node 2398275923 agree', 'Ratnagiri district. Island fort.'),
('panhala-fort', 'Panhala Fort', '{"Panhala"}', 'Maharashtra', 'IN', 16.8111, 74.1081, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q7131008 and OSM way 120880303 agree', 'Kolhapur district. Hill-plateau fort.'),
('vijaydurg-fort', 'Vijaydurg Fort', '{"Vijaydurg"}', 'Maharashtra', 'IN', 16.5608, 73.3333, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q3827850 and OSM relation 9158821 agree', 'Sindhudurg district. Coastal fort.'),
('sindhudurg-fort', 'Sindhudurg Fort', '{"Sindhudurg"}', 'Maharashtra', 'IN', 16.0425, 73.4597, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q13413791 and OSM node 342119741 agree', 'Sindhudurg district. Island fort off Malvan.'),
('gingee-fort', 'Gingee Fort', '{"Senji Fort","Gingee"}', 'Tamil Nadu', 'IN', 12.2506, 79.4014, 'verified', 'UNESCO WHC 1739 component (via Wikipedia); Wikidata Q3536493 and OSM way 555716227 agree within 0.6 km', 'Villupuram district. Hill fort spread over three hills.')
on conflict (slug) do nothing;

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('maratha-military-landscapes', 'Maratha Military Landscapes (UNESCO)', 'The 12 forts of the UNESCO World Heritage property inscribed in 2025: 11 in Maharashtra and Gingee in Tamil Nadu.', 'UNESCO World Heritage Centre, property 1739, decision 47 COM 8B.16 (2025)', 'other', 180)
on conflict (slug) do nothing;

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from unnest(array['salher-fort', 'shivneri-fort', 'lohagad-fort', 'khanderi-fort', 'raigad-fort', 'rajgad-fort', 'pratapgad-fort',
                  'suvarnadurg-fort', 'panhala-fort', 'vijaydurg-fort', 'sindhudurg-fort', 'gingee-fort']) with ordinality as m(slug, ord)
join public.places p on p.slug = m.slug
cross join public.collections c
where c.slug = 'maratha-military-landscapes'
on conflict do nothing;
