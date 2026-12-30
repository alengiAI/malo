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
};

export type Contact = { name: string | null; phone: string | null };

/** Everything the screens need. One version talks to Supabase, the other holds sample data. */
export type MaloApi = {
  isSample: boolean;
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
  /** Calls back with the signed-in user's id now and on every change. */
  onAuthChange(callback: (userId: string | null) => void): () => void;
  sendCode(phone: string): Promise<void>;
  verifyCode(phone: string, code: string): Promise<void>;
  getProfile(): Promise<Profile | null>;
  updateProfile(changes: { name: string; preferredContact: ContactMethod }): Promise<void>;
  requestDeletion(): Promise<void>;
  signOut(): Promise<void>;
};
