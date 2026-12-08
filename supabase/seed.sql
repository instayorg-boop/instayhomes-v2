-- DEMO DATA ONLY. Do NOT run this against a database that holds real data: it inserts demo
-- universities, landlords and listings. The V2 project's demo listings were deleted on 2026-12-08
-- and the public pages no longer fall back to demo homes when a database is configured.
-- Demo seed for instay homes V2. Idempotent: safe to re-run. Generated from the demo data in src/lib.

insert into public.universities (id,name,short,city,logo) values
('unza','University of Zambia','UNZA','Lusaka','https://www.unza.zm/sites/default/files/Unza%20Logo%20sm_0.png'),
('cbu','Copperbelt University','CBU','Kitwe','https://www.cbu.ac.zm/images/cbu.webp'),
('unilus','University of Lusaka','UNILUS','Lusaka','https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR6hoak0oL9VYRey17B3FMitsrcG1LZBPySEucJzfSAqA&s=10'),
('mulungushi','Mulungushi University','MU','Kabwe','https://www.mu.ac.zm/static/assets/images/logo.png'),
('cavendish','Cavendish University Zambia','CUZ','Lusaka','https://www.cavendishza.org/wp-content/themes/CUU_wp_2024-child/img/logo.png'),
('zcas','ZCAS University','ZCAS','Lusaka','https://zcasu.edu.zm/images/zcasu/logo-shield-transparent.png'),
('chreso','Chreso University','CU','Lusaka','https://chresouniversity.edu.zm/wp-content/uploads/2020/08/CU-Logo.png'),
('northrise','Northrise University','NU','Ndola','https://northrise.edu.zm/wp-content/uploads/2021/01/NR_Logo_Retina.png'),
('mukuba','Mukuba University','MKU','Kitwe','https://mukuba.edu.zm/wp-content/uploads/2020/11/cropped-MukubaLogo.png'),
('kwame-nkrumah','Kwame Nkrumah University','KNU','Kabwe','https://www.nkrumah.edu.zm/home/assets/img/logo.png')
on conflict (id) do update set name=excluded.name, short=excluded.short, city=excluded.city, logo=excluded.logo;
insert into public.campuses (id,university_id,name,city,lat,lng) values
('unza-great-east-road','unza','Great East Road','Lusaka',-15.3925,28.3283),
('unza-ridgeway','unza','Ridgeway','Lusaka',-15.4305,28.3135),
('cbu-riverside','cbu','Riverside','Kitwe',-12.8029,28.241),
('cbu-ndola-medicine','cbu','School of Medicine, Ndola','Ndola',-12.97,28.635),
('unilus-main','unilus','Main campus, Alick Nkhata Road','Lusaka',-15.4045,28.3075),
('mulungushi-great-north-road','mulungushi','Great North Road','Kabwe',-14.293,28.552),
('cavendish-villa-elizabetta','cavendish','Villa Elizabetta','Lusaka',-15.384,28.276),
('cavendish-longacres','cavendish','Longacres','Lusaka',-15.415,28.3085),
('zcas-dedan-kimathi','zcas','Dedan Kimathi Road','Lusaka',-15.418,28.287),
('chreso-makeni','chreso','Makeni','Lusaka',-15.473,28.255),
('northrise-ndola','northrise','Ndola','Ndola',-12.925,28.61),
('mukuba-itimpi','mukuba','Itimpi','Kitwe',-12.83,28.18),
('kwame-nkrumah-kabwe','kwame-nkrumah','Kabwe','Kabwe',-14.444,28.452)
on conflict (id) do update set university_id=excluded.university_id, name=excluded.name, city=excluded.city, lat=excluded.lat, lng=excluded.lng;
insert into public.landlords (id,first_name,photo,years,whatsapp,phone) values
('ll-chanda-kalundu','Chanda','https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=160&h=160&q=80',2,'+260 97 123 4545','+260 97 123 4545'),
('ll-mutale-great','Mutale','https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&h=160&q=80',3,'+260 96 220 3311','+260 96 220 3311'),
('ll-bwalya-chudleigh','Bwalya','https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80',1,'','+260 96 555 0192'),
('ll-natasha-longacres','Natasha','https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&h=160&q=80',4,'+260 97 700 8822','+260 97 700 8822'),
('ll-joseph-kabulonga','Joseph','https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=80',2,'+260 95 410 2200','+260 95 410 2200'),
('ll-mwansa-riverside','Mwansa','https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&h=160&q=80',5,'+260 97 330 1188','+260 97 330 1188'),
('ll-grace-parklands','Grace','https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=160&h=160&q=80',1,'+260 96 880 4400','+260 96 880 4400'),
('ll-peter-mulungushi','Peter','https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=160&h=160&q=80',2,'+260 97 600 1122','+260 97 600 1122'),
('ll-esther-ibex','Esther','https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&h=160&q=80',1,'+260 97 000 0000','+260 97 000 0000'),
('ll-daniel-mwale','Daniel Mwale','',0,'',''),
('ll-grace-banda','Grace Banda','',0,'',''),
('ll-peter-chanda','Peter Chanda','',0,'',''),
('ll-ruth-phiri','Ruth Phiri','',0,'','')
on conflict (id) do update set first_name=excluded.first_name, photo=excluded.photo, years=excluded.years, whatsapp=excluded.whatsapp, phone=excluded.phone;
insert into public.listings (id,title,short_title,area,city,gender,home_type,landlord_id,description,amenities,rules,deposit,min_stay,bills,video_url,status,published_at) values
('kalundu-house','Shared student house in Kalundu','Kalundu house','Kalundu','Lusaka','mixed','Boarding house','ll-chanda-kalundu','A bright, secure house on a quiet street in Kalundu, a short walk from the UNZA Great East Road campus. Cook in the shared kitchen, study in the lounge, or retreat to your own room. Shops and minibuses are a few minutes away.','{}'::text[],'{}'::text[],'1 month''s rent','1 semester','Water and electricity included','https://www.youtube.com/watch?v=P6gFWVAWIqU','live','2026-08-01T08:00:00Z'),
('great-east-road-hostel','Student hostel on Great East Road','Great East Road hostel','Munali','Lusaka','female','Hostel','ll-mutale-great','A female-only hostel right across from the UNZA main gate, with a guard at night, a study room and Wi-Fi.','{}'::text[],'{}'::text[],'K500','1 semester','Wi-Fi, water and electricity included',null,'live','2026-08-01T08:00:00Z'),
('chudleigh-rooms','Quiet rooms in Chudleigh','Chudleigh rooms','Chudleigh','Lusaka','male','Boarding house','ll-bwalya-chudleigh','Three rooms in a family house with a separate entrance. The landlord lives next door and takes calls, not WhatsApp.','{}'::text[],'{}'::text[],'1 month''s rent','3 months','Electricity extra (prepaid meter)',null,'live','2026-08-01T08:00:00Z'),
('longacres-apartment','Two-bedroom apartment in Longacres','Longacres apartment','Longacres','Lusaka','mixed','Apartment','ll-natasha-longacres','A modern ground-floor flat shared by two students, with a parking bay and backup water.','{}'::text[],'{}'::text[],'1 month''s rent','6 months','Bills split between tenants',null,'live','2026-08-01T08:00:00Z'),
('kabulonga-studios','Garden studios in Kabulonga','Kabulonga studios','Kabulonga','Lusaka','mixed','Apartment','ll-joseph-kabulonga','Self-contained studios with their own kitchenette and bathroom, set around a shared garden.','{}'::text[],'{}'::text[],'1 month''s rent','6 months','Water included, electricity prepaid',null,'live','2026-08-01T08:00:00Z'),
('riverside-hostel','Riverside student hostel','Riverside hostel','Riverside','Kitwe','mixed','Hostel','ll-mwansa-riverside','A busy, friendly hostel a short walk from CBU, with a study room and a cook on weekdays.','{}'::text[],'{}'::text[],'K400','1 semester','Included',null,'live','2026-08-01T08:00:00Z'),
('parklands-house','Rooms in a family house in Parklands','Parklands house','Parklands','Kitwe','female','Boarding house','ll-grace-parklands','Two rooms for female students in a quiet family home, with meals available.','{}'::text[],'{}'::text[],'1 month''s rent','1 semester','Included',null,'live','2026-08-01T08:00:00Z'),
('mulungushi-hostel','Hostel near Mulungushi University','Mulungushi hostel','Great North Road','Kabwe','mixed','Hostel','ll-peter-mulungushi','A hostel on the Great North Road with transport to campus in the morning.','{}'::text[],'{}'::text[],'K300','1 semester','Included',null,'live','2026-08-01T08:00:00Z'),
('ibex-hill-room','Room with en-suite in Ibex Hill','Ibex Hill room','Ibex Hill','Lusaka','mixed','Boarding house','ll-esther-ibex','','{}'::text[],'{}'::text[],'1 month''s rent','6 months','Included',null,'hidden','2026-08-01T08:00:00Z'),
('kabulonga-house','Kabulonga shared house','Kabulonga shared house','Kabulonga','Lusaka','mixed','Boarding house','ll-daniel-mwale','',array['Wi-Fi','Washing machine','Backup power','Security guard']::text[],array['No smoking','Quiet after 22:00','Guests until 20:00']::text[],'','','',null,'live','2026-08-01T08:00:00Z'),
('rhodes-park-flat','Rhodes Park ladies'' flat','Rhodes Park ladies'' flat','Rhodes Park','Lusaka','female','Boarding house','ll-grace-banda','',array['Wi-Fi','Study room','Borehole water']::text[],array['Women only','No pets']::text[],'','','',null,'live','2026-08-01T08:00:00Z'),
('riverside-rooms','Riverside student rooms','Riverside student rooms','Riverside','Kitwe','male','Boarding house','ll-peter-chanda','',array['Wi-Fi','Parking']::text[],array['Men only','No parties']::text[],'','','',null,'hidden',null),
('chalala-annex','Chalala garden annex','Chalala garden annex','Chalala','Lusaka','mixed','Boarding house','ll-ruth-phiri','',array['Garden','Backup power']::text[],array['No smoking']::text[],'','','',null,'draft',null)
on conflict (id) do update set title=excluded.title, short_title=excluded.short_title, area=excluded.area, city=excluded.city, gender=excluded.gender, home_type=excluded.home_type, landlord_id=excluded.landlord_id, description=excluded.description, amenities=excluded.amenities, rules=excluded.rules, deposit=excluded.deposit, min_stay=excluded.min_stay, bills=excluded.bills, video_url=excluded.video_url, status=excluded.status, published_at=excluded.published_at;
insert into public.listing_photos (id,listing_id,src,alt,position) values
('kalundu-house-p1','kalundu-house','https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85','Open-plan living room and kitchen',0),
('kalundu-house-p2','kalundu-house','https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=85','Dining area beside the kitchen',1),
('kalundu-house-p3','kalundu-house','https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=1200&q=85','Bright shared lounge',2),
('kalundu-house-p4','kalundu-house','https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=85','Modern fitted kitchen',3),
('kalundu-house-p5','kalundu-house','https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85','Comfortable shared sitting area',4),
('kalundu-house-p6','kalundu-house','https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85','Kitchen with generous counter space',5),
('great-east-road-hostel-p1','great-east-road-hostel','https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=85','Hostel common room',0),
('great-east-road-hostel-p2','great-east-road-hostel','https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=85','Shared kitchen',1),
('great-east-road-hostel-p3','great-east-road-hostel','https://images.unsplash.com/photo-1560185009-5bf9f2849488?auto=format&fit=crop&w=1200&q=85','Study area',2),
('chudleigh-rooms-p1','chudleigh-rooms','https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85','Sitting room',0),
('chudleigh-rooms-p2','chudleigh-rooms','https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=85','Kitchen',1),
('longacres-apartment-p1','longacres-apartment','https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=85','Living and dining room',0),
('longacres-apartment-p2','longacres-apartment','https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85','Kitchen',1),
('kabulonga-studios-p1','kabulonga-studios','https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?auto=format&fit=crop&w=1200&q=85','Studio with garden view',0),
('riverside-hostel-p1','riverside-hostel','https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=85','Hostel lounge',0),
('riverside-hostel-p2','riverside-hostel','https://images.unsplash.com/photo-1560185009-5bf9f2849488?auto=format&fit=crop&w=1200&q=85','Study corner',1),
('parklands-house-p1','parklands-house','https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85','Sitting room',0),
('parklands-house-p2','parklands-house','https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=85','Kitchen',1),
('mulungushi-hostel-p1','mulungushi-hostel','https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=85','Hostel common room',0),
('mulungushi-hostel-p2','mulungushi-hostel','https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=85','Shared kitchen',1),
('ibex-hill-room-p1','ibex-hill-room','https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=85','En-suite bedroom',0),
('kabulonga-house-p1','kabulonga-house','https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=70','Kabulonga shared house',0),
('rhodes-park-flat-p1','rhodes-park-flat','https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=600&q=70','Rhodes Park ladies'' flat',0),
('riverside-rooms-p1','riverside-rooms','https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?auto=format&fit=crop&w=600&q=70','Riverside student rooms',0),
('chalala-annex-p1','chalala-annex','https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=600&q=70','Chalala garden annex',0)
on conflict (id) do update set listing_id=excluded.listing_id, src=excluded.src, alt=excluded.alt, position=excluded.position;
insert into public.listing_rooms (id,listing_id,name,short_name,price,sharing,deposit_months,deposit_amount,size,bed,floor,description,features,available_rooms,available_from,position) values
('aurora','kalundu-house','Room 1 · Aurora','Aurora',2500,1,true,null,'18 m²','Double bed','Ground floor','A calm, sunlit room with space to study and plenty of storage.',array['Study desk','Wardrobe','Blackout curtains','Bed linen included']::text[],3,null,0),
('linden','kalundu-house','Room 2 · Linden','Linden',2800,1,false,1500,'20 m²','Queen bed','First floor','The largest room in the house, with a reading corner and a view over the garden.',array['Reading chair','Large wardrobe','Study desk','Garden view']::text[],2,'2027-02-01',1),
('willow','kalundu-house','Room 3 · Willow','Willow',2200,1,false,500,'15 m²','Double bed','First floor','A cosy, practical room with a compact desk and open shelving.',array['Compact desk','Open shelving','Wardrobe','Bed linen included']::text[],1,'2027-01-15',2),
('great-east-road-hostel-shared-two','great-east-road-hostel','Shared room for 2','Shared room for 2',1200,2,false,null,'16 m²','2 single beds','Ground floor','','{}'::text[],4,null,0),
('great-east-road-hostel-single','great-east-road-hostel','Single room','Single room',1900,1,false,null,'11 m²','Single bed','Ground floor','','{}'::text[],2,'2027-01-01',1),
('room-a','chudleigh-rooms','Single room','Single room',1600,1,false,null,'12 m²','Single bed','Ground floor','','{}'::text[],2,null,0),
('bedroom-1','longacres-apartment','Bedroom 1','Bedroom 1',3200,1,false,null,'16 m²','Double bed','Ground floor','','{}'::text[],1,null,0),
('bedroom-2','longacres-apartment','Bedroom 2','Bedroom 2',3000,1,false,null,'14 m²','Double bed','Ground floor','','{}'::text[],0,null,1),
('studio','kabulonga-studios','Studio','Studio',3500,1,false,null,'24 m²','Double bed','Ground floor','','{}'::text[],2,'2027-02-01',0),
('shared-three','riverside-hostel','Shared room for 3','Shared room for 3',950,3,false,null,'20 m²','3 single beds','Ground floor','','{}'::text[],6,null,0),
('riverside-hostel-single','riverside-hostel','Single room','Single room',1500,1,false,null,'10 m²','Single bed','Ground floor','','{}'::text[],1,null,1),
('room-1','parklands-house','Single room','Single room',1400,1,false,null,'12 m²','Single bed','Ground floor','','{}'::text[],2,'2027-01-15',0),
('mulungushi-hostel-shared-two','mulungushi-hostel','Shared room for 2','Shared room for 2',800,2,false,null,'15 m²','2 single beds','Ground floor','','{}'::text[],5,null,0),
('en-suite','ibex-hill-room','En-suite room','En-suite room',2600,1,false,null,'17 m²','Double bed','Ground floor','','{}'::text[],0,null,0),
('kabulonga-house-aurora','kabulonga-house','Aurora','Aurora',2500,1,false,null,'','','','','{}'::text[],3,null,0),
('kabulonga-house-linden','kabulonga-house','Linden','Linden',2800,1,false,null,'','','','','{}'::text[],2,'2027-02-01',1),
('kabulonga-house-willow','kabulonga-house','Willow','Willow',2200,1,false,null,'','','','','{}'::text[],1,'2027-01-15',2),
('rhodes-park-flat-a','rhodes-park-flat','Single room','Single room',1900,1,false,null,'','','','','{}'::text[],2,null,0),
('rhodes-park-flat-b','rhodes-park-flat','Shared room','Shared room',1400,1,false,null,'','','','','{}'::text[],4,null,1),
('riverside-rooms-a','riverside-rooms','Ensuite','Ensuite',2100,1,false,null,'','','','','{}'::text[],1,'2027-03-01',0),
('chalala-annex-a','chalala-annex','Garden room','Garden room',2300,1,false,null,'','','','','{}'::text[],0,'2027-04-01',0)
on conflict (id) do update set listing_id=excluded.listing_id, name=excluded.name, short_name=excluded.short_name, price=excluded.price, sharing=excluded.sharing, deposit_months=excluded.deposit_months, deposit_amount=excluded.deposit_amount, size=excluded.size, bed=excluded.bed, floor=excluded.floor, description=excluded.description, features=excluded.features, available_rooms=excluded.available_rooms, available_from=excluded.available_from, position=excluded.position;
insert into public.room_photos (id,room_id,src,alt,position) values
('aurora-p1','aurora','https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85','Aurora double bed and bedside tables',0),
('aurora-p2','aurora','https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?auto=format&fit=crop&w=1200&q=85','Aurora furnished sleeping area',1),
('aurora-p3','aurora','https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=85','Aurora bedroom and study desk',2),
('linden-p1','linden','https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85','Linden queen bed and reading corner',0),
('linden-p2','linden','https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=85','Linden bedroom with garden view',1),
('linden-p3','linden','https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=85','Linden bedroom and storage',2),
('willow-p1','willow','https://images.unsplash.com/photo-1617104678098-de229db51175?auto=format&fit=crop&w=1200&q=85','Willow double bedroom',0),
('willow-p2','willow','https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=85','Willow bedroom and compact desk',1),
('willow-p3','willow','https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=85','Willow bedroom and shelving',2),
('great-east-road-hostel-shared-two-p1','great-east-road-hostel-shared-two','https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=85','Shared room for 2, photo 1',0),
('great-east-road-hostel-single-p1','great-east-road-hostel-single','https://images.unsplash.com/photo-1617104678098-de229db51175?auto=format&fit=crop&w=1200&q=85','Single room, photo 1',0),
('room-a-p1','room-a','https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85','Single room, photo 1',0),
('bedroom-1-p1','bedroom-1','https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85','Bedroom 1, photo 1',0),
('bedroom-2-p1','bedroom-2','https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=85','Bedroom 2, photo 1',0),
('studio-p1','studio','https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?auto=format&fit=crop&w=1200&q=85','Studio, photo 1',0),
('studio-p2','studio','https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=85','Studio, photo 2',1),
('shared-three-p1','shared-three','https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=85','Shared room for 3, photo 1',0),
('riverside-hostel-single-p1','riverside-hostel-single','https://images.unsplash.com/photo-1617104678098-de229db51175?auto=format&fit=crop&w=1200&q=85','Single room, photo 1',0),
('room-1-p1','room-1','https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85','Single room, photo 1',0),
('mulungushi-hostel-shared-two-p1','mulungushi-hostel-shared-two','https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=85','Shared room for 2, photo 1',0),
('en-suite-p1','en-suite','https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=85','En-suite room, photo 1',0)
on conflict (id) do update set room_id=excluded.room_id, src=excluded.src, alt=excluded.alt, position=excluded.position;
insert into public.listing_campuses (listing_id,campus_id,distance_km,manual) values
('kalundu-house','unza-great-east-road',1.4,false),
('kalundu-house','chreso-makeni',4.1,false),
('kalundu-house','unilus-main',6.2,false),
('great-east-road-hostel','unza-great-east-road',0.6,false),
('chudleigh-rooms','unza-great-east-road',2.3,false),
('chudleigh-rooms','unilus-main',3.1,false),
('longacres-apartment','cavendish-longacres',0.9,false),
('longacres-apartment','zcas-dedan-kimathi',1.8,false),
('longacres-apartment','unilus-main',4,false),
('kabulonga-studios','unilus-main',1.2,false),
('kabulonga-studios','zcas-dedan-kimathi',3,false),
('riverside-hostel','cbu-riverside',0.8,false),
('riverside-hostel','mukuba-itimpi',5,false),
('parklands-house','cbu-riverside',2.4,false),
('parklands-house','mukuba-itimpi',3.5,false),
('mulungushi-hostel','mulungushi-great-north-road',1.5,false),
('ibex-hill-room','unilus-main',2.8,false),
('kabulonga-house','unza-great-east-road',2.4,false),
('rhodes-park-flat','unilus-main',1.1,false),
('riverside-rooms','cbu-riverside',3,false),
('chalala-annex','cavendish-villa-elizabetta',4.6,false)
on conflict (listing_id,campus_id) do update set distance_km=excluded.distance_km, manual=excluded.manual;

