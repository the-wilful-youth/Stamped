-- Hot Lists: Hindu pilgrimage circuits — Pancharama Kshetras, Panch Badri, Panch Kailash,
-- Pancha Sabhai, Kumbh Mela Cities, 9 Devi Shrines of North India, and surviving 64 Yogini Temples.
-- Overlapping sites reuse existing public.places rows via `on conflict (slug) do nothing`.

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
-- Pancharama Kshetras (reuses manikyamba-draksharamam)
('amararama-amaravati', 'Amararama (Amareswara Swamy Temple)', '{"Amareswara Swamy Temple","Amaralingeswara Temple","Amaravati"}', 'Andhra Pradesh', 'IN', 16.5810, 80.3589, 'verified', 'Wikipedia: Amareswara Swamy Temple, Amaravathi', 'One of the five Pancharama Kshetras of Shiva.'),
('somarama-bhimavaram', 'Somarama (Someswara Swamy Temple)', '{"Someswara Janardhana Swamy Temple","Gunupudi Someswara","Bhimavaram"}', 'Andhra Pradesh', 'IN', 16.5413, 81.5351, 'verified', 'Wikipedia: Somarama, Bhimavaram', 'One of the five Pancharama Kshetras of Shiva.'),
('ksheerarama-palakollu', 'Ksheerarama (Ksheera Ramalingeswara Swamy Temple)', '{"Ksheera Ramalingeswara Swamy Temple","Palakollu","Pancharama Ksheeraramam"}', 'Andhra Pradesh', 'IN', 16.5333, 81.7333, 'verified', 'Wikipedia: Ksheerarama', 'Wikipedia lists rounded town-minute coordinates.'),
('kumararama-samalkota', 'Kumararama (Chalukya Kumararama Bhimeswara Temple)', '{"Kumararama Bhimeswara Temple","Samalkota","Samarlakota"}', 'Andhra Pradesh', 'IN', 17.0423, 82.1713, 'verified', 'Wikipedia: Kumararama, Samalkota', 'Located in Kakinada district, Andhra Pradesh.'),

-- Panch Badri (reuses badrinath)
('adi-badri-uttarakhand', 'Adi Badri', '{"Adi Badri Temple Complex","Adibadri"}', 'Uttarakhand', 'IN', 30.1561, 79.2266, 'verified', 'Wikidata / Mapcarta: Adi Badri Temple Complex, Chamoli', 'Ancient temple complex near Karnaprayag, Chamoli district.'),
('vridha-badri', 'Vridha Badri (Vriddha Badri)', '{"Vriddha Badri","Animath Badri"}', 'Uttarakhand', 'IN', 30.5505, 79.5648, 'unverified', 'Secondary map listings for Animath, Chamoli', 'Located in Animath village near Joshimath. Sapta Badri tradition also adds Dhyan Badri and Ardha Badri.'),
('yogdhyan-badri', 'Yogdhyan Badri', '{"Yogadhyan Badri","Pandukeshwar Badri"}', 'Uttarakhand', 'IN', 30.6339, 79.5475, 'verified', 'Wikipedia: Pandukeshwar / Yogdhyan Badri', 'Winter seat of the Utsava murti of Badrinath in Pandukeshwar.'),
('bhavishya-badri', 'Bhavishya Badri', '{"Bhavishya Badri Temple","Subain Badri"}', 'Uttarakhand', 'IN', 30.4825, 79.6417, 'unverified', 'Secondary listings for Subain near Tapovan, Chamoli', 'Alternate Sapta Badri lists also include Dhyan Badri, Ardha Badri, and Narasingh Badri.'),

