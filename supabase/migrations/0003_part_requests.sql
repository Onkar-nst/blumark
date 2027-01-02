-- Blumark portal, phase 3: spare part requests from customers.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Needs 0001 and 0002 first.
begin;

create table public.part_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  part_id uuid not null references public.parts (id) on delete cascade,
  -- Kept without a machine when the machine is removed later.
  sold_machine_id uuid references public.sold_machines (id) on delete set null,
  quantity integer not null check (quantity between 1 and 999),
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'new' check (status in ('new', 'in_progress', 'done', 'cancelled')),
  created_at timestamptz not null default now()
);
create index on public.part_requests (customer_id, created_at desc);
create index on public.part_requests (status, created_at desc);
create index on public.part_requests (part_id);
-- One open request per part and machine, so a double click or repeat doesn't create a second one.
create unique index part_requests_one_open on public.part_requests (sold_machine_id, part_id)
  where status in ('new', 'in_progress');

-- As in 0002: only the website's server reaches this table, after checking who is signed in.
alter table public.part_requests enable row level security;
revoke all on public.part_requests from public, anon, authenticated, service_role;
grant select, insert, delete, update (status) on public.part_requests to service_role;

commit;
