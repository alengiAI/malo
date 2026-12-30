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
