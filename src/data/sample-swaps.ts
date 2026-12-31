import { daysAgo, photo } from './sample-listings';
import type { SwapHome } from './types';

type Sample = Pick<
  SwapHome,
  'area' | 'propertyType' | 'bedrooms' | 'bathrooms' | 'description' | 'photos' | 'wantedAreas'
> &
  Partial<SwapHome>;

const home = (number: number, values: Sample): SwapHome => ({
  id: `sample-swap-${number}`,
  reference: `SH-${2000 + number}`,
  landmark: null,
  tenure: 'tenant',
  monthlyRent: null,
  minBedrooms: 0,
  status: 'approved',
  verificationLevel: 2,
  lastVerifiedAt: daysAgo(number + 1),
  ...values,
});

/** Invented homes, shown until a Supabase project is connected. */
export const sampleSwapHomes: SwapHome[] = [
  home(1, {
    area: 'area-12',
    landmark: 'Quiet street near the school',
    propertyType: 'house',
    bedrooms: 3,
    bathrooms: 2,
    description:
      'Family house with a shaded garden and a borehole. My work has moved, so I need to be on the other side of town before the new school term.',
    photos: [
      photo('1600596542815-ffad4c1539a9'),
      photo('1586023492125-27b2c045efd7'),
      photo('1556911220-bff31c812dba'),
    ],
    wantedAreas: ['area-18', 'area-47', 'area-49'],
    minBedrooms: 2,
    monthlyRent: 950000,
    verificationLevel: 3,
  }),
  home(2, {
    area: 'area-18',
    landmark: 'Walking distance to the hospital',
    propertyType: 'house',
    bedrooms: 3,
    bathrooms: 1,
    description: 'Solid brick house with a walled yard and room for two cars.',
    photos: [
      photo('1568605114967-8130f3a36994'),
      photo('1540518614846-7eded433c457'),
      photo('1484154218962-a197022b5858'),
    ],
    wantedAreas: ['area-12', 'area-10', 'area-43'],
    minBedrooms: 2,
    monthlyRent: 600000,
  }),
  home(3, {
    area: 'area-47',
    propertyType: 'apartment',
    bedrooms: 2,
    bathrooms: 1,
    description: 'Ground-floor flat with backup power. Best for a couple or a small family.',
    photos: [photo('1502672260266-1c1ef2d93688'), photo('1552321554-5fefe8c9ef14')],
    wantedAreas: ['area-18', 'area-12', 'area-25'],
    minBedrooms: 2,
    monthlyRent: 700000,
  }),
  home(4, {
    area: 'area-25',
    landmark: 'Close to the market',
    propertyType: 'house',
    bedrooms: 2,
    bathrooms: 1,
    description: 'Affordable home with a small garden, ten minutes from the main road.',
    photos: [photo('1570129477492-45c003edd2be'), photo('1513694203232-719a280e022f')],
    wantedAreas: ['area-47', 'area-49', 'area-18', 'area-3'],
    monthlyRent: 220000,
    verificationLevel: 1,
  }),
  home(5, {
    area: 'area-10',
    propertyType: 'house',
    bedrooms: 4,
    bathrooms: 3,
    description: 'We own this house and are looking for something smaller now the children left.',
    photos: [
      photo('1600596542815-ffad4c1539a9'),
      photo('1505691938895-1758d7feb511'),
      photo('1493809842364-78817add7ffb'),
    ].reverse(),
    wantedAreas: ['area-12', 'area-43', 'area-11', 'area-18'],
    minBedrooms: 2,
    tenure: 'owner',
    verificationLevel: 4,
  }),
  home(6, {
    area: 'area-49',
    propertyType: 'house',
    bedrooms: 3,
    bathrooms: 2,
    description: 'Newly painted with a big kitchen. The landlord is happy with a swap.',
    photos: [photo('1586023492125-27b2c045efd7'), photo('1556911220-bff31c812dba')],
    wantedAreas: ['area-25', 'area-47', 'area-12', 'city-centre'],
    minBedrooms: 2,
    monthlyRent: 480000,
  }),
];
