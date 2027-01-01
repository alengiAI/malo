-- What people know about each area: its city, its local names and roughly where it is.

create table public.cities (
  id text primary key,
  name text not null unique,
  -- The middle of the city, to say how far an area is from it.
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180)
);
insert into public.cities (id, name, latitude, longitude) values
  ('lilongwe', 'Lilongwe', -13.9635, 33.7927);

alter table public.cities enable row level security;
revoke all on public.cities from anon, authenticated;
grant select on public.cities to anon, authenticated;
create policy "anyone reads cities" on public.cities for select using (true);

alter table public.areas
  add column city text references public.cities (id),
  add column number int check (number > 0),
  -- The name shown next to the number.
  add column known_as text not null default '',
  add column description text not null default '',
  -- The rough middle, from OpenStreetMap: the area itself, or the landmark it is known for.
  -- Empty for areas that could not be placed. They are left off the map.
  add column latitude double precision check (latitude between -90 and 90),
  add column longitude double precision check (longitude between -180 and 180),
  add constraint areas_whole_position check ((latitude is null) = (longitude is null));

update public.areas set
  city = 'lilongwe',
  number = place.number,
  known_as = place.known_as,
  description = place.description,
  latitude = place.latitude,
  longitude = place.longitude
from (values
  ('area-1', 1, 'Falls Estate', 'Falls Estate', -14.0004, 33.7776),
  ('area-2', 2, 'Bwalolanjovu', 'Bwalolanjovu', null, null),
  ('area-3', 3, 'Kumayadi', 'Kumayadi', -13.9817, 33.7619),
  ('area-4', 4, 'Namgwagwa', 'British Commercial Area and Namgwagwa', null, null),
  ('area-5', 5, 'Kalengamadzi', 'Maula Forest and Kalengamadzi', null, null),
  ('area-6', 6, 'Chilambula, Mvuwu', 'Chilambula, Mvuwu and Msandula villages, and Maula Prison', -13.9696, 33.768),
  ('area-7', 7, 'Kawale', 'Kawale Township', -13.9874, 33.7961),
  ('area-8', 8, 'Biwi, Mchesi', 'Biwi and Mchesi townships', -13.9951, 33.7882),
  ('area-9', 9, 'Munda wa CCAM', 'Munda wa CCAM, and the ground of the first airstrip', -13.9932, 33.7594),
  ('area-10', 10, 'Nyama', 'Nyama village', -13.9433, 33.8008),
  ('area-11', 11, 'Capital Hotel', 'Capital Hotel and residential flats', -13.9558, 33.7962),
  ('area-12', 12, 'Mphungu', 'Mphungu village', -13.9551, 33.8088),
  ('area-13', 13, 'Market, City Landscape', 'Area 13 market and the City Landscape department', -13.9688, 33.7972),
  ('area-14', 14, 'MAGU campus', 'MAGU campus and residential houses', -13.9587, 33.7789),
  ('area-15', 15, 'Mkwichi', 'Mkwichi village forest and residential houses', -13.9616, 33.7686),
  ('area-16', 16, 'Bank district', 'Reserve Bank and the bank district', -13.9631, 33.7895),
  ('area-17', 17, 'Kamuzu Institute of Sports', 'Kamuzu Institute of Sports', -13.9739, 33.8101),
  ('area-18', 18, 'Chimutu, Mzeweza', 'Chimutu and Mzeweza villages, and residential houses', -13.9413, 33.7804),
  ('city-centre', 19, 'Area 19', 'Area 19, the central district of City Centre', -13.9635, 33.7927),
  ('area-20', 20, 'Capital Hill', 'Capital Hill', -13.947, 33.7907),
  ('area-21', 21, 'Chilinde, Chiwoko', 'Chilinde, Chiwoko and Kaliyeka townships', -13.9909, 33.808),
  ('area-22', 22, 'Chipasula', 'Chipasula Township and Ali Mpango', null, null),
  ('area-23', 23, '', '', null, null),
  ('area-24', 24, 'Ngwenya', 'Mchesi Hill (Ngwenya) and Area 24 township', -14.0221, 33.8007),
  ('area-25', 25, 'Kabwabwa, Bvunguti', 'Kabwabwa and Bvunguti villages', -13.8799, 33.7653),
  ('area-26', 26, 'Kanengo Northgate', 'Kanengo Northgate housing project', null, null),
  ('area-27', 27, 'Daeyang Hospital', 'Between Daeyang Hospital and Kanengo Industrial Park', -13.8845, 33.8053),
  ('area-28', 28, 'Mtu''ombokwa', 'Mtu''ombokwa village and Kanengo Roberts', -13.9108, 33.7843),
  ('area-29', 29, 'Alimaunde, Kanengo', 'Alimaunde and Kanengo Industrial Park', -13.8938, 33.802),
  ('area-30', 30, 'Kamphambe', 'Kamphambe village and the National Police Headquarters', -13.9284, 33.7874),
  ('area-31', 31, 'BICC', 'Bingu International Convention Centre (BICC)', -13.9543, 33.7931),
  ('area-32', 32, 'Sanctuary', 'Forest reserve (Sanctuary)', -13.9722, 33.7839),
  ('area-33', 33, 'Kamuzu Central Hospital', 'Kamuzu Central Hospital (KCH)', -13.9769, 33.7857),
  ('area-34', 34, 'West of Kamuzu Institute', 'New housing area, west of Kamuzu Institute of Sports', null, null),
  ('area-35', 35, 'Kalonga', 'Kalonga village and Kamuzu Barracks', -13.9825, 33.8232),
  ('area-36', 36, 'Kaondo, Mitengo', 'Kaondo, Mitengo, Kaphiri, Phwetekere and Mwenyekondo', -14.0203, 33.7767),
  ('area-37', 37, 'Malangalanga', 'Malangalanga commercial district', -13.9944, 33.7767),
  ('area-38', 38, '6 Miles, Chiweza', '6 Miles, Chiweza, Buluzi and Tchoyo villages', -14.0436, 33.783),
  ('area-39', 39, 'Chatata', 'Chatata village', null, null),
  ('area-40', 40, 'Diplomatic district', 'Diplomatic missions and embassies, at City Centre', -13.96, 33.7877),
  ('area-41', 41, 'East of Area 12', 'Development site, east of Area 12', null, null),
  ('area-42', 42, 'Chilembwe Road', 'North of Area 11, along Chilembwe Road', null, null),
  ('area-43', 43, 'Tsokankamnansi', 'Tsokankamnansi village', -13.9369, 33.8068),
  ('area-44', 44, 'Kauma', 'State Palace and Kauma village', -13.9486, 33.8314),
  ('area-45', 45, 'Katete Farm', 'New housing project, west of Katete Farm', null, null),
  ('area-46', 46, 'West of Areas 3 and 9', 'Development site, west of Area 3 and Area 9', null, null),
  ('area-47', 47, 'Chigoneka', 'Chigoneka villages', -13.9583, 33.7556),
  ('area-48', 48, 'Gulliver', 'Gulliver and Bingu National Stadium', -13.9439, 33.7532),
  ('area-49', 49, 'Maliya, Mkomachi', 'Maliya and Mkomachi villages', -13.9232, 33.749),
  ('area-50', 50, 'Mgona, Senti', 'Mgona, Mwachipha, Fumbe, Chimoka, Ng''oma and Senti villages', null, null),
  ('area-51', 51, 'North of Area 49', 'New housing area, north of Area 49', -13.9043, 33.7444),
  ('area-52', 52, 'Kamuzu Airport', 'Kamuzu International Airport (KIA)', -13.7888, 33.7808),
  ('area-53', 53, 'Airport staff housing', 'Staff housing of Kamuzu International Airport (KIA)', null, null),
  ('area-54', 54, 'East of Area 55', 'Development site, east of Area 55', null, null),
  ('area-55', 55, 'Central Poultry', 'Between Area 26 and the airport (Central Poultry)', null, null),
  ('area-56', 56, 'Mtandire', 'Mtandire Township', -13.9487, 33.7339),
  ('area-57', 57, 'Chinsapo', 'Chinsapo townships', -14.0214, 33.7246),
  ('area-58', 58, 'Old Airport', 'Air Wing, or the Old Airport area', null, null)
) as place (id, number, known_as, description, latitude, longitude)
where areas.id = place.id;

-- Two cities may both have an Area 1.
alter table public.areas
  alter column city set not null,
  drop constraint areas_name_key,
  add unique (city, name),
  add unique (city, number);
