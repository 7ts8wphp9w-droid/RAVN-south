-- Best measured play per existing viewer and reel. No playback event log.
create table repbook_metrics.reel_progress (
 reel uuid references public.vault_posts(id) on delete cascade,
 member uuid references auth.users(id) on delete cascade,
 watched_ms integer not null, coverage integer not null,
 primary key(reel,member)
);
alter table repbook_metrics.reel_progress enable row level security;
revoke all on repbook_metrics.reel_progress from public, anon, authenticated;
create index reel_progress_member on repbook_metrics.reel_progress(member);
create function repbook_metrics.save_reel_progress(rid uuid, ms integer, pct integer)
returns void language sql security definer set search_path='' as $$
 insert into repbook_metrics.reel_progress as t
 select p.id,auth.uid(),ms,pct from public.vault_posts p
 join public.vault_media_views v on v.post_id=p.id and v.viewer_id=auth.uid()
 where p.id=rid and p.kind='reel' and p.media_type='video' and p.user_id<>auth.uid()
 and p.expires_at>now() and ms between 1 and 180000 and pct between 0 and 100
 on conflict(reel,member) do update set watched_ms=excluded.watched_ms,coverage=excluded.coverage
 where (excluded.coverage,excluded.watched_ms)>(t.coverage,t.watched_ms);
$$;
create function public.save_reel_progress(rid uuid, ms integer, pct integer)
returns void language sql set search_path='' as $$ select repbook_metrics.save_reel_progress(rid,ms,pct) $$;
create function repbook_metrics.reel_retention()
returns jsonb language sql stable security definer set search_path='' as $$
 with allowed as (
 select id from public.vault_posts where kind='reel' and created_at>=now()-interval '30 days'
 and (user_id=auth.uid() or exists(select 1 from ravn_private.site_owner where user_id=auth.uid()))
 order by created_at desc,id limit 100
 ), stats as (
 select reel,count(*) as viewers,round(avg(watched_ms)/1000,1) as seconds,
 count(*) filter(where coverage>=25) as q1,count(*) filter(where coverage>=50) as q2,
 count(*) filter(where coverage>=75) as q3,count(*) filter(where coverage>=95) as q4
 from repbook_metrics.reel_progress join allowed on id=reel group by reel having count(*)>=3
 ) select coalesce(jsonb_object_agg(reel,to_jsonb(stats)-'reel'),'{}'::jsonb) from stats;
$$;
create function public.reel_retention() returns jsonb language sql stable set search_path='' as $$ select repbook_metrics.reel_retention() $$;
revoke execute on function public.save_reel_progress(uuid,integer,integer),repbook_metrics.save_reel_progress(uuid,integer,integer),public.reel_retention(),repbook_metrics.reel_retention() from public,anon;
grant execute on function public.save_reel_progress(uuid,integer,integer),repbook_metrics.save_reel_progress(uuid,integer,integer),public.reel_retention(),repbook_metrics.reel_retention() to authenticated;