-- Phase 3 admin data: blog posts, partners, promo codes, campaigns (idempotent).
insert into public.blog_posts (slug,title,dek,category,image,image_alt,body,status,published_on) values
('how-to-spot-a-rental-scam','How to spot a rental scam','Five warning signs, and what to check before you pay anything.','Renting safely','https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=80','A furnished bedroom','Most rooms advertised to students are real. But every year some students lose a deposit to someone who doesn''t own the room. Scams nearly always follow the same pattern, and a few checks stop almost all of them.

## Five warning signs

- They want money before a viewing. A "holding fee" by mobile money before you''ve seen the room is the most common trick.
- The price is far below the area. If a room near campus costs half what others do, ask why.
- They won''t meet or video call. Someone who is always "travelling" and can only text is a red flag.
- They rush you. "Five other students want it, pay today" is pressure, not information.
- The payment name doesn''t match. If the mobile money account is in someone else''s name, stop.

> Never pay a deposit before you''ve seen the room and met the landlord, in person or on a video call.

## What to check before you pay

- Visit the room, or ask for a live video walk-through.
- Ask for the landlord''s NRC and check it matches the payment account.
- Get the rent, deposit and move-in date in writing.
- Ask a current or past tenant what it''s like to live there.

## If something feels wrong

Stop and don''t send money. If you found the home on Instayhomes, report it from the listing or message our team on WhatsApp. If a home you contacted turns out fake, taken or not as shown, tell us within your 30 days. Once we''ve checked, you choose your money back or 30 free days.','published','2026-11-12'),
('questions-to-ask-a-landlord-on-whatsapp','Questions to ask a landlord on WhatsApp','What to ask before a viewing, so there are no surprises on move-in day.','Renting safely','https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1400&q=80','A bright open-plan living room','Your first message sets the tone. Be clear about who you are and when you want to move in, then ask the questions that decide whether the room works for you.

## Start with the basics

- Is the room still available for my dates? Give your move-in month and how long you''ll stay.
- What does the rent include? Water, electricity, Wi-Fi and cleaning are often extra. Ask for a rough monthly total.
- How much is the deposit, and when do I get it back? Ask what could be taken from it.
- Who else lives there? How many housemates, and are they students too?
- When can I see it? In person, or on a live video call if you''re not in town yet.

> A landlord who answers clearly in writing is usually a landlord who will be easy to live with.

## Before you agree

- Keep the whole conversation in one WhatsApp chat, so you have a record.
- Ask for the agreement in writing before you pay anything.
- Check the name on the payment account matches the landlord.','draft',null),
('what-to-check-before-you-rent','What to check before you rent','A viewing checklist for water, power, security and the walk to campus.','Renting safely','https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80','A double bedroom with bedside tables','A viewing is your chance to see what the photos don''t show. Take your time, and don''t be shy about opening cupboards and turning things on.

## In the room

- Turn on the taps and shower. Is there water, and is it hot?
- Switch on the lights and sockets. Ask how often the power goes off.
- Check the door and window locks work.
- Look for damp, cracks and signs of insects.
- Make sure the bed, desk and storage listed are really there.

## Around the home

- Is there a security guard, wall or gate at night?
- Is the kitchen shared, and how many people use it?
- Is there space to study quietly?

## Getting to campus

Do the trip at the time you''d leave for a morning lecture. A room that''s cheap but an hour away can cost more in transport than you save.','published','2026-11-02'),
('moving-to-university-in-zambia','Moving to university in Zambia','What to sort out before you arrive, from your room to your first week.','Moving to uni','https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=80','Students working together at a table','Moving away for university is exciting and a lot to organise. Getting your room sorted early makes everything else easier.

## Before you travel

- Find your room. Start looking a month or two before term, when there''s the most choice.
- Agree your move-in date in writing. Make sure the room will be ready the day you arrive.
- Pack your documents. Your NRC, admission letter and any payment receipts.

## Your first week

- Register at the university and get your student ID.
- Walk the route between your room and your lecture halls.
- Agree house rules with your housemates early.','published','2026-10-28'),
('budgeting-for-your-first-year-away-from-home','Budgeting for your first year away from home','Rent is only part of it. Here''s how to plan the rest of your money.','Money','https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1400&q=80','A shared lounge','Most students budget for rent and forget everything around it. A simple monthly plan stops the money running out before the term does.

## Costs to plan for

- Rent, and the deposit up front.
- Electricity, water and Wi-Fi if they''re not included.
- Food and cooking gas.
- Transport to campus.
- Data and airtime.
- Books, printing and stationery.

> Put a little aside every month for the things you didn''t plan for. Something always comes up.

## Make it stick

Write your plan down, check it at the end of every month, and adjust. Sharing big costs such as gas and Wi-Fi with housemates is one of the easiest ways to save.','published','2026-10-20'),
('shared-housing-what-to-agree-with-housemates','Shared housing: what to agree with housemates','Five things to agree on in week one, so the rest of the year is easy.','Housemates','https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=1400&q=80','A shared dining area','Most housemate problems come from things nobody talked about. A short conversation in your first week saves a lot of arguments later.

## Five things to agree

- Bills. Who pays what, and when. Keep a shared note of payments.
- Cleaning. A simple weekly rota for the kitchen, bathroom and bins.
- Food. What''s shared and what isn''t.
- Guests. How often, and whether they can stay over.
- Quiet hours. Especially before exams.

> Write your agreement down and put it somewhere everyone can see it.','published','2026-10-14'),
('how-instay-plus-works','How Instay Plus works','One payment, 30 days to message every landlord on WhatsApp.','Using Instayhomes','https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80','A modern living room','You can browse every home on Instayhomes for free. When you find one you like, Instay Plus lets you message the landlord on WhatsApp.

## The plans

- Self-service, K199. Message every landlord on Instayhomes for 30 days.
- Assisted, K399. Everything in Self-service, plus an Instayhomes helper who shortlists rooms and arranges viewings for you.
- International, $50. For students moving from abroad. Talk to our team first, and you''re invoiced once you''ve chosen a home.

## Paying

Pay with Airtel Money, MTN MoMo or Zamtel Kwacha. As soon as the payment goes through, WhatsApp opens with your message to the landlord ready to send.

> If a home you contacted turns out fake, already taken or not as shown, tell us within your 30 days. Once we''ve checked, you choose your money back or 30 free days.','published','2026-10-06')
on conflict (slug) do nothing;
insert into public.partners (id,name,contact_name,phone,email,rule,notes,created_at) values
('partner-unza-su','UNZA Students'' Union','Natasha (SU welfare secretary)','+260 977 100 245','welfare@unzasu.example','{"kind":"percent","percent":10}'::jsonb,'Posters on campus and the SU WhatsApp channel.','2026-10-01T08:00:00.000Z'),
('partner-mwila','Mwila (TikTok)','Mwila Chanda','+260 966 552 013','mwila@mail.com','{"kind":"per-signup","amount":30}'::jsonb,'TikTok creator, Kitwe. Paid by Airtel Money.','2026-10-01T08:01:00.000Z')
on conflict (id) do nothing;
insert into public.promo_codes (code,type,value,plans,usage_limit,starts,ends,partner_id,active) values
('UNZA25','percent','25',array['self-service','assisted']::text[],200,'2026-10-01','2026-12-31','partner-unza-su',true),
('MWILA10','percent','10',array['self-service']::text[],null,'2026-11-01','2027-01-31','partner-mwila',true),
('ABROAD15','percent','15',array['international']::text[],50,'2026-09-01','2026-11-30',null,true),
('WELCOME','fixed','50',array['self-service','assisted']::text[],100,'2026-06-01','2026-09-30',null,false)
on conflict (code) do nothing;
insert into public.campaigns (id,source,name,slug,created_by,created_at) values
('camp-1','instagram','Story ad, November','ig-nov','Mwansa K.','2026-11-03T09:00:00Z'),
('camp-2','tiktok','Mwila''s video','tt-mwila','Mwansa K.','2026-11-01T09:00:00Z'),
('camp-3','promo','UNZA Students'' Union poster','unza-poster','Mwansa K.','2026-10-02T09:00:00Z')
on conflict (id) do nothing;
