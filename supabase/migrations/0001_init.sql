-- Travel Buddy initial schema. See docs/DATA_MODEL.md.
-- Money is integer paise. Every table has RLS. Admin uses the service role (bypasses RLS).

-- ============ tables ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  phone text,                       -- E.164 with +
  name text not null default '',
  language text not null default 'en' check (language in ('en','gu')),
  avatar_seed text not null default replace(gen_random_uuid()::text,'-',''),
  avatar_path text,
  blocked boolean not null default false,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  start_date date not null,
  end_date date,
  invite_code text not null unique default replace(gen_random_uuid()::text,'-',''),
  ended_at timestamptz,
  ended_by uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

create table public.trip_members (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  email text,
  phone text,
  user_id uuid references public.profiles(id) on delete set null,
  display_name text,
  avatar_seed text not null default replace(gen_random_uuid()::text,'-',''),
  added_by uuid references public.profiles(id) on delete set null,
  removed_at timestamptz,           -- soft remove when money history exists
  created_at timestamptz not null default now(),
  unique (trip_id, id)
);
create unique index on public.trip_members (trip_id, user_id) where user_id is not null;
create unique index on public.trip_members (trip_id, email) where email is not null;
create unique index on public.trip_members (trip_id, phone) where phone is not null;

create table public.trip_files (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  storage_path text not null unique,
  name text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  mime text,
  uploaded_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check (storage_path like trip_id::text || '/%')
);

create table public.schedule_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  date date not null,
  start_time time not null,
  end_time time,
  title text not null check (length(trim(title)) > 0),
  category text check (category in ('travel','stay','food','sightseeing','shopping','other')),
  place_name text,
  lat double precision,
  lng double precision,
  notes text,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  check ((lat is null) = (lng is null))
);
create index on public.schedule_items (trip_id, date, start_time);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  amount_paise bigint not null check (amount_paise > 0),
  paid_by uuid not null,
  spent_on date not null default current_date,
  split_type text not null check (split_type in ('equal','exact')),
  category text check (category in ('food','transport','stay','tickets','shopping','other')),
  bill_file_id uuid references public.trip_files(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (trip_id, id),
  foreign key (trip_id, paid_by) references public.trip_members (trip_id, id) deferrable initially deferred
);
create index on public.expenses (trip_id, spent_on);

create table public.expense_splits (
  trip_id uuid not null,
  expense_id uuid not null,
  member_id uuid not null,
  share_paise bigint not null check (share_paise >= 0),
  primary key (expense_id, member_id),
  foreign key (trip_id, expense_id) references public.expenses (trip_id, id) on delete cascade,
  foreign key (trip_id, member_id) references public.trip_members (trip_id, id) deferrable initially deferred
);
create index on public.expense_splits (trip_id);

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  from_member uuid not null,
  to_member uuid not null,
  amount_paise bigint not null check (amount_paise > 0),
  paid_on date not null default current_date,
  note text,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  check (from_member <> to_member),
  foreign key (trip_id, from_member) references public.trip_members (trip_id, id) deferrable initially deferred,
  foreign key (trip_id, to_member) references public.trip_members (trip_id, id) deferrable initially deferred
);

create table public.packing_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  text text not null check (length(trim(text)) > 0),
  packed boolean not null default false,
  position double precision not null default 0,
  created_at timestamptz not null default now()
);

-- ============ helper functions ============
create function public.not_blocked() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and not blocked)
$$;

