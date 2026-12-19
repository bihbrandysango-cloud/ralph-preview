-- Two-step login for the admin page.
-- Run ONLY after the admin has set up the authenticator app (scanned the QR code once).
-- After this, admin data opens only for sessions that passed the 6-digit code (aal2).
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;
-- Lost phone? In Supabase: Authentication -> Users -> the admin -> delete the MFA factor,
-- then sign in again and scan a new QR code.
