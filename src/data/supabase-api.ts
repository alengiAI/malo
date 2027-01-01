import type { SupabaseClient } from '@supabase/supabase-js';

import { headlinePrice } from '@/lib/pricing';

import { VERIFIED_LEVEL } from './filter-listings';
import { codedError } from '@/lib/errors';
import { storedUserId } from '@/lib/supabase';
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

const LISTING_COLUMNS = `id, reference, title, mode, property_type, area, landmark, description,
  bedrooms, bathrooms, max_guests, listed_by, available_from, verification_level, last_verified_at,
  pricing!inner (nightly_price, weekly_price, monthly_price, monthly_rent, deposit, advance_rent,
    viewing_fee, agent_fee, other_fees),
  property_media (url, type, sort_order), property_amenities (amenity_id)`;

const REQUEST_LISTING = 'properties (title, property_media (url, type, sort_order))';

const HOME_TO_CHECK = '*, owner:profiles!swap_homes_owner_id_fkey (name, phone)';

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

function check<T>({
  data,
  error,
}: {
  data: T;
  error: { message: string; code?: string } | null;
}): T {
  if (error) throw codedError(error.message, error.code);
  return data;
}

const SWAP_BUCKET = 'swap-media';
/** Undoes getPublicUrl(), so a photo that is already uploaded keeps its place. */
const swapPath = (url: string) => url.split(`/public/${SWAP_BUCKET}/`)[1];
const imageTypes: Record<string, string> = { png: 'image/png', webp: 'image/webp' };

