\set ON_ERROR_STOP on
-- Disposable test database, fake member IDs only.
create role anon noinherit;
create role authenticated noinherit;
create role service_role noinherit bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
create schema ravn_private;
grant usage on schema ravn_private to service_role;
insert into auth.users values ('11111111-1111-1111-1111-111111111111'),('22222222-2222-2222-2222-222222222222');
\ir ../native-store-schema.sql
set role service_role;
do $$
declare u uuid:='11111111-1111-1111-1111-111111111111'; v uuid:='22222222-2222-2222-2222-222222222222'; n timestamptz:=now();
begin
  if not public.ravn_native_store_sync('apple','sandbox',u,'101','201','premium',n-interval '1 day',n+interval '29 days',true,n) then raise exception 'sandbox claim failed'; end if;
  if public.ravn_native_store_access(u)<>'{}'::jsonb then raise exception 'sandbox leaked into production'; end if;
  if not public.ravn_native_store_sync('apple','production',u,'101','201','jack',n-interval '1 day',n+interval '29 days',true,n) then raise exception 'valid production claim failed'; end if;
  if public.ravn_native_store_access(u)->>'tier'<>'jack' then raise exception 'production plan missing'; end if;
  if public.ravn_native_store_sync('apple','production',v,'101','201','premium',n-interval '1 day',n+interval '29 days',true,n+interval '1 second') then raise exception 'receipt was rebound to another user'; end if;
  if public.ravn_native_store_access(v)<>'{}'::jsonb then raise exception 'wrong member obtained access'; end if;
  if not public.ravn_native_store_sync('apple','production',u,'101','201','jack',n-interval '1 day',n+interval '29 days',false,n+interval '2 second') then raise exception 'revocation failed'; end if;
  if public.ravn_native_store_access(u)<>'{}'::jsonb then raise exception 'revoked member still active'; end if;
  if public.ravn_native_store_sync('apple','production',u,'101','201','jack',n-interval '1 day',n+interval '29 days',true,n+interval '1 second') then raise exception 'out of order event restored revoked access'; end if;
  if public.ravn_native_store_owner('apple','production','101')<>u then raise exception 'original owner lost'; end if;
end $$;
reset role;
do $$ begin
  if has_function_privilege('authenticated','public.ravn_native_store_sync(text,text,uuid,text,text,text,timestamptz,timestamptz,boolean,timestamptz)','EXECUTE') then raise exception 'member can self-grant'; end if;
  if has_table_privilege('anon','ravn_private.native_store_membership','SELECT') or has_table_privilege('authenticated','ravn_private.native_store_membership','SELECT') then raise exception 'receipt privacy failure'; end if;
end $$;
select 'native membership database isolation, replay prevention and revocation passed' as result;
-- Model the existing production AI-period interface only in this disposable DB.
create table ravn_private.ai_period(member uuid primary key,plan text not null,provider text not null,subscription_ref text not null,starts timestamptz not null,ends timestamptz not null,revoked boolean not null default false,unique(provider,subscription_ref));
create function public.ravn_coach_gate(p_member uuid,p_coach text,p_reserve boolean) returns text language sql security definer set search_path='' as $$select case when exists(select 1 from ravn_private.ai_period m where m.member=p_member and m.plan in (p_coach,'both','premium') and not m.revoked and m.starts<=now() and m.ends>now()) then 'ok' else 'denied' end$$;
\ir ../native-coach-access.sql
insert into ravn_private.ai_period values('22222222-2222-2222-2222-222222222222','premium','stripe','sub_mock',now()-interval '1 day',now()+interval '29 days',false);
set role service_role;
do $$ declare u uuid:='11111111-1111-1111-1111-111111111111'; v uuid:='22222222-2222-2222-2222-222222222222'; n timestamptz:=now(); begin
 if public.ravn_native_paid_coach(u,'jack')<>'denied' then raise exception 'sandbox unlocked production AI'; end if;
 if not public.ravn_native_store_sync('apple','production',u,'103','203','jack',n-interval '1 day',n+interval '29 days',true,n) then raise exception 'production claim failed'; end if;
 if public.ravn_native_paid_coach(u,'jack')<>'ok' then raise exception 'verified paid AI denied'; end if;
 if public.ravn_native_paid_coach(u,'jill')<>'denied' then raise exception 'incorrect coach unlocked'; end if;
 if not public.ravn_native_store_sync('apple','production',u,'103','203','jack',n-interval '1 day',n+interval '29 days',false,n+interval '1 second') then raise exception 'revoke failed'; end if;
 if public.ravn_native_paid_coach(u,'jack')<>'denied' then raise exception 'revoked AI still active'; end if;
 if not public.ravn_native_release_inactive_period(u) then raise exception 'inactive native period not released'; end if;
 if not public.ravn_native_store_sync('apple','production',v,'104','204','jack',n-interval '1 day',n+interval '29 days',true,n) then raise exception 'separate account claim failed'; end if;
 if public.ravn_native_paid_coach(v,'jack')<>'denied' then raise exception 'native receipt overwrote active Stripe period'; end if;
end $$;
reset role;
do $$begin
 if (select provider from ravn_private.ai_period where member='22222222-2222-2222-2222-222222222222')<>'stripe' then raise exception 'active Stripe period changed'; end if;
 if has_function_privilege('authenticated','public.ravn_native_paid_coach(uuid,text)','EXECUTE') then raise exception 'member can bypass paid gate'; end if;
end$$;
select 'native coach plan isolation, revocation and Stripe coexistence passed' as result;
