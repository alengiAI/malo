import { nightsBetween } from '@/lib/dates';
import { stayTotal } from '@/lib/pricing';

import { filterListings } from './filter-listings';
import { sampleListings } from './sample-listings';
import type { Listing, MaloApi, MaloRequest, Profile } from './types';

export const SAMPLE_CODE = '123456';

/** Keeps everything in memory, so the whole app can be tried without a backend. */
export function createSampleApi(): MaloApi {
  let profile: Profile | null = null;
  const saved = new Set<string>();
  let requests: MaloRequest[] = [];
  const listeners = new Set<(userId: string | null) => void>();
  const notify = () => listeners.forEach((listener) => listener(profile?.id ?? null));

  function find(id: string): Listing {
    const listing = sampleListings.find((item) => item.id === id);
    if (!listing) throw new Error('Listing not found');
    return listing;
  }

  function add(kind: 'booking' | 'viewing', listingId: string) {
    const listing = find(listingId);
    const number = 1001 + requests.length;
    return {
      id: `sample-request-${number}`,
      reference: `${kind === 'booking' ? 'BK' : 'VW'}-${number}`,
      listingId,
      listingTitle: listing.title,
      photo: listing.photos[0] ?? null,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
  }

  return {
    isSample: true,
    searchListings: async (filters) => filterListings(sampleListings, filters),
    getListing: async (id) => sampleListings.find((item) => item.id === id) ?? null,
    getSavedListings: async () => sampleListings.filter((item) => saved.has(item.id)),
    setSaved: async (id, isSaved) => {
      if (isSaved) saved.add(id);
      else saved.delete(id);
    },
    getContact: async () => ({ name: 'Sample host', phone: null }),
    requestBooking: async ({ listingId, checkIn, checkOut, guests }) => {
      const quotedTotal = stayTotal(find(listingId).pricing, nightsBetween(checkIn, checkOut)) ?? 0;
      const request = add('booking', listingId);
      requests = [
        { ...request, kind: 'booking', checkIn, checkOut, guests, quotedTotal },
        ...requests,
      ];
      return request.reference;
    },
    requestViewing: async ({ listingId, date, time }) => {
      const request = add('viewing', listingId);
      requests = [{ ...request, kind: 'viewing', date, time }, ...requests];
      return request.reference;
    },
    getRequests: async () => requests,
    cancelRequest: async (id) => {
      requests = requests.map((item) => (item.id === id ? { ...item, status: 'cancelled' } : item));
    },
    reportListing: async () => {},
    onAuthChange: (callback) => {
      listeners.add(callback);
      callback(profile?.id ?? null);
      return () => listeners.delete(callback);
    },
    sendCode: async () => {},
    verifyCode: async (phone, code) => {
      if (code !== SAMPLE_CODE) throw new Error('Wrong code');
      profile = {
        id: 'sample-user',
        name: null,
        phone,
        preferredContact: 'whatsapp',
        deletionRequested: false,
      };
      notify();
    },
    getProfile: async () => profile,
    updateProfile: async (changes) => {
      if (profile) profile = { ...profile, ...changes };
    },
    requestDeletion: async () => {
      if (profile) profile = { ...profile, deletionRequested: true };
    },
    signOut: async () => {
      profile = null;
      saved.clear();
      requests = [];
      notify();
    },
  };
}
