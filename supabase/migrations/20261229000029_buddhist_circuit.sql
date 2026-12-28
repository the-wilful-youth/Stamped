-- Hot List: Buddhist Circuit, the Eight Great Places (Atthamahathanani) of the Buddha's life.
-- The four places of the Mahaparinibbana Sutta (Lumbini, Bodh Gaya, Sarnath, Kushinagar) plus the four sites of
-- miracles (Rajgir, Vaishali, Shravasti, Sankassa), per Wikipedia "Buddhist pilgrimage sites" (The Eight Great Places).
-- The Ministry of Tourism's "Buddhist Circuit" (Swadesh Darshan) has no fixed site list, so the classical eight are used.
-- Lumbini is in Nepal (country_code NP, as Muktinath and Janakpur already are). Bodh Gaya and Sarnath reuse the UNESCO rows.
-- Coordinates checked 2026-12-29 against Wikipedia, Wikidata and OpenStreetMap.

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
('maya-devi-temple-lumbini', 'Maya Devi Temple, Lumbini', '{"Lumbini"}', 'Lumbini Province', 'NP', 27.4696, 83.2759, 'verified',
 'Wikipedia: Maya Devi Temple, Lumbini (Wikidata Q15238480); OSM way 343151593 agrees', 'Birthplace of the Buddha. Lumbini is a UNESCO World Heritage Site in Nepal.'),
('mahaparinirvana-temple-kushinagar', 'Mahaparinirvana Temple, Kushinagar', '{"Kushinagar","Parinirvana Stupa"}', 'Uttar Pradesh', 'IN', 26.7392, 83.8904, 'verified',
 'OSM way 365145391 (tagged Wikidata Q5393308); Wikipedia: Parinirvana Stupa gives a town-level point 0.3 km away', 'Place of the Buddha''s parinirvana.'),
('vulture-peak-rajgir', 'Vulture Peak (Gridhakuta), Rajgir', '{"Rajgir","Gridhakuta","Gijjhakuta"}', 'Bihar', 'IN', 25.0017, 85.4464, 'verified',
 'Wikipedia: Vulture Peak (Wikidata Q19755572); OSM node 2249050468 (Griddhakuta) agrees', 'Rajgir: the great place of the taming of the elephant Nalagiri. The pin is Vulture Peak, Rajgir''s main pilgrimage site, not a spot tied to that event.'),
('kolhua-vaishali', 'Kolhua Ashokan Pillar, Vaishali', '{"Vaishali","Kolhua","Ananda Stupa"}', 'Bihar', 'IN', 26.0140, 85.1090, 'verified',
 'OSM node 4362804299 (Ashoka Pillar, tagged Wikidata Q19323579); Wikipedia: Vaishali (ancient city) agrees', 'Vaishali: the great place of the monkey''s offering of honey, marked at Kolhua by the Ashokan pillar and Ananda stupa. The Relic Stupa is about 2 km south.'),
('jetavana-shravasti', 'Jetavana, Shravasti', '{"Shravasti","Jetavana Monastery","Sravasti"}', 'Uttar Pradesh', 'IN', 27.5095, 82.0401, 'verified',
 'Wikipedia: Jetavana (Wikidata Q305242 agrees within 0.5 km)', 'Shravasti: the great place of the Twin Miracle.'),
('sankassa', 'Sankassa', '{"Sankisa","Sankissa","Sankasya"}', 'Uttar Pradesh', 'IN', 27.3339, 79.2711, 'unverified',
 'Wikipedia: Sankissa (Wikidata Q864810)', 'Sankassa: the great place of the descent from Tavatimsa heaven. Village-level point (Sankisa Basantpur, Farrukhabad district); single source, check the pin by eye.')
on conflict (slug) do nothing;

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('buddhist-circuit', 'Buddhist Circuit: Eight Great Places', 'The eight great places of the Buddha''s life: Lumbini, Bodh Gaya, Sarnath and Kushinagar, plus Rajgir, Vaishali, Shravasti and Sankassa. Lumbini is in Nepal.', 'Atthamahathanani, the Eight Great Places (Wikipedia: Buddhist pilgrimage sites); Mahaparinibbana Sutta for the first four', 'sacred', 160)
on conflict (slug) do nothing;

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from unnest(array['maya-devi-temple-lumbini', 'mahabodhi-temple-bodh-gaya', 'ancient-buddhist-site-sarnath', 'mahaparinirvana-temple-kushinagar',
                  'vulture-peak-rajgir', 'kolhua-vaishali', 'jetavana-shravasti', 'sankassa']) with ordinality as m(slug, ord)
join public.places p on p.slug = m.slug
cross join public.collections c
where c.slug = 'buddhist-circuit'
on conflict do nothing;
