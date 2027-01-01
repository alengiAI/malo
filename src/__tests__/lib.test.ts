import { defaultFilters, filterListings } from '@/data/filter-listings';
import { sampleAreas } from '@/data/sample-areas';
import { sampleListings } from '@/data/sample-listings';
import type { Pricing } from '@/data/types';
import { addDays, monthGrid, nightsBetween, shiftMonth, todayInMalawi } from '@/lib/dates';
import { displayPhone, normalizePhone } from '@/lib/phone';
import { areaLine, findAreas, kilometresBetween, nameFromId } from '@/lib/places';
import { isDirectMatch } from '@/lib/swap';
import { formatMoney, moveInTotal, stayTotal } from '@/lib/pricing';

// The same prices and totals as supabase/tests/access.test.mjs, so the two stay in step.
const pricing: Pricing = {
  nightly: 40000,
  weekly: 250000,
  monthly: 900000,
  rent: 600000,
  deposit: 600000,
  advanceRent: 1800000,
  viewingFee: 0,
  agentFee: 0,
  otherFees: 5000,
};

test.each([
  [2, 85000],
  [9, 335000],
  [31, 945000],
])('a stay of %i nights costs the same as on the server', (nights, total) => {
  expect(stayTotal(pricing, nights)).toBe(total);
});

test('a stay without any price or nights has no total', () => {
  expect(stayTotal({ ...pricing, nightly: null, weekly: null, monthly: null }, 3)).toBeNull();
  expect(stayTotal(pricing, 0)).toBeNull();
});

test('the move-in total does not count the first month twice', () => {
  expect(moveInTotal(pricing)).toBe(2405000);
  expect(moveInTotal({ ...pricing, advanceRent: 0 })).toBe(1205000);
  expect(formatMoney(2405000)).toBe('MK 2,405,000');
});

test.each([
  ['099 123 4567', '+265991234567'],
  ['881234567', '+265881234567'],
  ['+265 99 123 4567', '+265991234567'],
  ['00265991234567', '+265991234567'],
  ['12345', null],
  ['', null],
])('reads the phone number %p', (input, expected) => {
  expect(normalizePhone(input)).toBe(expected);
});

test('dates cross months and years correctly', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(nightsBetween('2027-02-27', '2027-03-02')).toBe(3);
  expect(shiftMonth('2026-12-01', 1)).toBe('2027-01-01');
  expect(todayInMalawi(Date.parse('2026-12-30T22:30:00Z'))).toBe('2026-12-31');
  // 1 February 2027 is a Monday.
  expect(monthGrid('2027-02-01')).toHaveLength(28);
  expect(monthGrid('2027-01-01').slice(0, 5)).toEqual([null, null, null, null, '2027-01-01']);
});

test('filters listings by mode, price and checks', () => {
  const find = (changes: object) =>
    filterListings(sampleListings, { ...defaultFilters, ...changes });
  expect(find({ mode: 'rent' }).every((item) => item.mode !== 'stay')).toBe(true);
  expect(find({ maxPrice: 60000 }).map((item) => item.id)).toEqual(['sample-3']);
  expect(find({ mode: 'rent', verifiedOnly: true }).map((item) => item.id)).not.toContain(
    'sample-7',
  );
  expect(find({ area: 'area-3' })).toEqual([]);
});

test('phone numbers are spaced for reading', () => {
  expect(displayPhone('+265991234567')).toBe('+265 991 23 45 67');
});

test('a direct swap needs both areas and both sizes to fit', () => {
  const mine = { area: 'area-18', bedrooms: 3, wantedAreas: ['area-12'], minBedrooms: 2 };
  const theirs = { area: 'area-12', bedrooms: 3, wantedAreas: ['area-18'], minBedrooms: 3 };
  expect(isDirectMatch(mine, theirs)).toBe(true);
  expect(isDirectMatch(theirs, mine)).toBe(true);
  expect(isDirectMatch(mine, { ...theirs, wantedAreas: ['area-10'] })).toBe(false);
  expect(isDirectMatch(mine, { ...theirs, area: 'area-10' })).toBe(false);
  expect(isDirectMatch(mine, { ...theirs, bedrooms: 1 })).toBe(false);
  expect(isDirectMatch({ ...mine, bedrooms: 2 }, theirs)).toBe(false);
});

test('areas are found by number, by name and by what is there', () => {
  const find = (query: string) => findAreas(sampleAreas, query).map(({ id }) => id);
  expect(find('')).toHaveLength(sampleAreas.length);
  expect(find('Area 14')).toEqual(['area-14']);
  expect(find('4')).toEqual(['area-43', 'area-47', 'area-49']);
  expect(find('19')).toEqual(['city-centre']);
  expect(find(' kawale ')).toEqual(['area-7']);
  expect(find('mchesi')).toEqual(['area-8', 'area-24']);
  expect(find('ngoma')).toEqual(['area-50']);
  expect(find('Blantyre')).toEqual([]);
});

test('an area says why it was found, and how far it is', () => {
  const byId = (id: string) => sampleAreas.find((area) => area.id === id)!;
  expect(areaLine(byId('area-24'))).toBe('Ngwenya');
  expect(areaLine(byId('area-24'), '24')).toBe('Ngwenya');
  expect(areaLine(byId('area-24'), 'mchesi')).toBe('Mchesi Hill (Ngwenya) and Area 24 township');
  const away = kilometresBetween(byId('area-25').center!, byId('city-centre').center!);
  expect(away).toBeCloseTo(9.8, 1);
  for (const { id, name } of sampleAreas) expect(nameFromId(id)).toBe(name);
});