-- Panch Kailash
('mount-kailash', 'Mount Kailash', '{"Kailasa","Gang Rinpoche","Kangrinboqe"}', 'Tibet Autonomous Region', 'CN', 31.0667, 81.3125, 'verified', 'Wikipedia: Mount Kailash', 'Primary Kailash peak in Ngari Prefecture, Tibet Autonomous Region, China.'),
('adi-kailash', 'Adi Kailash', '{"Chota Kailash","Jonglingkong Peak","Shiva Kailash"}', 'Uttarakhand', 'IN', 30.3191, 80.6326, 'verified', 'Wikipedia: Adi Kailash (Wikidata Q20181567)', 'Located in Pithoragarh district, Uttarakhand.'),
('kinnaur-kailash', 'Kinnaur Kailash', '{"Kinner Kailash"}', 'Himachal Pradesh', 'IN', 31.4531, 78.4008, 'verified', 'Wikipedia / Wikidata: Kinnaur Kailash', 'Sacred peak/Shivling massif in Kinnaur district.'),
('manimahesh-kailash', 'Manimahesh Kailash', '{"Chamba Kailash","Manimahesh Kailash Peak"}', 'Himachal Pradesh', 'IN', 32.4017, 76.6692, 'verified', 'Wikipedia: Manimahesh Kailash Peak', 'Coordinates are for the peak; Manimahesh Lake base is nearby at 32.3950, 76.6372.'),
('shrikhand-mahadev', 'Shrikhand Mahadev', '{"Shrikhand Mahadev Kailash","Shrikhand Peak"}', 'Himachal Pradesh', 'IN', 31.6594, 77.6442, 'verified', 'Wikipedia / Wikidata: Shrikhand Mahadev', 'Located in Kullu district, Himachal Pradesh.'),

-- Pancha Sabhai (reuses nataraja-chidambaram)
('rajata-sabhai-madurai', 'Rajata Sabhai (Meenakshi Amman Temple, Madurai)', '{"Velli Ambalam","Silver Hall","Meenakshi Sundareswarar Temple"}', 'Tamil Nadu', 'IN', 9.9197, 78.1194, 'verified', 'Wikipedia: Meenakshi Temple, Madurai', 'Silver Hall (Velli Ambalam) within Meenakshi Sundareswarar Temple.'),
('ratna-sabhai-thiruvalangadu', 'Ratna Sabhai (Vadaranyeswarar Temple, Thiruvalangadu)', '{"Vadaranyeswarar Temple","Rathna Sabhai","Ruby Hall"}', 'Tamil Nadu', 'IN', 13.1303, 79.7746, 'verified', 'Wikipedia: Vadaranyeswarar Temple, Thiruvalangadu', 'Located in Tiruvallur district, Tamil Nadu.'),
('tamra-sabhai-tirunelveli', 'Tamra Sabhai (Nellaiappar Temple, Tirunelveli)', '{"Nellaiappar Temple","Thamira Sabhai","Copper Hall"}', 'Tamil Nadu', 'IN', 8.7284, 77.6887, 'verified', 'Wikipedia: Nellaiappar Temple', 'Copper Hall (Thamira Sabhai) in Tirunelveli.'),
('chitra-sabhai-courtallam', 'Chitra Sabhai (Kutralanathar Temple, Courtallam)', '{"Chithira Sabhai","Kutralanathar Temple","Thirukutralam","Picture Hall"}', 'Tamil Nadu', 'IN', 8.9292, 77.2692, 'verified', 'Wikipedia: Kutralanathar Temple, Courtallam', 'Located in Courtallam, Tenkasi district, Tamil Nadu.'),

-- Kumbh Mela Cities (reuses city-haridwar, city-ujjain)
('city-prayagraj', 'Prayagraj (Triveni Sangam)', '{"Allahabad","Prayag","Triveni Sangam"}', 'Uttar Pradesh', 'IN', 25.4311, 81.8850, 'verified', 'Wikipedia: Triveni Sangam', 'Coordinates pinpoint the Triveni Sangam confluence.'),
('city-nashik', 'Nashik', '{"Nasik","Nashik-Trimbakeshwar"}', 'Maharashtra', 'IN', 19.9975, 73.7898, 'verified', 'Wikipedia: Nashik', 'Simhastha Kumbh Mela city on the Godavari River.'),

