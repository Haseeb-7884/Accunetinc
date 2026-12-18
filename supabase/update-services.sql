-- Quick update: paste this whole file into Supabase > SQL Editor > New query and press Run.
-- Adds the services table (with the 3 current website services) and lets products have no vendor.
-- Safe to run more than once.

-- ───────────────────────── Accunet's own products & services ─────────────────────────
-- Products and clicks may have no vendor: those are Accunet's own listings.
alter table public.products alter column vendor_id drop not null;
alter table public.clicks alter column vendor_id drop not null;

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
  ('website-development', 'Website Development', 'Brand-new builds and redesigns that look professional, load quickly and offer the latest functionality to your users.', array['Custom design & UX', 'React, Next.js & TypeScript', 'PHP & Node.js (MERN)', 'Mobile-first & SEO'], 'web', 10),
  ('google-workspace-microsoft-365', 'Google Workspace & Microsoft 365', 'Business email, files and calendars on Google Workspace or Microsoft 365, with setup, migration and ongoing support included.', array['Google Workspace or Microsoft 365', 'Email & data migration', 'Admin & user support'], 'mail', 20),
  ('cloud-computing', 'Cloud Computing', 'Custom solutions and ongoing support for your environments on AWS, Google Cloud and Microsoft Azure.', array['AWS · Google Cloud · Azure', 'Cloud migration', 'DevOps & monitoring'], 'cloud', 30)
on conflict (slug) do nothing;

grant select, insert, update, delete on public.services to authenticated, service_role;
grant select on public.services to anon;
notify pgrst, 'reload schema';
