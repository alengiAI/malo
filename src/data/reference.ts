type Point = { latitude: number; longitude: number };
type Area = {
  id: string;
  number: number;
  name: string;
  /** What people call it, shown next to the number. */
  knownAs: string;
  /** More names that find it in a search. */
  also?: string;
  center?: Point;
};

const area = (
  number: number,
  knownAs: string,
  { also, at }: { also?: string; at?: [latitude: number, longitude: number] } = {},
): Area => ({
  id: `area-${number}`,
  number,
  name: `Area ${number}`,
  knownAs,
  also,
  center: at && { latitude: at[0], longitude: at[1] },
});

/**
 * Every area of Lilongwe, matching the rows in the `areas` table.
 *
 * `at` is the rough middle of an area for the map, from OpenStreetMap: the area itself, or the
 * landmark it is known for. Areas that could not be placed have none, and are left off the map.
 */
const allAreas: Area[] = [
  area(1, 'Falls Estate', { at: [-14.0004, 33.7776] }),
  area(2, 'Bwalolanjovu', { also: 'Bwalo la Njobvu' }),
  area(3, 'Kumayadi', { at: [-13.9817, 33.7619] }),
  area(4, 'Namgwagwa', { also: 'British Commercial Area' }),
  area(5, 'Kalengamadzi', { also: 'Maula Forest' }),
  area(6, 'Chilambula, Mvuwu', { also: 'Msandula, Maula Prison', at: [-13.9696, 33.768] }),
  area(7, 'Kawale', { at: [-13.9874, 33.7961] }),
  area(8, 'Biwi, Mchesi', { at: [-13.9951, 33.7882] }),
  area(9, 'Munda wa CCAM', { also: 'First airstrip', at: [-13.9932, 33.7594] }),
  area(10, 'Nyama', { at: [-13.9433, 33.8008] }),
  area(11, 'Capital Hotel', { at: [-13.9558, 33.7962] }),
  area(12, 'Mphungu', { at: [-13.9551, 33.8088] }),
  area(13, 'Market, City Landscape', { at: [-13.9688, 33.7972] }),
  area(14, 'MAGU campus', { at: [-13.9587, 33.7789] }),
  area(15, 'Mkwichi', { at: [-13.9616, 33.7686] }),
  area(16, 'Bank district', { also: 'Reserve Bank', at: [-13.9631, 33.7895] }),
  area(17, 'Kamuzu Institute of Sports', { at: [-13.9739, 33.8101] }),
  area(18, 'Chimutu, Mzeweza', { at: [-13.9413, 33.7804] }),
  {
    // Listings already use this id, and people say the name more than the number.
    id: 'city-centre',
    number: 19,
    name: 'City Centre',
    knownAs: 'Area 19',
    center: { latitude: -13.9635, longitude: 33.7927 },
  },
  area(20, 'Capital Hill', { at: [-13.947, 33.7907] }),
  area(21, 'Chilinde, Chiwoko', { also: 'Kaliyeka', at: [-13.9909, 33.808] }),
  area(22, 'Chipasula', { also: 'Ali Mpango' }),
  area(23, ''),
  area(24, 'Ngwenya', { also: 'Mchesi Hill', at: [-14.0221, 33.8007] }),
  area(25, 'Kabwabwa, Bvunguti', { at: [-13.8799, 33.7653] }),
  area(26, 'Kanengo Northgate'),
  area(27, 'Daeyang Hospital', { also: 'Kanengo', at: [-13.8845, 33.8053] }),
  area(28, "Mtu'ombokwa", { also: 'Kanengo Roberts', at: [-13.9108, 33.7843] }),
  area(29, 'Alimaunde, Kanengo', { also: 'Kanengo Industrial Park', at: [-13.8938, 33.802] }),
  area(30, 'Kamphambe', { also: 'Police Headquarters', at: [-13.9284, 33.7874] }),
  area(31, 'BICC', { also: 'Bingu Conference Centre', at: [-13.9543, 33.7931] }),
  area(32, 'Sanctuary', { also: 'Forest reserve, Wildlife sanctuary', at: [-13.9722, 33.7839] }),
  area(33, 'Kamuzu Central Hospital', { also: 'KCH', at: [-13.9769, 33.7857] }),
  area(34, 'West of Kamuzu Institute'),
  area(35, 'Kalonga', { also: 'Kamuzu Barracks', at: [-13.9825, 33.8232] }),
  area(36, 'Kaondo, Mitengo', {
    also: 'Kaphiri, Phwetekere, Mwenyekondo',
    at: [-14.0203, 33.7767],
  }),
  area(37, 'Malangalanga', { at: [-13.9944, 33.7767] }),
  area(38, '6 Miles, Chiweza', { also: 'Six Miles, Buluzi, Tchoyo', at: [-14.0436, 33.783] }),
  area(39, 'Chatata'),
  area(40, 'Diplomatic district', { also: 'Embassy district', at: [-13.96, 33.7877] }),
  area(41, 'East of Area 12'),
  area(42, 'Chilembwe Road'),
  area(43, 'Tsokankamnansi', { at: [-13.9369, 33.8068] }),
  area(44, 'Kauma', { also: 'State Palace, State House', at: [-13.9486, 33.8314] }),
  area(45, 'Katete Farm'),
  area(46, 'West of Areas 3 and 9'),
  area(47, 'Chigoneka', { at: [-13.9583, 33.7556] }),
  area(48, 'Gulliver', { also: 'Bingu National Stadium', at: [-13.9439, 33.7532] }),
  area(49, 'Maliya, Mkomachi', { at: [-13.9232, 33.749] }),
  area(50, 'Mgona, Senti', { also: "Mwachipha, Fumbe, Chimoka, Ng'oma" }),
  area(51, 'North of Area 49', { at: [-13.9043, 33.7444] }),
  area(52, 'Kamuzu Airport', {
    also: 'Kamuzu International Airport, KIA',
    at: [-13.7888, 33.7808],
  }),
  area(53, 'Airport staff housing', { also: 'KIA' }),
  area(54, 'East of Area 55'),
  area(55, 'Central Poultry'),
  area(56, 'Mtandire', { at: [-13.9487, 33.7339] }),
  area(57, 'Chinsapo', { at: [-14.0214, 33.7246] }),
  area(58, 'Old Airport', { also: 'Air Wing' }),
];

