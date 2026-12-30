-- Made by `npm run demo:sql`. Invented listings for testing only: never run this on the live project.
-- They belong to the first admin, so sign in once and make yourself an admin first.
-- To remove them: delete from public.properties where title like '% (demo)';
do $$
declare
  owner uuid;
  listing uuid;
begin
  select id into owner from public.profiles where role = 'admin' order by created_at limit 1;
  if owner is null then
    raise exception 'Make yourself an admin first (step 5 in supabase/README.md)';
  end if;

  insert into public.properties (owner_id, title, mode, property_type, area, landmark, description,
    bedrooms, bathrooms, max_guests, listed_by, status, verification_level, last_verified_at, expires_at)
  values (owner, 'Bright two-bedroom flat with garden (demo)', 'both', 'apartment',
    'area-47', 'Near the main shopping centre', 'A quiet, sunny flat on the ground floor with its own garden. Suits a small family or colleagues travelling together. The water tank and backup power keep things running during cuts.',
    2, 1, 4, 'owner',
    'approved', 3, now(), now() + interval '30 days')
  returning id into listing;
  insert into public.pricing values (listing, 65000, 400000, 1400000, 850000, 850000, 2550000, 10000, 0, 0);
  insert into public.property_media (property_id, url, sort_order) values
    (listing, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&q=60&auto=format&fit=crop', 0),
    (listing, 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&q=60&auto=format&fit=crop', 1),
    (listing, 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=900&q=60&auto=format&fit=crop', 2),
    (listing, 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=900&q=60&auto=format&fit=crop', 3);
  insert into public.property_amenities values (listing, 'wifi'), (listing, 'parking'), (listing, 'backup-power'), (listing, 'water-tank'), (listing, 'kitchen'), (listing, 'garden');

  insert into public.properties (owner_id, title, mode, property_type, area, landmark, description,
    bedrooms, bathrooms, max_guests, listed_by, status, verification_level, last_verified_at, expires_at)
  values (owner, 'Modern family house with walled yard (demo)', 'rent', 'house',
    'area-43', 'Off the main road, tarmac access', 'Spacious standalone house with a large living area, fitted kitchen and staff quarters. The yard is fully walled with room for four cars.',
    4, 3, null, 'representative',
    'approved', 4, now(), now() + interval '30 days')
  returning id into listing;
  insert into public.pricing values (listing, null, null, null, 2200000, 2200000, 6600000, 20000, 1100000, 0);
  insert into public.property_media (property_id, url, sort_order) values
    (listing, 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=900&q=60&auto=format&fit=crop', 0),
    (listing, 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=900&q=60&auto=format&fit=crop', 1),
    (listing, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=900&q=60&auto=format&fit=crop', 2),
    (listing, 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=900&q=60&auto=format&fit=crop', 3);
  insert into public.property_amenities values (listing, 'parking'), (listing, 'security'), (listing, 'fence'), (listing, 'water-tank'), (listing, 'hot-water'), (listing, 'garden');

  insert into public.properties (owner_id, title, mode, property_type, area, landmark, description,
    bedrooms, bathrooms, max_guests, listed_by, status, verification_level, last_verified_at, expires_at)
  values (owner, 'Studio for work trips, fast Wi-Fi (demo)', 'stay', 'studio',
    'city-centre', 'Walking distance to offices', 'A compact studio with a proper desk, fast Wi-Fi and a kitchenette. Self check-in is possible until late evening.',
    1, 1, 2, 'owner',
    'approved', 3, now(), now() + interval '30 days')
  returning id into listing;
  insert into public.pricing values (listing, 55000, 340000, null, null, 0, 0, 0, 0, 5000);
  insert into public.property_media (property_id, url, sort_order) values
    (listing, 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=900&q=60&auto=format&fit=crop', 0),
    (listing, 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=900&q=60&auto=format&fit=crop', 1),
    (listing, 'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=900&q=60&auto=format&fit=crop', 2);
  insert into public.property_amenities values (listing, 'wifi'), (listing, 'backup-power'), (listing, 'air-con'), (listing, 'kitchen'), (listing, 'tv'), (listing, 'hot-water');

  insert into public.properties (owner_id, title, mode, property_type, area, landmark, description,
    bedrooms, bathrooms, max_guests, listed_by, status, verification_level, last_verified_at, expires_at)
  values (owner, 'Affordable two-bedroom house (demo)', 'rent', 'house',
    'area-25', 'Close to the market and minibus stage', 'A tidy semi-detached house with prepaid electricity, its own water meter and a small fenced yard.',
    2, 1, null, 'owner',
    'approved', 2, now(), now() + interval '30 days')
  returning id into listing;
  insert into public.pricing values (listing, null, null, null, 220000, 220000, 660000, 5000, 0, 0);
  insert into public.property_media (property_id, url, sort_order) values
    (listing, 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=900&q=60&auto=format&fit=crop', 0),
    (listing, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=900&q=60&auto=format&fit=crop', 1);
  insert into public.property_amenities values (listing, 'fence'), (listing, 'parking'), (listing, 'kitchen');

  insert into public.properties (owner_id, title, mode, property_type, area, landmark, description,
    bedrooms, bathrooms, max_guests, listed_by, status, verification_level, last_verified_at, expires_at)
  values (owner, 'Guest house room with breakfast (demo)', 'stay', 'guest-house',
    'area-10', 'Leafy, quiet street', 'A comfortable en-suite room in a small family-run guest house. Breakfast is included and airport pick-up can be arranged.',
    1, 1, 2, 'owner',
    'approved', 4, now(), now() + interval '30 days')
  returning id into listing;
  insert into public.pricing values (listing, 80000, 500000, 1800000, null, 0, 0, 0, 0, 0);
  insert into public.property_media (property_id, url, sort_order) values
    (listing, 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=900&q=60&auto=format&fit=crop', 0),
    (listing, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&q=60&auto=format&fit=crop', 1),
    (listing, 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=900&q=60&auto=format&fit=crop', 2);
  insert into public.property_amenities values (listing, 'wifi'), (listing, 'parking'), (listing, 'security'), (listing, 'hot-water'), (listing, 'garden'), (listing, 'tv');

  insert into public.properties (owner_id, title, mode, property_type, area, landmark, description,
    bedrooms, bathrooms, max_guests, listed_by, status, verification_level, last_verified_at, expires_at)
  values (owner, 'Three-bedroom house with pool (demo)', 'both', 'house',
    'area-11', 'Near the diplomatic area', 'A furnished home with a pool and an open-plan living room. Good for families relocating to Lilongwe who need somewhere for a few weeks or longer.',
    3, 2, 6, 'representative',
    'approved', 3, now(), now() + interval '30 days')
  returning id into listing;
  insert into public.pricing values (listing, 190000, 1150000, 4200000, 3500000, 3500000, 10500000, 20000, 1750000, 0);
  insert into public.property_media (property_id, url, sort_order) values
    (listing, 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=900&q=60&auto=format&fit=crop', 0),
    (listing, 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&q=60&auto=format&fit=crop', 1),
    (listing, 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=900&q=60&auto=format&fit=crop', 2),
    (listing, 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=900&q=60&auto=format&fit=crop', 3);
  insert into public.property_amenities values (listing, 'wifi'), (listing, 'parking'), (listing, 'backup-power'), (listing, 'security'), (listing, 'fence'), (listing, 'air-con'), (listing, 'furnished');

  insert into public.properties (owner_id, title, mode, property_type, area, landmark, description,
    bedrooms, bathrooms, max_guests, listed_by, status, verification_level, last_verified_at, expires_at)
  values (owner, 'Single room in a shared compound (demo)', 'rent', 'room',
    'area-49', 'Five minutes from the main road', 'A clean room with a shared bathroom and cooking area. Water is included in the rent. Best for a student or a young professional.',
    1, 1, null, 'owner',
    'approved', 1, now(), now() + interval '30 days')
  returning id into listing;
  insert into public.pricing values (listing, null, null, null, 75000, 75000, 150000, 0, 0, 5000);
  insert into public.property_media (property_id, url, sort_order) values
    (listing, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=900&q=60&auto=format&fit=crop', 0),
    (listing, 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=900&q=60&auto=format&fit=crop', 1);
  insert into public.property_amenities values (listing, 'fence'), (listing, 'security');

  insert into public.properties (owner_id, title, mode, property_type, area, landmark, description,
    bedrooms, bathrooms, max_guests, listed_by, status, verification_level, last_verified_at, expires_at)
  values (owner, 'Stylish apartment for longer stays (demo)', 'stay', 'apartment',
    'area-9', 'Close to restaurants', 'A furnished apartment with weekly cleaning and good monthly rates. The second bedroom works well as an office.',
    2, 2, 4, 'representative',
    'approved', 2, now(), now() + interval '30 days')
  returning id into listing;
  insert into public.pricing values (listing, 95000, 580000, 1950000, null, 0, 0, 0, 0, 15000);
  insert into public.property_media (property_id, url, sort_order) values
    (listing, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=900&q=60&auto=format&fit=crop', 0),
    (listing, 'https://images.unsplash.com/photo-1554995207-c18c203602cb?w=900&q=60&auto=format&fit=crop', 1),
    (listing, 'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=900&q=60&auto=format&fit=crop', 2);
  insert into public.property_amenities values (listing, 'wifi'), (listing, 'parking'), (listing, 'kitchen'), (listing, 'furnished'), (listing, 'hot-water'), (listing, 'backup-power');
end;
$$;
