-- Each page's "Email settings" (Tour bookings, and Waitlist > Applications;
-- lib/notify-settings.ts), kept in `settings` as notify_tours and
-- notify_waitlist. They hold the team's addresses, so, like email_team,
-- only admins can read them; every other setting stays public.
--
-- Run once in Supabase > SQL Editor, in the CMS project. Safe to run
-- again. schema.sql sets the same rule.

drop policy if exists "Anyone reads" on public.settings;
create policy "Anyone reads" on public.settings
  for select to anon, authenticated
  using ((key <> 'email_team' and key not like 'notify\_%') or public.is_admin());
