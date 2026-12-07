-- Upload limit is 8 MB (D-054).
update storage.buckets set file_size_limit = 8388608 where id = 'trip-files';
