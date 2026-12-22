begin;
create table ravn_private.stripe_membership(
  customer text primary key references ravn_private.stripe_member(customer) on delete cascade,
  subscription_ref text unique,
  tier text check(tier in ('jack','jill','both','programmes','premium')),
  starts timestamptz, ends timestamptz, charge text, observed_at timestamptz not null,
  check((tier is null and subscription_ref is null and starts is null and ends is null) or
    (tier is not null and subscription_ref is not null and starts is not null and ends is not null and ends>starts))
);
create table ravn_private.stripe_member_event(event_id text primary key, event_type text not null, received_at timestamptz not null default now());
create table ravn_private.stripe_member_risk(charge text primary key, event_id text not null, created_at timestamptz not null default now());
alter table ravn_private.stripe_membership enable row level security;
alter table ravn_private.stripe_member_event enable row level security;
alter table ravn_private.stripe_member_risk enable row level security;
revoke all on ravn_private.stripe_membership,ravn_private.stripe_member_event,ravn_private.stripe_member_risk from public,anon,authenticated;
create function public.ravn_member_webhook_secret() returns text language sql security definer set search_path='' as $$
 select decrypted_secret from vault.decrypted_secrets where name='ravn_member_webhook_secret'
$$;
create function public.ravn_stripe_member_known(cid text) returns boolean language sql security definer set search_path='' as $$
 select exists(select 1 from ravn_private.stripe_member where customer=cid)
$$;
create function public.ravn_stripe_charge_on_hold(charge_id text) returns boolean language sql security definer set search_path='' as $$
 select exists(select 1 from ravn_private.stripe_member_risk where charge=charge_id)
$$;
create function public.ravn_stripe_risk_hold(charge_id text, evt text) returns void language sql security definer set search_path='' as $$
 insert into ravn_private.stripe_member_risk(charge,event_id) values(charge_id,evt) on conflict do nothing
$$;
create function public.ravn_stripe_member_sync(cid text,sid text,plan text,start_at timestamptz,end_at timestamptz,charge_id text,observed timestamptz,evt text,kind text) returns text language plpgsql security definer set search_path='' as $$
declare uid uuid; applied boolean;
begin
  select member into uid from ravn_private.stripe_member where customer=cid for update;
  if uid is null then return 'unknown'; end if;
  if evt is not null then
    insert into ravn_private.stripe_member_event(event_id,event_type) values(evt,kind) on conflict do nothing;
    if not found then return 'duplicate'; end if;
  end if;
  if plan is not null and (plan not in ('jack','jill','both','programmes','premium') or sid is null or start_at is null or end_at is null or start_at>now() or end_at<=now() or charge_id is null or exists(select 1 from ravn_private.stripe_member_risk where charge=charge_id)) then
    plan:=null; sid:=null; start_at:=null; end_at:=null; charge_id:=null;
  end if;
  insert into ravn_private.stripe_membership as m(customer,subscription_ref,tier,starts,ends,charge,observed_at) values(cid,sid,plan,start_at,end_at,charge_id,observed)
  on conflict(customer) do update set subscription_ref=excluded.subscription_ref,tier=excluded.tier,starts=excluded.starts,ends=excluded.ends,charge=excluded.charge,observed_at=excluded.observed_at
  where m.observed_at<=excluded.observed_at;
  applied:=found;
  if not applied then return 'stale'; end if;
  if plan in ('jack','jill','both','premium') then
    insert into ravn_private.ai_period as p(member,plan,provider,subscription_ref,starts,ends,revoked) values(uid,plan,'stripe',sid,start_at,end_at,false)
    on conflict(member) do update set plan=excluded.plan,subscription_ref=excluded.subscription_ref,starts=excluded.starts,ends=excluded.ends,revoked=false
    where p.provider='stripe';
  else
    update ravn_private.ai_period set revoked=true where member=uid and provider='stripe';
  end if;
  return 'synced';
end $$;
revoke all on function public.ravn_member_webhook_secret(),public.ravn_stripe_member_known(text),public.ravn_stripe_charge_on_hold(text),public.ravn_stripe_risk_hold(text,text),public.ravn_stripe_member_sync(text,text,text,timestamptz,timestamptz,text,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.ravn_member_webhook_secret(),public.ravn_stripe_member_known(text),public.ravn_stripe_charge_on_hold(text),public.ravn_stripe_risk_hold(text,text),public.ravn_stripe_member_sync(text,text,text,timestamptz,timestamptz,text,timestamptz,text,text) to service_role;
commit;