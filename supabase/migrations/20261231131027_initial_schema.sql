-- Malo MVP 1 schema. Access is enforced here, not in the app:
-- grants decide which operations exist at all, and row level security decides which rows.

-- ---------------------------------------------------------------- types
create type public.user_role as enum ('renter', 'host', 'admin');
create type public.user_status as enum ('active', 'suspended', 'blocked');
create type public.listing_mode as enum ('stay', 'rent', 'both');
create type public.listing_status as enum (
  'draft', 'pending', 'approved', 'changes_requested', 'rejected',
  'paused', 'unavailable', 'expired', 'removed'
);
create type public.request_status as enum (
  'pending', 'accepted', 'rejected', 'rescheduled', 'cancelled', 'completed'
);

-- ---------------------------------------------------------------- people
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'renter',
  name text check (char_length(name) between 1 and 80),
  phone text unique,
  phone_verified boolean not null default false,
  preferred_contact text not null default 'whatsapp'
    check (preferred_contact in ('whatsapp', 'call', 'sms')),
  status public.user_status not null default 'active',
  deletion_requested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.host_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  host_type text not null check (host_type in ('owner', 'representative')),
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'verified')),
  response_rate numeric(5, 2) check (response_rate between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- reference data
create table public.areas (id text primary key, name text not null unique);
create table public.property_types (id text primary key, name text not null unique);
create table public.amenities (id text primary key, name text not null unique);

-- ---------------------------------------------------------------- listings
create sequence public.property_reference_seq start 1001;

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default 'ML-' || nextval('public.property_reference_seq'),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 5 and 100),
  mode public.listing_mode not null,
  property_type text not null references public.property_types (id),
  area text not null references public.areas (id),
  landmark text check (char_length(landmark) <= 120),
  description text not null default '' check (char_length(description) <= 3000),
  bedrooms smallint not null check (bedrooms between 0 and 20),
  bathrooms smallint not null check (bathrooms between 0 and 20),
  max_guests smallint check (max_guests between 1 and 50),
  listed_by text not null default 'owner' check (listed_by in ('owner', 'representative')),
  available_from date,
  status public.listing_status not null default 'draft',
  -- 0 none, 1 phone verified, 2 details checked, 3 property visited, 4 authority confirmed
  verification_level smallint not null default 0 check (verification_level between 0 and 4),
  last_verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index properties_search_idx on public.properties (status, area, bedrooms);
create index properties_owner_idx on public.properties (owner_id);

-- All amounts are whole Malawian kwacha.
create table public.pricing (
  property_id uuid primary key references public.properties (id) on delete cascade,
  nightly_price integer check (nightly_price > 0),
  weekly_price integer check (weekly_price > 0),
  monthly_price integer check (monthly_price > 0),
  monthly_rent integer check (monthly_rent > 0),
  deposit integer not null default 0 check (deposit >= 0),
  -- Total rent paid before moving in, including the first month.
  advance_rent integer not null default 0 check (advance_rent >= 0),
  viewing_fee integer not null default 0 check (viewing_fee >= 0),
  agent_fee integer not null default 0 check (agent_fee >= 0),
  other_fees integer not null default 0 check (other_fees >= 0),
  updated_at timestamptz not null default now()
);

create table public.property_media (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  url text not null,
  type text not null default 'photo' check (type in ('photo', 'video')),
  -- Twelve positions, one item each: this is also the limit on photos per listing.
  sort_order smallint not null check (sort_order between 0 and 11),
  created_at timestamptz not null default now(),
  constraint property_media_position unique (property_id, sort_order) deferrable initially immediate
);

create table public.property_amenities (
  property_id uuid not null references public.properties (id) on delete cascade,
  amenity_id text not null references public.amenities (id),
  primary key (property_id, amenity_id)
);

-- Dates a stay listing cannot be booked. end_date is the first free day again.
create table public.availability (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  status text not null default 'blocked' check (status in ('blocked')),
  check (end_date > start_date)
);
create index availability_property_idx on public.availability (property_id, start_date);

create table public.saved_listings (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

-- ---------------------------------------------------------------- requests
create sequence public.request_reference_seq start 1001;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  requester_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  message text not null check (char_length(message) between 1 and 1000),
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default 'BK-' || nextval('public.request_reference_seq'),
  property_id uuid not null references public.properties (id) on delete cascade,
  guest_id uuid not null references public.profiles (id) on delete cascade,
  check_in date not null,
  check_out date not null,
  guests smallint not null check (guests > 0),
  quoted_total integer not null check (quoted_total > 0),
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (check_out > check_in)
);
create index booking_requests_property_idx on public.booking_requests (property_id, status);
create index booking_requests_guest_idx on public.booking_requests (guest_id);

