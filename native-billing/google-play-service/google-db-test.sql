\set ON_ERROR_STOP on
-- Disposable test fixture; never runs against the live database.
create role anon noinherit;
create role authenticated noinherit;
create role service_role noinherit bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
create schema ravn_private;
grant usage on schema ravn_private to service_role;
insert into auth.users values('11111111-1111-1111-1111-111111111111'),('22222222-2222-2222-2222-222222222222');
\ir native-store-schema.sql
\ir google-token-vault.sql
set role service_role;
do $$ declare u uuid:='11111111-1111-1111-1111-111111111111'; v uuid:='22222222-2222-2222-2222-222222222222'; ref text:=repeat('a',64); cipher text:='v1.AAAAAAAAAAAAAAAA.'||repeat('B',48); n timestamptz:=now();
begin
 if not public.ravn_google_receipt_sync('sandbox',u,ref,'GPA.1111-2222','premium',n-interval '1 day',n+interval '29 days',true,n,cipher) then raise exception 'sandbox claim failed';end if;
 if public.ravn_native_store_access(u)<>'{}'::jsonb then raise exception 'sandbox grant leaked';end if;
 if not public.ravn_google_receipt_sync('production',u,ref,'GPA.1111-3333','jack',n-interval '1 day',n+interval '29 days',true,n,cipher) then raise exception 'production claim failed';end if;
 if public.ravn_native_store_access(u)->>'tier'<>'jack' then raise exception 'grant missing';end if;
 if public.ravn_google_receipt_sync('production',v,ref,'GPA.1111-3333','premium',n-interval '1 day',n+interval '29 days',true,n+interval '1 second',cipher) then raise exception 'account takeover';end if;
 if (select count(*) from public.ravn_google_token_refs(v,'production'))<>0 then raise exception 'token leak';end if;
 if not public.ravn_google_void_order('production',ref,'GPA.1111-3333') then raise exception 'refund failed';end if;
 if public.ravn_native_store_access(u)<>'{}'::jsonb then raise exception 'refund still active';end if;
 if not public.ravn_google_receipt_sync('production',u,ref,'GPA.1111-3333','jack',n-interval '1 day',n+interval '29 days',true,n+interval '2 seconds',cipher) then raise exception 'replay store failed';end if;
 if public.ravn_native_store_access(u)<>'{}'::jsonb then raise exception 'voided order revived';end if;
 if not public.ravn_google_receipt_sync('production',u,ref,'GPA.1111-4444','jack',n-interval '1 day',n+interval '29 days',true,n+interval '3 seconds',cipher) then raise exception 'new paid renewal failed';end if;
 if public.ravn_native_store_access(u)->>'tier'<>'jack' then raise exception 'new paid renewal unavailable';end if;
 if not public.ravn_google_void_order('production',ref,'GPA.1111-3333') then raise exception 'old refund replay failed';end if;
 if public.ravn_native_store_access(u)->>'tier'<>'jack' then raise exception 'old refund revoked new renewal';end if;
end $$;
reset role;
do $$ begin
 if has_table_privilege('authenticated','ravn_private.google_purchase_tokens','SELECT') or has_table_privilege('anon','ravn_private.google_purchase_tokens','SELECT') then raise exception 'token vault publicly readable';end if;
 if has_function_privilege('authenticated','public.ravn_google_receipt_sync(text,uuid,text,text,text,timestamptz,timestamptz,boolean,timestamptz,text)','EXECUTE') or has_function_privilege('authenticated','public.ravn_google_void_order(text,text,text)','EXECUTE') then raise exception 'member can manipulate receipt';end if;
end $$;
select 'Google token isolation, refunds, replay prevention and renewal passed' as result;
