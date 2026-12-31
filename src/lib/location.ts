import { areaCenters } from '@/data/reference';
import type { Listing } from '@/data/types';

/**
 * A point near the middle of the listing's area. It is moved by a small fixed amount
 * so pins do not overlap, and it never shows the real address.
 */
export function approximatePoint(listing: Listing) {
  const center = areaCenters[listing.area];
  if (!center) return null;
  const seed = [...listing.id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);
  const angle = (seed % 360) * (Math.PI / 180);
  return {
    latitude: center.latitude + Math.sin(angle) * 0.0022,
    longitude: center.longitude + Math.cos(angle) * 0.0022,
  };
}
