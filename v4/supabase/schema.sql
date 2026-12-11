-- ============================================================
-- KINGZ MIND website back end (Supabase / PostgreSQL)
-- Run once: Supabase dashboard > SQL Editor > New query > paste all > Run.
-- Safe to re-run: it uses "if not exists" / "or replace" where it can.
-- ============================================================

-- ---------- 1. Admins: only people listed here can edit the site ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- 2. Properties (rentals, sales, land, projects) ----------
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,                       -- used in the web address: property.html?p=project-01
  title text not null,                             -- e.g. "Project 01"
  kind text not null default 'rent'                -- rent | sale | land | project
    check (kind in ('rent','sale','land','project')),
  status text not null default 'available'         -- available | let | sold | under_construction | completed
    check (status in ('available','let','sold','under_construction','completed')),
  town text,                                       -- e.g. Buea
  quarter text,                                    -- e.g. Molyko
  unit_types text,                                 -- e.g. "F1 · F2"
  bedrooms text,                                   -- free text, e.g. "1–2"
  price_fcfa bigint,                               -- empty = "price on request"
  price_note text,                                 -- e.g. "per month", "per m²"
  summary text,                                    -- one line for cards
  description text,                                -- full text for the property page
  features text[] default '{}',                    -- e.g. {"Parking","Water tank","Security"}
  cover_url text,                                  -- main photo
  gallery jsonb not null default '[]',             -- [{"url":"...","caption":"..."}]
  image_label text default 'Photo'                 -- Photo | Artist's impression | Design visual
    check (image_label in ('Photo','Artist''s impression','Design visual')),
  featured boolean not null default false,         -- show on the home page
  published boolean not null default true,         -- false = hidden from the public site
  sort_order int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 3. Enquiries from the 5 service forms ----------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  form text not null,                              -- Land | Construction | Rental application | Property management | Renovation | Contact
  ref text,                                        -- reference shown to the client (from the Google Sheet)
  name text, phone text, email text,
  fields jsonb not null default '{}',              -- every answer from the form
  property_slug text,
  status text not null default 'new' check (status in ('new','contacted','in_progress','closed')),
  notes text,
  created_at timestamptz not null default now()
);

