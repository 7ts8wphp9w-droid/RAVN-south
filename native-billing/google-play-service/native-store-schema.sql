-- Additive, private receipt records. No modifications to existing Stripe entitlements.
begin;
create table ravn_private.native_store_membership (
 provider text not null check(provider in ('apple','google')),
 environment text not null check(environment in ('production','sandbox')),
 original_ref text not null check(length(original_ref) between 1 and 512),
 member uuid not null references auth.users(id) on delete cascade,
 transaction_ref text not null check(length(transaction_ref) between 1 and 512),
 tier text not null check(tier in ('jack','jill','both','programmes','premium')),
 starts timestamptz not null,
 ends timestamptz not null,
 active boolean not null,
 observed_at timestamptz not null,
 primary key(provider,environment,original_ref),
 unique(provider,environment,transaction_ref),
 check(ends>starts and ends<=starts+interval '32 days')
);
create index native_store_member_idx on ravn_private.native_store_membership(member,provider,environment,observed_at desc);
alter table ravn_private.native_store_membership enable row level security;
revoke all on table ravn_private.native_store_membership from public,anon,authenticated;
grant select, insert, update on table ravn_private.native_store_membership to service_role;
-- The public schema RPCs are security INVOKER and have explicit service-role-only grants.
create function public.ravn_native_store_sync(p_provider text,p_environment text,p_member uuid,p_original text,p_transaction text,p_tier text,p_starts timestamptz,p_ends timestamptz,p_active boolean,p_observed timestamptz)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_provider not in ('apple','google') or p_environment not in ('production','sandbox') or p_member is null or p_original is null or p_transaction is null or p_tier not in ('jack','jill','both','programmes','premium') or p_starts is null or p_ends is null or p_active is null or p_observed is null or p_ends<=p_starts or p_ends>p_starts+interval '32 days' or p_starts>statement_timestamp()+interval '5 minutes' or p_observed not between statement_timestamp()-interval '10 minutes' and statement_timestamp()+interval '1 minute' then return false; end if;
 if p_active and (p_starts>statement_timestamp() or p_ends<=statement_timestamp()) then p_active:=false; end if;
 insert into ravn_private.native_store_membership as m(provider,environment,original_ref,member,transaction_ref,tier,starts,ends,active,observed_at)
 values(p_provider,p_environment,p_original,p_member,p_transaction,p_tier,p_starts,p_ends,p_active,p_observed)
 on conflict(provider,environment,original_ref) do update set transaction_ref=excluded.transaction_ref,tier=excluded.tier,starts=excluded.starts,ends=excluded.ends,active=excluded.active,observed_at=excluded.observed_at
 where m.member=excluded.member and m.observed_at<=excluded.observed_at;
 return found;
end $$;
create function public.ravn_native_store_refs(p_member uuid,p_provider text,p_environment text)
returns table(original_ref text) language sql stable security invoker set search_path='' as $$
 select m.original_ref from ravn_private.native_store_membership m where m.member=p_member and m.provider=p_provider and m.environment=p_environment
 order by m.active desc,m.observed_at desc limit 20
$$;
create function public.ravn_native_store_owner(p_provider text,p_environment text,p_original text)
returns uuid language sql stable security invoker set search_path='' as $$
 select m.member from ravn_private.native_store_membership m where m.provider=p_provider and m.environment=p_environment and m.original_ref=p_original
$$;
create function public.ravn_native_store_access(p_member uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce((select jsonb_build_object('provider',m.provider,'tier',m.tier,'ends',floor(extract(epoch from m.ends))::bigint,'fresh',m.observed_at>=statement_timestamp()-interval '5 minutes') from ravn_private.native_store_membership m where m.member=p_member and m.environment='production' and m.active and m.starts<=statement_timestamp() and m.ends>statement_timestamp() order by case m.tier when 'premium' then 4 when 'both' then 3 when 'programmes' then 2 else 1 end desc,m.ends desc limit 1),'{}'::jsonb)
$$;
revoke all on function public.ravn_native_store_sync(text,text,uuid,text,text,text,timestamptz,timestamptz,boolean,timestamptz), public.ravn_native_store_refs(uuid,text,text), public.ravn_native_store_owner(text,text,text), public.ravn_native_store_access(uuid) from public,anon,authenticated;
grant execute on function public.ravn_native_store_sync(text,text,uuid,text,text,text,timestamptz,timestamptz,boolean,timestamptz), public.ravn_native_store_refs(uuid,text,text), public.ravn_native_store_owner(text,text,text), public.ravn_native_store_access(uuid) to service_role;
commit;
