\set ON_ERROR_STOP on
create role anon noinherit;
create role authenticated noinherit;
create role service_role noinherit bypassrls;
create schema auth;
create table auth.users(id uuid primary key,created_at timestamptz not null,email_confirmed_at timestamptz);
create schema ravn_private;
grant usage on schema ravn_private to service_role;
insert into auth.users values('11111111-1111-1111-1111-111111111111',now()-interval '3 days',now()-interval '3 days'),('22222222-2222-2222-2222-222222222222',now()-interval '1 day',now()-interval '1 day'),('33333333-3333-3333-3333-333333333333',now()-interval '1 day',null);
\ir access-schema.sql
set role service_role;
do $$ begin
 if public.ravn_repbook_access_status('11111111-1111-1111-1111-111111111111',now()-interval '3 days',true)->>'access' <> 'true' then raise exception 'pre-launch member locked';end if;
 if public.ravn_repbook_access_status('22222222-2222-2222-2222-222222222222',now()-interval '1 day',true)->>'access' <> 'true' then raise exception 'pre-launch account locked';end if;
 if public.ravn_repbook_access_status('33333333-3333-3333-3333-333333333333',now()-interval '1 day',false)->>'access' <> 'false' then raise exception 'unconfirmed account granted';end if;
end $$;
reset role;
-- Only this disposable database simulates the later launch cutoff.
update ravn_private.repbook_access_settings set launch_at=now()-interval '2 days';
set role service_role;
do $$ declare old_member uuid:='11111111-1111-1111-1111-111111111111'; new_member uuid:='22222222-2222-2222-2222-222222222222'; n timestamptz:=now();begin
 if public.ravn_repbook_access_status(old_member,n-interval '3 days',true)->>'grandfathered'<>'true' then raise exception 'existing member not grandfathered';end if;
 if public.ravn_repbook_access_status(new_member,n-interval '1 day',true)->>'access'<>'false' then raise exception 'unpaid new account granted';end if;
 if not public.ravn_repbook_access_receipt('apple','sandbox','test-id',new_member,true,n) then raise exception 'sandbox receipt failed';end if;
 if public.ravn_repbook_access_status(new_member,n-interval '1 day',true)->>'access'<>'false' then raise exception 'sandbox unlock leaked';end if;
 if not public.ravn_repbook_access_receipt('apple','production','paid-id',new_member,true,n) then raise exception 'verified receipt failed';end if;
 if public.ravn_repbook_access_status(new_member,n-interval '1 day',true)->>'access'<>'true' or public.ravn_repbook_access_status(new_member,n-interval '1 day',true)->>'recurring'<>'false' then raise exception 'one-time access not unlocked';end if;
 if public.ravn_repbook_access_receipt('apple','production','paid-id',old_member,true,n+interval '1 second') then raise exception 'receipt rebound to second account';end if;
 if not public.ravn_repbook_access_receipt('apple','production','paid-id',new_member,false,n+interval '2 seconds') then raise exception 'reversal failed';end if;
 if public.ravn_repbook_access_status(new_member,n-interval '1 day',true)->>'access'<>'false' then raise exception 'refunded purchase still grants';end if;
 if public.ravn_repbook_access_receipt('apple','production','paid-id',new_member,true,n+interval '1 second') then raise exception 'stale receipt reactivated access';end if;
 if public.ravn_repbook_access_status(old_member,n-interval '3 days',true)->>'access'<>'true' then raise exception 'existing member impacted';end if;
end $$;
reset role;
do $$ begin
 if has_function_privilege('authenticated','public.ravn_repbook_access_receipt(text,text,text,uuid,boolean,timestamptz)','EXECUTE') or has_table_privilege('authenticated','ravn_private.repbook_access_receipts','SELECT') then raise exception 'member can self-grant or read other receipts';end if;
end $$;
select 'Repbook one-time entitlement isolation, existing member protection, refund and replay tests passed' as result;
