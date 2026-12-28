-- Updates the 51 Shakti Peethas collection to match Benimadhab Seal's Full Panjika (1433 BE / 2026-27 CE):
-- 1. Adds #38 Magadha (Badi Patan Devi Temple, Patna — verified Wikipedia coordinate).
-- 2. Switches #31 Utkal from Biraja (Jajpur) to Vimala Temple (Puri), per the Panjika's description.
-- 3. Reorders all 48 located sites to match the exact 1-51 sequence (4 unidentified omitted).
-- 4. Renames the collection cleanly to "51 Shakti Peethas".

insert into public.places (slug, name, alternate_names, region, country_code, lat, lon, verification_status, source_reference, notes) values
('magadha-patan-devi', 'Badi Patan Devi Temple, Patna (Magadha)', '{"Magadha","Patan Devi","Sarvanandakarini"}', 'Bihar', 'IN', 25.6053, 85.2063, 'verified', 'Wikipedia: Patan Devi (25°36′19″N 85°12′23″E)', 'Body part: Dakshina jangha (right thigh). Devi: Sarvanandakarini. Bhairava: Vyomkesh.')
on conflict (slug) do nothing;

update public.collections
set name = '51 Shakti Peethas',
    description = 'The 48 located Shakti Peethas in exact sequence. Four historically unidentified entries (Panchasagara, Sriparvat, Karnat, Kalamadhav) are omitted rather than guessing coordinates.',
    source_reference = 'Benimadhab Seal''s Full Panjika, 1433 BE (2026–2027 CE); D.C. Sircar, The Śākta Pīṭhas (1948)'
where slug = '51-shakti-peethas';

delete from public.collection_places
where collection_id = (select id from public.collections where slug = '51-shakti-peethas');

insert into public.collection_places (collection_id, place_id, position)
select c.id, p.id, m.ord
from unnest(array[
  'hingula-hinglaj',          -- 1. Hingula
  'sharkarara-karavira',      -- 2. Sharkarar / Karavirpur
  'jwalamukhi',               -- 3. Jwalamukhi
  'sugandha-shikarpur',       -- 4. Sugandha
  'bhairava-parvata-ujjain',  -- 5. Bhairav Parvat, Avantidesh
  'attahasa-fullara',         -- 6. Attahas
  'somnath',                  -- 7. Prabhas
  'janasthana-nashik',        -- 8. Janasthan
  'manikyamba-draksharamam',  -- 9. Godavari Tire
  'muktinath-shalagrama',     -- 10. Gandaki Nadi
  'shuchi-suchindram',        -- 11. Shuchidesh (Panchasagar omitted: unidentified)
  'karatoya-bhabanipur',      -- 12. Karatoya Tat
                              -- 13. Sriparvat (omitted: unidentified)
                              -- 14. Karnat (omitted: unidentified)
  'vrindavana-katyayani',     -- 15. Vrindavan
  'kiriteswari',              -- 16. Kirit
  'shrishaila-sylhet',        -- 17. Srihatta / Sylhet
  'nalahati-nalateshwari',    -- 18. Nalhati
  'kashmira-amarnath',        -- 19. Kashmir
  'ratnavali-khanakul',       -- 20. Ratnavali
  'mithila-janakpur',         -- 21. Mithila
  'chattala-chandranath',     -- 22. Chattogram / Chattal
  'manasa-manasarovar',       -- 23. Manas Kshetra
  'ujjayini-ujani',           -- 24. Ujani
  'manibandha-pushkar',       -- 25. Manibandha
  'alopi-devi-prayagraj',     -- 26. Prayag
  'bahula-ketugram',          -- 27. Bahula
  'devi-talab-jalandhar',     -- 28. Jalandhar
  'ramagiri',                 -- 29. Ramgiri / Chitrakoot Parvat
  'vaidyanath',               -- 30. Baidyanath
  'vimala-temple-puri',       -- 31. Utkal (Vimala Temple, Puri)
  'kankalitala-kanchi',       -- 32. Kanchidesh
                              -- 33. Kalamadhav (omitted: unidentified)
  'amarkantak-narmada-udgam', -- 34. Shon-nad
  'kamakhya',                 -- 35. Kamrup / Kamakhya
  'nepala-guhyeshwari',       -- 36. Nepal
  'jayanti-nartiang',         -- 37. Jayanti
  'magadha-patan-devi',       -- 38. Magadha (Badi Patan Devi, Patna)
  'tripura-sundari',          -- 39. Tripura
  'yugadya-kshirgram',        -- 40. Kshirgram
  'kalighat',                 -- 41. Kalighat
  'kurukshetra-bhadrakali',   -- 42. Kurukshetra
  'vakreshvara-bakreshwar',   -- 43. Bakreshwar
  'yashora-jeshoreshwari',    -- 44. Jessore
  'nandipura-sainthia',       -- 45. Nandipur
  'vishalakshi-varanasi',     -- 46. Varanasi
  'kanyashrama-kanyakumari',  -- 47. Kanyashram / Kalikashram
  'lanka-nainativu',          -- 48. Lanka
  'virata-bairat',            -- 49. Virat
  'vibhasha-tamluk',          -- 50. Vibhashak
  'trisrota-bodaganj'         -- 51. Trisrota
]) with ordinality as m(slug, ord)
join public.places p on p.slug = m.slug
cross join public.collections c
where c.slug = '51-shakti-peethas';
