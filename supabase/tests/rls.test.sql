-- Tenant isolation tests (pgTAP). Run: npm run test:db (no Docker needed; always rolled back)
begin;
select plan(7);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local');
insert into public.businesses (id, name) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'Shop A'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'Shop B');
insert into public.business_members (business_id, user_id, role) values
  ('aaaaaaaa-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('bbbbbbbb-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'owner');
insert into public.products (business_id, name) values ('aaaaaaaa-0000-0000-0000-000000000000', 'Kurta');

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select is((select count(*)::int from public.businesses), 1, 'B sees only its own business');
select is((select count(*)::int from public.products), 0, 'B cannot read A products');
select throws_ok(
  $$insert into public.products (business_id, name) values ('aaaaaaaa-0000-0000-0000-000000000000', 'x')$$,
  '42501', null, 'B cannot insert into A');
select lives_ok(
  $$insert into public.products (business_id, name) values ('bbbbbbbb-0000-0000-0000-000000000000', 'Saree')$$,
  'B can insert into its own business');
select throws_ok(
  $$update public.businesses set plan = 'pro' where id = 'bbbbbbbb-0000-0000-0000-000000000000'$$,
  '42501', null, 'owner cannot change own plan');
select throws_ok($$select public.create_business('Second shop')$$, '23505', null, 'one business per user');

set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select is((select count(*)::int from public.products), 1, 'A sees its own product only');

select * from finish();
rollback;
