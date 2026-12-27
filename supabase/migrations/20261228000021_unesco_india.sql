-- Hot List: UNESCO World Heritage Sites in India (all 45 official sites as of July 2026:
-- 37 Cultural, 7 Natural, 1 Mixed). Coordinates from whc.unesco.org.
-- Note: serial properties use the primary component coordinate, noted in `notes`.

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
('agra-fort', 'Agra Fort', '{}', 'Uttar Pradesh', 'IN', 27.1798, 78.0215, 'verified', 'UNESCO World Heritage Centre ref #251', 'Cultural (1983)'),
('ajanta-caves', 'Ajanta Caves', '{}', 'Maharashtra', 'IN', 20.5531, 75.7003, 'verified', 'UNESCO World Heritage Centre ref #242', 'Cultural (1983)'),
('ellora-caves', 'Ellora Caves', '{}', 'Maharashtra', 'IN', 20.0264, 75.1792, 'verified', 'UNESCO World Heritage Centre ref #243', 'Cultural (1983)'),
('taj-mahal', 'Taj Mahal', '{}', 'Uttar Pradesh', 'IN', 27.1742, 78.0422, 'verified', 'UNESCO World Heritage Centre ref #252', 'Cultural (1983)'),
('mahabalipuram-monuments', 'Group of Monuments at Mahabalipuram', '{}', 'Tamil Nadu', 'IN', 12.6175, 80.1989, 'verified', 'UNESCO World Heritage Centre ref #249', 'Cultural (1984); primary coordinate for main complex'),
('sun-temple-konark', 'Sun Temple, Konârak', '{"Konark Sun Temple"}', 'Odisha', 'IN', 19.8875, 86.0947, 'verified', 'UNESCO World Heritage Centre ref #246', 'Cultural (1984)'),
('kaziranga-national-park', 'Kaziranga National Park', '{}', 'Assam', 'IN', 26.6667, 93.4167, 'verified', 'UNESCO World Heritage Centre ref #337', 'Natural (1985)'),
('keoladeo-national-park', 'Keoladeo National Park', '{}', 'Rajasthan', 'IN', 27.1589, 77.5086, 'verified', 'UNESCO World Heritage Centre ref #340', 'Natural (1985)'),
('manas-wildlife-sanctuary', 'Manas Wildlife Sanctuary', '{}', 'Assam', 'IN', 26.7250, 91.0306, 'verified', 'UNESCO World Heritage Centre ref #338', 'Natural (1985)'),
('churches-and-convents-of-goa', 'Churches and Convents of Goa', '{}', 'Goa', 'IN', 15.5022, 73.9117, 'verified', 'UNESCO World Heritage Centre ref #234', 'Cultural (1986)'),
('fatehpur-sikri', 'Fatehpur Sikri', '{}', 'Uttar Pradesh', 'IN', 27.0975, 77.6665, 'verified', 'UNESCO World Heritage Centre ref #255', 'Cultural (1986)'),
('hampi-monuments', 'Group of Monuments at Hampi', '{"Hampi"}', 'Karnataka', 'IN', 15.3144, 76.4717, 'verified', 'UNESCO World Heritage Centre ref #241', 'Cultural (1986)'),
('khajuraho-monuments', 'Khajuraho Group of Monuments', '{"Khajuraho"}', 'Madhya Pradesh', 'IN', 24.8525, 79.9208, 'verified', 'UNESCO World Heritage Centre ref #240', 'Cultural (1986); coordinate for Western Group'),
('elephanta-caves', 'Elephanta Caves', '{}', 'Maharashtra', 'IN', 18.9667, 72.9358, 'verified', 'UNESCO World Heritage Centre ref #244', 'Cultural (1987)'),
('great-living-chola-temples', 'Great Living Chola Temples', '{}', 'Tamil Nadu', 'IN', 10.7831, 79.1325, 'verified', 'UNESCO World Heritage Centre ref #250bis', 'Cultural (1987, extended 2004); coordinate for Thanjavur Brihadisvara Temple'),
('pattadakal-monuments', 'Group of Monuments at Pattadakal', '{"Pattadakal"}', 'Karnataka', 'IN', 15.9514, 75.8147, 'verified', 'UNESCO World Heritage Centre ref #239rev', 'Cultural (1987)'),
('sundarbans-national-park', 'Sundarbans National Park', '{}', 'West Bengal', 'IN', 21.9450, 88.8958, 'verified', 'UNESCO World Heritage Centre ref #452', 'Natural (1987)'),
('nanda-devi-valley-of-flowers', 'Nanda Devi and Valley of Flowers National Parks', '{}', 'Uttarakhand', 'IN', 30.7167, 79.6667, 'verified', 'UNESCO World Heritage Centre ref #335bis', 'Natural (1988, extended 2005)'),
('buddhist-monuments-sanchi', 'Buddhist Monuments at Sanchi', '{"Sanchi Stupa"}', 'Madhya Pradesh', 'IN', 23.4794, 77.7397, 'verified', 'UNESCO World Heritage Centre ref #524', 'Cultural (1989)'),
('humayuns-tomb-delhi', 'Humayun''s Tomb, Delhi', '{"Humayun''s Tomb"}', 'Delhi', 'IN', 28.5931, 77.2506, 'verified', 'UNESCO World Heritage Centre ref #232bis', 'Cultural (1993)'),
('qutb-minar-delhi', 'Qutb Minar and its Monuments, Delhi', '{"Qutb Minar"}', 'Delhi', 'IN', 28.5244, 77.1853, 'verified', 'UNESCO World Heritage Centre ref #233', 'Cultural (1993)'),
('mountain-railways-of-india', 'Mountain Railways of India', '{}', null, 'IN', 26.6800, 88.4600, 'verified', 'UNESCO World Heritage Centre ref #944', 'Cultural (1999, extended 2005, 2008); serial across WB, TN, HR/HP; coordinate for Darjeeling Himalayan Railway'),
('mahabodhi-temple-bodh-gaya', 'Mahabodhi Temple Complex at Bodh Gaya', '{"Bodh Gaya"}', 'Bihar', 'IN', 24.6961, 84.9914, 'verified', 'UNESCO World Heritage Centre ref #1056', 'Cultural (2002)'),
('rock-shelters-of-bhimbetka', 'Rock Shelters of Bhimbetka', '{"Bhimbetka"}', 'Madhya Pradesh', 'IN', 22.9383, 77.6131, 'verified', 'UNESCO World Heritage Centre ref #925', 'Cultural (2003)'),
('champaner-pavagadh-archaeological-park', 'Champaner-Pavagadh Archaeological Park', '{}', 'Gujarat', 'IN', 22.4833, 73.5333, 'verified', 'UNESCO World Heritage Centre ref #1101', 'Cultural (2004)'),
('chhatrapati-shivaji-terminus', 'Chhatrapati Shivaji Terminus (formerly Victoria Terminus)', '{"CSMT"}', 'Maharashtra', 'IN', 18.9397, 72.8356, 'verified', 'UNESCO World Heritage Centre ref #945', 'Cultural (2004)'),
('red-fort-complex', 'Red Fort Complex', '{"Red Fort","Lal Qila"}', 'Delhi', 'IN', 28.6558, 77.2403, 'verified', 'UNESCO World Heritage Centre ref #231rev', 'Cultural (2007)'),
('jantar-mantar-jaipur', 'The Jantar Mantar, Jaipur', '{"Jantar Mantar"}', 'Rajasthan', 'IN', 26.9247, 75.8244, 'verified', 'UNESCO World Heritage Centre ref #1338', 'Cultural (2010)'),
('western-ghats', 'Western Ghats', '{}', null, 'IN', 8.5297, 77.2497, 'verified', 'UNESCO World Heritage Centre ref #1342', 'Natural (2012); serial of 39 components across MH, GA, KA, KL, TN; primary UNESCO coordinate'),
('hill-forts-of-rajasthan', 'Hill Forts of Rajasthan', '{}', 'Rajasthan', 'IN', 24.8833, 74.6461, 'verified', 'UNESCO World Heritage Centre ref #247rev', 'Cultural (2013); serial of 6 forts; coordinate for Chittorgarh Fort'),
('great-himalayan-national-park', 'Great Himalayan National Park Conservation Area', '{}', 'Himachal Pradesh', 'IN', 31.8333, 77.5833, 'verified', 'UNESCO World Heritage Centre ref #1406rev', 'Natural (2014)'),
('rani-ki-vav-patan', 'Rani-ki-Vav (the Queen''s Stepwell) at Patan, Gujarat', '{"Rani ki Vav"}', 'Gujarat', 'IN', 23.8583, 72.1003, 'verified', 'UNESCO World Heritage Centre ref #922', 'Cultural (2014)'),
('nalanda-mahavihara', 'Archaeological Site of Nalanda Mahavihara at Nalanda, Bihar', '{"Nalanda"}', 'Bihar', 'IN', 25.1367, 85.4439, 'verified', 'UNESCO World Heritage Centre ref #1502', 'Cultural (2016)'),
('khangchendzonga-national-park', 'Khangchendzonga National Park', '{}', 'Sikkim', 'IN', 27.7647, 88.3772, 'verified', 'UNESCO World Heritage Centre ref #1513', 'Mixed (2016)'),
('le-corbusier-chandigarh-capitol', 'The Architectural Work of Le Corbusier, an Outstanding Contribution to the Modern Movement', '{"Chandigarh Capitol Complex"}', 'Chandigarh', 'IN', 30.7575, 76.8056, 'verified', 'UNESCO World Heritage Centre ref #1321rev', 'Cultural (2016); transnational serial site; coordinate for Complexe du Capitole, Chandigarh'),
('historic-city-of-ahmadabad', 'Historic City of Ahmadabad', '{"Ahmedabad"}', 'Gujarat', 'IN', 23.0264, 72.5881, 'verified', 'UNESCO World Heritage Centre ref #1551', 'Cultural (2017)'),
('victorian-gothic-art-deco-mumbai', 'Victorian Gothic and Art Deco Ensembles of Mumbai', '{}', 'Maharashtra', 'IN', 18.9297, 72.8300, 'verified', 'UNESCO World Heritage Centre ref #1480', 'Cultural (2018)'),
('jaipur-city', 'Jaipur City, Rajasthan', '{"Pink City"}', 'Rajasthan', 'IN', 26.9242, 75.8217, 'verified', 'UNESCO World Heritage Centre ref #1605', 'Cultural (2019)'),
('dholavira-harappan-city', 'Dholavira: a Harappan City', '{"Dholavira"}', 'Gujarat', 'IN', 23.8883, 70.2131, 'verified', 'UNESCO World Heritage Centre ref #1645', 'Cultural (2021)'),
('kakatiya-rudreshwara-ramappa-temple', 'Kakatiya Rudreshwara (Ramappa) Temple, Telangana', '{"Ramappa Temple"}', 'Telangana', 'IN', 18.2592, 79.9433, 'verified', 'UNESCO World Heritage Centre ref #1570', 'Cultural (2021)'),
('sacred-ensembles-of-the-hoysalas', 'Sacred Ensembles of the Hoysalas', '{}', 'Karnataka', 'IN', 13.1628, 75.8604, 'verified', 'UNESCO World Heritage Centre ref #1670', 'Cultural (2023); serial of 3 temples (Belur, Halebidu, Somanathapura); coordinate for Belur'),
('santiniketan', 'Santiniketan', '{}', 'West Bengal', 'IN', 23.6803, 87.6847, 'verified', 'UNESCO World Heritage Centre ref #1375', 'Cultural (2023)'),
('moidams-ahom-dynasty', 'Moidams – the Mound-Burial System of the Ahom Dynasty', '{"Moidams"}', 'Assam', 'IN', 26.9412, 94.8764, 'verified', 'UNESCO World Heritage Centre ref #1711', 'Cultural (2024)'),
('maratha-military-landscapes', 'Maratha Military Landscapes of India', '{}', null, 'IN', 20.7225, 73.9425, 'verified', 'UNESCO World Heritage Centre ref #1739', 'Cultural (2025); serial of 12 forts across Maharashtra (11) and Tamil Nadu (Gingee); coordinate for Salher Fort'),
('ancient-buddhist-site-sarnath', 'Ancient Buddhist Site of Sarnath', '{"Sarnath"}', 'Uttar Pradesh', 'IN', 25.3808, 83.0244, 'verified', 'UNESCO World Heritage Centre ref #927', 'Cultural (2026); serial of 2 components; coordinate for Archaeological Remains of Sarnath');

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('unesco-india', 'UNESCO World Heritage Sites (India)', 'All 45 official UNESCO World Heritage Sites in India (37 Cultural, 7 Natural, 1 Mixed).', 'UNESCO World Heritage Centre (whc.unesco.org, as of July 2026)', 'other', 110);

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from unnest(array[
  'agra-fort', 'ajanta-caves', 'ellora-caves', 'taj-mahal', 'mahabalipuram-monuments',
  'sun-temple-konark', 'kaziranga-national-park', 'keoladeo-national-park', 'manas-wildlife-sanctuary', 'churches-and-convents-of-goa',
  'fatehpur-sikri', 'hampi-monuments', 'khajuraho-monuments', 'elephanta-caves', 'great-living-chola-temples',
  'pattadakal-monuments', 'sundarbans-national-park', 'nanda-devi-valley-of-flowers', 'buddhist-monuments-sanchi', 'humayuns-tomb-delhi',
  'qutb-minar-delhi', 'mountain-railways-of-india', 'mahabodhi-temple-bodh-gaya', 'rock-shelters-of-bhimbetka', 'champaner-pavagadh-archaeological-park',
  'chhatrapati-shivaji-terminus', 'red-fort-complex', 'jantar-mantar-jaipur', 'western-ghats', 'hill-forts-of-rajasthan',
  'great-himalayan-national-park', 'rani-ki-vav-patan', 'nalanda-mahavihara', 'khangchendzonga-national-park', 'le-corbusier-chandigarh-capitol',
  'historic-city-of-ahmadabad', 'victorian-gothic-art-deco-mumbai', 'jaipur-city', 'dholavira-harappan-city', 'kakatiya-rudreshwara-ramappa-temple',
  'sacred-ensembles-of-the-hoysalas', 'santiniketan', 'moidams-ahom-dynasty', 'maratha-military-landscapes', 'ancient-buddhist-site-sarnath'
]) with ordinality as m(slug, ord)
join public.places p on p.slug = m.slug
cross join public.collections c
where c.slug = 'unesco-india';
