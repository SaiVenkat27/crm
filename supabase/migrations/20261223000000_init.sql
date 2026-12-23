-- #1 Walking skeleton: tenancy foundation.
-- Every tenant table carries business_id and is guarded by row-level security.

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  plan text not null default 'free' check (plan in ('free', 'pro', 'premium')),
  gst_scheme text not null default 'regular' check (gst_scheme in ('regular', 'composition', 'unregistered')),
  gstin text,
  created_at timestamptz not null default now()
);

create table public.business_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  unique (business_id, user_id)
);
create index on public.business_members (user_id);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
create index on public.locations (business_id);

-- Minimal item table; #2 grows it into products + variants.
create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.products (business_id);

-- Membership helpers (security definer so policies don't recurse through RLS).
create function public.is_member(b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.business_members m where m.business_id = b and m.user_id = auth.uid());
$$;

create function public.is_owner(b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.business_members m where m.business_id = b and m.user_id = auth.uid() and m.role = 'owner');
$$;

alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.locations enable row level security;
alter table public.products enable row level security;

create policy "members read business" on public.businesses for select using (public.is_member(id));
create policy "owner updates business" on public.businesses for update using (public.is_owner(id));
-- plan is billing-controlled: clients may only update these columns.
revoke update on public.businesses from anon, authenticated;
grant update (name, gst_scheme, gstin) on public.businesses to authenticated;
revoke insert, delete on public.businesses from anon, authenticated;

create policy "members read membership" on public.business_members for select using (public.is_member(business_id));
revoke insert, update, delete on public.business_members from anon, authenticated;

create policy "members read locations" on public.locations for select using (public.is_member(business_id));
create policy "owner writes locations" on public.locations for all using (public.is_owner(business_id)) with check (public.is_owner(business_id));

create policy "members read products" on public.products for select using (public.is_member(business_id));
create policy "members insert products" on public.products for insert with check (public.is_member(business_id));
create policy "members update products" on public.products for update using (public.is_member(business_id)) with check (public.is_member(business_id));
create policy "members delete products" on public.products for delete using (public.is_member(business_id));

-- Onboarding: creates business + owner membership + default location atomically.
create function public.create_business(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  b uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if exists (select 1 from public.business_members where user_id = auth.uid()) then
    raise exception 'user already belongs to a business' using errcode = '23505';
  end if;
  insert into public.businesses (name) values (p_name) returning id into b;
  insert into public.business_members (business_id, user_id, role) values (b, auth.uid(), 'owner');
  insert into public.locations (business_id, name) values (b, 'Main');
  return b;
end;
$$;
revoke execute on function public.create_business(text) from public, anon;
grant execute on function public.create_business(text) to authenticated;
