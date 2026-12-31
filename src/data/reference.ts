/** Matches the reference rows added by the first database migration. */
export const areas = [
  'area-3',
  'area-9',
  'area-10',
  'area-11',
  'area-12',
  'area-15',
  'area-18',
  'area-25',
  'area-43',
  'area-47',
  'area-49',
  'city-centre',
] as const;

export const areaName = (id: string) =>
  id === 'city-centre' ? 'City Centre' : id.replace('area-', 'Area ');

export const propertyTypes = ['house', 'apartment', 'room', 'guest-house', 'studio'] as const;

/**
 * Rough centre of each area, from OpenStreetMap, for the map. Areas 11 and 15 were not
 * found there, so theirs are estimates to confirm.
 */
export const areaCenters: Record<string, { latitude: number; longitude: number }> = {
  'area-3': { latitude: -13.9817, longitude: 33.7619 },
  'area-9': { latitude: -13.9932, longitude: 33.7594 },
  'area-10': { latitude: -13.9433, longitude: 33.8008 },
  'area-11': { latitude: -13.9502, longitude: 33.7965 },
  'area-12': { latitude: -13.9551, longitude: 33.8088 },
  'area-15': { latitude: -13.9345, longitude: 33.765 },
  'area-18': { latitude: -13.9413, longitude: 33.7804 },
  'area-25': { latitude: -13.8799, longitude: 33.7653 },
  'area-43': { latitude: -13.9369, longitude: 33.8068 },
  'area-47': { latitude: -13.9583, longitude: 33.7556 },
  'area-49': { latitude: -13.9232, longitude: 33.749 },
  'city-centre': { latitude: -13.9635, longitude: 33.7927 },
};