create function public.is_member(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.not_blocked() and exists (
    select 1 from public.trip_members
    where trip_id = t and user_id = auth.uid() and removed_at is null)
$$;

create function public.is_active_member(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_member(t) and exists (select 1 from public.trips where id = t and ended_at is null)
$$;

create function public.is_creator(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.not_blocked() and exists (select 1 from public.trips where id = t and created_by = auth.uid())
$$;

create function public.mask_phone(p text) returns text
language sql immutable as $$
  select case when p is null then null
    when length(p) < 8 then '•••••'
    else left(p, 5) || '•••••' || right(p, 2) end
$$;

-- positive = will get money, negative = has to give
create function public.member_balance(m uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(amount_paise) from public.expenses where paid_by = m), 0)
    - coalesce((select sum(share_paise) from public.expense_splits where member_id = m), 0)
    + coalesce((select sum(amount_paise) from public.settlements where from_member = m), 0)
    - coalesce((select sum(amount_paise) from public.settlements where to_member = m), 0))::bigint
$$;

-- ============ auth sync ============
-- Link pending members to a user, using only *verified* email / phone.
create function public.link_members(uid uuid, v_email text, v_phone text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.trip_members m set user_id = uid, removed_at = null
  where m.id in (
    select distinct on (c.trip_id) c.id from public.trip_members c
    where c.user_id is null and (c.email = v_email or c.phone = v_phone)
      and not exists (select 1 from public.trip_members x where x.trip_id = c.trip_id and x.user_id = uid)
    order by c.trip_id, c.created_at);
end $$;

create function public.sync_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := nullif(lower(new.email), '');
  v_phone text := case when nullif(new.phone, '') is null then null else '+' || ltrim(new.phone, '+') end;
begin
  insert into public.profiles (id, email, phone) values (new.id, v_email, v_phone)
  on conflict (id) do update set email = excluded.email, phone = excluded.phone;
  perform public.link_members(new.id,
    case when new.email_confirmed_at is not null then v_email end,
    case when new.phone_confirmed_at is not null then v_phone end);
  return new;
end $$;

create trigger on_auth_user_sync
after insert or update of email, phone, email_confirmed_at, phone_confirmed_at on auth.users
for each row execute function public.sync_auth_user();

-- ============ touch (last edited by) ============
create function public.touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end $$;
create trigger touch before insert or update on public.trips for each row execute function public.touch();
create trigger touch before insert or update on public.schedule_items for each row execute function public.touch();
create trigger touch before insert or update on public.expenses for each row execute function public.touch();
create trigger touch before insert or update on public.settlements for each row execute function public.touch();

-- ============ RPCs ============
create function public.create_trip(p_name text, p_start date, p_end date default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  if not public.not_blocked() then raise exception 'not allowed'; end if;
  insert into public.trips (name, start_date, end_date, created_by)
  values (trim(p_name), p_start, p_end, auth.uid()) returning id into t;
  insert into public.trip_members (trip_id, user_id, email, phone, display_name, added_by)
  select t, id, email, phone, name, id from public.profiles where id = auth.uid();
  return t;
end $$;

create function public.add_member(p_trip uuid, p_user uuid default null, p_email text default null,
  p_phone text default null, p_name text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := p_user;
  v_email text := nullif(lower(trim(p_email)), '');
  v_phone text := nullif(trim(p_phone), '');
  v_name text := nullif(trim(p_name), '');
  m uuid;
begin
  if not public.is_active_member(p_trip) then raise exception 'not allowed'; end if;
  if v_user is null then
    select id into v_user from public.profiles
    where (v_email is not null and email = v_email) or (v_phone is not null and phone = v_phone)
    limit 1;
  end if;
  if v_user is not null then
    select email, phone, coalesce(nullif(name, ''), v_name) into v_email, v_phone, v_name
    from public.profiles where id = v_user;
    if not found then raise exception 'user not found'; end if;
  elsif v_email is null and v_phone is null then
    raise exception 'email or phone needed';
  end if;

  select id into m from public.trip_members
  where trip_id = p_trip and (user_id = v_user or email = v_email or phone = v_phone) limit 1;
  if m is not null then
    update public.trip_members set removed_at = null, user_id = coalesce(user_id, v_user) where id = m;
    return m;
  end if;
  insert into public.trip_members (trip_id, user_id, email, phone, display_name, added_by)
  values (p_trip, v_user, v_email, v_phone, v_name, auth.uid()) returning id into m;
  return m;
end $$;

create function public.remove_member(p_member uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.trip_members;
begin
  select * into r from public.trip_members where id = p_member;
  if not found or not public.is_active_member(r.trip_id) then raise exception 'not allowed'; end if;
  if r.user_id is not null and exists (select 1 from public.trips where id = r.trip_id and created_by = r.user_id) then
    raise exception 'creator cannot be removed';
  end if;
  if public.member_balance(p_member) <> 0 then raise exception 'balance not zero'; end if;
  if exists (select 1 from public.expenses where paid_by = p_member)
     or exists (select 1 from public.expense_splits where member_id = p_member)
     or exists (select 1 from public.settlements where from_member = p_member or to_member = p_member) then
    update public.trip_members set removed_at = now() where id = p_member;
  else
    delete from public.trip_members where id = p_member;
  end if;
end $$;

create function public.join_trip(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid; me public.profiles;
begin
  if not public.not_blocked() then raise exception 'not allowed'; end if;
  select id into t from public.trips where invite_code = p_code and ended_at is null;
  if t is null then raise exception 'invalid link'; end if;
  select * into me from public.profiles where id = auth.uid();
  update public.trip_members set user_id = me.id, removed_at = null
  where id = (select id from public.trip_members where trip_id = t
    and (user_id = me.id or (user_id is null and (email = me.email or phone = me.phone)))
    order by (user_id = me.id) desc nulls last limit 1);
  if not found then
    insert into public.trip_members (trip_id, user_id, email, phone, display_name, added_by)
    values (t, me.id, me.email, me.phone, me.name, me.id);
  end if;
  return t;
end $$;

create function public.end_trip(p_trip uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_creator(p_trip) then raise exception 'not allowed'; end if;
  update public.trips set ended_at = now(), ended_by = auth.uid() where id = p_trip;
end $$;

create function public.reopen_trip(p_trip uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_creator(p_trip) then raise exception 'not allowed'; end if;
  update public.trips set ended_at = null, ended_by = null where id = p_trip;
end $$;

create function public.reset_invite(p_trip uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare c text := replace(gen_random_uuid()::text, '-', '');
begin
  if not public.is_creator(p_trip) then raise exception 'not allowed'; end if;
  update public.trips set invite_code = c where id = p_trip;
  return c;
end $$;

-- Members with display info. Full phone/email of others is never returned unmasked (phone).
create function public.trip_people(p_trip uuid)
returns table (id uuid, user_id uuid, name text, email text, phone_masked text,
  avatar_seed text, avatar_path text, removed boolean)
language sql stable security definer set search_path = '' as $$
  select m.id, m.user_id,
    coalesce(nullif(p.name, ''), nullif(m.display_name, ''), split_part(coalesce(p.email, m.email), '@', 1),
      public.mask_phone(coalesce(p.phone, m.phone))),
    coalesce(p.email, m.email), public.mask_phone(coalesce(p.phone, m.phone)),
    coalesce(p.avatar_seed, m.avatar_seed), p.avatar_path, m.removed_at is not null
  from public.trip_members m left join public.profiles p on p.id = m.user_id
  where m.trip_id = p_trip and public.is_member(p_trip)
  order by m.created_at, m.id
$$;

create function public.search_people(q text)
returns table (id uuid, name text, email text, phone_masked text, avatar_seed text, avatar_path text)
language sql stable security definer set search_path = '' as $$
  with s as (select trim(q) as t, regexp_replace(q, '[^0-9]', '', 'g') as d)
  select p.id, p.name, p.email, public.mask_phone(p.phone), p.avatar_seed, p.avatar_path
  from public.profiles p, s
  where public.not_blocked() and not p.blocked and p.id <> auth.uid() and length(s.t) >= 2 and (
    -- phone: exact full number only, no partial browsing
    (s.t ~ '^[+0-9 ()-]+$' and length(s.d) >= 10 and (p.phone = '+' || s.d or p.phone = '+91' || s.d))
    or (s.t !~ '^[+0-9 ()-]+$' and (position(lower(s.t) in lower(p.name)) > 0 or position(lower(s.t) in coalesce(p.email, '')) > 0)))
  order by p.name limit 10
$$;

-- p_splits: [{"member_id": "...", "share_paise": 123}]
create function public.save_expense(p_trip uuid, p_id uuid, p_title text, p_amount bigint, p_date date,
  p_split_type text, p_category text, p_bill uuid, p_splits jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e uuid := p_id; me uuid;
begin
  if not public.is_active_member(p_trip) then raise exception 'not allowed'; end if;
  if coalesce((select sum((x->>'share_paise')::bigint) from jsonb_array_elements(p_splits) x), 0) <> p_amount then
    raise exception 'split does not add up';
  end if;
  if p_bill is not null and not exists (select 1 from public.trip_files where id = p_bill and trip_id = p_trip) then
    raise exception 'bad bill';
  end if;
  if e is null then
    select id into me from public.trip_members where trip_id = p_trip and user_id = auth.uid();
    insert into public.expenses (trip_id, title, amount_paise, paid_by, spent_on, split_type, category, bill_file_id)
    values (p_trip, trim(p_title), p_amount, me, p_date, p_split_type, p_category, p_bill) returning id into e;
  else
    update public.expenses set title = trim(p_title), amount_paise = p_amount, spent_on = p_date,
      split_type = p_split_type, category = p_category, bill_file_id = p_bill
    where id = e and trip_id = p_trip;
    if not found then raise exception 'not found'; end if;
    delete from public.expense_splits where expense_id = e;
  end if;
  insert into public.expense_splits (trip_id, expense_id, member_id, share_paise)
  select p_trip, e, (x->>'member_id')::uuid, (x->>'share_paise')::bigint from jsonb_array_elements(p_splits) x;
  return e;
end $$;

-- ============ row level security ============
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.trip_files enable row level security;
alter table public.schedule_items enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.settlements enable row level security;
alter table public.packing_items enable row level security;

create policy self_read on public.profiles for select to authenticated using (id = auth.uid());
create policy self_update on public.profiles for update to authenticated
  using (id = auth.uid() and not blocked) with check (id = auth.uid());
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (name, language, avatar_seed, avatar_path, last_login_at) on public.profiles to authenticated;

create policy read on public.trips for select to authenticated using (public.is_member(id));
create policy edit on public.trips for update to authenticated
  using (public.is_active_member(id)) with check (public.is_member(id));
create policy remove on public.trips for delete to authenticated using (public.is_creator(id));
revoke insert, update on public.trips from anon, authenticated;
grant update (name, start_date, end_date) on public.trips to authenticated;

create policy read on public.trip_members for select to authenticated using (public.is_member(trip_id));
-- no direct writes: add_member / remove_member / join_trip only
revoke insert, update, delete on public.trip_members from anon, authenticated;
-- members' raw phone numbers must not be readable
revoke select on public.trip_members from anon, authenticated;
grant select (id, trip_id, user_id, display_name, avatar_seed, removed_at, created_at) on public.trip_members to authenticated;

create policy read on public.trip_files for select to authenticated using (public.is_member(trip_id));
create policy ins on public.trip_files for insert to authenticated with check (public.is_active_member(trip_id));
create policy del on public.trip_files for delete to authenticated
  using (public.is_active_member(trip_id) or public.is_creator(trip_id)); -- creator can clear files after End Trip

create policy read on public.schedule_items for select to authenticated using (public.is_member(trip_id));
create policy ins on public.schedule_items for insert to authenticated with check (public.is_active_member(trip_id));
create policy upd on public.schedule_items for update to authenticated
  using (public.is_active_member(trip_id)) with check (public.is_active_member(trip_id));
create policy del on public.schedule_items for delete to authenticated using (public.is_active_member(trip_id));

create policy read on public.expenses for select to authenticated using (public.is_member(trip_id));
create policy del on public.expenses for delete to authenticated using (public.is_active_member(trip_id));
revoke insert, update on public.expenses from anon, authenticated;

create policy read on public.expense_splits for select to authenticated using (public.is_member(trip_id));
revoke insert, update, delete on public.expense_splits from anon, authenticated;

create policy read on public.settlements for select to authenticated using (public.is_member(trip_id));
create policy ins on public.settlements for insert to authenticated with check (public.is_active_member(trip_id));
create policy upd on public.settlements for update to authenticated
  using (public.is_active_member(trip_id)) with check (public.is_active_member(trip_id));
create policy del on public.settlements for delete to authenticated using (public.is_active_member(trip_id));

-- personal list; stays editable after End Trip
create policy own on public.packing_items for all to authenticated
  using (owner_id = auth.uid() and public.is_member(trip_id))
  with check (owner_id = auth.uid() and public.is_member(trip_id));

-- internal functions are not callable from the API
revoke execute on function public.link_members(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.member_balance(uuid) from public, anon, authenticated;

-- ============ storage ============
insert into storage.buckets (id, name, public, file_size_limit)
values ('trip-files', 'trip-files', false, 10485760), ('avatars', 'avatars', true, 1048576)
on conflict (id) do nothing;

create policy trip_files_read on storage.objects for select to authenticated
  using (bucket_id = 'trip-files' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy trip_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'trip-files' and public.is_active_member(((storage.foldername(name))[1])::uuid));
create policy trip_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'trip-files' and (public.is_active_member(((storage.foldername(name))[1])::uuid)
    or public.is_creator(((storage.foldername(name))[1])::uuid)));

create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
