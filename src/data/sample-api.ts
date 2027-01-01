import { nightsBetween } from '@/lib/dates';
import { codedError } from '@/lib/errors';
import { stayTotal } from '@/lib/pricing';
import { isDirectMatch } from '@/lib/swap';

import { filterListings } from './filter-listings';
import { sampleAreas, sampleCities } from './sample-areas';
import { sampleListings } from './sample-listings';
import { sampleSwapHomes } from './sample-swaps';
import type {
  HomeToCheck,
  Listing,
  MaloApi,
  MaloRequest,
  Profile,
  Report,
  SwapHome,
  SwapProposal,
} from './types';

export const SAMPLE_CODE = '123456';
/** How long an invented resident takes to answer a proposal. */
export const SAMPLE_REPLY_MS = 6000;

/** Keeps everything in memory, so the whole app can be tried without a backend. */
export function createSampleApi(): MaloApi {
  let profile: Profile | null = null;
  const passwords = new Map<string, string>();
  const saved = new Set<string>();
  let requests: MaloRequest[] = [];
  let myHome: SwapHome | null = null;
  let proposals: SwapProposal[] = [];
  // One invented home and report, so the team's screens can be tried too.
  let toCheck: HomeToCheck[] = [
    {
      ...sampleSwapHomes[0],
      id: 'sample-check-1',
      reference: 'SH-2100',
      status: 'pending',
      verificationLevel: 0,
      lastVerifiedAt: null,
      owner: { name: 'Sample resident', phone: null },
      updatedAt: new Date().toISOString(),
    },
  ];
  let reports: Report[] = [
    {
      id: 'sample-report-1',
      targetType: 'listing',
      targetId: 'sample-2',
      title: 'Modern family house with walled yard',
      category: 'wrong_details',
      createdAt: new Date().toISOString(),
    },
  ];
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

  function addProposal(direction: SwapProposal['direction'], theirs: SwapHome, message: string) {
    const number = 1001 + proposals.length;
    const proposal: SwapProposal = {
      id: `sample-proposal-${number}`,
      reference: `SW-${number}`,
      direction,
      theirs,
      message,
      status: 'pending',
      iConfirmed: false,
      theyConfirmed: false,
      createdAt: new Date().toISOString(),
    };
    proposals = [proposal, ...proposals];
    return proposal;
  }

  function changeProposal(id: string, change: (item: SwapProposal) => Partial<SwapProposal>) {
    proposals = proposals.map((item) => (item.id === id ? { ...item, ...change(item) } : item));
  }

  function enter(phone: string) {
    profile = {
      id: 'sample-user',
      name: null,
      phone,
      preferredContact: 'whatsapp',
      deletionRequested: false,
      isAdmin: true,
    };
    notify();
  }

  return {
    isSample: true,
    getPlaces: async () => ({ cities: sampleCities, areas: sampleAreas }),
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
    getSwapHomes: async () =>
      sampleSwapHomes.filter(
        (home) =>
          !proposals.some((item) => item.theirs.id === home.id && item.status === 'completed'),
      ),
    getSwapHome: async (id) =>
      [...sampleSwapHomes, ...toCheck].find((home) => home.id === id) ?? null,
    getMySwapHome: async () => myHome,
    saveSwapHome: async (input) => {
      const first = myHome === null;
      myHome = {
        id: 'sample-swap-mine',
        reference: 'SH-2000',
        verificationLevel: 1,
        lastVerifiedAt: null,
        ...input,
        status: 'approved',
      };
      // Let the person see what it is like when someone writes to them.
      const match = sampleSwapHomes.find((home) => isDirectMatch(myHome!, home));
      if (first && match) {
        addProposal('received', match, 'Your place looks right for us. Could we visit this week?');
      }
    },
    setSwapPaused: async (paused) => {
      if (myHome) myHome = { ...myHome, status: paused ? 'paused' : 'approved' };
    },
    getSwapProposals: async () => {
      proposals = proposals.map((item) =>
        item.direction === 'sent' &&
        item.status === 'pending' &&
        Date.now() - Date.parse(item.createdAt) > SAMPLE_REPLY_MS
          ? { ...item, status: 'accepted' }
          : item,
      );
      return proposals;
    },
    proposeSwap: async (homeId, message) => {
      const theirs = sampleSwapHomes.find((home) => home.id === homeId);
      if (!theirs) throw new Error('Home not found');
      return addProposal('sent', theirs, message).reference;
    },
    answerSwap: async (id, accept) =>
      changeProposal(id, () => ({ status: accept ? 'accepted' : 'rejected' })),
    cancelSwap: async (id) => changeProposal(id, () => ({ status: 'cancelled' })),
    // The invented resident agrees as soon as you do.
    confirmSwap: async (id) => {
      changeProposal(id, () => ({ status: 'completed', iConfirmed: true, theyConfirmed: true }));
      proposals = proposals.map((item) =>
        item.status === 'pending' || item.status === 'accepted'
          ? { ...item, status: 'cancelled' }
          : item,
      );
      if (myHome) myHome = { ...myHome, status: 'swapped' };
    },
    getSwapContact: async () => ({ name: 'Sample resident', phone: null }),
    reportSwapHome: async () => {},
    getMySwapNote: async () => null,
    getHomesToCheck: async () => toCheck,
    getHomeToCheck: async (id) => toCheck.find((home) => home.id === id) ?? null,
    decideHome: async ({ home }) => {
      toCheck = toCheck.filter((item) => item.id !== home.id);
    },
    getReports: async () => reports,
    closeReport: async (id) => {
      reports = reports.filter((item) => item.id !== id);
    },
    onAuthChange: (callback) => {
      listeners.add(callback);
      callback(profile?.id ?? null);
      return () => listeners.delete(callback);
    },
    signIn: async (phone, password) => {
      if (passwords.get(phone) !== password) {
        throw codedError('Invalid login credentials', 'invalid_credentials');
      }
      enter(phone);
    },
    sendCode: async (phone, purpose) => {
      if (purpose === 'reset' && !passwords.has(phone)) {
        throw codedError('Signups not allowed for otp', 'otp_disabled');
      }
    },
    setPassword: async (password) => {
      if (profile) passwords.set(profile.phone, password);
    },
    verifyCode: async (phone, code) => {
      if (code !== SAMPLE_CODE) throw codedError('Wrong code', 'otp_expired');
      enter(phone);
    },
    changePassword: async (current, next) => {
      if (!profile || passwords.get(profile.phone) !== current) {
        throw codedError('Invalid login credentials', 'invalid_credentials');
      }
      passwords.set(profile.phone, next);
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
      myHome = null;
      proposals = [];
      notify();
    },
  };
}
