-- House swaps: a resident lists the home they live in and the areas they want to move to.
-- Kept apart from listings and bookings, because no rent or booking changes hands here.

create table public.swap_homes (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default 'SH-' || nextval('public.property_reference_seq'),
  -- One home per person: the one they live in now.
  owner_id uuid not null unique default auth.uid() references public.profiles (id) on delete cascade,
  area text not null references public.areas (id),
  landmark text check (char_length(landmark) <= 120),
  property_type text not null references public.property_types (id),
  bedrooms smallint not null check (bedrooms between 0 and 20),
  bathrooms smallint not null check (bathrooms between 0 and 20),
  description text not null default '' check (char_length(description) <= 2000),
  tenure text not null check (tenure in ('owner', 'tenant')),
  -- What the resident pays now, in whole kwacha. Only tenants have one.
  monthly_rent integer check (monthly_rent > 0),
  -- Files in the swap-media bucket, first one is the cover.
  photos text[] not null default '{}' check (cardinality(photos) <= 8),
  wanted_areas text[] not null check (cardinality(wanted_areas) between 1 and 12),
  min_bedrooms smallint not null default 0 check (min_bedrooms between 0 and 20),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'paused', 'swapped')),
  verification_level smallint not null default 0 check (verification_level between 0 and 4),
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not area = any (wanted_areas)),
  check (tenure = 'tenant' or monthly_rent is null)
);
create index swap_homes_search_idx on public.swap_homes (status, area);

create table public.swap_proposals (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default 'SW-' || nextval('public.request_reference_seq'),
  from_home uuid not null references public.swap_homes (id) on delete cascade,
  to_home uuid not null references public.swap_homes (id) on delete cascade,
  message text not null default '' check (char_length(message) <= 500),
  status public.request_status not null default 'pending' check (status <> 'rescheduled'),
  -- Both people have to say the swap is agreed before it counts.
  from_confirmed boolean not null default false,
  to_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_home <> to_home)
);
create index swap_proposals_from_idx on public.swap_proposals (from_home);
create index swap_proposals_to_idx on public.swap_proposals (to_home);
-- Only one open conversation between two homes, whoever started it.
create unique index swap_proposals_open_pair on public.swap_proposals
  (least(from_home, to_home), greatest(from_home, to_home)) where status in ('pending', 'accepted');

create trigger touch_updated_at before update on public.swap_homes
  for each row execute function public.touch_updated_at();
create trigger touch_updated_at before update on public.swap_proposals
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- helpers
create function public.owns_swap_home(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.swap_homes where id = target and owner_id = auth.uid());
$$;

create function public.is_public_swap_home(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.swap_homes h
    join public.profiles o on o.id = h.owner_id and o.status = 'active'
    where h.id = target and h.status = 'approved'
  );
$$;

-- The two sides of a proposal keep seeing each other's home after it is paused or swapped.
create function public.shares_swap_proposal(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.swap_proposals p
    where (p.from_home = target and public.owns_swap_home(p.to_home))
       or (p.to_home = target and public.owns_swap_home(p.from_home))
  );
$$;

-- Direct edits from the app are limited here. The functions below run as the table owner.
create function public.guard_swap_home() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from unnest(new.wanted_areas) wanted
    where not exists (select 1 from public.areas a where a.id = wanted)
  ) then
    raise exception 'Choose areas from the list';
  end if;
  if current_user <> 'authenticated' or public.is_admin() then
    return new;
  end if;

  if exists (
    select 1 from unnest(new.photos) photo where split_part(photo, '/', 1) <> new.owner_id::text
  ) then
    raise exception 'Use your own photos';
  end if;

  if tg_op = 'INSERT' then
    new.status = 'pending';
    return new;
  end if;

  if (new.verification_level, new.last_verified_at)
     is distinct from (old.verification_level, old.last_verified_at) then
    raise exception 'Only an admin can change verification';
  end if;

  if new.status is distinct from old.status and not (
    new.status = 'pending'
    or (old.status = 'approved' and new.status = 'paused')
    or (old.status = 'paused' and new.status = 'approved')
  ) then
    raise exception 'A swap home cannot go from % to %', old.status, new.status;
  end if;

  -- Where someone wants to go can change freely. What their home is has to be checked again.
  if (new.area, new.landmark, new.property_type, new.bedrooms, new.bathrooms, new.description,
      new.tenure, new.monthly_rent, new.photos)
     is distinct from
     (old.area, old.landmark, old.property_type, old.bedrooms, old.bathrooms, old.description,
      old.tenure, old.monthly_rent, old.photos) then
    new.status = 'pending';
    new.verification_level = 0;
    new.last_verified_at = null;
  end if;
  return new;
