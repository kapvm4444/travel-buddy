-- Plans can point at files that already live in the trip's Files section (D-075).
-- No new table: each plan keeps a small list [{ "file_id": uuid, "label": text }].
-- The table-level grants and RLS policies of schedule_items (0001, 0003) already cover the new column.
alter table public.schedule_items
  add column attachments jsonb not null default '[]'::jsonb
  check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 20);
