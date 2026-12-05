\set ON_ERROR_STOP on
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
update public.profiles set role='admin' where id='00000000-0000-0000-0000-000000000001';
insert into public.customers(id,name) values ('10000000-0000-0000-0000-000000000001','Uji');
set role service_role;
select public.create_invitation('10000000-0000-0000-0000-000000000001', null, 'uji-coba', 'Uji', 'pernikahan', '20000000-0000-0000-0000-000000000001', '{"sections":[{"type":"rsvp","visible":true}]}');
select public.publish_invitation('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001') as versi;
do $$ begin
  assert (select rsvp_enabled from public.invitation_settings), 'rsvp harus aktif';
  assert public.hit_rate_limit('a',1,60), 'hit 1';
  assert not public.hit_rate_limit('a',1,60), 'hit 2 harus ditolak';
end $$;
reset role;
-- anon: semua akses ditolak
set role anon;
do $$ declare t text; begin
  foreach t in array array['profiles','customers','invitations','invitation_contents','invitation_versions','invitation_access_tokens','sender_sessions','rsvps','invitation_templates'] loop
    begin execute 'select 1 from public.'||t; raise exception 'BOCOR %', t;
    exception when insufficient_privilege then null; end;
  end loop;
  begin perform public.publish_invitation(gen_random_uuid(), null); raise exception 'BOCOR rpc';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
-- user biasa: tidak melihat apa pun
set role authenticated;
set test.uid = '00000000-0000-0000-0000-000000000002';
do $$ begin
  assert (select count(*) from public.customers) = 0, 'user biasa melihat customers';
  assert (select count(*) from public.invitation_contents) = 0, 'user biasa melihat konten';
  begin insert into public.customers(name) values ('x'); raise exception 'BOCOR insert';
  exception when insufficient_privilege then null; end;
  begin update public.profiles set role='admin'; raise exception 'BOCOR eskalasi';
  exception when insufficient_privilege then null; end;
  begin insert into storage.objects(bucket_id,name) values ('media','x'); raise exception 'BOCOR storage';
  exception when insufficient_privilege then null; end;
end $$;
set test.uid = '00000000-0000-0000-0000-000000000001';
do $$ begin
  assert (select count(*) from public.customers) = 1, 'admin harus melihat customers';
  update public.invitations set title='Baru';
  begin update public.invitations set status='draft'; raise exception 'BOCOR status';
  exception when insufficient_privilege then null; end;
  begin perform token_hash from public.invitation_access_tokens; raise exception 'BOCOR hash';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'SEMUA UJI RLS LULUS' as hasil;
