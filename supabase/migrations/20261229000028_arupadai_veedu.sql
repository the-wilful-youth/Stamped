-- Hot List: Arupadai Veedu, the six abodes of Murugan in Tamil Nadu, in their traditional order.
-- List and order: Wikipedia "Six Abodes of Murugan". Coordinates checked 2026-12-29: each Wikipedia/Wikidata
-- temple coordinate was matched against the OpenStreetMap temple outline (all within 60 m).

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
('murugan-thiruparankundram', 'Subramaniya Swamy Temple, Thiruparankundram', '{"Thiruparankundram Murugan Temple"}', 'Tamil Nadu', 'IN', 9.8798, 78.0711, 'verified',
 'Wikipedia: Subramaniya Swamy Temple, Thiruparankundram (Wikidata Q7785423); OSM way 502944817 agrees', 'First abode: where Murugan married Deivanai.'),
('murugan-tiruchendur', 'Subramaniya Swamy Temple, Tiruchendur', '{"Tiruchendur Murugan Temple","Thiruchendur"}', 'Tamil Nadu', 'IN', 8.4958, 78.1292, 'verified',
 'Wikidata Q7785263; OSM way 96361284 agrees', 'Second abode: the seashore temple of the victory over Surapadman.'),
('murugan-palani', 'Dhandayuthapani Swamy Temple, Palani', '{"Palani Murugan Temple","Thiru Avinankudi"}', 'Tamil Nadu', 'IN', 10.4388, 77.5203, 'verified',
 'Wikipedia: Dhandayuthapani Swamy Temple (Wikidata Q3533841); OSM way 961119590 agrees', 'Third abode. Some count Thiru Avinankudi, the temple at the foot of Palani hill, as the abode; the pin is the hilltop temple.'),
('murugan-swamimalai', 'Swaminatha Swamy Temple, Swamimalai', '{"Swamimalai Murugan Temple"}', 'Tamil Nadu', 'IN', 10.9568, 79.3258, 'verified',
 'Wikipedia: Swaminatha Swamy Temple (Wikidata Q7653286); OSM node 1473192191 agrees', 'Fourth abode: where Murugan taught the meaning of Om to Shiva.'),
('murugan-tiruttani', 'Subramaniya Swamy Temple, Tiruttani', '{"Thiruthani Murugan Temple"}', 'Tamil Nadu', 'IN', 13.1718, 79.6038, 'verified',
 'Wikipedia: Subramaniya Swamy Temple, Tiruttani (Wikidata Q7785451); OSM way 830928034 agrees', 'Fifth abode: where Murugan married Valli.'),
('murugan-pazhamudircholai', 'Murugan Temple, Pazhamudircholai', '{"Pazhamudircholai","Solaimalai"}', 'Tamil Nadu', 'IN', 10.0941, 78.2234, 'verified',
 'Wikipedia: Murugan Temple, Pazhamudircholai (Wikidata Q7156977); OSM way 589943015 agrees', 'Sixth abode, on the hill above Kallazhagar temple near Madurai.')
on conflict (slug) do nothing;

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('arupadai-veedu', 'Arupadai Veedu', 'The six abodes of Murugan in Tamil Nadu, in their traditional order.', 'Thirumurugatrupadai tradition (Wikipedia: Six Abodes of Murugan)', 'sacred', 150)
on conflict (slug) do nothing;

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from unnest(array['murugan-thiruparankundram', 'murugan-tiruchendur', 'murugan-palani', 'murugan-swamimalai', 'murugan-tiruttani',
                  'murugan-pazhamudircholai']) with ordinality as m(slug, ord)
join public.places p on p.slug = m.slug
cross join public.collections c
where c.slug = 'arupadai-veedu'
on conflict do nothing;
