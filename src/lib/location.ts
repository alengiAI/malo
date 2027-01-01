import type { Point } from '@/data/types';

/**
 * A point near the middle of an area. It is moved by a small fixed amount so pins do not
 * overlap, and it never shows the real address.
 */
export function approximatePoint(id: string, center: Point | null | undefined) {
  if (!center) return null;
  const seed = [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);
  const angle = (seed % 360) * (Math.PI / 180);
  return {
    latitude: center.latitude + Math.sin(angle) * 0.0022,
    longitude: center.longitude + Math.cos(angle) * 0.0022,
  };
}
