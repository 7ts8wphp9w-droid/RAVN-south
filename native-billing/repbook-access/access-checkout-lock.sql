-- Shared production purchase reservation. Does not enable any checkout or change the launch cutoff.
begin;
create table ravn_private.repbook_access_attempts(
  id uuid primary key default gen_random_uuid(),
  member uuid not null references auth.users(id) on delete cascade,
  provider text not null check(provider in ('stripe','apple','google')),
  opened_at timestamptz not null default statement_timestamp(),
  closed_at timestamptz,
  outcome text check(outcome in ('paid','cancelled')),
  receipt_ref text,
  check((closed_at is null and outcome is null and receipt_ref is null) or
        (closed_at is not null and outcome is not null and
         ((outcome='paid' and receipt_ref is not null) or (outcome='cancelled' and receipt_ref is null))))
);
create unique index repbook_one_pending_attempt on ravn_private.repbook_access_attempts(member) where closed_at is null;
alter table ravn_private.repbook_access_attempts enable row level security;
revoke all on ravn_private.repbook_access_attempts from public,anon,authenticated;
grant select,insert,update on ravn_private.repbook_access_attempts to service_role;
-- Gate before invoking any payment SDK/API. Auth identity, confirmation and creation date
-- must be read from Supabase Auth by the trusted server, not submitted by the customer.
create function public.ravn_repbook_reserve_checkout(p_member uuid,p_created timestamptz,p_confirmed boolean,p_provider text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare account_status jsonb; pending ravn_private.repbook_access_attempts%rowtype; new_id uuid;
begin
  if p_member is null or p_created is null or p_confirmed is distinct from true or
     p_provider is null or p_provider not in ('stripe','apple','google') then
    return jsonb_build_object('state','denied');
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_member::text,499));
  account_status:=public.ravn_repbook_access_status(p_member,p_created,p_confirmed);
  if account_status->>'required'<>'true' then return jsonb_build_object('state','not_launched');end if;
  if account_status->>'access'='true' then return jsonb_build_object('state','already_unlocked');end if;
  select * into pending from ravn_private.repbook_access_attempts where member=p_member and closed_at is null;
  if found then
    -- A pending attempt must NEVER trigger a fresh payment. Only the same provider
    -- can look up or resume its original payment session using this idempotency ID.
    return jsonb_build_object('state','pending','provider',pending.provider,'attempt_id',pending.id);
  end if;
  insert into ravn_private.repbook_access_attempts(member,provider) values(p_member,p_provider) returning id into new_id;
  return jsonb_build_object('state','reserved','provider',p_provider,'attempt_id',new_id,'fee_pence',499,'recurring',false);
end $$;
-- Provider backend only. Never clear a reservation on client cancellation, a timeout,
-- a missing callback, or a pending store purchase; reconcile with the payment provider.
create function public.ravn_repbook_finish_checkout(p_member uuid,p_provider text,p_attempt uuid,p_outcome text,p_receipt text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if p_member is null or p_provider is null or p_attempt is null or p_outcome is null or p_outcome not in ('paid','cancelled') then return false;end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_member::text,499));
  if p_outcome='paid' and not exists(select 1 from ravn_private.repbook_access_receipts r where r.member=p_member and r.provider=p_provider and r.environment='production' and r.receipt_ref=p_receipt and r.verified_active) then return false;end if;
  if p_outcome='cancelled' and p_receipt is not null then return false;end if;
  update ravn_private.repbook_access_attempts set closed_at=statement_timestamp(),outcome=p_outcome,receipt_ref=p_receipt
    where id=p_attempt and member=p_member and provider=p_provider and closed_at is null;
  return found;
end $$;
-- Serialize entitlement changes with new reservations. Store every independently verified
-- receipt (including unexpected duplicates) for reconciliation; never silently discard a debit.
create or replace function public.ravn_repbook_access_receipt(p_provider text,p_environment text,p_reference text,p_member uuid,p_active boolean,p_observed timestamptz)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if p_provider is null or p_provider not in ('stripe','apple','google') or p_environment is null or p_environment not in ('production','sandbox') or p_reference is null or length(p_reference) not between 1 and 512 or p_member is null or p_active is null or p_observed is null or p_observed not between statement_timestamp()-interval '10 minutes' and statement_timestamp()+interval '1 minute' then return false;end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_member::text,499));
  insert into ravn_private.repbook_access_receipts as r(provider,environment,receipt_ref,member,verified_active,observed_at)
  values(p_provider,p_environment,p_reference,p_member,p_active,p_observed)
  on conflict(provider,environment,receipt_ref) do update set verified_active=excluded.verified_active,observed_at=excluded.observed_at
  where r.member=excluded.member and r.observed_at<=excluded.observed_at;
  return found;
end $$;
-- Read-only duplicate reconciliation for authorised provider backends.
create view ravn_private.repbook_duplicate_paid_accounts with (security_invoker=true) as
select member,count(*) as active_receipts from ravn_private.repbook_access_receipts
where environment='production' and verified_active group by member having count(*)>1;
revoke all on ravn_private.repbook_duplicate_paid_accounts from public,anon,authenticated;
grant select on ravn_private.repbook_duplicate_paid_accounts to service_role;
revoke all on function public.ravn_repbook_reserve_checkout(uuid,timestamptz,boolean,text),public.ravn_repbook_finish_checkout(uuid,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.ravn_repbook_reserve_checkout(uuid,timestamptz,boolean,text),public.ravn_repbook_finish_checkout(uuid,text,uuid,text,text) to service_role;
commit;
