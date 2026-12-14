-- Owner preview only. One counter shared across coaches, no chat content.
create table ravn_private.coach_preview_usage (
 member uuid primary key references auth.users(id) on delete cascade,
 used_on date not null, requests integer not null, monthly integer not null,
 last_request timestamptz not null
);
alter table ravn_private.coach_preview_usage enable row level security;
revoke all on ravn_private.coach_preview_usage from public,anon,authenticated;
create function public.reserve_coach_preview(member_id uuid, allowance integer)
returns text language plpgsql security definer set search_path='' as $$
declare
 today date := (now() at time zone 'Europe/London')::date;
 u ravn_private.coach_preview_usage%rowtype;
begin
 if allowance is null or allowance not in (5,30,50,100) or
    not exists(select from ravn_private.site_owner where user_id=member_id)
 then return 'denied'; end if;
 insert into ravn_private.coach_preview_usage values(member_id,today,0,0,'-infinity')
 on conflict(member) do nothing;
 select * into strict u from ravn_private.coach_preview_usage where member=member_id for update;
 if u.last_request>now()-interval '4 seconds' then return 'slow'; end if;
 if u.used_on<>today then u.requests:=0; end if;
 if date_trunc('month',u.used_on::timestamp)<>date_trunc('month',today::timestamp)
 then u.monthly:=0; end if;
 if u.monthly>=3100 then return 'month'; end if;
 if u.requests>=allowance then return 'day'; end if;
 update ravn_private.coach_preview_usage set requests=u.requests+1,monthly=u.monthly+1,
 used_on=today,last_request=now() where member=member_id;
 return 'ok';
end; $$;
revoke execute on function public.reserve_coach_preview(uuid,integer) from public,anon,authenticated;
grant execute on function public.reserve_coach_preview(uuid,integer) to service_role;
