-- An expense may have no date: pre-bookings (trains, hotels...) are "general" expenses (D-079).
-- save_expense (0004) already passes p_date straight through, so null now works.
alter table public.expenses alter column spent_on drop not null;
