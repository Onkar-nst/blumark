-- Blumark portal, phase 1: login profiles and roles.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
begin;

create type public.app_role as enum ('super_admin', 'sales', 'inventory', 'viewer', 'customer');

-- One row per person allowed in. A login without a row here has no access at all.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null check (char_length(full_name) between 1 and 120),
  role public.app_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Role of the signed-in person, or null when switched off. Kept in a schema the API does not expose;
-- "security definer" lets policies read profiles without triggering themselves.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create function private.current_app_role()
returns public.app_role
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid()) and active
$$;
revoke all on function private.current_app_role() from public;
grant execute on function private.current_app_role() to authenticated;

create policy "Read own profile, super admins read all"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select private.current_app_role()) = 'super_admin'
  );

-- Signed-in users can only read. All changes go through the website's server, which checks the role first.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

commit;
