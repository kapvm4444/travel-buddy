-- A file label can be up to 256 characters, was 80 (D-090).
alter table public.trip_files
  drop constraint trip_files_label_check,
  add constraint trip_files_label_check check (length(label) <= 256);
