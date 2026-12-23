-- Additive, private Google Play encrypted purchase-token vault.
-- The service-role receipt sync and token storage commit atomically.
begin;
create table ravn_private.google_purchase_tokens (
  provider text not null default 'google' check(provider='google'),
  environment text not null check(environment in ('production','sandbox')),
  original_ref text not null check(original_ref ~ '^[0-9a-f]{64}$'),
  member uuid not null references auth.users(id) on delete cascade,
  encrypted_token text not null check(length(encrypted_token) between 40 and 10000),
  primary key(environment,original_ref),
  foreign key(provider,environment,original_ref)
    references ravn_private.native_store_membership(provider,environment,original_ref) on delete cascade
);
alter table ravn_private.google_purchase_tokens enable row level security;
revoke all on ravn_private.google_purchase_tokens from public,anon,authenticated;
grant select,insert,update on ravn_private.google_purchase_tokens to service_role;
create table ravn_private.google_voided_orders (
  environment text not null check(environment in ('production','sandbox')),
  original_ref text not null check(original_ref ~ '^[0-9a-f]{64}$'),
  transaction_ref text not null check(transaction_ref ~ '^GPA[.][0-9A-Za-z.-]{4,100}$'),
  primary key(environment,original_ref,transaction_ref)
);
alter table ravn_private.google_voided_orders enable row level security;
revoke all on ravn_private.google_voided_orders from public,anon,authenticated;
grant select,insert on ravn_private.google_voided_orders to service_role;
create function public.ravn_google_order_voided(p_environment text,p_original text,p_transaction text)
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from ravn_private.google_voided_orders v where v.environment=p_environment and v.original_ref=p_original and v.transaction_ref=p_transaction)
$$;
create function public.ravn_google_void_order(p_environment text,p_original text,p_transaction text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_environment not in ('production','sandbox') or p_original is null or p_original !~ '^[0-9a-f]{64}$' or p_transaction is null or p_transaction !~ '^GPA[.][0-9A-Za-z.-]{4,100}$' then return false; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_environment||':'||p_original,0));
 insert into ravn_private.google_voided_orders values(p_environment,p_original,p_transaction) on conflict do nothing;
 update ravn_private.native_store_membership set active=false,observed_at=statement_timestamp()
 where provider='google' and environment=p_environment and original_ref=p_original and transaction_ref=p_transaction;
 return true;
end $$;
create function public.ravn_google_receipt_sync(
  p_environment text,p_member uuid,p_original text,p_transaction text,p_tier text,
  p_starts timestamptz,p_ends timestamptz,p_active boolean,p_observed timestamptz,p_encrypted text
) returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if p_original is null or p_original !~ '^[0-9a-f]{64}$' or p_encrypted is null or p_encrypted !~ '^v1[.][A-Za-z0-9_-]{16}[.][A-Za-z0-9_-]+$' or length(p_encrypted)>10000 then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_environment||':'||p_original,0));
  if public.ravn_google_order_voided(p_environment,p_original,p_transaction) then p_active:=false; end if;
  if not public.ravn_native_store_sync('google',p_environment,p_member,p_original,p_transaction,p_tier,p_starts,p_ends,p_active,p_observed) then return false; end if;
  insert into ravn_private.google_purchase_tokens as vault(environment,original_ref,member,encrypted_token)
    values(p_environment,p_original,p_member,p_encrypted)
    on conflict(environment,original_ref) do update set encrypted_token=excluded.encrypted_token where vault.member=excluded.member;
  if not found then raise exception 'Google receipt binding conflict'; end if;
  return true;
end $$;
create function public.ravn_google_token_refs(p_member uuid,p_environment text)
returns table(original_ref text, encrypted_token text) language sql stable security invoker set search_path='' as $$
  select t.original_ref,t.encrypted_token from ravn_private.google_purchase_tokens t
  join ravn_private.native_store_membership m on m.provider='google' and m.environment=t.environment and m.original_ref=t.original_ref and m.member=t.member
  where t.member=p_member and t.environment=p_environment and (m.active or m.ends>statement_timestamp()-interval '3 days')
  order by m.observed_at desc limit 20
$$;
revoke all on function public.ravn_google_receipt_sync(text,uuid,text,text,text,timestamptz,timestamptz,boolean,timestamptz,text), public.ravn_google_token_refs(uuid,text) from public,anon,authenticated;
grant execute on function public.ravn_google_receipt_sync(text,uuid,text,text,text,timestamptz,timestamptz,boolean,timestamptz,text), public.ravn_google_token_refs(uuid,text) to service_role;
revoke all on function public.ravn_google_order_voided(text,text,text),public.ravn_google_void_order(text,text,text) from public,anon,authenticated;
grant execute on function public.ravn_google_order_voided(text,text,text),public.ravn_google_void_order(text,text,text) to service_role;
commit;
