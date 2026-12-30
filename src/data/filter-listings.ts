import { headlinePrice, supportsMode } from '@/lib/pricing';

import type { Filters, Listing } from './types';

export const defaultFilters: Filters = {
  mode: 'stay',
  area: null,
  propertyType: null,
  minBedrooms: 0,
  maxPrice: null,
  verifiedOnly: false,
};

/** "Verified" means at least the details were checked, not only the phone number. */
export const VERIFIED_LEVEL = 2;

export function filterListings(listings: Listing[], filters: Filters) {
  return listings.filter((listing) => {
    const price = headlinePrice(listing.pricing, filters.mode);
    return (
      supportsMode(listing, filters.mode) &&
      price !== null &&
      (!filters.area || listing.area === filters.area) &&
      (!filters.propertyType || listing.propertyType === filters.propertyType) &&
      listing.bedrooms >= filters.minBedrooms &&
      (filters.maxPrice === null || price.amount <= filters.maxPrice) &&
      (!filters.verifiedOnly || listing.verificationLevel >= VERIFIED_LEVEL)
    );
  });
}

export const countFilters = (f: Filters) =>
  [f.propertyType, f.minBedrooms > 0, f.maxPrice !== null, f.verifiedOnly].filter(Boolean).length;
