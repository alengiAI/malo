-- Admin checks: approve a swap home or turn it down with a reason, and close reports.

-- One row per decision. It is the log for the team and how a resident learns the reason.
create table public.swap_home_reviews (
  id uuid primary key default gen_random_uuid(),
  swap_home_id uuid not null references public.swap_homes (id) on delete cascade,
  admin_id uuid references public.profiles (id) on delete set null,
  approved boolean not null,
  verification_level smallint not null check (verification_level between 0 and 4),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index swap_home_reviews_home_idx on public.swap_home_reviews (swap_home_id, created_at desc);

alter table public.swap_home_reviews enable row level security;
revoke all on public.swap_home_reviews from anon, authenticated;
-- Residents do not see who decided.
grant select (id, swap_home_id, approved, verification_level, note, created_at)
  on public.swap_home_reviews to authenticated;
create policy "read reviews of own home" on public.swap_home_reviews for select to authenticated
  using (public.owns_swap_home(swap_home_id) or public.is_admin());

-- seen_at is the home's updated_at when the admin opened it. If the resident has changed the
-- home since, the decision would be about something nobody looked at, so it is refused.
create function public.review_swap_home(
  home uuid, approve boolean, level integer, note text, seen_at timestamptz
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  current public.swap_homes;
  reason text := coalesce(trim(review_swap_home.note), '');
begin
  if not public.is_admin() then
    raise exception 'Only an admin can check homes';
  end if;
  select * into current from public.swap_homes h where h.id = home for update;
  if not found then
    raise exception 'This home no longer exists';
  end if;
  if current.updated_at is distinct from seen_at then
    raise exception 'This home has changed since you opened it';
  end if;

  if approve then
    if current.status <> 'pending' then
      raise exception 'Only a waiting home can be approved';
    end if;
    if level is null or level not between 1 and 4 then
      raise exception 'Choose what was checked';
    end if;
  else
    -- An approved home can be taken down too, for example after a report.
    if current.status not in ('pending', 'approved', 'paused') then
      raise exception 'This home is already closed';
    end if;
    if reason = '' then
      raise exception 'Give the resident a reason';
    end if;
  end if;

  update public.swap_homes h
  set status = case when approve then 'approved' else 'rejected' end,
      verification_level = case when approve then level else 0 end,
      last_verified_at = case when approve then now() end
  where h.id = home;
  insert into public.swap_home_reviews (swap_home_id, admin_id, approved, verification_level, note)
  values (home, auth.uid(), approve, case when approve then level else 0 end, reason);
end;
$$;

create function public.close_report(report uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin can close reports';
  end if;
  update public.reports r set status = 'resolved' where r.id = report and r.status <> 'resolved';
  if not found then
    raise exception 'This report is already closed';
  end if;
end;
$$;

revoke all on function public.review_swap_home(uuid, boolean, integer, text, timestamptz),
  public.close_report(uuid) from public, anon, authenticated;
grant execute on function public.review_swap_home(uuid, boolean, integer, text, timestamptz),
  public.close_report(uuid) to authenticated;
