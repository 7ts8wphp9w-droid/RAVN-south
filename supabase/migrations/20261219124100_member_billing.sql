begin;
create table ravn_private.stripe_member(member uuid primary key references auth.users(id) on delete cascade,customer text unique not null check(customer ~ '^cus_[a-zA-Z0-9]+$'));
alter table ravn_private.stripe_member enable row level security;
revoke all on ravn_private.stripe_member from public,anon,authenticated;
create function public.ravn_billing_member(uid uuid,customer_id text default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if customer_id is not null then
 insert into ravn_private.stripe_member values(uid,customer_id) on conflict(member) do nothing;
 end if;
 return jsonb_build_object('customer',(select customer from ravn_private.stripe_member where member=uid),'enabled',coalesce((select max_requests>0 from ravn_private.ai_budget where singleton),false));
end $$;
create function public.ravn_paid_coach(uid uuid,cid text,sid text,tier text,start_at timestamptz,end_at timestamptz,who text) returns text language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from ravn_private.stripe_member where member=uid and customer=cid) or tier not in (who,'both','premium') or who not in ('jack','jill') or start_at>now() or end_at<=now() then return 'denied'; end if;
 insert into ravn_private.ai_period as p(member,plan,provider,subscription_ref,starts,ends) values(uid,tier,'stripe',sid,start_at,end_at)
 on conflict(member) do update set plan=excluded.plan,subscription_ref=excluded.subscription_ref,starts=excluded.starts,ends=excluded.ends,revoked=false
 where p.provider='stripe' and p.starts<=excluded.starts and (not p.revoked or p.starts<excluded.starts);
 if not found then return 'denied'; end if;
 return public.ravn_coach_gate(uid,who,true);
end $$;
revoke all on function public.ravn_billing_member(uuid,text),public.ravn_paid_coach(uuid,text,text,text,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function public.ravn_billing_member(uuid,text),public.ravn_paid_coach(uuid,text,text,text,timestamptz,timestamptz,text) to service_role;
commit;