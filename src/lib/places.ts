import type { Area, Point } from '@/data/types';

/** Lower case, without the marks and spaces that people leave out when they type. */
const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’,()]/g, '')
    .trim()
    .replace(/\s+/g, ' ');

const hasWord = (text: string, start: string) => ` ${plain(text)}`.includes(` ${start}`);

/** Finds areas by number ("47", "area 47") or by the start of any word in what is known of them. */
export function findAreas(areas: Area[], query: string) {
  const wanted = plain(query);
  if (!wanted) return areas;
  const number = /^(?:area ?)?(\d+)$/.exec(wanted)?.[1];
  return areas.filter((area) =>
    number
      ? `${area.number ?? ''}`.startsWith(number)
      : hasWord(`${area.name} ${area.knownAs} ${area.description}`, wanted),
  );
}

/** The line under an area's name. It is the longer one when only that says why it was found. */
export function areaLine({ name, knownAs, description }: Area, query = '') {
  const wanted = plain(query);
  return hasWord(`${name} ${knownAs}`, wanted) || !hasWord(description, wanted)
    ? knownAs
    : description;
}

/** Used for a moment, until the areas have arrived: 'area-14' is Area 14. */
export const nameFromId = (id: string) =>
  id
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

/** In a straight line, which is close enough to tell near from far. */
export function kilometresBetween(a: Point, b: Point) {
  const radians = Math.PI / 180;
  const x = (b.longitude - a.longitude) * Math.cos(((a.latitude + b.latitude) / 2) * radians);
  const y = b.latitude - a.latitude;
  return Math.hypot(x, y) * radians * 6371;
}
