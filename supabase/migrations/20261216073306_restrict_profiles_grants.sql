-- Default privileges on this project grant every table privilege to anon and
-- authenticated. Reset them so clients can only read their own row and edit
-- display_name (email and timestamps stay under database control).
revoke all on public.profiles from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
