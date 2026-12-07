-- A file can have a label the user chooses (D-087). The stored file and its name stay as they are.
alter table public.trip_files add column label text check (length(label) <= 80);

-- only this column may be changed, and only while the trip is open
grant update (label) on public.trip_files to authenticated;
create policy upd on public.trip_files for update to authenticated
  using (public.is_active_member(trip_id)) with check (public.is_active_member(trip_id));
