-- Hot Lists: Indian heritage & nature groups — Sun Temples, Stepwells (Baoris/Vavs),
-- Forts of Rajasthan, High Mountain Passes, and Flagship National Parks of India.
-- Dakshinarka Sun Temple (Gaya) is omitted pending a verified primary coordinate.

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
-- Sun Temples (reuses sun-temple-konark)
('modhera-sun-temple', 'Modhera Sun Temple', '{"Surya Mandir, Modhera"}', 'Gujarat', 'IN', 23.5838, 72.1327, 'verified', 'Wikipedia: Sun Temple, Modhera', 'Chaulukya-era temple built c. 1026–27 CE in Mehsana district.'),
('martand-sun-temple', 'Martand Sun Temple', '{"Pandou Laidan"}', 'Jammu and Kashmir', 'IN', 33.7456, 75.2203, 'verified', 'Wikipedia: Martand Sun Temple', '8th-century Karkota dynasty temple ruin near Anantnag.'),
('katarmal-sun-temple', 'Katarmal Sun Temple', '{"Badaditya Temple"}', 'Uttarakhand', 'IN', 29.6325, 79.6147, 'verified', 'Wikipedia: Katarmal Sun Temple', '9th-century Katyuri-era temple near Almora, Kumaon.'),
('arasavalli-sun-temple', 'Arasavalli Sun Temple', '{"Sri Suryanarayana Swamy Temple"}', 'Andhra Pradesh', 'IN', 18.2879, 83.9136, 'verified', 'Wikipedia: Arasavalli Sun Temple', '7th-century Kalinga temple in Srikakulam district.'),
('deo-sun-temple', 'Deo Sun Temple', '{"Deo Surya Mandir"}', 'Bihar', 'IN', 24.6588, 84.4370, 'verified', 'Wikipedia: Deo Surya Mandir', 'Major Chhath Puja pilgrimage site in Aurangabad district.'),

-- Stepwells (reuses rani-ki-vav-patan)
('chand-baori', 'Chand Baori', '{"Chand Baoli"}', 'Rajasthan', 'IN', 27.0072, 76.6064, 'verified', 'Wikipedia: Chand Baori', 'Abhaneri, Dausa district; one of the deepest stepwells in India.'),
('adalaj-stepwell', 'Adalaj Stepwell', '{"Rudabai Stepwell","Adalaj ni Vav"}', 'Gujarat', 'IN', 23.1669, 72.5803, 'verified', 'Wikipedia: Adalaj Stepwell', 'Five-story Solanki-style stepwell near Gandhinagar.'),
('agrasen-ki-baoli', 'Agrasen ki Baoli', '{"Ugrasen ki Baoli"}', 'Delhi', 'IN', 28.6261, 77.2250, 'verified', 'Wikipedia: Agrasen ki Baoli', 'Protected monument near Connaught Place, New Delhi.'),
('panna-meena-ka-kund', 'Panna Meena ka Kund', '{"Panna Mian Ki Baoli"}', 'Rajasthan', 'IN', 26.9912, 75.8512, 'verified', 'Wikidata: Panna Meena ka Kund', '16th-century stepwell in Amer, Jaipur.'),
('raniji-ki-baori', 'Raniji ki Baori', '{"Queen''s Stepwell, Bundi"}', 'Rajasthan', 'IN', 25.4402, 75.6394, 'verified', 'Wikidata / Wikipedia: Raniji ki Baori', 'Built in 1699 by Rani Nathavati in Bundi.'),
('dada-harir-stepwell', 'Dada Harir Stepwell', '{"Bai Harir Stepwell"}', 'Gujarat', 'IN', 23.0403, 72.6054, 'verified', 'Wikipedia: Dada Harir Stepwell', 'Built in 1499 in Asarwa, Ahmedabad.'),
('shahi-baoli-lucknow', 'Shahi Baoli', '{"Asafi Baoli"}', 'Uttar Pradesh', 'IN', 26.8692, 80.9128, 'verified', 'Wikidata Q3630998 / Wikipedia: Bara Imambara', 'Coordinate for Bara Imambara complex, which houses Shahi Baoli.'),

