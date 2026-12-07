-- D-064..D-066: email-only people, trip invitations with an inbox, expenses paid on behalf of someone.

-- ============ invitations ============
create table public.trip_invites (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  email text not null,
  invited_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (trip_id, email)
);
alter table public.trip_invites enable row level security;   -- no policies: functions only
revoke all on public.trip_invites from anon, authenticated;
grant all on public.trip_invites to service_role;

-- invite by email (existing user or not; they see it after signing in with that email)
create function public.invite_member(p_trip uuid, p_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_email text := nullif(lower(trim(p_email)), ''); i uuid;
begin
  if not public.is_active_member(p_trip) then raise exception 'not allowed'; end if;
  if v_email is null then raise exception 'email needed'; end if;
  if exists (select 1 from public.trip_members m join public.profiles p on p.id = m.user_id
             where m.trip_id = p_trip and m.removed_at is null and p.email = v_email) then
    raise exception 'already a member';
  end if;
  insert into public.trip_invites (trip_id, email) values (p_trip, v_email)
  on conflict (trip_id, email) do update set invited_by = auth.uid(), created_at = now()
  returning id into i;
  return i;
end $$;

-- invitations waiting for me
create function public.my_invites()
returns table (id uuid, trip_id uuid, trip_name text, start_date date, invited_by_name text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.id, i.trip_id, t.name, t.start_date,
    coalesce(nullif(p.name, ''), split_part(p.email, '@', 1)), i.created_at
  from public.trip_invites i
  join public.trips t on t.id = i.trip_id and t.ended_at is null
  left join public.profiles p on p.id = i.invited_by
  where public.not_blocked() and i.email = (select email from public.profiles where id = auth.uid())
  order by i.created_at desc
$$;

-- people invited to a trip (pending)
create function public.trip_pending(p_trip uuid)
returns table (id uuid, email text)
language sql stable security definer set search_path = '' as $$
  select i.id, i.email from public.trip_invites i
  where i.trip_id = p_trip and public.is_member(p_trip) order by i.created_at
$$;

create function public.respond_invite(p_invite uuid, p_accept boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare inv public.trip_invites; me public.profiles; m uuid;
begin
  if not public.not_blocked() then raise exception 'not allowed'; end if;
  select * into me from public.profiles where id = auth.uid();
  select * into inv from public.trip_invites where id = p_invite and email = me.email;
  if not found then raise exception 'invite not found'; end if;
  delete from public.trip_invites where id = inv.id;
  if not p_accept then return null; end if;
  select id into m from public.trip_members where trip_id = inv.trip_id and user_id = me.id;
  if m is not null then
    update public.trip_members set removed_at = null where id = m;
  else
    insert into public.trip_members (trip_id, user_id, email, display_name, added_by)
    values (inv.trip_id, me.id, me.email, me.name, inv.invited_by);
  end if;
  return inv.trip_id;
end $$;

-- any trip member can withdraw an invitation
create function public.cancel_invite(p_invite uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  select trip_id into t from public.trip_invites where id = p_invite;
  if t is null or not public.is_active_member(t) then raise exception 'not allowed'; end if;
  delete from public.trip_invites where id = p_invite;
end $$;

-- old way of adding people directly is replaced by invitations
drop function public.add_member(uuid, uuid, text, text, text);

-- ============ people without phone numbers ============
drop function public.trip_people(uuid);
create function public.trip_people(p_trip uuid)
returns table (id uuid, user_id uuid, name text, email text,
  avatar_seed text, avatar_path text, removed boolean)
language sql stable security definer set search_path = '' as $$
  select m.id, m.user_id,
    coalesce(nullif(p.name, ''), nullif(m.display_name, ''), split_part(coalesce(p.email, m.email), '@', 1)),
    coalesce(p.email, m.email),
    coalesce(p.avatar_seed, m.avatar_seed), p.avatar_path, m.removed_at is not null
  from public.trip_members m left join public.profiles p on p.id = m.user_id
  where m.trip_id = p_trip and public.is_member(p_trip)
  order by m.created_at, m.id
$$;

drop function public.search_people(text);
create function public.search_people(q text)
returns table (id uuid, name text, email text, avatar_seed text, avatar_path text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name, p.email, p.avatar_seed, p.avatar_path
  from public.profiles p
  where public.not_blocked() and not p.blocked and p.id <> auth.uid() and length(trim(q)) >= 2
    and (position(lower(trim(q)) in lower(p.name)) > 0 or position(lower(trim(q)) in coalesce(p.email, '')) > 0)
  order by p.name limit 10
$$;

-- ============ expense paid on behalf of someone ============
-- p_paid_by: the member who really paid (null = me). created_by still records who typed it in.
drop function public.save_expense(uuid, uuid, text, bigint, date, text, text, uuid, jsonb);
create function public.save_expense(p_trip uuid, p_id uuid, p_title text, p_amount bigint, p_date date,
  p_split_type text, p_category text, p_bill uuid, p_splits jsonb, p_paid_by uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e uuid := p_id; payer uuid := p_paid_by;
begin
  if not public.is_active_member(p_trip) then raise exception 'not allowed'; end if;
  if coalesce((select sum((x->>'share_paise')::bigint) from jsonb_array_elements(p_splits) x), 0) <> p_amount then
    raise exception 'split does not add up';
  end if;
  if p_bill is not null and not exists (select 1 from public.trip_files where id = p_bill and trip_id = p_trip) then
    raise exception 'bad bill';
  end if;
  if payer is null then
    select id into payer from public.trip_members where trip_id = p_trip and user_id = auth.uid();
  elsif not exists (select 1 from public.trip_members where id = payer and trip_id = p_trip and removed_at is null) then
    raise exception 'bad payer';
  end if;
  if e is null then
    insert into public.expenses (trip_id, title, amount_paise, paid_by, spent_on, split_type, category, bill_file_id)
    values (p_trip, trim(p_title), p_amount, payer, p_date, p_split_type, p_category, p_bill) returning id into e;
  else
    update public.expenses set title = trim(p_title), amount_paise = p_amount, spent_on = p_date,
      split_type = p_split_type, category = p_category, bill_file_id = p_bill, paid_by = payer
    where id = e and trip_id = p_trip;
    if not found then raise exception 'not found'; end if;
    delete from public.expense_splits where expense_id = e;
  end if;
  insert into public.expense_splits (trip_id, expense_id, member_id, share_paise)
  select p_trip, e, (x->>'member_id')::uuid, (x->>'share_paise')::bigint from jsonb_array_elements(p_splits) x;
  return e;
end $$;

-- API access (same rules as 0003)
grant execute on function public.invite_member(uuid, text), public.my_invites(), public.trip_pending(uuid),
  public.respond_invite(uuid, boolean), public.cancel_invite(uuid), public.trip_people(uuid), public.search_people(text),
  public.save_expense(uuid, uuid, text, bigint, date, text, text, uuid, jsonb, uuid) to authenticated;
grant execute on all functions in schema public to service_role;
revoke execute on function public.invite_member(uuid, text), public.my_invites(), public.trip_pending(uuid),
  public.respond_invite(uuid, boolean), public.cancel_invite(uuid), public.trip_people(uuid), public.search_people(text),
  public.save_expense(uuid, uuid, text, bigint, date, text, text, uuid, jsonb, uuid) from anon, public;