const byId = new Map(allAreas.map((item) => [item.id, item]));

export const areas = allAreas.map((item) => item.id);
export const areaName = (id: string) => byId.get(id)?.name ?? id;
export const areaCenter = (id: string) => byId.get(id)?.center;

/** Shown first when someone chooses an area, so the list does not start with all of them. */
export const popularAreas = [3, 9, 10, 12, 15, 18, 25, 43, 47, 49].map(
  (number) => `area-${number}`,
);

/** Lower case, without the marks and spaces that people leave out when they type. */
const plain = (text: string) =>
  text.toLowerCase().replace(/['’,]/g, '').trim().replace(/\s+/g, ' ');

const hasWord = (text: string, start: string) => ` ${plain(text)}`.includes(` ${start}`);

/** The name next to the number: the one being searched for, if that is another one. */
export function areaKnownAs(id: string, query = '') {
  const { knownAs = '', also = '' } = byId.get(id) ?? {};
  const wanted = plain(query);
  if (!wanted || hasWord(knownAs, wanted)) return knownAs;
  return also.split(', ').find((name) => hasWord(name, wanted)) || knownAs;
}

/** Finds areas by number ("47", "area 47") or by the start of any word in their names. */
export function findAreas(query: string) {
  const wanted = plain(query);
  if (!wanted) return areas;
  const number = /^(?:area ?)?(\d+)$/.exec(wanted)?.[1];
  if (number) {
    return allAreas.filter((item) => `${item.number}`.startsWith(number)).map(({ id }) => id);
  }
  return allAreas
    .filter(({ name, knownAs, also = '' }) => hasWord(`${name} ${knownAs} ${also}`, wanted))
    .map(({ id }) => id);
}

export const propertyTypes = ['house', 'apartment', 'room', 'guest-house', 'studio'] as const;