create table public.viewing_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default 'VW-' || nextval('public.request_reference_seq'),
  property_id uuid not null references public.properties (id) on delete cascade,
  renter_id uuid not null references public.profiles (id) on delete cascade,
  preferred_date date not null,
  preferred_time text not null check (preferred_time in ('morning', 'afternoon', 'evening')),
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index viewing_requests_property_idx on public.viewing_requests (property_id, status);
create index viewing_requests_renter_idx on public.viewing_requests (renter_id);

-- ---------------------------------------------------------------- trust and measurement
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('listing', 'user')),
  target_id uuid not null,
  category text not null
    check (category in ('scam', 'wrong_details', 'unavailable', 'unsafe', 'other')),
  description text not null default '' check (char_length(description) <= 2000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  booking_id uuid references public.booking_requests (id) on delete set null,
  viewing_id uuid references public.viewing_requests (id) on delete set null,
  accuracy smallint not null check (accuracy between 1 and 5),
  experience smallint not null check (experience between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 2000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.verification_logs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  admin_id uuid not null default auth.uid() references public.profiles (id),
  checks jsonb not null default '{}',
  notes text not null default '',
  result text not null,
  created_at timestamptz not null default now()
);

create table public.events (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references public.profiles (id) on delete set null,
  event_name text not null check (char_length(event_name) <= 60),
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index events_name_idx on public.events (event_name, created_at);

-- ---------------------------------------------------------------- helpers
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

create function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and status = 'active'
  );
$$;

create function public.owns_property(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.properties where id = target and owner_id = auth.uid()
  );
$$;

create function public.is_public_listing(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.properties p
    join public.profiles o on o.id = p.owner_id and o.status = 'active'
    where p.id = target and p.status = 'approved'
      and (p.expires_at is null or p.expires_at > now())
  );
$$;

create function public.today_in_malawi() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Africa/Blantyre')::date;
$$;

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'host_profiles', 'properties', 'pricing', 'inquiries',
    'booking_requests', 'viewing_requests', 'reports', 'reviews'
  ] loop
    execute format(
      'create trigger touch_updated_at before update on public.%I
       for each row execute function public.touch_updated_at()', t);
  end loop;
end;
$$;

-- A profile follows its login account, and the phone number only ever comes from there.
create function public.sync_profile_from_auth() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, phone, phone_verified)
  values (new.id, nullif(new.phone, ''), new.phone_confirmed_at is not null)
  on conflict (id) do update
    set phone = excluded.phone, phone_verified = excluded.phone_verified;
  return new;
end;
$$;
create trigger sync_profile after insert or update of phone, phone_confirmed_at on auth.users
  for each row execute function public.sync_profile_from_auth();

-- ---------------------------------------------------------------- listing rules
-- True for calls made as an app user who is not an admin. Dashboard and server
-- work has no auth.uid() and is trusted.
create function public.is_restricted_caller() returns boolean
language sql stable set search_path = '' as $$
  select auth.uid() is not null and not public.is_admin();
$$;

create function public.guard_property() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not public.is_restricted_caller() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'pending') then
      raise exception 'New listings start as a draft or pending review';
    end if;
    new.verification_level = 0;
    new.last_verified_at = null;
    new.expires_at = null;
    return new;
  end if;

  if (new.id, new.reference, new.owner_id, new.verification_level, new.last_verified_at, new.expires_at)
     is distinct from
     (old.id, old.reference, old.owner_id, old.verification_level, old.last_verified_at, old.expires_at) then
    raise exception 'Only an admin can change verification, ownership or expiry';
  end if;

  if new.status is distinct from old.status and not (
    (old.status in ('draft', 'changes_requested', 'rejected', 'expired', 'approved', 'paused', 'unavailable')
      and new.status = 'pending')
    or (old.status = 'pending' and new.status = 'draft')
    or (old.status = 'approved' and new.status in ('paused', 'unavailable'))
    or (old.status in ('paused', 'unavailable') and new.status = 'approved'
      and old.expires_at > now())
  ) then
    raise exception 'A listing cannot go from % to %', old.status, new.status;
  end if;

  -- Changed details have to be checked again before the public sees them.
  if old.status in ('approved', 'paused', 'unavailable') and (
    new.title, new.mode, new.property_type, new.area, new.landmark, new.description,
    new.bedrooms, new.bathrooms, new.max_guests, new.listed_by
  ) is distinct from (
    old.title, old.mode, old.property_type, old.area, old.landmark, old.description,
    old.bedrooms, old.bathrooms, old.max_guests, old.listed_by
  ) then
    new.status = 'pending';
  end if;
  return new;
