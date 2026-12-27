-- Hot List: Ashtavinayak, the eight Ganesha temples of Maharashtra, in their traditional visiting order.
-- Coordinates checked 2026-12-28 against Wikidata, OpenStreetMap and Wikipedia. Three are marked unverified:
-- Mahad and Ranjangaon have one source (their Wikidata points are wrong or town-level), and Lenyadri's point
-- is the cave group, not Cave 7 itself. Check those pins by eye before relying on them.
insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
('mayureshwar-morgaon', 'Mayureshwar Temple, Morgaon', '{"Moreshwar"}', 'Maharashtra', 'IN', 18.2781, 74.3175, 'verified',
 'OSM way 1559273042 and relation 12369086; Wikipedia: Ashtavinayaka (location map)', 'Wikidata Q6912006 places it about 470 m away; the OSM temple outline is used.'),
('siddhivinayak-siddhatek', 'Siddhivinayak Temple, Siddhatek', '{}', 'Maharashtra', 'IN', 18.4441, 74.7263, 'verified',
 'Wikidata Q7508177; OSM way 914145016 agrees within 35 m', null),
('ballaleshwar-pali', 'Ballaleshwar Temple, Pali', '{}', 'Maharashtra', 'IN', 18.5356, 73.2241, 'verified',
 'Wikidata Q13119166; OSM way 914730472 agrees', null),
('varadavinayak-mahad', 'Varadavinayak Temple, Mahad', '{"Varadvinayak"}', 'Maharashtra', 'IN', 18.8105, 73.3013, 'unverified',
 'OSM node 8589563847 (single source)', 'Near Khopoli, Raigad district. Wikidata Q7915401 has a wrong coordinate (over 100 km away).'),
('chintamani-theur', 'Chintamani Temple, Theur', '{}', 'Maharashtra', 'IN', 18.5238, 74.0463, 'verified',
 'Wikidata Q5101323; OSM way 217463319 agrees', null),
('girijatmaj-lenyadri', 'Girijatmaj Temple, Lenyadri', '{"Lenyadri Ganpati"}', 'Maharashtra', 'IN', 19.2428, 73.8856, 'unverified',
 'Wikidata Q6523426; Wikipedia: Lenyadri', 'The temple is Cave 7 of the Lenyadri caves; this point is the cave group, about 300 m from the cave entrance mapped in OSM.'),
('vighneshwar-ozar', 'Vighneshwar Temple, Ozar', '{"Vighnahar"}', 'Maharashtra', 'IN', 19.1881, 73.9596, 'verified',
 'Wikidata Q7928965; OSM way 611311294; Wikipedia: Vigneshwara Temple, Ozar', null),
('mahaganapati-ranjangaon', 'Mahaganapati Temple, Ranjangaon', '{"Ranjangaon Ganpati"}', 'Maharashtra', 'IN', 18.7534, 74.2406, 'unverified',
 'OSM node 3237442081 (single source)', 'Wikidata Q7293114 gives only a town-level point about 870 m away.');

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('ashtavinayak', 'Ashtavinayak', 'The eight Ganesha temples of Maharashtra, visited in a set order.', 'Ashtavinayaka circuit and order (Wikipedia: Ashtavinayaka)', 'sacred', 80);

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from unnest(array['mayureshwar-morgaon', 'siddhivinayak-siddhatek', 'ballaleshwar-pali', 'varadavinayak-mahad', 'chintamani-theur',
                  'girijatmaj-lenyadri', 'vighneshwar-ozar', 'mahaganapati-ranjangaon']) with ordinality as m(slug, ord)
join public.places p on p.slug = m.slug
cross join public.collections c
where c.slug = 'ashtavinayak';
