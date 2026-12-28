-- Hot Lists: Other Indian faith circuits — Jain Tirthas, Panj Takht (Sikhism),
-- Famous Dargahs (Sufi shrines), and Notable Churches & Basilicas of India.

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
-- Jain Tirthas
('sammed-shikharji', 'Sammed Shikharji', '{"Shikharji","Parasnath Hill","Sammet Shikhar"}', 'Jharkhand', 'IN', 23.9611, 86.1371, 'verified', 'Wikipedia: Shikharji', 'Located on Parasnath Hill in Giridih district, Jharkhand.'),
('palitana-shatrunjaya', 'Palitana (Shatrunjaya)', '{"Palitana temples","Shatrunjaya Hills","Shetrunjaya"}', 'Gujarat', 'IN', 21.4830, 71.7940, 'verified', 'Wikipedia: Palitana temples', 'Svetambara Jain temple complex atop Shatrunjaya Hill in Bhavnagar district.'),
('pawapuri', 'Pawapuri', '{"Pavapuri","Jal Mandir","Apapapuri"}', 'Bihar', 'IN', 25.0911, 85.5386, 'verified', 'Wikipedia: Jal Mandir', 'Jal Mandir in Nalanda district, Bihar, marking Lord Mahavira''s cremation site.'),
('girnar-jain-temples', 'Girnar Jain Temples', '{"Mount Girnar","Girnarji","Neminath Temple Girnar"}', 'Gujarat', 'IN', 21.5266, 70.5222, 'verified', 'Wikipedia: Girnar Jain temples', 'Associated with 22nd Tirthankara Neminatha, Junagadh district.'),
('shravanabelagola', 'Shravanabelagola', '{"Shravana Belagola","Gommateshwara Statue","Vindhyagiri"}', 'Karnataka', 'IN', 12.8589, 76.4889, 'verified', 'Wikipedia: Shravanabelagola', 'Famous for the 57-foot monolithic Gommateshwara (Bahubali) statue.'),
('ranakpur-jain-temple', 'Ranakpur Jain Temple', '{"Chaturmukha Dharana Vihara","Adinatha Temple Ranakpur"}', 'Rajasthan', 'IN', 25.1157, 73.4728, 'verified', 'Wikipedia / Wikidata: Ranakpur Jain temple', '15th-century Svetambara marble temple dedicated to Adinatha.'),
('dilwara-temples', 'Dilwara Temples', '{"Delvada Temples","Dilwara Jain Temples Mount Abu"}', 'Rajasthan', 'IN', 24.6093, 72.7231, 'verified', 'Wikipedia: Dilwara Temples', '11th–13th century white marble Svetambara temples near Mount Abu.'),
('sonagiri', 'Sonagiri', '{"Sonagir","Swarnagiri"}', 'Madhya Pradesh', 'IN', 25.7200, 78.3789, 'verified', 'Wikipedia: Sonagiri', 'Digambara Jain Siddha Kshetra in Datia district.'),
('champapuri', 'Champapuri', '{"Champapuri Siddha Kshetra","Champa"}', 'Bihar', 'IN', 25.2374, 86.9417, 'verified', 'Wikipedia: Champapuri', 'Associated with 12th Tirthankara Vasupujya, Bhagalpur district.'),

-- Panj Takht (Sikhism)
('akal-takht', 'Akal Takht', '{"Sri Akal Takht Sahib","Throne of the Timeless One"}', 'Punjab', 'IN', 31.6206, 74.8753, 'verified', 'Wikipedia: Akal Takht', 'First and supreme temporal seat of Sikhism, Amritsar.'),
('takht-sri-keshgarh-sahib', 'Takht Sri Keshgarh Sahib', '{"Takht Sri Kesgarh Sahib","Keshgarh Sahib"}', 'Punjab', 'IN', 31.2350, 76.4988, 'verified', 'Wikipedia: Anandpur Sahib / Takht Sri Kesgarh Sahib', 'Birthplace of the Khalsa (1699) in Anandpur Sahib.'),
('takht-sri-damdama-sahib', 'Takht Sri Damdama Sahib', '{"Damdama Sahib","Guru Ki Kashi"}', 'Punjab', 'IN', 29.9869, 75.0786, 'verified', 'Wikipedia: Takht Sri Damdama Sahib', 'Talwandi Sabo, Bathinda district.'),
('takht-sri-patna-sahib', 'Takht Sri Patna Sahib', '{"Takht Sri Harmandir Ji Patna Sahib","Patna Sahib"}', 'Bihar', 'IN', 25.5960, 85.2300, 'verified', 'Wikipedia: Takht Sri Patna Sahib', 'Birthplace of Guru Gobind Singh in Patna, Bihar.'),
('takht-sri-hazur-sahib', 'Takht Sri Hazur Sahib', '{"Hazur Sahib","Takht Sachkhand Sri Hazur Abchalnagar Sahib"}', 'Maharashtra', 'IN', 19.1528, 77.3186, 'verified', 'Wikipedia: Hazur Sahib', 'On the banks of the Godavari River in Nanded.'),

