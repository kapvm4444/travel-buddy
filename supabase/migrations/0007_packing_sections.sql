-- Packing list: own sections and an optional quantity (D-084).
create table public.packing_sections (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  name text not null check (length(trim(name)) between 1 and 40),
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  unique (id, trip_id, owner_id)
);

-- the three-column key stops an item from pointing at someone else's (or another trip's) section
alter table public.packing_items
  add column qty integer check (qty between 1 and 999),
  add column section_id uuid,
  add foreign key (section_id, trip_id, owner_id)
    references public.packing_sections (id, trip_id, owner_id) on delete set null (section_id);

alter table public.packing_sections enable row level security;
create policy own on public.packing_sections for all to authenticated
  using (owner_id = auth.uid() and public.is_member(trip_id))
  with check (owner_id = auth.uid() and public.is_member(trip_id));

revoke all on public.packing_sections from anon, authenticated;
grant all on public.packing_sections to service_role;
grant select, insert, update, delete on public.packing_sections to authenticated;