-- Forts of Rajasthan
('amber-fort', 'Amber Fort', '{"Amer Fort"}', 'Rajasthan', 'IN', 26.9859, 75.8507, 'verified', 'Wikipedia: Amber Fort', 'Component of UNESCO Hill Forts of Rajasthan.'),
('mehrangarh-fort', 'Mehrangarh Fort', '{"Mehrangarh"}', 'Rajasthan', 'IN', 26.2981, 73.0189, 'verified', 'Wikipedia: Mehrangarh', 'Hilltop citadel in Jodhpur.'),
('chittorgarh-fort', 'Chittorgarh Fort', '{"Chittor Fort"}', 'Rajasthan', 'IN', 24.8863, 74.6470, 'verified', 'Wikipedia: Chittor Fort', 'Component of UNESCO Hill Forts of Rajasthan.'),
('kumbhalgarh-fort', 'Kumbhalgarh Fort', '{"Kumbhalgarh"}', 'Rajasthan', 'IN', 25.1492, 73.5811, 'verified', 'Wikipedia: Kumbhalgarh', 'Component of UNESCO Hill Forts of Rajasthan; Rajsamand district.'),
('jaisalmer-fort', 'Jaisalmer Fort', '{"Sonar Quila","Golden Fort"}', 'Rajasthan', 'IN', 26.9127, 70.9126, 'verified', 'Wikipedia: Jaisalmer Fort', 'Component of UNESCO Hill Forts of Rajasthan; living fort.'),
('ranthambore-fort', 'Ranthambore Fort', '{"Ranthambhor Fort"}', 'Rajasthan', 'IN', 26.0203, 76.4550, 'verified', 'Wikipedia: Ranthambore Fort', 'Component of UNESCO Hill Forts of Rajasthan; inside Ranthambore National Park.'),
('gagron-fort', 'Gagron Fort', '{"Gagron"}', 'Rajasthan', 'IN', 24.6281, 76.1831, 'verified', 'Wikipedia: Gagron Fort', 'Component of UNESCO Hill Forts of Rajasthan; hill and water fort in Jhalawar district.'),
('nahargarh-fort', 'Nahargarh Fort', '{"Sudarshangarh Fort"}', 'Rajasthan', 'IN', 26.9372, 75.8156, 'verified', 'Wikipedia: Nahargarh Fort', 'Aravalli ridge overlooking Jaipur.'),
('jaigarh-fort', 'Jaigarh Fort', '{}', 'Rajasthan', 'IN', 26.9847, 75.8454, 'verified', 'OpenStreetMap / Mapcarta: Jaigarh Fort', 'Distinct ridge coordinate overlooking Amber.'),

-- High Mountain Passes of India
('umling-la', 'Umling La', '{"Umlingla Pass"}', 'Ladakh', 'IN', 32.6931, 79.2714, 'verified', 'Wikipedia: Umling La', 'High-altitude motorable pass in eastern Ladakh (c. 5,798 m).'),
('khardung-la', 'Khardung La', '{"Khardzong La"}', 'Ladakh', 'IN', 34.2783, 77.6042, 'verified', 'Wikipedia: Khardung La', 'Gateway between Leh and Nubra/Shyok valleys.'),
('chang-la', 'Chang La', '{"Changla Pass"}', 'Ladakh', 'IN', 34.0469, 77.9306, 'verified', 'Wikipedia: Chang La', 'Pass on route between Leh and Pangong Tso.'),
('tanglang-la', 'Tanglang La', '{"Taglang La"}', 'Ladakh', 'IN', 33.5078, 77.7700, 'verified', 'Wikipedia: Taglang La', 'High pass on Leh–Manali Highway (NH 3).'),
('rohtang-pass', 'Rohtang Pass', '{"Rohtang La"}', 'Himachal Pradesh', 'IN', 32.3714, 77.2464, 'verified', 'Wikipedia: Rohtang Pass', 'Connects Kullu Valley with Lahaul and Spiti valleys.'),
('zoji-la', 'Zoji La', '{"Zojila Pass"}', 'Ladakh', 'IN', 34.2789, 75.4719, 'verified', 'Wikipedia: Zoji La', 'Connects Srinagar/Kashmir Valley with Dras/Ladakh.'),
('nathu-la', 'Nathu La', '{"Nathula Pass"}', 'Sikkim', 'IN', 27.3869, 88.8308, 'verified', 'Wikipedia: Nathu La', 'Border pass in East Sikkim on the Dongkya Range.'),
('sela-pass', 'Sela Pass', '{"Se La"}', 'Arunachal Pradesh', 'IN', 27.5047, 92.1047, 'verified', 'Wikipedia: Sela Pass', 'Connects Tawang district with West Kameng.'),
('kunzum-pass', 'Kunzum Pass', '{"Kunzum La"}', 'Himachal Pradesh', 'IN', 32.4158, 77.6486, 'verified', 'Wikipedia: Kunzum Pass', 'Connects Lahaul Valley and Spiti Valley.'),
('baralacha-la', 'Baralacha La', '{"Bara-lacha la"}', 'Himachal Pradesh', 'IN', 32.7586, 77.4203, 'verified', 'Wikipedia: Bara-lacha la', 'Zanskar range pass on Leh–Manali Highway.'),