-- 9 Devi Shrines of North India (reuses jwalamukhi)
('vaishno-devi', 'Vaishno Devi', '{"Mata Vaishno Devi Bhavan","Trikuta Shakti Peetha"}', 'Jammu and Kashmir', 'IN', 33.0299, 74.9482, 'verified', 'Wikipedia: Vaishno Devi Temple', 'Reasi district, Jammu and Kashmir.'),
('chintpurni', 'Chintpurni Devi', '{"Chhinnamastika Devi Temple","Maa Chintpurni"}', 'Himachal Pradesh', 'IN', 31.8086, 76.1029, 'verified', 'Wikipedia: Chintpurni (Wikidata Q5101362)', 'Una district, Himachal Pradesh.'),
('naina-devi', 'Naina Devi', '{"Shri Naina Devi Ji","Mata Naina Devi"}', 'Himachal Pradesh', 'IN', 31.3060, 76.5364, 'verified', 'Wikipedia: Naina Devi', 'Bilaspur district, Himachal Pradesh.'),
('chamunda-devi-kangra', 'Chamunda Devi (Kangra)', '{"Chamunda Nandikeshwar Dham","Shri Chamunda Devi"}', 'Himachal Pradesh', 'IN', 32.1483, 76.4192, 'verified', 'Wikipedia: Chamunda Devi Temple', 'Kangra district shrine.'),
('mansa-devi-haridwar', 'Mansa Devi (Haridwar)', '{"Bilwa Parvat Mansa Devi","Shri Mansa Devi Temple"}', 'Uttarakhand', 'IN', 29.9581, 78.1647, 'verified', 'Wikipedia: Mansa Devi Temple, Haridwar', 'Atop Bilwa Parvat, Haridwar.'),
('sheetla-devi-gurugram', 'Sheetla Devi (Gurugram)', '{"Sheetla Mata Mandir","Shitala Devi"}', 'Haryana', 'IN', 28.4783, 77.0305, 'verified', 'Wikipedia: Sheetla Mata Mandir, Gurgaon', 'Gurugram, Haryana.'),
('shakumbhari-devi-saharanpur', 'Shakumbhari Devi (Saharanpur)', '{"Siddhpeeth Shri Shakumbhari Devi","Shakambhari Devi"}', 'Uttar Pradesh', 'IN', 30.2566, 77.7425, 'verified', 'Wikipedia: Shakumbhari Devi', 'Shivalik foothills near Saharanpur, Uttar Pradesh.'),
('baglamukhi-bankhandi', 'Baglamukhi (Bankhandi)', '{"Maa Baglamukhi Temple","Bagalamukhi Bankhandi"}', 'Himachal Pradesh', 'IN', 31.9680, 76.2070, 'verified', 'Wikipedia: Bagalamukhi Temple, Bankhandi', 'Kangra district, Himachal Pradesh.'),

