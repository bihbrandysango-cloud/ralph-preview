-- Kingz Mind: step 2 (11 Dec 2026), run AFTER schema.sql.
-- Part A: room for uploaded files (ID photos, repair photos), kept PRIVATE.
alter table public.enquiries add column if not exists files jsonb not null default '[]';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('enquiry-files', 'enquiry-files', false, 6291456, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins read enquiry files" on storage.objects;
drop policy if exists "admins delete enquiry files" on storage.objects;
create policy "admins read enquiry files"   on storage.objects for select using (bucket_id = 'enquiry-files' and public.is_admin());
create policy "admins delete enquiry files" on storage.objects for delete using (bucket_id = 'enquiry-files' and public.is_admin());
-- uploads come only from the "submit" server function (service role), so no insert policy for visitors.

-- Part B: run only once the "submit" function works.
-- Visitors can no longer write to the tables directly; every form must pass the spam check in "submit".
drop policy if exists "anyone sends enquiry" on public.enquiries;
drop policy if exists "anyone books" on public.appointments;
drop policy if exists "anyone subscribes" on public.subscribers;
revoke insert on public.enquiries, public.appointments, public.subscribers from anon;

-- Part C (added 11 Dec 2026): new Supabase projects do not give the server account table rights by default.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.enquiries, public.appointments, public.subscribers, public.properties, public.news, public.admins to service_role;
grant usage, select on all sequences in schema public to service_role;
