-- Blumark portal, phase 2: customer details, machines, warranty, spare parts and stock.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Needs 0001 first.
begin;

alter table public.profiles
  add column phone text not null default '' check (char_length(phone) <= 40),
  add column address text not null default '' check (char_length(address) <= 500);

-- Machine models Blumark sells. Separate from the Google Sheet, which only feeds the public website.
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 160),
  category text not null default '' check (char_length(category) <= 80),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- One row per machine sold to a customer. No warranty date = sold without warranty.
create table public.sold_machines (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete restrict,
  product_id uuid not null references public.products (id) on delete restrict,
  serial_no text not null unique check (char_length(serial_no) between 1 and 80),
  sold_on date not null,
  warranty_until date check (warranty_until >= sold_on),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now()
);
create index on public.sold_machines (customer_id);
create index on public.sold_machines (product_id);

create table public.parts (
  id uuid primary key default gen_random_uuid(),
  part_no text not null unique check (char_length(part_no) between 1 and 80),
  name text not null check (char_length(name) between 1 and 160),
  stock integer not null default 0 check (stock >= 0),
  low_at integer not null default 2 check (low_at >= 0),
  stock_status text not null generated always as (
    case when stock = 0 then 'out' when stock <= low_at then 'low' else 'in' end
  ) stored,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Which spare part fits which machine model.
create table public.product_parts (
  product_id uuid not null references public.products (id) on delete cascade,
  part_id uuid not null references public.parts (id) on delete cascade,
  primary key (product_id, part_id)
);
create index on public.product_parts (part_id);

-- Every stock change, so the quantity can always be explained.
create table public.stock_moves (
  id bigint generated always as identity primary key,
  part_id uuid not null references public.parts (id) on delete cascade,
  change integer not null check (change <> 0),
  stock_after integer not null,
  reason text not null check (reason in ('opening', 'received', 'used', 'correction')),
  note text not null default '' check (char_length(note) <= 200),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.stock_moves (part_id, id desc);
create index on public.stock_moves (created_by);

-- Changes the quantity and writes the history together. The row lock keeps two people's changes correct.
create function public.move_stock(p_part uuid, p_change integer, p_reason text, p_note text, p_by uuid)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  new_stock integer;
begin
  update public.parts set stock = stock + p_change where id = p_part returning stock into new_stock;
  if not found then raise exception 'part not found' using errcode = 'P0002'; end if;
  insert into public.stock_moves (part_id, change, stock_after, reason, note, created_by)
  values (p_part, p_change, new_stock, p_reason, p_note, p_by);
  return new_stock;
end
$$;

-- Replaces the list of machine models a part fits, all or nothing.
create function public.set_part_products(p_part uuid, p_products uuid[])
returns void
language sql security definer set search_path = ''
as $$
  delete from public.product_parts where part_id = p_part and product_id <> all (p_products);
  insert into public.product_parts (product_id, part_id)
  select distinct p, p_part from unnest(p_products) as p
  on conflict do nothing;
$$;

-- Nobody reaches these tables from a browser: no policies and no grants for signed-in users.
-- The website's server reads and writes them after checking the person's role.
alter table public.products enable row level security;
alter table public.sold_machines enable row level security;
alter table public.parts enable row level security;
alter table public.product_parts enable row level security;
alter table public.stock_moves enable row level security;

revoke all on public.products, public.sold_machines, public.parts, public.product_parts, public.stock_moves
  from public, anon, authenticated, service_role;
revoke all on function public.move_stock(uuid, integer, text, text, uuid) from public, anon, authenticated;
revoke all on function public.set_part_products(uuid, uuid[]) from public, anon, authenticated;

grant select, insert, update, delete on public.products, public.sold_machines to service_role;
-- The quantity is left out on purpose: it can only change through move_stock, which writes the history.
grant select, delete on public.parts to service_role;
grant insert (part_no, name, low_at, active), update (part_no, name, low_at, active) on public.parts to service_role;
grant select on public.product_parts, public.stock_moves to service_role;
grant execute on function public.move_stock(uuid, integer, text, text, uuid) to service_role;
grant execute on function public.set_part_products(uuid, uuid[]) to service_role;

commit;
