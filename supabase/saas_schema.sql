-- Nova SaaS: multi-tenant storefront foundation
create table if not exists public.saas_stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '' check (char_length(description) <= 500),
  city text not null default 'Libreville',
  plan text not null default 'free' check (plan in ('free','plus','pro')),
  status text not null default 'active' check (status in ('active','paused')),
  created_at timestamptz not null default now()
);

create table if not exists public.saas_products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.saas_stores(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  price_xaf integer not null check (price_xaf > 0),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists saas_stores_owner_idx on public.saas_stores(owner_id);
create index if not exists saas_products_store_idx on public.saas_products(store_id);

alter table public.saas_stores enable row level security;
alter table public.saas_products enable row level security;

drop policy if exists "Nova SaaS public reads active stores" on public.saas_stores;
create policy "Nova SaaS public reads active stores"
on public.saas_stores for select
using (status = 'active');

drop policy if exists "Nova SaaS owners manage own stores" on public.saas_stores;
create policy "Nova SaaS owners manage own stores"
on public.saas_stores for all to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists "Nova SaaS public reads active products" on public.saas_products;
create policy "Nova SaaS public reads active products"
on public.saas_products for select
using (
  is_active = true and exists (
    select 1 from public.saas_stores s
    where s.id = store_id and s.status = 'active'
  )
);

drop policy if exists "Nova SaaS owners manage own products" on public.saas_products;
create policy "Nova SaaS owners manage own products"
on public.saas_products for all to authenticated
using (
  exists (select 1 from public.saas_stores s
          where s.id = store_id and s.owner_id = auth.uid())
)
with check (
  exists (select 1 from public.saas_stores s
          where s.id = store_id and s.owner_id = auth.uid())
);