-- Famous Dargahs / Sufi Shrines
('ajmer-sharif-dargah', 'Ajmer Sharif Dargah', '{"Shrine of Mu''in al-Din Chishti","Dargah Sharif Ajmer","Khwaja Garib Nawaz Dargah"}', 'Rajasthan', 'IN', 26.4561, 74.6282, 'verified', 'Wikipedia: Shrine of Mu''in al-Din Chishti', 'Sufi shrine of Khwaja Moinuddin Chishti in Ajmer.'),
('hazrat-nizamuddin-dargah', 'Hazrat Nizamuddin Dargah', '{"Nizamuddin Dargah","Dargah of Nizamuddin Auliya"}', 'Delhi', 'IN', 28.5913, 77.2418, 'verified', 'Wikipedia / Wikidata: Nizamuddin Dargah', 'Tomb of Sufi saint Nizamuddin Auliya in New Delhi.'),
('haji-ali-dargah', 'Haji Ali Dargah', '{"Dargah of Pir Haji Ali Shah Bukhari"}', 'Maharashtra', 'IN', 18.9850, 72.8100, 'verified', 'Wikipedia: Haji Ali Dargah', 'Mosque and dargah on an islet off Worli, Mumbai.'),
('tomb-of-salim-chishti', 'Tomb of Salim Chishti', '{"Salim Chishti Dargah","Dargah of Shaikh Salim Chishti"}', 'Uttar Pradesh', 'IN', 27.0951, 77.6627, 'verified', 'Wikimedia Commons: Tomb of Salim Chishti', 'White marble mausoleum inside Fatehpur Sikri.'),
('charar-e-sharief', 'Charar-e-Sharief', '{"Charar-i-Sharief Shrine","Shrine of Nund Rishi"}', 'Jammu and Kashmir', 'IN', 33.8664, 74.7667, 'verified', 'Wikipedia: Charar-e-Sharief Shrine', 'Shrine of Kashmiri Sufi saint Nund Rishi in Budgam district.'),
('hazratbal-shrine', 'Hazratbal Shrine', '{"Dargah Hazratbal","Assar-e-Sharief"}', 'Jammu and Kashmir', 'IN', 34.1292, 74.8422, 'verified', 'Wikipedia: Hazratbal Shrine', 'Prominent shrine on the northern shore of Dal Lake, Srinagar.'),
('nagore-dargah', 'Nagore Dargah', '{"Nagore-e-Sharif","Dargah of Shahul Hamid"}', 'Tamil Nadu', 'IN', 10.8181, 79.8581, 'verified', 'Wikipedia: Nagore Dargah', '16th-century shrine of Shahul Hamid in Nagapattinam district.'),
('dewa-sharif', 'Dewa Sharif', '{"Dargah of Haji Waris Ali Shah","Waris Pak Dargah"}', 'Uttar Pradesh', 'IN', 27.0303, 81.1700, 'verified', 'Wikipedia: Dewa, Uttar Pradesh', 'Shrine of Haji Waris Ali Shah in Barabanki district.'),

