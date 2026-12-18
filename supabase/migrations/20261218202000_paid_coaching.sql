-- Paid coaching only. Neither signup nor sandbox purchases grant access.
create table ravn_private.ai_budget (
 singleton boolean primary key default true check(singleton),
 max_requests integer not null default 0 check(max_requests>=0),
 month_start date, used integer not null default 0
);
insert into ravn_private.ai_budget default values;
-- Only trusted billing reconciliation may write an active paid period.
-- Use stable account and period keys on replay. Revoke on refund.
create table ravn_private.ai_period (
 member uuid primary key references auth.users(id) on delete cascade,
 plan text not null check(plan in ('jack','jill','both','premium')),
 provider text not null check(provider in ('stripe','apple','google')),
 subscription_ref text not null check(length(subscription_ref)>0),
 starts timestamptz not null, ends timestamptz not null,
 revoked boolean not null default false,
 unique(provider,subscription_ref),
 check(ends>starts and ends<=starts+interval '32 days')
);
create table ravn_private.ai_usage (
 member uuid references auth.users(id) on delete cascade,
 starts timestamptz, used integer not null, day date not null,
 today integer not null, last_call timestamptz not null,
 primary key(member,starts)
);
alter table ravn_private.ai_budget enable row level security;
alter table ravn_private.ai_period enable row level security;
alter table ravn_private.ai_usage enable row level security;
revoke all on ravn_private.ai_budget,ravn_private.ai_period,ravn_private.ai_usage from public, anon, authenticated;
create function public.ravn_coach_gate(p_member uuid,p_coach text,p_reserve boolean)
returns text language plpgsql security definer set search_path='' as $$
declare
 t timestamptz:=statement_timestamp();
 d date:=(t at time zone 'Europe/London')::date;
 m date:=date_trunc('month',d::timestamp)::date;
 p ravn_private.ai_period%rowtype;
 b ravn_private.ai_budget%rowtype;
 u ravn_private.ai_usage%rowtype;
 quota int;
begin
 if p_coach is null or p_coach not in ('jack','jill') or p_reserve is null then return 'denied'; end if;
 select * into p from ravn_private.ai_period where member=p_member and not revoked and starts<=t and ends>t and plan in (p_coach,'both','premium') for share;
 if not found then return 'denied'; end if;
 select * into b from ravn_private.ai_budget where singleton for update;
 if not found or b.max_requests=0 then return 'disabled'; end if;
 if not p_reserve then return 'ok'; end if;
 if b.month_start is distinct from m then b.used:=0; end if;
 if b.used>=b.max_requests then return 'capacity'; end if;
 quota:=case p.plan when 'premium' then 1000 when 'both' then 500 else 300 end;
 select * into u from ravn_private.ai_usage where member=p_member and starts=p.starts;
 if u.last_call>t-interval '4 seconds' then return 'slow'; end if;
 if u.used>=quota then return 'month'; end if;
 if u.day is distinct from d then u.today:=0; end if;
 if u.today>=quota/10 then return 'day'; end if;
 insert into ravn_private.ai_usage values(p_member,p.starts,coalesce(u.used,0)+1,d,u.today+1,t)
 on conflict(member,starts) do update set used=excluded.used,day=d,today=excluded.today,last_call=t;
 update ravn_private.ai_budget set used=b.used+1,month_start=m where singleton;
 return 'ok';
end; $$;
revoke all on function public.ravn_coach_gate(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.ravn_coach_gate(uuid,text,boolean) to service_role;
