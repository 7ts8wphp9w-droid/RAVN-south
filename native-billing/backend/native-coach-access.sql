-- Native paid AI reservations must come from a fresh, verified, production store receipt.
-- This RPC uses the existing shared AI usage budget/gate, preserving Stripe and owner tiers.
create function public.ravn_native_paid_coach(p_member uuid,p_coach text)
returns text language plpgsql security definer set search_path='' as $$
declare m ravn_private.native_store_membership%rowtype; t timestamptz:=statement_timestamp();
begin
 if p_member is null or p_coach is null or p_coach not in ('jack','jill') then return 'denied'; end if;
 select * into m from ravn_private.native_store_membership n where n.member=p_member and n.environment='production' and n.provider in ('apple','google') and n.active and n.observed_at>=t-interval '5 minutes' and n.starts<=t and n.ends>t and n.tier in (p_coach,'both','premium') order by case n.tier when 'premium' then 3 when 'both' then 2 else 1 end desc,n.ends desc limit 1 for share;
 if not found then return 'denied'; end if;
 insert into ravn_private.ai_period as p(member,plan,provider,subscription_ref,starts,ends,revoked) values(p_member,m.tier,m.provider,m.original_ref,m.starts,m.ends,false)
 on conflict(member) do update set plan=excluded.plan,provider=excluded.provider,subscription_ref=excluded.subscription_ref,starts=excluded.starts,ends=excluded.ends,revoked=false
 where (p.provider=excluded.provider and p.subscription_ref=excluded.subscription_ref and p.starts<=excluded.starts) or p.revoked or p.ends<=t or (p.provider in ('apple','google') and not exists(select 1 from ravn_private.native_store_membership n where n.member=p_member and n.environment='production' and n.provider=p.provider and n.original_ref=p.subscription_ref and n.active and n.ends>t));
 if not found then return 'denied'; end if;
 return public.ravn_coach_gate(p_member,p_coach,true);
end $$;
revoke all on function public.ravn_native_paid_coach(uuid,text) from public,anon,authenticated;
grant execute on function public.ravn_native_paid_coach(uuid,text) to service_role;

-- Release an expired/revoked native AI period only when a newly verified Stripe payment
-- is about to reserve access. Usage history remains unchanged (ai_usage is separate).
create function public.ravn_native_release_inactive_period(p_member uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 delete from ravn_private.ai_period p where p.member=p_member and p.provider in ('apple','google') and (p.revoked or p.ends<=statement_timestamp() or not exists(select 1 from ravn_private.native_store_membership n where n.member=p_member and n.environment='production' and n.provider=p.provider and n.original_ref=p.subscription_ref and n.active and n.ends>statement_timestamp()));
 return found;
end $$;
revoke all on function public.ravn_native_release_inactive_period(uuid) from public,anon,authenticated;
grant execute on function public.ravn_native_release_inactive_period(uuid) to service_role;
