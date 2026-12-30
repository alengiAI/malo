import type { SupabaseClient } from '@supabase/supabase-js';

import { headlinePrice } from '@/lib/pricing';

import { VERIFIED_LEVEL } from './filter-listings';
import type { Listing, MaloApi, MaloRequest, Profile } from './types';

const LISTING_COLUMNS = `id, reference, title, mode, property_type, area, landmark, description,
  bedrooms, bathrooms, max_guests, listed_by, available_from, verification_level, last_verified_at,
  pricing!inner (nightly_price, weekly_price, monthly_price, monthly_rent, deposit, advance_rent,
    viewing_fee, agent_fee, other_fees),
  property_media (url, type, sort_order), property_amenities (amenity_id)`;

const REQUEST_LISTING = 'properties (title, property_media (url, type, sort_order))';

type Row = Record<string, any>;

const photosOf = (row: Row | null): string[] =>
  [...(row?.property_media ?? [])]
    .filter((item: Row) => item.type === 'photo')
    .sort((a: Row, b: Row) => a.sort_order - b.sort_order)
    .map((item: Row) => item.url);

export function toListing(row: Row): Listing {
  const price = Array.isArray(row.pricing) ? row.pricing[0] : row.pricing;
  return {
    id: row.id,
    reference: row.reference,
    title: row.title,
    mode: row.mode,
    propertyType: row.property_type,
    area: row.area,
    landmark: row.landmark,
    description: row.description,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    maxGuests: row.max_guests,
    listedBy: row.listed_by,
    availableFrom: row.available_from,
    verificationLevel: row.verification_level,
    lastVerifiedAt: row.last_verified_at,
    photos: photosOf(row),
    amenities: (row.property_amenities ?? []).map((item: Row) => item.amenity_id),
    pricing: {
      nightly: price.nightly_price,
      weekly: price.weekly_price,
      monthly: price.monthly_price,
      rent: price.monthly_rent,
      deposit: price.deposit,
      advanceRent: price.advance_rent,
      viewingFee: price.viewing_fee,
      agentFee: price.agent_fee,
      otherFees: price.other_fees,
    },
  };
}

function check<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

