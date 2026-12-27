-- Hot Lists: Panch Bhuta Sthalams (5 elemental Shiva temples of South India) and
-- Navagraha Temples (9 planetary temples around Kumbakonam/Thanjavur in Tamil Nadu).
-- Coordinates are approximate temple points marked 'unverified' until cross-checked by eye on OSM/Wikidata.

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
-- Panch Bhuta Sthalams
('ekambareswarar-kanchipuram', 'Ekambareswarar Temple, Kanchipuram', '{"Ekambaranathar"}', 'Tamil Nadu', 'IN', 12.8476, 79.6997, 'unverified',
 'Wikipedia: Pancha Bhoota Stalam / Ekambareswarar Temple', 'Represents Earth (Prithvi).'),
('jambukeswarar-thiruvanaikaval', 'Jambukeswarar Temple, Thiruvanaikaval', '{"Thiruvanaikaval"}', 'Tamil Nadu', 'IN', 10.8534, 78.7056, 'unverified',
 'Wikipedia: Pancha Bhoota Stalam / Jambukeswarar Temple', 'Represents Water (Apas).'),
('arunachaleswarar-tiruvannamalai', 'Arunachaleswarar Temple, Tiruvannamalai', '{"Annamalaiyar"}', 'Tamil Nadu', 'IN', 12.2319, 79.0677, 'unverified',
 'Wikipedia: Pancha Bhoota Stalam / Annamalaiyar Temple', 'Represents Fire (Agni).'),
('srikalahasteeswara-srikalahasti', 'Srikalahasteeswara Temple, Srikalahasti', '{"Srikalahasti"}', 'Andhra Pradesh', 'IN', 13.7498, 79.6983, 'unverified',
 'Wikipedia: Pancha Bhoota Stalam / Srikalahasteeswara Temple', 'Represents Wind (Vayu).'),
('nataraja-chidambaram', 'Thillai Nataraja Temple, Chidambaram', '{"Chidambaram Nataraja"}', 'Tamil Nadu', 'IN', 11.3994, 79.6935, 'unverified',
 'Wikipedia: Pancha Bhoota Stalam / Thillai Nataraja Temple', 'Represents Space (Akasha).'),

-- Navagraha Temples of Tamil Nadu
('suryanar-kovil', 'Suryanar Kovil', '{}', 'Tamil Nadu', 'IN', 11.0165, 79.4793, 'unverified',
 'Wikipedia: Navagraha temples / Suryanar Kovil', 'Dedicated to Surya (Sun).'),
('thingalur-kailasanathar', 'Kailasanathar Temple, Thingalur', '{"Thingalur"}', 'Tamil Nadu', 'IN', 10.9001, 79.1376, 'unverified',
 'Wikipedia: Navagraha temples / Kailasanathar Temple, Thingalur', 'Dedicated to Chandra (Moon).'),
('vaitheeswaran-kovil', 'Vaitheeswaran Kovil', '{}', 'Tamil Nadu', 'IN', 11.1999, 79.7118, 'unverified',
 'Wikipedia: Navagraha temples / Vaitheeswaran Koil', 'Dedicated to Mangala (Mars).'),
('thiruvenkadu-swetharanyeswarar', 'Swetharanyeswarar Temple, Thiruvenkadu', '{"Thiruvenkadu"}', 'Tamil Nadu', 'IN', 11.1743, 79.8054, 'unverified',
 'Wikipedia: Navagraha temples / Swetharanyeswarar Temple', 'Dedicated to Budha (Mercury).'),
('alangudi-apatsahayeswarar', 'Apatsahayeswarar Temple, Alangudi', '{"Alangudi"}', 'Tamil Nadu', 'IN', 10.8186, 79.4139, 'unverified',
 'Wikipedia: Navagraha temples / Apatsahayeswarar Temple, Alangudi', 'Dedicated to Guru / Brihaspati (Jupiter).'),
('kanjanur-agneeswarar', 'Agneeswarar Temple, Kanjanur', '{"Kanjanur"}', 'Tamil Nadu', 'IN', 11.0558, 79.4836, 'unverified',
 'Wikipedia: Navagraha temples / Agniswarar Temple, Kanjanur', 'Dedicated to Shukra (Venus).'),
('thirunallar-dharbaranyeswarar', 'Dharbaranyeswarar Temple, Thirunallar', '{"Thirunallar"}', 'Puducherry', 'IN', 10.9255, 79.7866, 'unverified',
 'Wikipedia: Navagraha temples / Thirunallar Saniswaran Temple', 'Dedicated to Shani (Saturn).'),
('thirunageswaram-naganathaswamy', 'Naganathaswamy Temple, Thirunageswaram', '{"Thirunageswaram"}', 'Tamil Nadu', 'IN', 10.9615, 79.4307, 'unverified',
 'Wikipedia: Navagraha temples / Naganathaswamy Temple, Thirunageswaram', 'Dedicated to Rahu.'),
('keezhaperumpallam-naganathaswamy', 'Naganathaswamy Temple, Keezhaperumpallam', '{"Keezhaperumpallam"}', 'Tamil Nadu', 'IN', 11.1506, 79.8548, 'unverified',
 'Wikipedia: Navagraha temples / Keezhaperumpallam', 'Dedicated to Ketu.');

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('panch-bhuta-sthalams', 'Panch Bhuta Sthalams', 'Five Shiva temples representing earth, water, fire, wind, and space.', 'Pancha Bhoota Stalam tradition (Wikipedia: Pancha Bhoota Stalam)', 'sacred', 90),
('navagraha-temples', 'Navagraha Temples', 'Nine planetary temples around Kumbakonam and Thanjavur in Tamil Nadu.', 'Navagraha temples of Tamil Nadu (Wikipedia: Navagraha temples)', 'sacred', 100);

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from unnest(array['ekambareswarar-kanchipuram', 'jambukeswarar-thiruvanaikaval', 'arunachaleswarar-tiruvannamalai', 'srikalahasteeswara-srikalahasti', 'nataraja-chidambaram']) with ordinality as m(slug, ord)
join public.places p on p.slug = m.slug
cross join public.collections c
where c.slug = 'panch-bhuta-sthalams';

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from unnest(array['suryanar-kovil', 'thingalur-kailasanathar', 'vaitheeswaran-kovil', 'thiruvenkadu-swetharanyeswarar', 'alangudi-apatsahayeswarar',
                  'kanjanur-agneeswarar', 'thirunallar-dharbaranyeswarar', 'thirunageswaram-naganathaswamy', 'keezhaperumpallam-naganathaswamy']) with ordinality as m(slug, ord)
join public.places p on p.slug = m.slug
cross join public.collections c
where c.slug = 'navagraha-temples';