export function createSupabaseApi(db: SupabaseClient): MaloApi {
  const userId = async () => (await db.auth.getSession()).data.session?.user.id ?? null;
  const media = db.storage.from(SWAP_BUCKET);

  const toSwapHome = (row: Row): SwapHome => ({
    id: row.id,
    reference: row.reference,
    area: row.area,
    landmark: row.landmark,
    propertyType: row.property_type,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    description: row.description,
    tenure: row.tenure,
    monthlyRent: row.monthly_rent,
    photos: row.photos.map((path: string) => media.getPublicUrl(path).data.publicUrl),
    wantedAreas: row.wanted_areas,
    minBedrooms: row.min_bedrooms,
    status: row.status,
    verificationLevel: row.verification_level,
    lastVerifiedAt: row.last_verified_at,
  });

  const toHomeToCheck = (row: Row): HomeToCheck => ({
    ...toSwapHome(row),
    owner: { name: row.owner?.name ?? null, phone: row.owner?.phone ?? null },
    updatedAt: row.updated_at,
  });

  async function mySwapRow(): Promise<Row | null> {
    const id = await userId();
    if (!id) return null;
    return check(await db.from('swap_homes').select('*').eq('owner_id', id).maybeSingle());
  }

  async function uploadSwapPhoto(uri: string, owner: string, index: number) {
    const kept = swapPath(uri);
    if (kept) return kept;
    const extension = uri.split('.').pop()?.toLowerCase() ?? '';
    const contentType = imageTypes[extension] ?? 'image/jpeg';
    const file = await (await fetch(uri)).arrayBuffer();
    const path = `${owner}/${Date.now()}-${index}.${contentType.split('/')[1]}`;
    return (check(await media.upload(path, file, { contentType })) as { path: string }).path;
  }

  return {
    isSample: false,

    async getPlaces() {
      const [cities, areas] = await Promise.all([
        db.from('cities').select('id, name, latitude, longitude').order('name'),
        db
          .from('areas')
          .select('id, city, number, name, known_as, description, latitude, longitude')
          .order('number')
          .order('name'),
      ]);
      const center = ({ latitude, longitude }: Row) => ({ latitude, longitude });
      return {
        cities: (check(cities) as Row[]).map((row) => ({
          id: row.id,
          name: row.name,
          center: center(row),
        })),
        areas: (check(areas) as Row[]).map((row) => ({
          id: row.id,
          city: row.city,
          number: row.number,
          name: row.name,
          knownAs: row.known_as,
          description: row.description,
          center: row.latitude === null ? null : center(row),
        })),
      };
    },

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

    async getSwapHomes() {
      const id = await userId();
      let query = db.from('swap_homes').select('*').eq('status', 'approved');
      if (id) query = query.neq('owner_id', id);
      const rows = check(await query.order('created_at', { ascending: false }).limit(200));
      return (rows as Row[]).map(toSwapHome);
    },

    async getSwapHome(id) {
      const row = check(await db.from('swap_homes').select('*').eq('id', id).maybeSingle());
      return row ? toSwapHome(row) : null;
    },

    async getMySwapHome() {
      const row = await mySwapRow();
      return row ? toSwapHome(row) : null;
    },

    async saveSwapHome(input) {
      const owner = await userId();
      if (!owner) throw new Error('Not signed in');
      const photos = await Promise.all(
        input.photos.map((uri, index) => uploadSwapPhoto(uri, owner, index)),
      );
      const values = {
        area: input.area,
        landmark: input.landmark,
        property_type: input.propertyType,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        description: input.description,
        tenure: input.tenure,
        monthly_rent: input.monthlyRent,
        photos,
        wanted_areas: input.wantedAreas,
        min_bedrooms: input.minBedrooms,
      };
      const mine = await mySwapRow();
      if (!mine) {
        check(await db.from('swap_homes').insert(values));
        return;
      }
      // Someone who has swapped or was turned down is asking to be listed again.
      const again = mine.status === 'swapped' || mine.status === 'rejected';
      const changes = again ? { ...values, status: 'pending' } : values;
      check(await db.from('swap_homes').update(changes).eq('id', mine.id));
      const unused = (mine.photos as string[]).filter((path) => !photos.includes(path));
      // Left-over files do no harm, so a failure here is not worth stopping for.
      if (unused.length > 0) await media.remove(unused);
    },

    async setSwapPaused(paused) {
      const mine = await mySwapRow();
      check(
        await db
          .from('swap_homes')
          .update({ status: paused ? 'paused' : 'approved' })
          .eq('id', mine?.id ?? ''),
      );
    },

    async getSwapProposals() {
      const mine = await mySwapRow();
      if (!mine) return [];
      const rows = check(
        await db
          .from('swap_proposals')
          .select(
            `*, from:swap_homes!swap_proposals_from_home_fkey (*),
             to:swap_homes!swap_proposals_to_home_fkey (*)`,
          )
          .or(`from_home.eq.${mine.id},to_home.eq.${mine.id}`)
          .order('created_at', { ascending: false }),
      ) as Row[];
      return rows.map((row): SwapProposal => {
        const sent = row.from_home === mine.id;
        return {
          id: row.id,
          reference: row.reference,
          direction: sent ? 'sent' : 'received',
          theirs: toSwapHome(sent ? row.to : row.from),
          message: row.message,
          status: row.status,
          iConfirmed: sent ? row.from_confirmed : row.to_confirmed,
          theyConfirmed: sent ? row.to_confirmed : row.from_confirmed,
          createdAt: row.created_at,
        };
      });
    },

    async proposeSwap(homeId, message) {
      return check(await db.rpc('propose_swap', { to_home: homeId, message })) as string;
    },

    async answerSwap(proposalId, accept) {
      check(await db.rpc('answer_swap', { proposal_id: proposalId, accept }));
    },

    async cancelSwap(proposalId) {
      check(await db.rpc('cancel_swap', { proposal_id: proposalId }));
    },

    async confirmSwap(proposalId) {
      check(await db.rpc('confirm_swap', { proposal_id: proposalId }));
    },

    async getSwapContact(proposalId) {
      const rows = check(await db.rpc('swap_contact', { proposal_id: proposalId })) as Row[];
      return { name: rows[0]?.name ?? null, phone: rows[0]?.phone ?? null };
    },

    async reportSwapHome(homeId, category) {
      check(
        await db.from('reports').insert({ target_type: 'swap_home', target_id: homeId, category }),
      );
    },

    async getMySwapNote() {
      const mine = await mySwapRow();
      if (mine?.status !== 'rejected') return null;
      const row = check(
        await db
          .from('swap_home_reviews')
          .select('note')
          .eq('swap_home_id', mine.id)
          .eq('approved', false)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ) as Row | null;
      return row?.note ?? null;
    },

    async getHomesToCheck() {
      // The longest wait comes first.
      const rows = check(
        await db
          .from('swap_homes')
          .select(HOME_TO_CHECK)
          .eq('status', 'pending')
          .order('updated_at')
          .limit(100),
      ) as Row[];
      return rows.map(toHomeToCheck);
    },

    async getHomeToCheck(id) {
      const row = check(
        await db.from('swap_homes').select(HOME_TO_CHECK).eq('id', id).maybeSingle(),
      );
      return row ? toHomeToCheck(row) : null;
    },

    async decideHome(decision) {
      check(
        await db.rpc('review_swap_home', {
          home: decision.home.id,
          approve: decision.approve,
          level: decision.approve ? decision.level : 0,
          note: decision.approve ? '' : decision.note,
          seen_at: decision.home.updatedAt,
        }),
      );
    },

    async getReports() {
      const rows = check(
        await db
          .from('reports')
          .select('*')
          .neq('status', 'resolved')
          .order('created_at')
          .limit(100),
      ) as Row[];
      const ids = (type: string) =>
        rows.filter((row) => row.target_type === type).map((row) => row.target_id);
      const [listings, homes] = await Promise.all([
        db.from('properties').select('id, title').in('id', ids('listing')),
        db.from('swap_homes').select('id, reference').in('id', ids('swap_home')),
      ]);
      const titles = new Map([
        ...(check(listings) as Row[]).map((row) => [row.id, row.title] as const),
        ...(check(homes) as Row[]).map((row) => [row.id, row.reference] as const),
      ]);
      return rows.map((row): Report => ({
        id: row.id,
        targetType: row.target_type,
        targetId: row.target_id,
        title: titles.get(row.target_id) ?? null,
        category: row.category,
        createdAt: row.created_at,
      }));
    },

    async closeReport(id) {
      check(await db.rpc('close_report', { report: id }));
    },

    onAuthChange(callback) {
      callback(storedUserId());
      const { data } = db.auth.onAuthStateChange((event, session) => {
        // Without internet an old login cannot be renewed yet. That is not signing out.
        const kept = event === 'INITIAL_SESSION' ? storedUserId() : null;
        callback(session?.user.id ?? kept);
      });
      return () => data.subscription.unsubscribe();
    },

    async signIn(phone, password) {
      const { error } = await db.auth.signInWithPassword({ phone, password });
      if (error) throw codedError(error.message, error.code);
    },

    async sendCode(phone, purpose) {
      // The password is not sent here. Supabase keeps the first password of an unfinished
      // sign-up, so a stranger could choose the password for someone else's number. It is
      // saved with setPassword() after the code has proved whose number it is.
      check(
        await db.auth.signInWithOtp({
          phone,
          options: { shouldCreateUser: purpose === 'create' },
        }),
      );
    },

    async verifyCode(phone, code) {
      check(await db.auth.verifyOtp({ phone, token: code, type: 'sms' }));
    },

    async setPassword(password) {
      const { error } = await db.auth.updateUser({ password });
      // Choosing the password they already had is fine.
      if (error && error.code !== 'same_password') throw codedError(error.message, error.code);
    },

    async changePassword(current, next) {
      const { data } = await db.auth.getSession();
      const phone = data.session?.user.phone ?? '';
      // Signing in again is how the current password is checked, whatever the project settings.
      const check = await db.auth.signInWithPassword({ phone, password: current });
      if (check.error) throw codedError(check.error.message, check.error.code);
      const { error } = await db.auth.updateUser({ password: next, current_password: current });
      if (error && error.code !== 'same_password') throw codedError(error.message, error.code);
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
            isAdmin: row.role === 'admin',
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
