export type SearchMode = 'stay' | 'rent';

export type Pricing = {
  nightly: number | null;
  weekly: number | null;
  monthly: number | null;
  rent: number | null;
  deposit: number;
  /** Total rent paid before moving in, including the first month. */
  advanceRent: number;
  viewingFee: number;
  agentFee: number;
  otherFees: number;
};

export type Listing = {
  id: string;
  reference: string;
  title: string;
  mode: SearchMode | 'both';
  propertyType: string;
  area: string;
  landmark: string | null;
  description: string;
  bedrooms: number;
  bathrooms: number;
  maxGuests: number | null;
  listedBy: 'owner' | 'representative';
  availableFrom: string | null;
  verificationLevel: number;
  lastVerifiedAt: string | null;
  photos: string[];
  amenities: string[];
  pricing: Pricing;
};

export type Filters = {
  mode: SearchMode;
  area: string | null;
  propertyType: string | null;
  minBedrooms: number;
  maxPrice: number | null;
  verifiedOnly: boolean;
};

export type RequestStatus =
  'pending' | 'accepted' | 'rejected' | 'rescheduled' | 'cancelled' | 'completed';

export type TimeSlot = 'morning' | 'afternoon' | 'evening';

type RequestBase = {
  id: string;
  reference: string;
  listingId: string;
  listingTitle: string;
  photo: string | null;
  status: RequestStatus;
  createdAt: string;
};

export type MaloRequest =
  | (RequestBase & {
      kind: 'booking';
      checkIn: string;
      checkOut: string;
      guests: number;
      quotedTotal: number;
    })
  | (RequestBase & { kind: 'viewing'; date: string; time: TimeSlot });

export type ContactMethod = 'whatsapp' | 'call' | 'sms';

export type Profile = {
  id: string;
  name: string | null;
  phone: string;
  preferredContact: ContactMethod;
  deletionRequested: boolean;
  isAdmin: boolean;
};

export type Contact = { name: string | null; phone: string | null };

export type SwapHome = {
  id: string;
  reference: string;
  area: string;
  landmark: string | null;
  propertyType: string;
  bedrooms: number;
  bathrooms: number;
  description: string;
  tenure: 'owner' | 'tenant';
  /** What a tenant pays now. */
  monthlyRent: number | null;
  photos: string[];
  /** Areas the resident wants to move to. */
  wantedAreas: string[];
  minBedrooms: number;
  status: 'pending' | 'approved' | 'rejected' | 'paused' | 'swapped';
  verificationLevel: number;
  lastVerifiedAt: string | null;
};

/** A swap home as the team sees it, with the resident to call. */
export type HomeToCheck = SwapHome & {
  owner: Contact;
  /** Sent back with the decision, so nobody approves a home that has changed meanwhile. */
  updatedAt: string;
};

export type Report = {
  id: string;
  targetType: 'listing' | 'swap_home' | 'user';
  targetId: string;
  /** Empty when the reported thing has been removed. */
  title: string | null;
  category: string;
  createdAt: string;
};

export type HomeDecision = { home: HomeToCheck } & (
  { approve: true; level: number } | { approve: false; note: string }
);

export type SwapHomeInput = Omit<
  SwapHome,
  'id' | 'reference' | 'status' | 'verificationLevel' | 'lastVerifiedAt'
>;

export type SwapProposal = {
  id: string;
  reference: string;
  direction: 'sent' | 'received';
  theirs: SwapHome;
  message: string;
  status: Exclude<RequestStatus, 'rescheduled'>;
  iConfirmed: boolean;
  theyConfirmed: boolean;
  createdAt: string;
};

/** Everything the screens need. One version talks to Supabase, the other holds sample data. */
export type Point = { latitude: number; longitude: number };
export type City = { id: string; name: string; center: Point };
export type Area = {
  id: string;
  city: string;
  number: number | null;
  name: string;
  /** What people call it, shown next to the number. */
  knownAs: string;
  description: string;
  /** The rough middle, or nothing when it could not be placed on the map. */
  center: Point | null;
};

export type MaloApi = {
  isSample: boolean;
  getPlaces(): Promise<{ cities: City[]; areas: Area[] }>;
  searchListings(filters: Filters): Promise<Listing[]>;
  getListing(id: string): Promise<Listing | null>;
  getSavedListings(): Promise<Listing[]>;
  setSaved(listingId: string, saved: boolean): Promise<void>;
  getContact(listingId: string): Promise<Contact>;
  requestBooking(input: {
    listingId: string;
    checkIn: string;
    checkOut: string;
    guests: number;
  }): Promise<string>;
  requestViewing(input: { listingId: string; date: string; time: TimeSlot }): Promise<string>;
  getRequests(): Promise<MaloRequest[]>;
  cancelRequest(id: string): Promise<void>;
  reportListing(listingId: string, category: string): Promise<void>;
  /** Homes other residents have open to swap. */
  getSwapHomes(): Promise<SwapHome[]>;
  getSwapHome(id: string): Promise<SwapHome | null>;
  getMySwapHome(): Promise<SwapHome | null>;
  /** New photos are files on the phone, kept ones are the addresses already in use. */
  saveSwapHome(input: SwapHomeInput): Promise<void>;
  setSwapPaused(paused: boolean): Promise<void>;
  getSwapProposals(): Promise<SwapProposal[]>;
  proposeSwap(homeId: string, message: string): Promise<string>;
  answerSwap(proposalId: string, accept: boolean): Promise<void>;
  cancelSwap(proposalId: string): Promise<void>;
  confirmSwap(proposalId: string): Promise<void>;
  getSwapContact(proposalId: string): Promise<Contact>;
  reportSwapHome(homeId: string, category: string): Promise<void>;
  /** Why the team turned my home down, when they did. */
  getMySwapNote(): Promise<string | null>;
  /** For admins only. The database refuses everyone else. */
  getHomesToCheck(): Promise<HomeToCheck[]>;
  getHomeToCheck(id: string): Promise<HomeToCheck | null>;
  decideHome(decision: HomeDecision): Promise<void>;
  getReports(): Promise<Report[]>;
  closeReport(id: string): Promise<void>;
  /** Calls back with the signed-in user's id now and on every change. */
  onAuthChange(callback: (userId: string | null) => void): () => void;
  signIn(phone: string, password: string): Promise<void>;
  /** Codes are only for new accounts and forgotten passwords. */
  sendCode(phone: string, purpose: 'create' | 'reset'): Promise<void>;
  /** Signs the person in, so the password they chose can be saved next. */
  verifyCode(phone: string, code: string): Promise<void>;
  setPassword(password: string): Promise<void>;
  /** For someone already signed in. Refused when the current password is wrong. */
  changePassword(current: string, next: string): Promise<void>;
  getProfile(): Promise<Profile | null>;
  updateProfile(changes: { name?: string; preferredContact?: ContactMethod }): Promise<void>;
  requestDeletion(): Promise<void>;
  signOut(): Promise<void>;
};
