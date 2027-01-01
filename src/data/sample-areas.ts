import type { Area, City } from './types';

/**
 * A few areas for trying the app without a backend, and for its tests. The real list, with every
 * area, is in the database: see supabase/migrations.
 */
export const sampleCities: City[] = [
  { id: 'lilongwe', name: 'Lilongwe', center: { latitude: -13.9635, longitude: 33.7927 } },
];

const area = (
  number: number,
  knownAs: string,
  description: string,
  at?: [latitude: number, longitude: number],
): Area => ({
  id: `area-${number}`,
  city: 'lilongwe',
  number,
  name: `Area ${number}`,
  knownAs,
  description,
  center: at ? { latitude: at[0], longitude: at[1] } : null,
});

export const sampleAreas: Area[] = [
  area(2, 'Bwalolanjovu', 'Bwalolanjovu'),
  area(3, 'Kumayadi', 'Kumayadi', [-13.9817, 33.7619]),
  area(7, 'Kawale', 'Kawale Township', [-13.9874, 33.7961]),
  area(8, 'Biwi, Mchesi', 'Biwi and Mchesi townships', [-13.9951, 33.7882]),
  area(9, 'Munda wa CCAM', 'Munda wa CCAM, and the first airstrip', [-13.9932, 33.7594]),
  area(10, 'Nyama', 'Nyama village', [-13.9433, 33.8008]),
  area(11, 'Capital Hotel', 'Capital Hotel and residential flats', [-13.9558, 33.7962]),
  area(12, 'Mphungu', 'Mphungu village', [-13.9551, 33.8088]),
  area(14, 'MAGU campus', 'MAGU campus and residential houses', [-13.9587, 33.7789]),
  area(18, 'Chimutu, Mzeweza', 'Chimutu and Mzeweza villages', [-13.9413, 33.7804]),
  {
    ...area(19, 'Area 19', 'Area 19, the central district of City Centre', [-13.9635, 33.7927]),
    id: 'city-centre',
    name: 'City Centre',
  },
  area(24, 'Ngwenya', 'Mchesi Hill (Ngwenya) and Area 24 township', [-14.0221, 33.8007]),
  area(25, 'Kabwabwa, Bvunguti', 'Kabwabwa and Bvunguti villages', [-13.8799, 33.7653]),
  area(43, 'Tsokankamnansi', 'Tsokankamnansi village', [-13.9369, 33.8068]),
  area(47, 'Chigoneka', 'Chigoneka villages', [-13.9583, 33.7556]),
  area(49, 'Maliya, Mkomachi', 'Maliya and Mkomachi villages', [-13.9232, 33.749]),
  area(50, 'Mgona, Senti', "Mgona, Chimoka, Ng'oma and Senti villages"),
];
