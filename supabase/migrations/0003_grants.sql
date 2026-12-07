-- Supabase no longer grants API access to new tables automatically, so grant it here, least first.
-- Row Level Security still decides which rows each user sees.

grant usage on schema public to anon, authenticated, service_role;

-- start from nothing for the browser-facing roles
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- admin panel (server only)
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- signed-in users
grant select on public.profiles to authenticated;
grant update (name, language, avatar_seed, avatar_path, last_login_at) on public.profiles to authenticated;
grant select, delete on public.trips to authenticated;
grant update (name, start_date, end_date) on public.trips to authenticated;
-- no email / phone columns: other people's numbers stay hidden
grant select (id, trip_id, user_id, display_name, avatar_seed, removed_at, created_at) on public.trip_members to authenticated;
grant select, insert, delete on public.trip_files to authenticated;
grant select, insert, update, delete on public.schedule_items, public.settlements, public.packing_items to authenticated;
grant select, delete on public.expenses to authenticated;
grant select on public.expense_splits to authenticated;

grant execute on all functions in schema public to authenticated;
revoke execute on function public.link_members(uuid, text, text), public.member_balance(uuid) from authenticated;

-- signed out: only a harmless function, used by the daily keep-alive
grant execute on function public.mask_phone(text) to anon;
