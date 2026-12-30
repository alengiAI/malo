/** Dates without a time are 'YYYY-MM-DD' strings, so time zones cannot shift them. */
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const DAYS = 'Sun Mon Tue Wed Thu Fri Sat'.split(' ');

const parse = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);

/** Malawi is always two hours ahead of UTC. */
export const todayInMalawi = (now = Date.now()) =>
  new Date(now + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);

export function addDays(iso: string, days: number) {
  const date = parse(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export const nightsBetween = (from: string, to: string) =>
  Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);

export function formatDate(iso: string) {
  const date = parse(iso);
  return `${DAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

export const formatDay = (iso: string) => {
  const date = parse(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

/** A month as weeks starting on Monday; empty cells are null. */
export function monthGrid(monthStart: string): (string | null)[] {
  const first = parse(monthStart);
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => addDays(monthStart, i)),
  ];
  return [...cells, ...Array<null>((7 - (cells.length % 7)) % 7).fill(null)];
}

export function shiftMonth(monthStart: string, by: number) {
  const date = parse(monthStart);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + by, 1))
    .toISOString()
    .slice(0, 10);
}

export const monthTitle = (monthStart: string) =>
  `${MONTHS[parse(monthStart).getUTCMonth()]} ${monthStart.slice(0, 4)}`;
