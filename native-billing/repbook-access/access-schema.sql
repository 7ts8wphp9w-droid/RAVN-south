-- Repbook is a one-time account access entitlement, independent of recurring AI/programme subscriptions.
-- No live fee or access restriction is enabled by this migration.
begin;
create table ravn_private.repbook_access_settings(
  singleton boolean primary key default true check(singleton),
  launch_at timestamptz
);
insert into ravn_private.repbook_access_settings(singleton,launch_at) values(true,null);
alter table ravn_private.repbook_access_settings enable row level security;
revoke all on ravn_private.repbook_access_settings from public,anon,authenticated;
grant select on ravn_private.repbook_access_settings to service_role;
create table ravn_private.repbook_access_receipts(
  provider text not null check(provider in ('stripe','apple','google')),
  environment text not null check(environment in ('production','sandbox')),
  receipt_ref text not null check(length(receipt_ref) between 1 and 512),
  member uuid not null references auth.users(id) on delete cascade,
  verified_active boolean not null,
  observed_at timestamptz not null,
  primary key(provider,environment,receipt_ref)
);
create index repbook_access_user_idx on ravn_private.repbook_access_receipts(member,environment,verified_active);
alter table ravn_private.repbook_access_receipts enable row level security;
revoke all on ravn_private.repbook_access_receipts from public,anon,authenticated;
grant select,insert,update on ravn_private.repbook_access_receipts to service_role;
-- Only an authoritative server verifier may call this function, never the app.
create function public.ravn_repbook_access_receipt(p_provider text,p_environment text,p_reference text,p_member uuid,p_active boolean,p_observed timestamptz)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if p_provider not in ('stripe','apple','google') or p_environment not in ('production','sandbox') or p_reference is null or length(p_reference) not between 1 and 512 or p_member is null or p_active is null or p_observed is null or p_observed not between statement_timestamp()-interval '10 minutes' and statement_timestamp()+interval '1 minute' then return false;end if;
  insert into ravn_private.repbook_access_receipts as r(provider,environment,receipt_ref,member,verified_active,observed_at)
  values(p_provider,p_environment,p_reference,p_member,p_active,p_observed)
  on conflict(provider,environment,receipt_ref) do update set verified_active=excluded.verified_active,observed_at=excluded.observed_at
  where r.member=excluded.member and r.observed_at<=excluded.observed_at;
  return found;
end $$;
-- No recurring membership is needed. Pre-launch registrations are grandfathered;
-- once launch_at is set after testing, only confirmed earlier accounts or a verified live
-- receipt qualify. This RPC does not itself enforce the paywall on any existing table.
create function public.ravn_repbook_access_status(p_member uuid,p_created timestamptz,p_confirmed boolean)
returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce((select jsonb_build_object(
    'required',s.launch_at is not null and s.launch_at<=statement_timestamp(),
    'grandfathered',s.launch_at is not null and p_created<s.launch_at and p_confirmed is true,
    'paid',exists(select 1 from ravn_private.repbook_access_receipts r where r.member=p_member and r.environment='production' and r.verified_active),
    'access',p_confirmed is true and p_created is not null and (s.launch_at is null or s.launch_at>statement_timestamp() or p_created<s.launch_at or exists(select 1 from ravn_private.repbook_access_receipts r where r.member=p_member and r.environment='production' and r.verified_active)),
    'fee_pence',499,'recurring',false)
    from ravn_private.repbook_access_settings s where p_member is not null and s.singleton),'{"access":false,"required":false,"paid":false,"grandfathered":false,"fee_pence":499,"recurring":false}'::jsonb)
$$;
revoke all on function public.ravn_repbook_access_receipt(text,text,text,uuid,boolean,timestamptz),public.ravn_repbook_access_status(uuid,timestamptz,boolean) from public,anon,authenticated;
grant execute on function public.ravn_repbook_access_receipt(text,text,text,uuid,boolean,timestamptz),public.ravn_repbook_access_status(uuid,timestamptz,boolean) to service_role;
commit;