end;
$$;
create trigger guard_swap_home before insert or update on public.swap_homes
  for each row execute function public.guard_swap_home();

-- ---------------------------------------------------------------- actions the app can call
create function public.propose_swap(to_home uuid, message text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare
  mine uuid;
  result text;
begin
  if not public.is_active_user() then
    raise exception 'Sign in with an active account first';
  end if;
  select h.id into mine from public.swap_homes h
  where h.owner_id = auth.uid() and h.status = 'approved';
  if mine is null then
    raise exception 'Your home has to be listed and checked first';
  end if;
  if mine = propose_swap.to_home then
    raise exception 'This is your own home';
  end if;
  if not public.is_public_swap_home(propose_swap.to_home) then
    raise exception 'This home is no longer open to swap';
  end if;
  insert into public.swap_proposals (from_home, to_home, message)
  values (mine, propose_swap.to_home, coalesce(trim(propose_swap.message), ''))
  returning reference into result;
  return result;
exception when unique_violation then
  raise exception 'You two already have an open proposal';
end;
$$;

create function public.answer_swap(proposal_id uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.swap_proposals p
  set status = case when accept then 'accepted' else 'rejected' end::public.request_status
  where p.id = proposal_id and p.status = 'pending'
    and public.owns_swap_home(p.to_home) and public.is_active_user();
  if not found then
    raise exception 'This proposal cannot be answered';
  end if;
end;
$$;

-- The sender can take back a proposal, and either side can walk away before it is final.
create function public.cancel_swap(proposal_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.swap_proposals p set status = 'cancelled'
  where p.id = proposal_id and (
    (p.status = 'pending' and public.owns_swap_home(p.from_home))
    or (p.status = 'accepted'
      and (public.owns_swap_home(p.from_home) or public.owns_swap_home(p.to_home)))
  );
  if not found then
    raise exception 'This proposal cannot be cancelled';
  end if;
end;
$$;

create function public.confirm_swap(proposal_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  deal public.swap_proposals;
begin
  -- Lock both homes in a fixed order, so one home cannot be swapped twice at the same moment.
  perform 1 from public.swap_homes h
  where h.id in (
    select unnest(array[p.from_home, p.to_home]) from public.swap_proposals p
    where p.id = proposal_id
      and (public.owns_swap_home(p.from_home) or public.owns_swap_home(p.to_home))
  )
  order by h.id for update;

  update public.swap_proposals p
  set from_confirmed = p.from_confirmed or public.owns_swap_home(p.from_home),
      to_confirmed = p.to_confirmed or public.owns_swap_home(p.to_home)
  where p.id = proposal_id and p.status = 'accepted' and public.is_active_user()
    and (public.owns_swap_home(p.from_home) or public.owns_swap_home(p.to_home))
  returning * into deal;
  if not found then
    raise exception 'This swap cannot be confirmed';
  end if;

  if deal.from_confirmed and deal.to_confirmed then
    update public.swap_proposals set status = 'completed' where id = deal.id;
    update public.swap_homes set status = 'swapped' where id in (deal.from_home, deal.to_home);
    update public.swap_proposals p set status = 'cancelled'
    where p.status in ('pending', 'accepted')
      and (p.from_home in (deal.from_home, deal.to_home) or p.to_home in (deal.from_home, deal.to_home));
  end if;
end;
$$;

-- Phone numbers open only after the other side has accepted.
create function public.swap_contact(proposal_id uuid)
returns table (name text, phone text, preferred_contact text)
language sql stable security definer set search_path = '' as $$
  select o.name, o.phone, o.preferred_contact
  from public.swap_proposals p
  join public.swap_homes h
    on h.id = case when public.owns_swap_home(p.from_home) then p.to_home else p.from_home end
  join public.profiles o on o.id = h.owner_id and o.status = 'active'
  where p.id = proposal_id and p.status in ('accepted', 'completed') and public.is_active_user()
    and (public.owns_swap_home(p.from_home) or public.owns_swap_home(p.to_home));
$$;

alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('listing', 'user', 'swap_home'));

-- ---------------------------------------------------------------- access
alter table public.swap_homes enable row level security;
alter table public.swap_proposals enable row level security;
revoke all on public.swap_homes, public.swap_proposals from anon, authenticated;

grant select on public.swap_homes to anon, authenticated;
grant select on public.swap_proposals to authenticated;
grant insert (area, landmark, property_type, bedrooms, bathrooms, description, tenure, monthly_rent,
  photos, wanted_areas, min_bedrooms) on public.swap_homes to authenticated;
grant update (area, landmark, property_type, bedrooms, bathrooms, description, tenure, monthly_rent,
  photos, wanted_areas, min_bedrooms, status, verification_level, last_verified_at)
  on public.swap_homes to authenticated;
grant delete on public.swap_homes to authenticated;

create policy "admins read everything" on public.swap_homes for select to authenticated
  using (public.is_admin());
create policy "admins read everything" on public.swap_proposals for select to authenticated
  using (public.is_admin());
create policy "read open, own or shared swap homes" on public.swap_homes for select
  using (public.is_public_swap_home(id) or owner_id = auth.uid() or public.shares_swap_proposal(id));
create policy "residents add their home" on public.swap_homes for insert to authenticated
  with check (owner_id = auth.uid() and public.is_active_user());
create policy "residents edit their home" on public.swap_homes for update to authenticated
  using ((owner_id = auth.uid() and public.is_active_user()) or public.is_admin())
  with check ((owner_id = auth.uid() and public.is_active_user()) or public.is_admin());
create policy "residents remove their home" on public.swap_homes for delete to authenticated
  using (owner_id = auth.uid());

-- Proposals are only created and changed through the functions above.
create policy "read own swap proposals" on public.swap_proposals for select to authenticated
  using (public.owns_swap_home(from_home) or public.owns_swap_home(to_home));

revoke all on function public.owns_swap_home(uuid), public.is_public_swap_home(uuid),
  public.shares_swap_proposal(uuid), public.guard_swap_home(), public.propose_swap(uuid, text),
  public.answer_swap(uuid, boolean), public.cancel_swap(uuid), public.confirm_swap(uuid),
  public.swap_contact(uuid) from public, anon, authenticated;
grant execute on function public.owns_swap_home(uuid), public.is_public_swap_home(uuid),
  public.shares_swap_proposal(uuid) to anon, authenticated;
grant execute on function public.propose_swap(uuid, text), public.answer_swap(uuid, boolean),
  public.cancel_swap(uuid), public.confirm_swap(uuid), public.swap_contact(uuid) to authenticated;

-- ---------------------------------------------------------------- photo storage
-- Files live at <user id>/<file name>, 5 MB each, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('swap-media', 'swap-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "residents read swap photos" on storage.objects for select to authenticated
  using (bucket_id = 'swap-media' and split_part(name, '/', 1) = auth.uid()::text);
create policy "residents add swap photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'swap-media' and split_part(name, '/', 1) = auth.uid()::text
    and public.is_active_user());
create policy "residents remove swap photos" on storage.objects for delete to authenticated
  using (bucket_id = 'swap-media' and split_part(name, '/', 1) = auth.uid()::text);
