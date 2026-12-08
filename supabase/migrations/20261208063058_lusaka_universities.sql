-- Lusaka universities and campuses. All start inactive; switch them on in Admin > Universities.
-- Addresses come from HEA registry and university pages. Coordinates are neighbourhood-level
-- approximations: check each pin in the admin map and correct it. Logos are left blank to upload.
insert into public.universities (id, name, short, city, logo, active) values
 ('unza','University of Zambia','UNZA','Lusaka','',false),
 ('unilus','University of Lusaka','UNILUS','Lusaka','',false),
 ('cavendish','Cavendish University Zambia','Cavendish','Lusaka','',false),
 ('zcas','ZCAS University','ZCAS','Lusaka','',false),
 ('texila','Texila American University Zambia','Texila','Lusaka','',false),
 ('gideon-robert','Gideon Robert University','GRU','Lusaka','',false),
 ('zaou','Zambian Open University','ZAOU','Lusaka','',false),
 ('lamu','Lusaka Apex Medical University','LAMU','Lusaka','',false),
 ('icu','Information and Communications University','ICU','Lusaka','',false),
 ('cbu','Copperbelt University','CBU','Kitwe','',false)
on conflict (id) do nothing;

insert into public.campuses (id, university_id, name, city, lat, lng) values
 ('unza-great-east-road','unza','Great East Road','Lusaka',-15.3945,28.3375),
 ('unza-ridgeway','unza','Ridgeway (UTH)','Lusaka',-15.4335,28.3135),
 ('unilus-mass-media','unilus','Mass Media (Alick Nkata Rd)','Lusaka',-15.4030,28.3430),
 ('unilus-leopards-hill','unilus','Leopards Hill','Lusaka',-15.4980,28.3280),
 ('unilus-silverest','unilus','Silverest (Chongwe)','Chongwe',-15.3280,28.6820),
 ('cavendish-great-north-road','cavendish','Great North Road (Villa Elizabetha)','Lusaka',-15.3990,28.2985),
 ('cavendish-longacres','cavendish','Longacres (Alick Nkata Rd)','Lusaka',-15.4185,28.3075),
 ('zcas-dedan-kimathi','zcas','Dedan Kimathi Road','Lusaka',-15.4190,28.2880),
 ('texila-lilayi','texila','Lilayi','Lusaka',-15.5070,28.2760),
 ('gideon-robert-lilayi','gideon-robert','Lilayi','Lusaka',-15.5100,28.2750),
 ('zaou-lusaka','zaou','Lusaka (location to confirm)','Lusaka',-15.4167,28.2833),
 ('lamu-lusaka','lamu','Lusaka (location to confirm)','Lusaka',-15.4167,28.2833),
 ('icu-lusaka','icu','Lusaka (location to confirm)','Lusaka',-15.4167,28.2833),
 ('cbu-lusaka','cbu','Lusaka campus (location to confirm)','Lusaka',-15.4167,28.2833),
 ('cbu-kitwe','cbu','Jambo Drive, Riverside','Kitwe',-12.8330,28.2090)
on conflict (id) do nothing;