end;
$$;
create trigger guard_property before insert or update on public.properties
  for each row execute function public.guard_property();

create function public.review_again_after_detail_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  target uuid := case when tg_op = 'DELETE' then old.property_id else new.property_id end;
begin
  if public.is_restricted_caller() then
    update public.properties set status = 'pending'
    where id = target and status in ('approved', 'paused', 'unavailable');
  end if;
  return null;
end;
$$;
create trigger review_again after insert or update or delete on public.pricing
  for each row execute function public.review_again_after_detail_change();
create trigger review_again after insert or update or delete on public.property_media
  for each row execute function public.review_again_after_detail_change();
create trigger review_again after insert or update or delete on public.property_amenities
  for each row execute function public.review_again_after_detail_change();

-- ---------------------------------------------------------------- actions the app can call
create function public.become_host(host_type text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_active_user() then
    raise exception 'Sign in with an active account first';
  end if;
  insert into public.host_profiles (user_id, host_type) values (auth.uid(), become_host.host_type)
  on conflict (user_id) do update set host_type = excluded.host_type;
  update public.profiles set role = 'host' where id = auth.uid() and role = 'renter';
end;
$$;

create function public.request_account_deletion() returns void
language sql security definer set search_path = '' as $$
  update public.profiles set deletion_requested_at = now() where id = auth.uid();
$$;

create function public.listing_contact(property_id uuid)
returns table (name text, phone text, preferred_contact text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_active_user() then
    raise exception 'Sign in to see contact details';
  end if;
  return query
    select o.name, o.phone, o.preferred_contact
    from public.properties p join public.profiles o on o.id = p.owner_id
    where p.id = listing_contact.property_id and public.is_public_listing(p.id);
end;
$$;

-- Months are 30 nights and weeks are 7. A missing rate falls back to the next one.
-- Keep in step with stayTotal() in src/lib/pricing.ts.
create function public.stay_total(p public.pricing, nights integer) returns integer
language plpgsql immutable set search_path = '' as $$
declare
  nightly numeric := coalesce(p.nightly_price, p.weekly_price / 7.0, p.monthly_price / 30.0);
  weekly numeric := coalesce(p.weekly_price, nightly * 7);
  monthly numeric := coalesce(p.monthly_price, weekly / 7.0 * 30);
  rest integer := nights % 30;
begin
  return ceil(
    (nights / 30) * monthly + (rest / 7) * weekly + (rest % 7) * nightly + p.other_fees
  );
end;
$$;

create function public.request_booking(
  property_id uuid, check_in date, check_out date, guests integer
) returns public.booking_requests
language plpgsql security definer set search_path = '' as $$
declare
  listing public.properties;
  price public.pricing;
  total integer;
  result public.booking_requests;
begin
  if not public.is_active_user() then
    raise exception 'Sign in with an active account first';
  end if;
  select * into listing from public.properties p where p.id = request_booking.property_id;
  if not found or not public.is_public_listing(listing.id) or listing.mode = 'rent' then
    raise exception 'This place is not available for stays';
  end if;
  if listing.owner_id = auth.uid() then
    raise exception 'You cannot book your own listing';
  end if;
  if check_in < public.today_in_malawi() or check_out <= check_in or check_out - check_in > 365 then
    raise exception 'Choose valid dates';
  end if;
  if guests < 1 or guests > coalesce(listing.max_guests, 50) then
    raise exception 'Too many guests for this place';
  end if;
  if exists (
    select 1 from public.availability a
    where a.property_id = listing.id
      and a.start_date < request_booking.check_out and a.end_date > request_booking.check_in
  ) or exists (
    select 1 from public.booking_requests b
    where b.property_id = listing.id and b.status = 'accepted'
      and b.check_in < request_booking.check_out and b.check_out > request_booking.check_in
  ) then
    raise exception 'These dates are already taken';
  end if;

  select * into price from public.pricing p where p.property_id = listing.id;
  total := public.stay_total(price, request_booking.check_out - request_booking.check_in);
  if total is null then
    raise exception 'This place has no stay price yet';
  end if;

  insert into public.booking_requests (property_id, guest_id, check_in, check_out, guests, quoted_total)
  values (listing.id, auth.uid(), request_booking.check_in, request_booking.check_out,
          request_booking.guests, total)
  returning * into result;
  return result;
end;
$$;

create function public.request_viewing(
  property_id uuid, preferred_date date, preferred_time text
) returns public.viewing_requests
language plpgsql security definer set search_path = '' as $$
declare
  listing public.properties;
  result public.viewing_requests;
begin
  if not public.is_active_user() then
    raise exception 'Sign in with an active account first';
  end if;
  select * into listing from public.properties p where p.id = request_viewing.property_id;
  if not found or not public.is_public_listing(listing.id) or listing.mode = 'stay' then
    raise exception 'This place is not available to rent';
  end if;
  if listing.owner_id = auth.uid() then
    raise exception 'You cannot request a viewing of your own listing';
  end if;
  if preferred_date < public.today_in_malawi() or preferred_date > public.today_in_malawi() + 60 then
    raise exception 'Choose a date in the next 60 days';
  end if;
  insert into public.viewing_requests (property_id, renter_id, preferred_date, preferred_time)
  values (listing.id, auth.uid(), request_viewing.preferred_date, request_viewing.preferred_time)
  returning * into result;
  return result;
end;
$$;

create function public.cancel_request(request_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.booking_requests set status = 'cancelled'
  where id = request_id and guest_id = auth.uid() and status in ('pending', 'accepted', 'rescheduled');
  if found then return; end if;
  update public.viewing_requests set status = 'cancelled'
  where id = request_id and renter_id = auth.uid() and status in ('pending', 'accepted', 'rescheduled');
  if not found then
    raise exception 'This request cannot be cancelled';
  end if;
end;
$$;

-- ---------------------------------------------------------------- access
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'host_profiles', 'areas', 'property_types', 'amenities', 'properties', 'pricing',
    'property_media', 'property_amenities', 'availability', 'saved_listings', 'inquiries',
    'booking_requests', 'viewing_requests', 'reports', 'reviews', 'verification_logs', 'events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    -- Admins act through the authenticated role; the policy below limits this to them.
    execute format('create policy "admins read everything" on public.%I
      for select to authenticated using (public.is_admin())', t);
  end loop;
end;
$$;

grant select on public.areas, public.property_types, public.amenities, public.properties,
  public.pricing, public.property_media, public.property_amenities, public.availability,
  public.reviews to anon, authenticated;
grant select on public.profiles, public.host_profiles, public.saved_listings, public.inquiries,
  public.booking_requests, public.viewing_requests, public.reports, public.verification_logs,
  public.events to authenticated;

create policy "anyone reads areas" on public.areas for select using (true);
create policy "anyone reads property types" on public.property_types for select using (true);
create policy "anyone reads amenities" on public.amenities for select using (true);

-- Profiles: people see and edit their own, and only the harmless columns.
grant update (name, preferred_contact) on public.profiles to authenticated;
create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid());
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid() and status = 'active') with check (id = auth.uid());
create policy "read own host profile" on public.host_profiles for select to authenticated
  using (user_id = auth.uid());

-- Listings: the public sees approved ones, owners also see their own.
grant insert (title, mode, property_type, area, landmark, description, bedrooms, bathrooms,
  max_guests, listed_by, available_from, status) on public.properties to authenticated;
grant update on public.properties to authenticated;
create policy "read public or own listings" on public.properties for select
  using (public.is_public_listing(id) or owner_id = auth.uid());
create policy "hosts add listings" on public.properties for insert to authenticated
  with check (
    owner_id = auth.uid() and public.is_active_user()
    and exists (select 1 from public.host_profiles h where h.user_id = auth.uid())
  );
create policy "owners edit listings" on public.properties for update to authenticated
  using ((owner_id = auth.uid() and public.is_active_user()) or public.is_admin())
  with check ((owner_id = auth.uid() and public.is_active_user()) or public.is_admin());

do $$
declare t text;
begin
  foreach t in array array['pricing', 'property_media', 'property_amenities', 'availability'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "read with listing" on public.%I for select
      using (public.is_public_listing(property_id) or public.owns_property(property_id))', t);
    execute format('create policy "owners add" on public.%I for insert to authenticated
      with check (public.owns_property(property_id) and public.is_active_user())', t);
    execute format('create policy "owners change" on public.%I for update to authenticated
      using (public.owns_property(property_id) and public.is_active_user())
      with check (public.owns_property(property_id) and public.is_active_user())', t);
    execute format('create policy "owners remove" on public.%I for delete to authenticated
      using (public.owns_property(property_id) and public.is_active_user())', t);
  end loop;
end;
$$;

grant insert (property_id), delete on public.saved_listings to authenticated;
create policy "own saved listings" on public.saved_listings for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_public_listing(property_id));

-- Requests are only created and changed through the functions above.
create policy "read own or received bookings" on public.booking_requests for select to authenticated
  using (guest_id = auth.uid() or public.owns_property(property_id));
create policy "read own or received viewings" on public.viewing_requests for select to authenticated
  using (renter_id = auth.uid() or public.owns_property(property_id));

grant insert (property_id, message) on public.inquiries to authenticated;
create policy "read own or received inquiries" on public.inquiries for select to authenticated
  using (requester_id = auth.uid() or public.owns_property(property_id));
create policy "send inquiries" on public.inquiries for insert to authenticated
  with check (requester_id = auth.uid() and public.is_active_user()
    and public.is_public_listing(property_id));

grant insert (target_type, target_id, category, description) on public.reports to authenticated;
create policy "read own reports" on public.reports for select to authenticated
  using (reporter_id = auth.uid());
create policy "send reports" on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and public.is_active_user());

create policy "read approved reviews" on public.reviews for select using (status = 'approved');

grant insert (event_name, entity_type, entity_id, metadata) on public.events to authenticated;
create policy "record own events" on public.events for insert to authenticated
  with check (user_id = auth.uid());

-- Owners need the reference counter when they add a listing.
grant usage on sequence public.property_reference_seq to authenticated;

-- Functions are open to everyone by default, so close them and open only what is needed.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proowner = current_user::regrole
      and p.proname in (
        'is_admin', 'is_active_user', 'owns_property', 'is_public_listing', 'today_in_malawi',
        'touch_updated_at', 'sync_profile_from_auth', 'is_restricted_caller', 'guard_property',
        'review_again_after_detail_change', 'become_host', 'request_account_deletion',
        'listing_contact', 'stay_total', 'request_booking', 'request_viewing', 'cancel_request')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end;
$$;
grant execute on function public.is_public_listing(uuid), public.owns_property(uuid),
  public.is_admin(), public.is_active_user() to anon, authenticated;
grant execute on function public.is_restricted_caller(), public.become_host(text),
  public.request_account_deletion(), public.listing_contact(uuid),
  public.request_booking(uuid, date, date, integer), public.request_viewing(uuid, date, text),
  public.cancel_request(uuid) to authenticated;

-- ---------------------------------------------------------------- photo storage
-- Files live at <listing id>/<file name>, 5 MB each, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-media', 'listing-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create function public.owns_media_path(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.properties
    where id::text = split_part(path, '/', 1) and owner_id = auth.uid()
  );
$$;
revoke all on function public.owns_media_path(text) from public, anon;
grant execute on function public.owns_media_path(text) to authenticated;

create policy "owners read listing photos" on storage.objects for select to authenticated
  using (bucket_id = 'listing-media' and public.owns_media_path(name));
create policy "owners add listing photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-media' and public.owns_media_path(name) and public.is_active_user());
create policy "owners remove listing photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-media' and public.owns_media_path(name));

-- ---------------------------------------------------------------- reference data
insert into public.areas (id, name) values
  ('area-3', 'Area 3'), ('area-9', 'Area 9'), ('area-10', 'Area 10'), ('area-11', 'Area 11'),
  ('area-12', 'Area 12'), ('area-15', 'Area 15'), ('area-18', 'Area 18'), ('area-25', 'Area 25'),
  ('area-43', 'Area 43'), ('area-47', 'Area 47'), ('area-49', 'Area 49'), ('city-centre', 'City Centre');
insert into public.property_types (id, name) values
  ('house', 'House'), ('apartment', 'Apartment'), ('room', 'Room'),
  ('guest-house', 'Guest house'), ('studio', 'Studio');
insert into public.amenities (id, name) values
  ('wifi', 'Wi-Fi'), ('parking', 'Parking'), ('backup-power', 'Backup power'),
  ('water-tank', 'Water tank'), ('security', 'Security guard'), ('fence', 'Walled fence'),
  ('kitchen', 'Kitchen'), ('hot-water', 'Hot water'), ('air-con', 'Air conditioning'),
  ('tv', 'TV'), ('garden', 'Garden'), ('furnished', 'Furnished');
