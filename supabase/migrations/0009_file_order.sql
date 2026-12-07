-- Members arrange the files themselves (D-088). One order for the whole trip; smaller comes first.
alter table public.trip_files add column position double precision not null default 0;
update public.trip_files set position = -extract(epoch from created_at);
-- a new upload goes on top, as before
alter table public.trip_files alter column position set default -extract(epoch from now());
grant update (position) on public.trip_files to authenticated;
