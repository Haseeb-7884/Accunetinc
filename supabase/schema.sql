-- Accunet portal database
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- It is safe to run again: it only creates what is missing.

create extension if not exists pgcrypto;

-- ───────────────────────── Profiles & roles ─────────────────────────
-- One row per signed-in user. role decides which dashboard they see.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'vendor' check (role in ('admin', 'vendor')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'vendor')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ───────────────────────── Website form submissions ─────────────────────────
-- Contact form, help desk tickets and remote support bookings all land here.
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  type text not null check (type in ('contact', 'ticket', 'booking')),
  status text not null default 'new' check (status in ('new', 'in_progress', 'waiting', 'resolved', 'closed')),
  name text not null,
  email text not null,
  company text,
  phone text,
  subject text,
  category text,
  priority text check (priority in ('Low', 'Normal', 'High', 'Urgent')),
  message text,
  plan_id text,          -- bookings: which support plan
  amount numeric(10, 2), -- bookings: price at time of booking
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
  meta jsonb not null default '{}'::jsonb, -- system details, preferred time, etc.
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists submissions_type_status_idx on public.submissions (type, status, created_at desc);

-- ───────────────────────── Vendors ─────────────────────────
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  company text not null,
  contact_name text not null,
  email text not null,
  phone text,
  website text,
  category text,
  description text,
  commission_rate numeric(5, 2) not null default 10.00, -- percent
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  api_key text unique not null default encode(gen_random_bytes(18), 'hex'), -- for sale postbacks
  admin_notes text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Products ─────────────────────────
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  code text unique not null default substr(encode(gen_random_bytes(6), 'hex'), 1, 10), -- affiliate code used in /go/<code>
  title text not null,
  description text,
  category text,
  price numeric(10, 2),
  currency text not null default 'USD',
  destination_url text not null, -- vendor's product page
  image_url text,
  image_public_id text,
  commission_rate numeric(5, 2), -- overrides the vendor rate when set
  status text not null default 'pending' check (status in ('draft', 'pending', 'active', 'rejected', 'archived')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_status_idx on public.products (status, created_at desc);

-- ───────────────────────── Affiliate clicks & sales ─────────────────────────
create table if not exists public.clicks (
  id uuid primary key default gen_random_uuid(), -- sent to the vendor as click_id
  product_id uuid not null references public.products (id) on delete cascade,
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  referrer text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists clicks_vendor_idx on public.clicks (vendor_id, created_at desc);

create table if not exists public.conversions (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  click_id uuid references public.clicks (id) on delete set null,
  order_ref text,
  amount numeric(10, 2) not null check (amount >= 0),
  commission_rate numeric(5, 2) not null,
  commission numeric(10, 2) not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid', 'rejected')),
  source text not null default 'vendor' check (source in ('vendor', 'postback', 'admin')),
  created_at timestamptz not null default now(),
  unique (vendor_id, order_ref)
);
create index if not exists conversions_vendor_idx on public.conversions (vendor_id, created_at desc);

-- ───────────────────────── Row level security ─────────────────────────
-- Public forms and click tracking write through the server with the secret key,
-- so visitors never need direct table access.
alter table public.profiles enable row level security;
alter table public.submissions enable row level security;
alter table public.vendors enable row level security;
alter table public.products enable row level security;
alter table public.clicks enable row level security;
alter table public.conversions enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "admin manages profiles" on public.profiles;
create policy "admin manages profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manages submissions" on public.submissions;
create policy "admin manages submissions" on public.submissions for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "vendor reads own record" on public.vendors;
create policy "vendor reads own record" on public.vendors for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "vendor updates own record" on public.vendors;
create policy "vendor updates own record" on public.vendors for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "admin manages vendors" on public.vendors;
create policy "admin manages vendors" on public.vendors for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone reads active products" on public.products;
create policy "anyone reads active products" on public.products for select using (status = 'active');
drop policy if exists "vendor manages own products" on public.products;
create policy "vendor manages own products" on public.products for all
  using (vendor_id in (select id from public.vendors where user_id = auth.uid() and status = 'approved'))
  with check (vendor_id in (select id from public.vendors where user_id = auth.uid() and status = 'approved'));
drop policy if exists "admin manages products" on public.products;
create policy "admin manages products" on public.products for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "vendor reads own clicks" on public.clicks;
create policy "vendor reads own clicks" on public.clicks for select
  using (vendor_id in (select id from public.vendors where user_id = auth.uid()) or public.is_admin());

drop policy if exists "vendor reads own conversions" on public.conversions;
create policy "vendor reads own conversions" on public.conversions for select
  using (vendor_id in (select id from public.vendors where user_id = auth.uid()) or public.is_admin());
drop policy if exists "admin manages conversions" on public.conversions;
create policy "admin manages conversions" on public.conversions for all using (public.is_admin()) with check (public.is_admin());

-- Vendors must not change their own status, commission or key.
create or replace function public.guard_vendor_update()
returns trigger language plpgsql as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    new.status := old.status;
    new.commission_rate := old.commission_rate;
    new.api_key := old.api_key;
    new.user_id := old.user_id;
    new.admin_notes := old.admin_notes;
  end if;
  return new;
end $$;
drop trigger if exists vendors_guard on public.vendors;
create trigger vendors_guard before update on public.vendors for each row execute function public.guard_vendor_update();

-- Vendor product edits go back to review; vendors cannot self-approve or feature.
create or replace function public.guard_product_write()
returns trigger language plpgsql as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    if new.status not in ('draft', 'pending', 'archived') then new.status := 'pending'; end if;
    if tg_op = 'UPDATE' then
      new.featured := old.featured;
      new.commission_rate := old.commission_rate;
    else
      new.featured := false;
      new.commission_rate := null;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists products_guard on public.products;
create trigger products_guard before insert or update on public.products for each row execute function public.guard_product_write();

-- ───────────────────────── Recording sales ─────────────────────────
-- Works out the commission from the product (or vendor) rate and saves the sale.
create or replace function public.record_conversion(p_vendor uuid, p_product uuid, p_click uuid, p_order text, p_amount numeric, p_source text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_product uuid := p_product;
  v_rate numeric;
  v_id uuid;
begin
  if p_amount is null or p_amount <= 0 then raise exception 'amount must be positive'; end if;
  if p_click is not null then
    select product_id into v_product from public.clicks where id = p_click and vendor_id = p_vendor;
    if v_product is null then raise exception 'click not found for this vendor'; end if;
  end if;
  if v_product is not null and not exists (select 1 from public.products where id = v_product and vendor_id = p_vendor) then
    raise exception 'product not found for this vendor';
  end if;
  select coalesce(p.commission_rate, v.commission_rate) into v_rate
    from public.vendors v left join public.products p on p.id = v_product
    where v.id = p_vendor;
  insert into public.conversions (vendor_id, product_id, click_id, order_ref, amount, commission_rate, commission, source)
  values (p_vendor, v_product, p_click, nullif(p_order, ''), p_amount, v_rate, round(p_amount * v_rate / 100, 2), p_source)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.record_conversion(uuid, uuid, uuid, text, numeric, text) from public, anon, authenticated;
grant execute on function public.record_conversion(uuid, uuid, uuid, text, numeric, text) to service_role;

-- Called from the vendor dashboard ("Report a sale").
create or replace function public.vendor_report_sale(p_product_id uuid, p_click_id uuid, p_order_ref text, p_amount numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_vendor uuid;
begin
  select id into v_vendor from public.vendors where user_id = auth.uid() and status = 'approved';
  if v_vendor is null then raise exception 'not an approved vendor'; end if;
  return public.record_conversion(v_vendor, p_product_id, p_click_id, p_order_ref, p_amount, 'vendor');
end $$;
revoke execute on function public.vendor_report_sale(uuid, uuid, text, numeric) from public, anon;
grant execute on function public.vendor_report_sale(uuid, uuid, text, numeric) to authenticated;

-- ───────────────────────── Accunet's own products & services ─────────────────────────
-- Products and clicks may have no vendor: those are Accunet's own listings.
alter table public.products alter column vendor_id drop not null;
alter table public.clicks alter column vendor_id drop not null;

-- Extra product images and options (colour, size, variants...).
-- gallery: up to 2 extra images [{ "url": "...", "publicId": "..." }]
-- attributes: [{ "name": "Color", "type": "color" | "text", "values": ["#000000", ...] }]
alter table public.products add column if not exists gallery jsonb not null default '[]'::jsonb;
alter table public.products add column if not exists attributes jsonb not null default '[]'::jsonb;

-- Products of vendors that aren't approved stay hidden, even from direct API reads.
create or replace function public.vendor_is_approved(v uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select v is null or exists (select 1 from public.vendors where id = v and status = 'approved');
$$;
grant execute on function public.vendor_is_approved(uuid) to anon, authenticated, service_role;
drop policy if exists "anyone reads active products" on public.products;
create policy "anyone reads active products" on public.products for select using (status = 'active' and public.vendor_is_approved(vendor_id));

-- Services shown on the home page and in the contact form. Managed from Admin > Services.
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text not null default '',
  points text[] not null default '{}',
  icon text not null default 'web',
  price_label text,
  cta_label text,
  cta_url text,
  sort integer not null default 100,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.services enable row level security;
drop policy if exists "anyone reads active services" on public.services;
create policy "anyone reads active services" on public.services for select using (active or public.is_admin());
drop policy if exists "admin manages services" on public.services;
create policy "admin manages services" on public.services for all using (public.is_admin()) with check (public.is_admin());

insert into public.services (slug, title, summary, points, icon, sort) values
  ('website-development', 'Website Development', 'Brand-new builds and redesigns that look professional, load quickly and offer the latest functionality to your users.', array['Custom design & UX', 'PHP, WordPress & Java', 'Search engine optimization'], 'web', 10),
  ('google-workspace', 'Google Workspace', 'Gmail, Docs, Drive and Calendar for business (formerly G Suite), with migration and support services included.', array['Professional email', 'Data migration', 'Admin & user support'], 'mail', 20),
  ('cloud-computing', 'Cloud Computing', 'Custom solutions and ongoing support for your environments on AWS, Google Cloud and Microsoft Azure.', array['AWS · Google Cloud · Azure', 'Cloud migration', 'DevOps & monitoring'], 'cloud', 30),
  ('voip-telephony', 'VoIP Telephony', 'Modern business phone systems that work from any desk or device, and reduce your phone bill by 50% or more.', array['Save 50% or more', 'Smart call routing', 'Desk, mobile & remote'], 'phone', 40)
on conflict (slug) do nothing;

-- ───────────────────────── API access ─────────────────────────
-- Newer Supabase projects don't expose new tables to the API automatically.
-- Row level security above still decides which rows each user can see.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant select on public.products to anon;
grant select on public.services to anon;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ───────────────────────── Make yourself admin ─────────────────────────
-- Easiest: run `npm run create-admin` in the project folder (asks for email + password).
-- Or by hand: Authentication > Users > Add user (email + password, auto confirm), then run:
-- update public.profiles set role = 'admin' where email = 'you@example.com';
