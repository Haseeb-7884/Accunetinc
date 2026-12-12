-- Quick update: paste into Supabase > SQL Editor > New query and press Run. Safe to run more than once.
-- Adds extra product images, product options (colour, size, variants)
-- and hides products of vendors that aren't approved.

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

notify pgrst, 'reload schema';