export function createSupabaseApi(db: SupabaseClient): MaloApi {
  const userId = async () => (await db.auth.getSession()).data.session?.user.id ?? null;

  return {
    isSample: false,

    async searchListings(filters) {
      let query = db
        .from('properties')
        .select(LISTING_COLUMNS)
        // Owners can also read their own unapproved listings, so ask for approved ones only.
        .eq('status', 'approved')
        .in('mode', [filters.mode, 'both'])
        .gte('bedrooms', filters.minBedrooms)
        .order('last_verified_at', { ascending: false, nullsFirst: false })
        .limit(100);
      if (filters.area) query = query.eq('area', filters.area);
      if (filters.propertyType) query = query.eq('property_type', filters.propertyType);
      if (filters.verifiedOnly) query = query.gte('verification_level', VERIFIED_LEVEL);
      if (filters.mode === 'rent' && filters.maxPrice !== null) {
        query = query.lte('pricing.monthly_rent', filters.maxPrice);
      }
      const listings = (check(await query) as Row[]).map(toListing);
      return listings.filter((listing) => {
        const price = headlinePrice(listing.pricing, filters.mode);
        return price !== null && (filters.maxPrice === null || price.amount <= filters.maxPrice);
      });
    },

    async getListing(id) {
      const row = check(
        await db.from('properties').select(LISTING_COLUMNS).eq('id', id).maybeSingle(),
      );
      return row ? toListing(row) : null;
    },

    async getSavedListings() {
      const rows = check(
        await db
          .from('saved_listings')
          .select(`created_at, properties!inner (${LISTING_COLUMNS})`)
          .order('created_at', { ascending: false }),
      ) as Row[];
      return rows.map((row) => toListing(row.properties));
    },

    async setSaved(listingId, saved) {
      if (saved) {
        const { error } = await db.from('saved_listings').insert({ property_id: listingId });
        // 23505: it was already saved.
        if (error && error.code !== '23505') throw new Error(error.message);
      } else {
        check(await db.from('saved_listings').delete().eq('property_id', listingId));
      }
    },

    async getContact(listingId) {
      const rows = check(await db.rpc('listing_contact', { property_id: listingId })) as Row[];
      return { name: rows[0]?.name ?? null, phone: rows[0]?.phone ?? null };
    },

    async requestBooking({ listingId, checkIn, checkOut, guests }) {
      const row = check(
        await db.rpc('request_booking', {
          property_id: listingId,
          check_in: checkIn,
          check_out: checkOut,
          guests,
        }),
      ) as Row;
      return row.reference;
    },

    async requestViewing({ listingId, date, time }) {
      const row = check(
        await db.rpc('request_viewing', {
          property_id: listingId,
          preferred_date: date,
          preferred_time: time,
        }),
      ) as Row;
      return row.reference;
    },

    async getRequests() {
      const id = await userId();
      if (!id) return [];
      const [bookings, viewings] = await Promise.all([
        db.from('booking_requests').select(`*, ${REQUEST_LISTING}`).eq('guest_id', id),
        db.from('viewing_requests').select(`*, ${REQUEST_LISTING}`).eq('renter_id', id),
      ]);
      const base = (row: Row) => ({
        id: row.id,
        reference: row.reference,
        listingId: row.property_id,
        // The listing can be hidden from the renter after it expires or is removed.
        listingTitle: row.properties?.title ?? row.reference,
        photo: photosOf(row.properties)[0] ?? null,
        status: row.status,
        createdAt: row.created_at,
      });
      const all: MaloRequest[] = [
        ...(check(bookings) as Row[]).map((row) => ({
          ...base(row),
          kind: 'booking' as const,
          checkIn: row.check_in,
          checkOut: row.check_out,
          guests: row.guests,
          quotedTotal: row.quoted_total,
        })),
        ...(check(viewings) as Row[]).map((row) => ({
          ...base(row),
          kind: 'viewing' as const,
          date: row.preferred_date,
          time: row.preferred_time,
        })),
      ];
      return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async cancelRequest(id) {
      check(await db.rpc('cancel_request', { request_id: id }));
    },

    async reportListing(listingId, category) {
      check(
        await db.from('reports').insert({ target_type: 'listing', target_id: listingId, category }),
      );
    },

    onAuthChange(callback) {
      const { data } = db.auth.onAuthStateChange((_event, session) =>
        callback(session?.user.id ?? null),
      );
      return () => data.subscription.unsubscribe();
    },

    async sendCode(phone) {
      check(await db.auth.signInWithOtp({ phone }));
    },

    async verifyCode(phone, code) {
      check(await db.auth.verifyOtp({ phone, token: code, type: 'sms' }));
    },

    async getProfile(): Promise<Profile | null> {
      const id = await userId();
      if (!id) return null;
      const row = check(await db.from('profiles').select('*').eq('id', id).maybeSingle()) as Row;
      return row
        ? {
            id: row.id,
            name: row.name,
            phone: row.phone ? `+${row.phone.replace(/^\+/, '')}` : '',
            preferredContact: row.preferred_contact,
            deletionRequested: row.deletion_requested_at !== null,
          }
        : null;
    },

    async updateProfile({ name, preferredContact }) {
      const id = await userId();
      check(
        await db
          .from('profiles')
          .update({ name, preferred_contact: preferredContact })
          .eq('id', id ?? ''),
      );
    },

    async requestDeletion() {
      check(await db.rpc('request_account_deletion'));
    },

    async signOut() {
      const { error } = await db.auth.signOut({ scope: 'local' });
      if (error) throw new Error(error.message);
    },
  };
}
