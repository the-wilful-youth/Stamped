-- M4 Hot Lists: curated pilgrimage lists users can follow, plus two RPCs to save or link a catalogue place.
-- Every coordinate below was looked up, not guessed: source in source_reference, rounded to 4 decimals.
-- OSM = OpenStreetMap element (openstreetmap.org/<type>/<id>), Wikidata = coordinate location (P625).
-- A site in several lists is one row in places, linked from each collection.

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
-- 12 Jyotirlingas
('somnath', 'Somnath Temple', '{"Somnath Jyotirlinga"}', 'Gujarat', 'IN', 20.8880, 70.4014, 'verified', 'Wikipedia: Somnath Temple (Wikidata Q1143887)', null),
('srisailam', 'Mallikarjuna Temple, Srisailam', '{"Bhramaramba Mallikarjuna Temple","Srisailam"}', 'Andhra Pradesh', 'IN', 16.0742, 78.8681, 'verified', 'OSM way 130512419; Wikidata Q2767976', 'One temple complex holds both the Mallikarjuna Jyotirlinga and the Bhramaramba Shakti Peetha.'),
('mahakaleshwar', 'Mahakaleshwar Temple', '{"Mahakaleshwar Jyotirlinga","Mahakali, Ujjain"}', 'Madhya Pradesh', 'IN', 23.1828, 75.7683, 'verified', 'Wikipedia: Mahakaleshwar Jyotirlinga (Wikidata Q2721992)', 'Wikipedia''s Shakta pithas table also places the Ujjaini (Mahakali) Shakti Peetha here; some traditions place it at the nearby Harsiddhi temple instead.'),
('omkareshwar', 'Omkareshwar Temple', '{"Omkareshwar Jyotirlinga"}', 'Madhya Pradesh', 'IN', 22.2456, 76.1511, 'verified', 'Wikipedia: Omkareshwar Temple (Wikidata Q1093334)', 'Some count the Mamaleshwar (Amareshwar) temple across the Narmada as part of the jyotirlinga.'),
('kedarnath', 'Kedarnath Temple', '{"Kedarnath"}', 'Uttarakhand', 'IN', 30.7352, 79.0669, 'verified', 'OSM way 226843462 (Kedarnath Mandir, tagged Wikidata Q866014)', null),
('bhimashankar', 'Bhimashankar Temple', '{"Bhimashankar Jyotirlinga"}', 'Maharashtra', 'IN', 19.0720, 73.5360, 'contested', 'OSM way 373720739; Wikipedia: Bhimashankar Temple (Wikidata Q1093326)', 'Most lists place it in Pune district, Maharashtra. A tradition identifies it instead with Bhimashankar near Guwahati, Assam.'),
('kashi-vishwanath', 'Kashi Vishwanath Temple', '{"Vishweshwara"}', 'Uttar Pradesh', 'IN', 25.3108, 83.0106, 'verified', 'Wikipedia: Kashi Vishwanath Temple (Wikidata Q3675)', null),
('trimbakeshwar', 'Trimbakeshwar Temple', '{"Tryambakeshwar"}', 'Maharashtra', 'IN', 19.9322, 73.5308, 'verified', 'Wikipedia: Trimbakeshwar Shiva Temple (Wikidata Q2426825)', null),
('vaidyanath', 'Baidyanath Temple, Deoghar', '{"Vaidyanath Jyotirlinga","Baba Baidyanath Dham"}', 'Jharkhand', 'IN', 24.4928, 86.7000, 'contested', 'OSM way 154382123; Wikidata Q1089897', 'Also claimed: Parli Vaijnath, Beed, Maharashtra (OSM way 1436676180, 18.8422, 76.5354) and Baijnath, Himachal Pradesh.'),
('nageshwar', 'Nageshwar Temple, Dwarka', '{"Nageshvara Jyotirlinga"}', 'Gujarat', 'IN', 22.3359, 69.0870, 'contested', 'OSM way 1313040081 (tagged Wikidata Q1089275)', 'Also claimed: Aundha Nagnath, Hingoli, Maharashtra (Wikidata Q15194007, 19.5371, 77.0416) and Jageshwar, Uttarakhand.'),
('rameswaram', 'Ramanathaswamy Temple, Rameswaram', '{"Rameshwaram","Ramanathaswamy"}', 'Tamil Nadu', 'IN', 9.2881, 79.3173, 'verified', 'OSM way 362706060; Wikidata Q14565670', null),
('grishneshwar', 'Grishneshwar Temple', '{"Ghrishneshwar","Ghushmeshwar"}', 'Maharashtra', 'IN', 20.0250, 75.1699, 'verified', 'Wikipedia: Grishneshwar Temple (Wikidata Q1092799)', null),
-- Char Dham (plus Rameswaram above)
('badrinath', 'Badrinath Temple', '{"Badrinarayan Temple"}', 'Uttarakhand', 'IN', 30.7447, 79.4912, 'verified', 'OSM way 186130667; Wikidata Q799695', null),
('dwarkadhish', 'Dwarkadhish Temple', '{"Jagat Mandir","Dwarka"}', 'Gujarat', 'IN', 22.2378, 68.9675, 'verified', 'OSM way 91573157; Wikidata Q1268294', null),
('jagannath-puri', 'Jagannath Temple, Puri', '{"Puri","Shree Jagannath Mandir"}', 'Odisha', 'IN', 19.8048, 85.8181, 'verified', 'OSM way 111810053; Wikidata Q1678260', null),
-- Chota Char Dham (plus Kedarnath, Badrinath)
('yamunotri', 'Yamunotri Temple', '{"Yamunotri"}', 'Uttarakhand', 'IN', 31.0000, 78.4629, 'unverified', 'OSM node 4771548080 (Yamunotri hot spring)', 'Point is the Surya Kund hot spring beside the temple; no source maps the temple building itself. Wikidata gives only an approximate 31.0167, 78.45.'),
('gangotri', 'Gangotri Temple', '{"Gangotri"}', 'Uttarakhand', 'IN', 30.9944, 78.9411, 'verified', 'OSM way 484379942; Wikipedia: Gangotri (30.994, 78.941)', null),
-- Panch Kedar (plus Kedarnath)
('tungnath', 'Tungnath Temple', '{"Tunganath"}', 'Uttarakhand', 'IN', 30.4883, 79.2167, 'verified', 'OSM node 1347501723 (tagged Wikidata Q3630554)', null),
('rudranath', 'Rudranath Temple', '{}', 'Uttarakhand', 'IN', 30.5186, 79.3182, 'verified', 'OSM node 7834475058', 'Wikidata gives only an approximate 30.5333, 79.3333.'),
('madhyamaheshwar', 'Madhyamaheshwar Temple', '{"Madmaheshwar"}', 'Uttarakhand', 'IN', 30.6352, 79.2215, 'verified', 'OSM node 7862921144; Wikidata Q6727628 (30.6369, 79.2161)', null),
('kalpeshwar', 'Kalpeshwar Temple', '{}', 'Uttarakhand', 'IN', 30.5504, 79.4491, 'verified', 'OSM node 9608375892; Wikidata Q6354398 (30.5488, 79.4498)', null),
-- Panch Prayag: the confluence is at each town; coordinates are the town points
('vishnuprayag', 'Vishnuprayag', '{"Alaknanda–Dhauliganga confluence"}', 'Uttarakhand', 'IN', 30.5626, 79.5791, 'verified', 'OSM node 2376466294; Wikidata Q2773350', 'Alaknanda meets Dhauliganga. Coordinate is the settlement point.'),
('nandprayag', 'Nandprayag', '{"Nandaprayag","Alaknanda–Nandakini confluence"}', 'Uttarakhand', 'IN', 30.3319, 79.3180, 'verified', 'Wikidata Q2450927', 'Alaknanda meets Nandakini. Coordinate is the town point.'),
('karnaprayag', 'Karnaprayag', '{"Alaknanda–Pindar confluence"}', 'Uttarakhand', 'IN', 30.2646, 79.2161, 'verified', 'Wikidata Q2314414', 'Alaknanda meets Pindar. Coordinate is the town point.'),
('rudraprayag', 'Rudraprayag', '{"Alaknanda–Mandakini confluence"}', 'Uttarakhand', 'IN', 30.2861, 78.9817, 'verified', 'Wikidata Q2087566', 'Alaknanda meets Mandakini. Coordinate is the town point.'),
('devprayag', 'Devprayag', '{"Alaknanda–Bhagirathi confluence"}', 'Uttarakhand', 'IN', 30.1458, 78.5979, 'verified', 'Wikidata Q27832; OSM node 342114339 (30.1461, 78.5986)', 'Alaknanda meets Bhagirathi to form the Ganga. Coordinate is the town point.'),
-- 18 Maha Shakti Peethas (plus Srisailam, Mahakaleshwar above)
('shankari-trincomalee', 'Koneswaram Temple, Trincomalee', '{"Shankari Devi","Thirukonamalai"}', 'Eastern Province', 'LK', 8.5826, 81.2453, 'contested', 'OSM way 495792678; Wikidata Q840346', 'The stotra names only "Lanka". Historically undetermined; Koneswaram is a recent identification and has no separate Devi shrine (Wikipedia: Shakta pithas).'),
('kamakshi-kanchipuram', 'Kamakshi Amman Temple', '{"Kamakoti Peetham"}', 'Tamil Nadu', 'IN', 12.8406, 79.7033, 'verified', 'OSM way 368576617; Wikidata Q2738610', null),
('shrinkhala-pandua', 'Shrinkhala Devi, Pandua', '{"Pradyumna"}', 'West Bengal', 'IN', 23.0800, 88.2800, 'contested', 'Wikidata Q2227534 (Pandua town)', 'Identification is disputed and no source maps the shrine; coordinate is Pandua town in Hooghly district.'),
('chamundeshwari', 'Chamundeshwari Temple', '{"Krouncha Peetham"}', 'Karnataka', 'IN', 12.2725, 76.6707, 'verified', 'OSM relation 5422792; Wikidata Q1061529', null),
('jogulamba-alampur', 'Jogulamba Temple, Alampur', '{"Yogamba"}', 'Telangana', 'IN', 15.8770, 78.1346, 'verified', 'OSM node 7088618471; Wikidata Q101314175 (15.877, 78.132)', null),
('mahalakshmi-kolhapur', 'Mahalakshmi Temple, Kolhapur', '{"Ambabai Temple"}', 'Maharashtra', 'IN', 16.6949, 74.2229, 'verified', 'OSM way 153401923', null),
('renuka-mahur', 'Renuka Mata Temple, Mahur', '{"Ekaveera Devi","Ekaveerika"}', 'Maharashtra', 'IN', 19.8329, 77.9233, 'verified', 'OSM node 4507863165', null),
('puruhutika-pithapuram', 'Puruhutika Devi, Pithapuram', '{"Kukkuteswara Swamy Temple"}', 'Andhra Pradesh', 'IN', 17.1067, 82.2454, 'verified', 'OSM way 1525661557; Wikidata Q24929198', null),
('biraja-jajpur', 'Biraja Temple, Jajpur', '{"Girija Devi","Viraja"}', 'Odisha', 'IN', 20.8337, 86.3382, 'verified', 'OSM way 672943946; Wikidata Q4915588', null),
('manikyamba-draksharamam', 'Bhimeswara Temple, Draksharamam', '{"Manikyamba Devi","Daksharamam"}', 'Andhra Pradesh', 'IN', 16.7920, 82.0633, 'verified', 'Wikipedia: Daksharamam (Wikidata Q85757626)', null),
('kamakhya', 'Kamakhya Temple', '{"Kamarupa Peetham"}', 'Assam', 'IN', 26.1664, 91.7055, 'verified', 'Wikipedia: Kamakhya Temple (Wikidata Q3629418)', null),
('alopi-devi-prayagraj', 'Alopi Devi Mandir, Prayagraj', '{"Alop Shankari","Madhaveshwari"}', 'Uttar Pradesh', 'IN', 25.4442, 81.8709, 'unverified', 'bhaktibharat.com/en/mandir/alopi-devi-mandir', 'Only a temple directory gives a point; it agrees with Wikipedia''s Alopibagh locality (25.45, 81.8667) to under 1 km.'),
('jwalamukhi', 'Jwalamukhi Temple', '{"Jwala Ji","Jwala Devi"}', 'Himachal Pradesh', 'IN', 31.8752, 76.3243, 'contested', 'Wikipedia: Jwalamukhi temple, Himachal Pradesh', 'The stotra''s "Vaishnavi at Jwala" is usually read as Jwalamukhi; some identify it with Vaishno Devi, Jammu and Kashmir.'),
('mangla-gauri-gaya', 'Mangla Gauri Temple, Gaya', '{"Sarvamangala"}', 'Bihar', 'IN', 24.7749, 85.0025, 'verified', 'OSM node 7045718085; Wikidata Q6749050', null),
('vishalakshi-varanasi', 'Vishalakshi Temple, Varanasi', '{}', 'Uttar Pradesh', 'IN', 25.3100, 83.0120, 'verified', 'OSM node 7107002877; Wikidata Q7935940', null),
('sharada-peeth', 'Sharada Peeth', '{"Sharada Devi"}', 'Kashmir', 'IN', 34.7922, 74.1900, 'verified', 'OSM way 459389602; Wikidata Q3765487', 'Ruins in the Neelum valley, in Pakistan-administered Kashmir across the Line of Control. Country follows the app''s India-POV boundaries.'),
-- Sapta Puri: cities, coordinates are the city points
('city-ayodhya', 'Ayodhya', '{}', 'Uttar Pradesh', 'IN', 26.7992, 82.2044, 'verified', 'Wikipedia: Ayodhya (Wikidata Q186040)', 'City; coordinate is the city point.'),
('city-mathura', 'Mathura', '{}', 'Uttar Pradesh', 'IN', 27.4925, 77.6736, 'verified', 'Wikipedia: Mathura (Wikidata Q200311)', 'City; coordinate is the city point.'),
('city-haridwar', 'Haridwar', '{"Maya"}', 'Uttarakhand', 'IN', 29.9450, 78.1630, 'verified', 'Wikipedia: Haridwar (Wikidata Q273030)', 'City; coordinate is the city point.'),
('city-varanasi', 'Varanasi', '{"Kashi"}', 'Uttar Pradesh', 'IN', 25.3189, 83.0128, 'verified', 'Wikipedia: Varanasi (Wikidata Q79980)', 'City; coordinate is the city point.'),
('city-kanchipuram', 'Kanchipuram', '{"Kanchi"}', 'Tamil Nadu', 'IN', 12.8320, 79.7037, 'verified', 'Wikipedia: Kanchipuram (Wikidata Q212332)', 'City; coordinate is the city point.'),
('city-ujjain', 'Ujjain', '{"Avantika"}', 'Madhya Pradesh', 'IN', 23.1700, 75.7900, 'verified', 'Wikipedia: Ujjain (Wikidata Q200119)', 'City; coordinate is the city point.'),
('city-dwarka', 'Dwarka', '{"Dvaravati"}', 'Gujarat', 'IN', 22.2464, 68.9667, 'verified', 'Wikipedia: Dwarka (Wikidata Q817247)', 'City; coordinate is the city point.');

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('12-jyotirlingas', '12 Jyotirlingas', 'The twelve shrines of Shiva as a pillar of light.', 'Dwadasha Jyotirlinga Stotram', 'sacred', 10),
('char-dham', 'Char Dham', 'The four abodes at the four corners of India.', 'Char Dham as defined by Adi Shankara (Wikipedia: Char Dham)', 'sacred', 20),
('chota-char-dham', 'Chota Char Dham, Uttarakhand', 'The Himalayan circuit of four shrines in Garhwal.', 'Chota Char Dham circuit (Wikipedia: Chota Char Dham)', 'sacred', 30),
('panch-kedar', 'Panch Kedar', 'Five Shiva temples of Garhwal, in pilgrimage order.', 'Panch Kedar, in traditional pilgrimage order (Wikipedia: Panch Kedar)', 'sacred', 40),
('panch-prayag', 'Panch Prayag', 'Five confluences of the Alaknanda, upstream to down.', 'Panch Prayag, in downstream order (Wikipedia: Panch Prayag)', 'sacred', 50),
('18-shakti-peethas', '18 Maha Shakti Peethas', 'The eighteen great seats of the Goddess.', 'Ashtadasha Shakti Peetha Stotram, attributed to Adi Shankaracharya; identifications per Wikipedia: Shakta pithas', 'sacred', 60),
('sapta-puri', 'Sapta Puri', 'The seven holy cities said to grant moksha.', 'Sapta Puri verse: Ayodhya, Mathura, Maya, Kashi, Kanchi, Avantika, Dvaravati (Wikipedia: Sapta Puri)', 'sacred', 70);

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from (values
  ('12-jyotirlingas', array['somnath', 'srisailam', 'mahakaleshwar', 'omkareshwar', 'kedarnath', 'bhimashankar', 'kashi-vishwanath', 'trimbakeshwar', 'vaidyanath', 'nageshwar', 'rameswaram', 'grishneshwar']),
  ('char-dham', array['badrinath', 'dwarkadhish', 'jagannath-puri', 'rameswaram']),
  ('chota-char-dham', array['yamunotri', 'gangotri', 'kedarnath', 'badrinath']),
  ('panch-kedar', array['kedarnath', 'tungnath', 'rudranath', 'madhyamaheshwar', 'kalpeshwar']),
  ('panch-prayag', array['vishnuprayag', 'nandprayag', 'karnaprayag', 'rudraprayag', 'devprayag']),
  ('18-shakti-peethas', array['shankari-trincomalee', 'kamakshi-kanchipuram', 'shrinkhala-pandua', 'chamundeshwari', 'jogulamba-alampur', 'srisailam',
    'mahalakshmi-kolhapur', 'renuka-mahur', 'mahakaleshwar', 'puruhutika-pithapuram', 'biraja-jajpur', 'manikyamba-draksharamam',
    'kamakhya', 'alopi-devi-prayagraj', 'jwalamukhi', 'mangla-gauri-gaya', 'vishalakshi-varanasi', 'sharada-peeth']),
  ('sapta-puri', array['city-ayodhya', 'city-mathura', 'city-haridwar', 'city-varanasi', 'city-kanchipuram', 'city-ujjain', 'city-dwarka'])
) v (collection, slugs)
cross join lateral unnest(v.slugs) with ordinality m (slug, ord)
join public.collections c on c.slug = v.collection
join public.places p on p.slug = m.slug;

