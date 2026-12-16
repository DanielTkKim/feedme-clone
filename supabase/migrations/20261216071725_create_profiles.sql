-- Profiles: one row per auth user, owner-only access via RLS.
create table public.profiles (
  id uuid not null references auth.users on delete cascade,
  display_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (id)
);

alter table public.profiles enable row level security;

-- Clients may only read their own row and edit the display name.
-- Rows are created by the trigger below and removed by the auth.users cascade.
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

create policy "Users can view their own profile"
on public.profiles for select
to authenticated
using ( (select auth.uid()) = id );

create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using ( (select auth.uid()) = id )
with check ( (select auth.uid()) = id );

-- Create the profile when an auth user is created. The email is copied once.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  created timestamptz := now();
begin
  insert into public.profiles (id, email, created_at, updated_at)
  values (new.id, new.email, created, created);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- The database moves updated_at forward and keeps created_at fixed.
create function public.set_profile_timestamps()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_timestamps
  before update on public.profiles
  for each row execute function public.set_profile_timestamps();
