-- Email settings (the admin's Settings page, lib/email-settings.ts).
--
-- Two rows in `settings`:
--   email_sender  who emails come from and where replies go. Public, like
--                 every other setting: the website reads it to send the
--                 newsletter's welcome email, and it's on every email anyway.
--   email_team    the team's addresses for waitlist notices. Admins only.
--
-- Run once in Supabase > SQL Editor. Safe to run again. schema.sql sets the
-- same rule, so running that again keeps it.

drop policy if exists "Anyone reads" on public.settings;
create policy "Anyone reads" on public.settings
  for select to anon, authenticated
  using (key <> 'email_team' or public.is_admin());