-- Save a catalogue place as visited or wishlisted. Reuses the caller's destination already linked to the
-- place; never matches by distance (that is a suggestion the user confirms through link_destination_to_place).
create function public.add_catalog_place(p_place_id uuid, p_status text, p_visit_date date default null) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  dest uuid;
begin
  if p_status not in ('visited', 'wishlist') then
    raise exception 'status must be visited or wishlist';
  end if;
  select id into dest from public.destinations
  where user_id = auth.uid() and place_id = p_place_id and archived_at is null;
  if dest is null then
    insert into public.destinations (name, region, country_code, lat, lon, place_id)
    select p.name, p.region, p.country_code, p.lat, p.lon, p.id from public.places p where p.id = p_place_id
    returning id into dest;
    if dest is null then
      raise exception 'place not found';
    end if;
  end if;
  if p_status = 'visited' then
    insert into public.visits (destination_id, start_date, end_date, date_precision)
    values (dest, p_visit_date, p_visit_date, case when p_visit_date is null then 'unknown' else 'day' end::public.date_precision);
  else
    insert into public.wishlist_entries (destination_id) values (dest)
    on conflict (user_id, destination_id) do nothing;
  end if;
  return dest;
end $$;

-- Link one of the caller's own destinations to a catalogue place, after the user confirmed the match.
create function public.link_destination_to_place(p_destination_id uuid, p_place_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if exists (select 1 from public.destinations where user_id = auth.uid() and place_id = p_place_id and archived_at is null and id <> p_destination_id) then
    raise exception 'another of your places is already counted for this site';
  end if;
  update public.destinations set place_id = p_place_id
  where id = p_destination_id and user_id = auth.uid() and archived_at is null;
  if not found then
    raise exception 'destination not found';
  end if;
end $$;

revoke execute on function public.add_catalog_place, public.link_destination_to_place from anon, public;
grant execute on function public.add_catalog_place, public.link_destination_to_place to authenticated;
