-- Hot List: 108 Shakti Peethas (Devi Bhagavata Purana 7.30.55-83) — the 29 identified earthly sites.
-- The remaining ~79 entries in the Puranic litany are broad rivers/mountains, disputed or unidentified
-- place names, or explicitly mythical/cosmic seats (e.g., Patala, Devaloka, Suryabimba, Brahmakala),
-- so no coordinates are fabricated for them.
-- 11 sites reuse existing public.places rows from 20261227000006_hot_lists.sql; 18 are added below.

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
('lalita-devi-naimisharanya', 'Lalita Devi Temple, Naimisharanya', '{"Lingadharini"}', 'Uttar Pradesh', 'IN', 27.3486, 80.4864, 'unverified', 'Wikipedia: Naimisharanya (Shri Naimishnath coordinate); Devi Bhagavata Purana 7.30.55', 'Devi Bhagavata Purana 7.30.55: Naimisharanya — Goddess Lingadharini (modern Shakti Peetha is Lalita Devi Temple; coordinate is Naimisharanya tirtha center).'),
('lingaraja-ekamra-bhubaneswar', 'Lingaraja Temple (Ekamra Kshetra), Bhubaneswar', '{"Kirtimati","Ekamrapitha"}', 'Odisha', 'IN', 20.2383, 85.8336, 'verified', 'Wikipedia: Lingaraja Temple; Devi Bhagavata Purana 7.30.59', 'Devi Bhagavata Purana 7.30.59: Ekamrapitha — Goddess Kirtimati. Ekamra Kshetra is old Bhubaneswar, centered on Lingaraja Temple.'),
('brahma-temple-pushkar', 'Pushkar (Brahma & Savitri Temple Complex)', '{"Puruhuta","Pushkara"}', 'Rajasthan', 'IN', 26.4872, 74.5542, 'contested', 'Wikipedia: Brahma Temple, Pushkar; Devi Bhagavata Purana 7.30.59', 'Devi Bhagavata Purana 7.30.59: Pushkara — Goddess Puruhuta. Pushkar is identified, though Puruhuta has no standalone major shrine distinct from Savitri/Gayatri/Brahma temples.'),
('bhadrakali-gokarna', 'Bhadrakali Temple, Gokarna', '{"Bhadrakarnika"}', 'Karnataka', 'IN', 14.5500, 74.3167, 'unverified', 'Wikipedia: Gokarna, Karnataka; Devi Bhagavata Purana 7.30.60', 'Devi Bhagavata Purana 7.30.60: Gokarna — Goddess Bhadrakarnika (coordinate is Gokarna town point).'),
('sthaneshwar-kurukshetra', 'Sthaneshwar Mahadev / Bhadrakali Temple, Kurukshetra', '{"Sthaneshvara","Bhavani"}', 'Haryana', 'IN', 29.9667, 76.8167, 'contested', 'Wikipedia: Sthaneshwar Mahadev Temple; Devi Bhagavata Purana 7.30.61', 'Devi Bhagavata Purana 7.30.61: Sthaneshvara — Goddess Bhavani. Sthaneshvara is Thanesar/Kurukshetra; modern tradition also centers on nearby Devikoop Bhadrakali Temple.'),
('kalinjar-fort', 'Kalinjar Fort (Kalika / Neelkanth Shrine)', '{"Kalanjara"}', 'Uttar Pradesh', 'IN', 24.9997, 80.4852, 'unverified', 'Wikipedia: Kalinjar Fort; Devi Bhagavata Purana 7.30.62', 'Devi Bhagavata Purana 7.30.62: Kalanjara — Goddess Kali (hilltop fort complex point).'),
('muktinath-shalagrama', 'Muktinath Temple (Shalagrama Kshetra)', '{"Shalagrama","Mahadevi"}', 'Mustang', 'NP', 28.8171, 83.8717, 'contested', 'Wikipedia: Muktinath; Devi Bhagavata Purana 7.30.63', 'Devi Bhagavata Purana 7.30.63: Shalagrama — Goddess Mahadevi. Refers to the Kali Gandaki / Muktinath region (main temple is Vaishnava/Buddhist, alongside Jwala Mai shrine).'),
('maya-devi-haridwar', 'Maya Devi Temple, Haridwar', '{"Mayapuri","Kumari"}', 'Uttarakhand', 'IN', 29.9500, 78.1619, 'verified', 'Wikipedia: Maya Devi Temple, Haridwar (Wikidata Q6796681); Devi Bhagavata Purana 7.30.64', 'Devi Bhagavata Purana 7.30.64: Mayapuri — Goddess Kumari (overlaps with 7.30.68 Gangadvara — Ratipriya).'),
('vimala-temple-puri', 'Vimala Temple, Puri', '{"Purushottama","Bimala"}', 'Odisha', 'IN', 19.8047, 85.8183, 'verified', 'Wikipedia: Vimala Temple; Devi Bhagavata Purana 7.30.64', 'Devi Bhagavata Purana 7.30.64: Purushottama — Goddess Vimala (shrine inside the Jagannath Temple complex, Puri).'),
('ekvira-karla', 'Ekvira Aai Temple, Karla', '{"Ekavira","Sahyadri"}', 'Maharashtra', 'IN', 18.7833, 73.4706, 'contested', 'Wikipedia: Karla Caves; Devi Bhagavata Purana 7.30.67', 'Devi Bhagavata Purana 7.30.67: Sahyadri — Goddess Ekavira. Contested between Ekvira Aai Temple at Karla Caves and Renuka/Ekaveerika Temple at Mahur.'),
('rukmini-devi-dwarka', 'Rukmini Devi Temple, Dwarka', '{"Dvaravati"}', 'Gujarat', 'IN', 22.2575, 68.9644, 'verified', 'Wikipedia: Rukmini Devi Temple (Wikidata Q24931006); Devi Bhagavata Purana 7.30.69', 'Devi Bhagavata Purana 7.30.69: Dvaravati — Goddess Rukmini (~2 km north of Dwarkadhish Temple).'),
('radha-vallabh-vrindavan', 'Shri Radha Vallabh Temple, Vrindavan', '{"Vrindavana","Radha"}', 'Uttar Pradesh', 'IN', 27.5812, 77.6920, 'contested', 'Wikipedia: Radha Vallabh Temple, Vrindavan; Devi Bhagavata Purana 7.30.69', 'Devi Bhagavata Purana 7.30.69: Vrindavana — Goddess Radha. Multiple major Vrindavan temples represent Radha worship.'),
('krishna-janmasthan-mathura', 'Krishna Janmasthan Temple Complex, Mathura', '{"Devaki"}', 'Uttar Pradesh', 'IN', 27.5047, 77.6698, 'verified', 'Wikipedia: Krishna Janmasthan Temple Complex; Devi Bhagavata Purana 7.30.70', 'Devi Bhagavata Purana 7.30.70: Mathura — Goddess Devaki.'),
('vindhyavasini-vindhyachal', 'Vindhyavasini Temple, Vindhyachal', '{"Vindhyachala","Vindhyadhivasini"}', 'Uttar Pradesh', 'IN', 25.1614, 82.5008, 'verified', 'Wikipedia: Vindhyachal; Devi Bhagavata Purana 7.30.70', 'Devi Bhagavata Purana 7.30.70: Vindhyachala — Goddess Vindhyadhivasini (Vindhyavasini).'),
('amarkantak-narmada-udgam', 'Narmada Udgam Temple, Amarkantak', '{"Amarakantaka","Chandika"}', 'Madhya Pradesh', 'IN', 22.6733, 81.7595, 'contested', 'Wikipedia: Amarkantak; Devi Bhagavata Purana 7.30.73', 'Devi Bhagavata Purana 7.30.73: Amarakantaka — Goddess Chandika (associated with Narmada Udgam / Kalmadhav Shakti Peetha shrines on the plateau).'),
('devi-talab-jalandhar', 'Devi Talab Mandir, Jalandhar', '{"Jalandhara","Vishvamukhi","Tripurmalini"}', 'Punjab', 'IN', 31.3436, 75.5831, 'verified', 'Wikipedia: Devi Talab Mandir (Wikidata Q63161831); Devi Bhagavata Purana 7.30.76', 'Devi Bhagavata Purana 7.30.76: Jalandhara — Goddess Vishvamukhi (modern Tripurmalini / Devi Talab Mandir).'),
('shankhodhara-bet-dwarka', 'Bet Dwarka (Shankhodhara)', '{"Shankhodhara","Dhara"}', 'Gujarat', 'IN', 22.4494, 69.1172, 'unverified', 'Wikipedia: Bet Dwarka; Devi Bhagavata Purana 7.30.78', 'Devi Bhagavata Purana 7.30.78: Shankhodhara — Goddess Dhara (coordinate is Bet Dwarka island point).'),
('pindaraka-pindara', 'Pindara Group of Temples (Pindaraka)', '{"Pindaraka","Dhriti"}', 'Gujarat', 'IN', 22.2644, 69.2528, 'verified', 'Wikipedia: Pindara, Gujarat; Devi Bhagavata Purana 7.30.78', 'Devi Bhagavata Purana 7.30.78: Pindaraka — Goddess Dhriti (historic coastal pilgrimage site near Dwarka).')
on conflict (slug) do nothing;

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('108-shakti-peethas', '108 Shakti Peethas (Identified Sites)', 'The 29 confirmed earthly sites from the Devi Bhagavata Purana 7.30 litany of 108 pithas. Broad rivers/mountains, disputed, unidentified, and cosmic entries (~79) are omitted rather than guessed.', 'Devi Bhagavata Purana 7.30.55–83 (Srimad Devi Bhagavatam); cross-checked with D.C. Sircar, The Śākta Pīṭhas (1948)', 'sacred', 130);

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from unnest(array[
  'vishalakshi-varanasi', 'lalita-devi-naimisharanya', 'alopi-devi-prayagraj',
  'lingaraja-ekamra-bhubaneswar', 'brahma-temple-pushkar', 'kedarnath',
  'bhadrakali-gokarna', 'sthaneshwar-kurukshetra', 'srisailam',
  'kalinjar-fort', 'muktinath-shalagrama', 'maya-devi-haridwar',
  'mangla-gauri-gaya', 'vimala-temple-puri', 'ekvira-karla',
  'rukmini-devi-dwarka', 'radha-vallabh-vrindavan', 'krishna-janmasthan-mathura',
  'vindhyavasini-vindhyachal', 'mahalakshmi-kolhapur', 'vaidyanath',
  'mahakaleshwar', 'amarkantak-narmada-udgam', 'somnath',
  'devi-talab-jalandhar', 'kashi-vishwanath', 'shankhodhara-bet-dwarka',
  'pindaraka-pindara', 'badrinath'
]) with ordinality as m(slug, ord)
join public.places p on p.slug = m.slug
cross join public.collections c
where c.slug = '108-shakti-peethas';
