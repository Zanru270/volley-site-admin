-- Which of the Volley app's buildings each website building is: the app
-- building's id (its `buildings` table, in the app's own project). Picked
-- on the building's card in the admin ("Volley app building"). It's how
-- an applicant's building is found when they're placed in a unit, instead
-- of matching the two names.
--
-- Run once, in an existing project: Supabase > SQL Editor > New query,
-- paste this whole file, Run. Safe to run again: it only adds the column
-- if it's missing.

alter table public.locations add column if not exists app_building_id uuid;