-- ---------- 4. Appointments ("Schedule an appointment") ----------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  service text,                                    -- Land | Construction | Rentals | Property management | Renovation | Other
  preferred_date date,
  preferred_time text,
  message text,
  property_slug text,
  status text not null default 'new' check (status in ('new','confirmed','done','cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

-- ---------- 5. Newsletter ----------
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists subscribers_email_key on public.subscribers (lower(email));

-- ---------- 6. News & community posts ----------
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text,
  body text,                                       -- plain text; blank line = new paragraph
  cover_url text,
  published boolean not null default false,
  published_at date default current_date,
  created_at timestamptz not null default now()
);

-- keep updated_at fresh on properties
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists properties_touch on public.properties;
create trigger properties_touch before update on public.properties
  for each row execute function public.touch_updated_at();

-- ============================================================
-- SECURITY (Row Level Security)
-- Visitors: can READ published properties and news, can only SEND
--           enquiries, appointments and newsletter sign-ups.
--           They can never read anyone's details.
-- Admins:   can read and change everything.
-- ============================================================
alter table public.admins       enable row level security;
alter table public.properties   enable row level security;
alter table public.enquiries    enable row level security;
alter table public.appointments enable row level security;
alter table public.subscribers  enable row level security;
alter table public.news         enable row level security;

drop policy if exists "admins see admins" on public.admins;
create policy "admins see admins" on public.admins for select using (public.is_admin());

drop policy if exists "public reads published properties" on public.properties;
create policy "public reads published properties" on public.properties for select using (published or public.is_admin());
drop policy if exists "admins write properties" on public.properties;
create policy "admins write properties" on public.properties for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public reads published news" on public.news;
create policy "public reads published news" on public.news for select using (published or public.is_admin());
drop policy if exists "admins write news" on public.news;
create policy "admins write news" on public.news for all using (public.is_admin()) with check (public.is_admin());

-- send-only tables: anyone may insert, only admins may read / update / delete
drop policy if exists "anyone sends enquiry" on public.enquiries;
create policy "anyone sends enquiry" on public.enquiries for insert with check (status = 'new' and notes is null);
drop policy if exists "admins manage enquiries" on public.enquiries;
create policy "admins manage enquiries" on public.enquiries for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone books" on public.appointments;
create policy "anyone books" on public.appointments for insert with check (status = 'new' and notes is null);
drop policy if exists "admins manage appointments" on public.appointments;
create policy "admins manage appointments" on public.appointments for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone subscribes" on public.subscribers;
create policy "anyone subscribes" on public.subscribers for insert with check (length(email) between 5 and 200 and email like '%_@_%._%');
drop policy if exists "admins manage subscribers" on public.subscribers;
create policy "admins manage subscribers" on public.subscribers for all using (public.is_admin()) with check (public.is_admin());

-- basic size limits so nobody can flood the tables with huge text
alter table public.enquiries    drop constraint if exists enquiries_size;
alter table public.enquiries    add  constraint enquiries_size check (pg_column_size(fields) < 20000);
alter table public.appointments drop constraint if exists appointments_size;
alter table public.appointments add  constraint appointments_size check (length(coalesce(message,'')) < 3000 and length(name) < 150 and length(phone) < 40);

-- explicit table access for the website (Row Level Security above still decides which rows)
grant usage on schema public to anon, authenticated;
grant select on public.properties, public.news to anon, authenticated;
grant insert on public.enquiries, public.appointments, public.subscribers to anon, authenticated;
grant select, insert, update, delete on public.properties, public.news, public.enquiries, public.appointments, public.subscribers to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ============================================================
-- PHOTO STORAGE: bucket "media" — public to view, admins to upload
-- ============================================================
insert into storage.buckets (id, name, public)
values ('media','media', true)
on conflict (id) do update set public = true;

-- a public bucket already serves each photo by its link; no "select" policy, so nobody can list every file
drop policy if exists "public views media" on storage.objects;
drop policy if exists "admins list media" on storage.objects;
create policy "admins list media" on storage.objects for select using (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins upload media" on storage.objects;
create policy "admins upload media" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins change media" on storage.objects;
create policy "admins change media" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

-- ============================================================
-- STARTING CONTENT (the two buildings for rent now). Edit later in /admin.
-- Photo paths point to the files that ship with the website.
-- ============================================================
insert into public.properties (slug,title,kind,status,unit_types,bedrooms,summary,description,features,cover_url,gallery,image_label,featured,sort_order)
values
('project-01','Project 01','rent','available','F1 · F2','1–2',
 'F1 and F2 flats, ready to move into.',
 'Each flat has a parlour, kitchen and toilet. F1 has one bedroom; F2 has two. Ask on WhatsApp for the rent, the town and a viewing.',
 '{"Parlour","Kitchen","Toilet","Glass balconies"}',
 'img/project01.jpg',
 '[{"url":"img/project01.jpg","caption":"Project 01"},{"url":"img/project01-frame.jpg","caption":"During construction"},{"url":"img/project01-finished.jpg","caption":"Finished, artist''s impression"}]',
 'Photo',true,10),
('project-02','Project 02','rent','available','F1 · F2','1–2',
 'F1 and F2 flats in a new six-storey building.',
 'A new building with F1 and F2 flats. Ask on WhatsApp for the rent, the town and a viewing.',
 '{"Parlour","Kitchen","Toilet","Balconies"}',
 'img/project02-render.jpg',
 '[{"url":"img/project02-render.jpg","caption":"Project 02"},{"url":"img/project02-site.jpg","caption":"During construction"},{"url":"img/project02-site2.jpg","caption":"During construction"},{"url":"img/rentals-orange.jpg","caption":"Colour study, artist''s impression"}]',
 'Photo',true,20)
on conflict (slug) do nothing;
