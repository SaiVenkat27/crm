-- New Supabase projects do not grant table privileges to the API roles by default.
-- Convention: every migration that creates a table grants exactly what the app needs here;
-- row-level security then decides WHICH rows. anon gets nothing.

revoke all on public.businesses, public.business_members, public.locations, public.products from anon, authenticated;

grant select on public.businesses, public.business_members to authenticated;
grant update (name, gst_scheme, gstin) on public.businesses to authenticated; -- never plan
grant select, insert, update, delete on public.locations, public.products to authenticated;

-- Server-side scripts (e.g. demo data generator) use service_role, which bypasses RLS.
grant all on public.businesses, public.business_members, public.locations, public.products to service_role;

grant execute on function public.is_member(uuid), public.is_owner(uuid) to authenticated;