-- Surviving 64 Yogini Temples
('chausath-yogini-hirapur', 'Chausath Yogini Temple, Hirapur', '{"Mahamaya Temple","64 Yogini Temple Hirapur"}', 'Odisha', 'IN', 20.2265, 85.8756, 'verified', 'Wikipedia: Chausath Yogini Temple, Hirapur', '9th-century hypaethral circular temple near Bhubaneswar.'),
('chausath-yogini-ranipur-jharial', 'Chausath Yogini Temple, Ranipur-Jharial', '{"64 Yogini Temple Ranipur-Jharial","Soma Tirtha"}', 'Odisha', 'IN', 20.2829, 82.9641, 'verified', 'Wikipedia / ASI: Chausath Yogini Temple, Ranipur-Jharial', 'Balangir district, Odisha.'),
('chausath-yogini-bhedaghat', 'Chausath Yogini Temple, Bhedaghat', '{"64 Yogini Temple Jabalpur","Bhedaghat Yogini Temple"}', 'Madhya Pradesh', 'IN', 23.1314, 79.7978, 'verified', 'Wikidata Q17883316 / OpenStreetMap', '10th-century Kalachuri temple overlooking the Narmada at Bhedaghat.'),
('chausath-yogini-mitaoli', 'Chausath Yogini Temple, Mitaoli', '{"Ekattarso Mahadeva Temple","Morena Chausath Yogini"}', 'Madhya Pradesh', 'IN', 26.4368, 78.2352, 'verified', 'Wikipedia: Chausath Yogini Temple, Morena', 'Morena district, Madhya Pradesh.'),
('chausath-yogini-khajuraho', 'Chausath Yogini Temple, Khajuraho', '{"Khajuraho 64 Yogini Temple"}', 'Madhya Pradesh', 'IN', 24.8495, 79.9181, 'verified', 'Wikipedia / UNESCO: Chausath Yogini Temple, Khajuraho', 'Oldest surviving temple in the Khajuraho Group of Monuments.'),
('chausath-yogini-dudhai', 'Chausath Yogini Temple, Dudhai', '{"Akhara Chausath Yogini","Dudhai Yogini Temple"}', 'Uttar Pradesh', 'IN', 24.4365, 78.3923, 'verified', 'UNESCO Tentative List: Serial Nomination of Chausath Yogini Temples', 'Lalitpur district, Uttar Pradesh.')
on conflict (slug) do nothing;

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('pancharama-kshetras', 'Pancharama Kshetras', 'The five ancient Shiva temples of Andhra Pradesh.', 'Pancharama Kshetra tradition (Wikipedia)', 'sacred', 200),
('panch-badri', 'Panch Badri', 'Five Vishnu shrines of Garhwal, Uttarakhand (Vridha & Bhavishya Badri marked unverified).', 'Panch Badri / Sapta Badri tradition', 'sacred', 210),
('panch-kailash', 'Panch Kailash', 'The five sacred Himalayan Kailash peaks and pilgrimage shrines.', 'Panch Kailash tradition (Wikipedia / Wikidata)', 'sacred', 220),
('pancha-sabhai', 'Pancha Sabhai', 'The five cosmic dance halls of Shiva as Nataraja in Tamil Nadu.', 'Pancha Sabhai tradition (Wikipedia)', 'sacred', 230),
('kumbh-mela-cities', 'Kumbh Mela Cities', 'The four sacred river cities that host the Kumbh Mela.', 'Kumbh Mela tradition (Wikipedia)', 'sacred', 240),
('navadevi-north-india', '9 Devi Shrines (North India)', 'Nine celebrated Devi shrines across Jammu & Kashmir, Himachal Pradesh, Uttarakhand, Haryana, and UP.', 'North Indian Navadevi yatra circuit (Wikipedia)', 'sacred', 250),
('64-yogini-temples', 'Surviving 64 Yogini Temples', 'Six major surviving Chausath Yogini temples across Odisha, Madhya Pradesh, and Uttar Pradesh.', 'UNESCO Tentative List & Wikipedia', 'other', 260);

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from (values
  ('pancharama-kshetras', array['amararama-amaravati', 'manikyamba-draksharamam', 'somarama-bhimavaram', 'ksheerarama-palakollu', 'kumararama-samalkota']),
  ('panch-badri', array['badrinath', 'adi-badri-uttarakhand', 'vridha-badri', 'yogdhyan-badri', 'bhavishya-badri']),
  ('panch-kailash', array['mount-kailash', 'adi-kailash', 'kinnaur-kailash', 'manimahesh-kailash', 'shrikhand-mahadev']),
  ('pancha-sabhai', array['nataraja-chidambaram', 'rajata-sabhai-madurai', 'ratna-sabhai-thiruvalangadu', 'tamra-sabhai-tirunelveli', 'chitra-sabhai-courtallam']),
  ('kumbh-mela-cities', array['city-prayagraj', 'city-haridwar', 'city-ujjain', 'city-nashik']),
  ('navadevi-north-india', array['vaishno-devi', 'chintpurni', 'jwalamukhi', 'naina-devi', 'chamunda-devi-kangra', 'mansa-devi-haridwar', 'sheetla-devi-gurugram', 'shakumbhari-devi-saharanpur', 'baglamukhi-bankhandi']),
  ('64-yogini-temples', array['chausath-yogini-hirapur', 'chausath-yogini-ranipur-jharial', 'chausath-yogini-bhedaghat', 'chausath-yogini-mitaoli', 'chausath-yogini-khajuraho', 'chausath-yogini-dudhai'])
) v (collection, slugs)
cross join lateral unnest(v.slugs) with ordinality m (slug, ord)
join public.collections c on c.slug = v.collection
join public.places p on p.slug = m.slug;