-- Notable Churches & Basilicas
('basilica-of-bom-jesus', 'Basilica of Bom Jesus', '{"Basílica do Bom Jesus"}', 'Goa', 'IN', 15.5009, 73.9115, 'verified', 'Wikipedia: Basilica of Bom Jesus', 'UNESCO World Heritage Site in Old Goa.'),
('se-cathedral-goa', 'Se Cathedral', '{"Sé Catedral de Santa Catarina","Cathedral of Santa Catarina"}', 'Goa', 'IN', 15.5038, 73.9123, 'verified', 'Wikipedia: Se Cathedral', 'Seat of the Archdiocese of Goa and Daman in Old Goa.'),
('basilica-of-our-lady-of-good-health', 'Basilica of Our Lady of Good Health', '{"Sanctuary of Our Lady of Velankanni","Velankanni Church"}', 'Tamil Nadu', 'IN', 10.6800, 79.8497, 'verified', 'Wikipedia: Basilica of Our Lady of Good Health', 'Marian shrine in Velankanni, Nagapattinam district.'),
('san-thome-basilica', 'San Thome Basilica', '{"St. Thomas Cathedral Basilica","National Shrine of St. Thomas Basilica"}', 'Tamil Nadu', 'IN', 13.0336, 80.2778, 'verified', 'Wikidata / OSM: San Thome Basilica', 'Neo-Gothic minor basilica in Mylapore, Chennai.'),
('st-pauls-cathedral-kolkata', 'St. Paul''s Cathedral', '{"St. Paul''s Cathedral, Kolkata"}', 'West Bengal', 'IN', 22.5442, 88.3467, 'verified', 'Wikipedia: St. Paul''s Cathedral, Kolkata', '19th-century Gothic Revival cathedral in Kolkata.'),
('mount-mary-basilica', 'Mount Mary Basilica', '{"Basilica of Our Lady of the Mount","Mount Mary Church, Bandra"}', 'Maharashtra', 'IN', 19.0467, 72.8225, 'verified', 'Wikipedia: Basilica of Our Lady of the Mount, Bandra', 'Minor basilica overlooking the Arabian Sea in Bandra, Mumbai.'),
('santa-cruz-cathedral-basilica', 'Santa Cruz Cathedral Basilica', '{"Santa Cruz Basilica Fort Kochi"}', 'Kerala', 'IN', 9.9650, 76.2431, 'verified', 'Wikipedia: Santa Cruz Cathedral Basilica, Kochi', 'Fort Kochi, Ernakulam district.'),
('medak-cathedral', 'Medak Cathedral', '{"CSI Medak Cathedral"}', 'Telangana', 'IN', 18.0537, 78.2671, 'verified', 'Wikipedia: Medak Cathedral', 'Largest church in Telangana, Medak.')
on conflict (slug) do nothing;

insert into public.collections (slug, name, description, source_reference, kind, sort) values
('jain-tirthas', 'Jain Tirthas of India', 'Nine major pan-Indian Jain pilgrimage and nirvana sites.', 'Wikipedia / Wikidata (curated major Jain tirthas)', 'sacred', 270),
('panj-takht', 'Panj Takht', 'The five supreme temporal seats of Sikhism.', 'Sikh Panj Takht tradition (Wikipedia)', 'sacred', 280),
('famous-dargahs-india', 'Famous Dargahs of India', 'Eight celebrated Sufi shrines across India.', 'Wikipedia / Wikidata', 'sacred', 290),
('churches-basilicas-india', 'Churches & Basilicas of India', 'Eight historic cathedrals and basilicas across India.', 'Wikipedia / Wikidata', 'sacred', 300);

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from (values
  ('jain-tirthas', array['sammed-shikharji', 'palitana-shatrunjaya', 'pawapuri', 'girnar-jain-temples', 'shravanabelagola', 'ranakpur-jain-temple', 'dilwara-temples', 'sonagiri', 'champapuri']),
  ('panj-takht', array['akal-takht', 'takht-sri-keshgarh-sahib', 'takht-sri-damdama-sahib', 'takht-sri-patna-sahib', 'takht-sri-hazur-sahib']),
  ('famous-dargahs-india', array['ajmer-sharif-dargah', 'hazrat-nizamuddin-dargah', 'haji-ali-dargah', 'tomb-of-salim-chishti', 'charar-e-sharief', 'hazratbal-shrine', 'nagore-dargah', 'dewa-sharif']),
  ('churches-basilicas-india', array['basilica-of-bom-jesus', 'se-cathedral-goa', 'basilica-of-our-lady-of-good-health', 'san-thome-basilica', 'st-pauls-cathedral-kolkata', 'mount-mary-basilica', 'santa-cruz-cathedral-basilica', 'medak-cathedral'])
) v (collection, slugs)
cross join lateral unnest(v.slugs) with ordinality m (slug, ord)
join public.collections c on c.slug = v.collection
join public.places p on p.slug = m.slug;