-- Flagship National Parks (reuses UNESCO park rows)
('gir-national-park', 'Gir National Park', '{"Sasan Gir","Gir Forest National Park"}', 'Gujarat', 'IN', 21.1356, 70.7967, 'verified', 'Wikipedia: Gir National Park', 'Only natural habitat of the Asiatic lion.'),
('hemis-national-park', 'Hemis National Park', '{}', 'Ladakh', 'IN', 33.9833, 77.4333, 'verified', 'Wikipedia: Hemis National Park', 'High-altitude park famous for snow leopards; largest national park in India.'),
('dachigam-national-park', 'Dachigam National Park', '{}', 'Jammu and Kashmir', 'IN', 34.1372, 75.0378, 'verified', 'Wikipedia: Dachigam National Park', 'Habitat of the critically endangered Kashmir stag (Hangul).'),
('silent-valley-national-park', 'Silent Valley National Park', '{}', 'Kerala', 'IN', 11.1333, 76.4667, 'verified', 'Wikipedia: Silent Valley National Park', 'Nilgiri Hills evergreen rainforest in Palakkad district.'),
('keibul-lamjao-national-park', 'Keibul Lamjao National Park', '{}', 'Manipur', 'IN', 24.5000, 93.7667, 'verified', 'Wikipedia: Keibul Lamjao National Park', 'Floating national park on Loktak Lake; home to the Sangai deer.')
on conflict (slug) do nothing;

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('sun-temples-india', 'Sun Temples of India', 'Six major historic Surya temples across India (Dakshinarka omitted pending verified coordinate).', 'Wikipedia / UNESCO', 'sacred', 310),
('stepwells-india', 'Famous Stepwells of India', 'Eight celebrated baoris and vavs across Rajasthan, Gujarat, Delhi, and Uttar Pradesh.', 'Wikipedia / Wikidata / UNESCO', 'other', 320),
('forts-of-rajasthan', 'Forts of Rajasthan', 'Nine iconic hill, desert, and water forts of Rajasthan.', 'Wikipedia / UNESCO / OSM', 'other', 330),
('high-passes-india', 'High Mountain Passes of India', 'Ten iconic Himalayan motorable passes across Ladakh, Himachal, Sikkim, and Arunachal.', 'Wikipedia', 'other', 340),
('flagship-national-parks-india', 'Flagship National Parks of India', 'Twelve iconic national parks and sanctuaries spanning India''s major ecosystems.', 'Wikipedia / UNESCO', 'other', 350);

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from (values
  ('sun-temples-india', array['sun-temple-konark', 'modhera-sun-temple', 'martand-sun-temple', 'katarmal-sun-temple', 'arasavalli-sun-temple', 'deo-sun-temple']),
  ('stepwells-india', array['rani-ki-vav-patan', 'chand-baori', 'adalaj-stepwell', 'agrasen-ki-baoli', 'panna-meena-ka-kund', 'raniji-ki-baori', 'dada-harir-stepwell', 'shahi-baoli-lucknow']),
  ('forts-of-rajasthan', array['amber-fort', 'mehrangarh-fort', 'chittorgarh-fort', 'kumbhalgarh-fort', 'jaisalmer-fort', 'ranthambore-fort', 'gagron-fort', 'nahargarh-fort', 'jaigarh-fort']),
  ('high-passes-india', array['umling-la', 'khardung-la', 'chang-la', 'tanglang-la', 'rohtang-pass', 'zoji-la', 'nathu-la', 'sela-pass', 'kunzum-pass', 'baralacha-la']),
  ('flagship-national-parks-india', array['kaziranga-national-park', 'gir-national-park', 'hemis-national-park', 'nanda-devi-valley-of-flowers', 'great-himalayan-national-park', 'dachigam-national-park', 'silent-valley-national-park', 'keibul-lamjao-national-park', 'keoladeo-national-park', 'khangchendzonga-national-park', 'sundarbans-national-park', 'manas-wildlife-sanctuary'])
) v (collection, slugs)
cross join lateral unnest(v.slugs) with ordinality m (slug, ord)
join public.collections c on c.slug = v.collection
join public.places p on p.slug = m.slug;
