-- Marché du Gabon — Supabase schema (PostgreSQL)
-- Run this in Supabase SQL Editor after creating a project.
create extension if not exists pgcrypto;

create type public.listing_status as enum ('draft','active','sold','archived');
create type public.order_status as enum ('pending','accepted','completed','cancelled');
create type public.payment_status as enum ('unpaid','pending','paid','failed','refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 80),
  phone text,
  city text,
  role text not null default 'buyer' check (role in ('buyer','seller','admin')),
  created_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null,
  price_xaf integer not null check (price_xaf > 0),
  city text not null,
  image_url text,
  status public.listing_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id),
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  total_xaf integer not null check (total_xaf > 0),
  delivery_city text,
  buyer_note text check (char_length(coalesce(buyer_note,'')) <= 1000),
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  seller_id uuid not null references public.profiles(id),
  title_snapshot text not null,
  unit_price_xaf integer not null check (unit_price_xaf > 0),
  quantity integer not null check (quantity between 1 and 20)
);

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null,
  provider_reference text,
  status public.payment_status not null default 'pending',
  amount_xaf integer not null check (amount_xaf > 0),
  created_at timestamptz not null default now()
);
-- Never store card numbers, PINs, OTPs, wallet passwords or secret API keys here.

create table public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, listing_id)
);

create index listings_public_feed on public.listings(status, created_at desc);
create index listings_seller on public.listings(seller_id, created_at desc);
create index orders_buyer on public.orders(buyer_id, created_at desc);
create index order_items_seller on public.order_items(seller_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger listings_updated_at before update on public.listings
for each row execute function public.set_updated_at();

-- Create a profile automatically when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name, phone)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name',''), 'Nouveau membre'),
    nullif(new.raw_user_meta_data->>'phone','')
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_events enable row level security;
alter table public.favorites enable row level security;

-- Public can only see active listings. Only the owner can manage their listings.
create policy "Anyone can view active listings" on public.listings
for select using (status = 'active' or seller_id = auth.uid());
create policy "Sellers create own listings" on public.listings
for insert to authenticated with check (seller_id = auth.uid());
create policy "Sellers update own listings" on public.listings
for update to authenticated using (seller_id = auth.uid()) with check (seller_id = auth.uid());
create policy "Sellers delete own listings" on public.listings
for delete to authenticated using (seller_id = auth.uid());

create policy "Members view own profile" on public.profiles
for select to authenticated using (id = auth.uid());
create policy "Members update own profile" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- Prevent users from promoting themselves to seller/admin through profile updates.
revoke update on public.profiles from authenticated;
grant update (display_name, phone, city) on public.profiles to authenticated;

create policy "Buyers view own orders" on public.orders
for select to authenticated using (buyer_id = auth.uid());
-- Order creation and totals must be validated by a trusted server.
-- Do not allow browsers to insert orders directly.
create policy "Buyers view own order items" on public.order_items
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = auth.uid())
  or seller_id = auth.uid()
);
-- Order items are inserted by the trusted server together with a validated order.

create policy "Users manage own favorites" on public.favorites
for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users view payment events for own orders" on public.payment_events
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = auth.uid())
);
-- Payment event writes must be done by a trusted server after provider verification,
-- never directly from a browser using the public anon key.

-- Browser users may read their own payment status, but cannot write payment events.
revoke insert, update, delete on public.payment_events from anon, authenticated;
revoke insert, update, delete on public.orders from anon, authenticated;
revoke insert, update, delete on public.order_items from anon, authenticated;
