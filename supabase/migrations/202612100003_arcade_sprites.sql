-- The only publicly readable objects in this bucket are game sprite sheets.
-- There are no browser write policies. Publish files with an admin session.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('arcade-sprites', 'arcade-sprites', true, 65536, array['image/png']);
