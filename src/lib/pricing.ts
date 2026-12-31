import type { Listing, Pricing, SearchMode } from '@/data/types';

export const formatMoney = (amount: number) =>
  `MK ${Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

/** Short form for map pins: 65k, 2.2m. */
export function shortMoney(amount: number) {
  const trim = (value: number) => value.toFixed(1).replace(/\.0$/, '');
  return amount >= 1_000_000 ? `${trim(amount / 1_000_000)}m` : `${trim(amount / 1000)}k`;
}

/** How much cheaper a longer stay is per night, as a whole percentage. */
export function longStaySaving(p: Pricing, unit: 'weekly' | 'monthly') {
  const total = p[unit];
  if (!p.nightly || !total) return 0;
  return Math.max(0, Math.round((1 - total / (unit === 'weekly' ? 7 : 30) / p.nightly) * 100));
}

/**
 * Estimate shown before sending a request. The server works out the real total:
 * keep this in step with stay_total() in the first database migration.
 */
export function stayTotal(p: Pricing, nights: number): number | null {
  const nightly =
    p.nightly ?? (p.weekly !== null ? p.weekly / 7 : p.monthly !== null ? p.monthly / 30 : null);
  if (nightly === null || nights < 1) return null;
  const weekly = p.weekly ?? nightly * 7;
  const monthly = p.monthly ?? (weekly / 7) * 30;
  const rest = nights % 30;
  const total =
    Math.floor(nights / 30) * monthly +
    Math.floor(rest / 7) * weekly +
    (rest % 7) * nightly +
    p.otherFees;
  return Math.ceil(Number(total.toFixed(4)));
}

/** What a renter pays before getting the keys. */
export function moveInTotal(p: Pricing): number {
  return (p.advanceRent || p.rent || 0) + p.deposit + p.viewingFee + p.agentFee + p.otherFees;
}

export type PriceUnit = 'night' | 'week' | 'month';

export function headlinePrice(
  p: Pricing,
  mode: SearchMode,
): { amount: number; unit: PriceUnit } | null {
  if (mode === 'rent') return p.rent === null ? null : { amount: p.rent, unit: 'month' };
  if (p.nightly !== null) return { amount: p.nightly, unit: 'night' };
  if (p.weekly !== null) return { amount: p.weekly, unit: 'week' };
  return p.monthly === null ? null : { amount: p.monthly, unit: 'month' };
}

export const supportsMode = (listing: Listing, mode: SearchMode) =>
  listing.mode === 'both' || listing.mode === mode;
