-- All money is integer pence. Private tables, explicit authenticated RPCs.
create table ravn_private.ad_settings(
 singleton boolean primary key default true check(singleton),
 submissions boolean not null default false, test_mode boolean not null default true, sales boolean not null default false, delivery boolean not null default false,
 google boolean not null default false, salt uuid not null default gen_random_uuid()
);
insert into ravn_private.ad_settings default values;
create table ravn_private.ad_adults(member uuid primary key references auth.users(id) on delete cascade, verified_until timestamptz not null);
alter table ravn_private.ad_adults enable row level security;
revoke all on ravn_private.ad_adults from public,anon,authenticated;
create table ravn_private.campaign(
 id uuid primary key default gen_random_uuid(), advertiser uuid references auth.users on delete set null,
 package text not null, amount int not null check(amount>0), brand text not null, headline text not null,
 copy text not null, destination text not null, media text unique,
 status text not null default 'pending' check(status in ('pending','approved','rejected','cancelled','active','paused','refunded')),
 created timestamptz not null default now(), approved timestamptz, starts timestamptz, ends timestamptz,
 sandbox boolean not null default true, checkout text unique, payment text unique, reason text, views bigint not null default 0, clicks bigint not null default 0,
 reports int not null default 0
);
create index on ravn_private.campaign(advertiser,created);
create table ravn_private.ad_event(
 campaign uuid references ravn_private.campaign on delete cascade, day date, visitor text,
 kind text check(kind in ('view','click','report')),primary key(campaign,day,visitor,kind)
);
create table ravn_private.ad_refund(payment text primary key);
alter table ravn_private.ad_settings enable row level security;
alter table ravn_private.campaign enable row level security;
alter table ravn_private.ad_event enable row level security;
alter table ravn_private.ad_refund enable row level security;
revoke all on ravn_private.ad_settings,ravn_private.campaign,ravn_private.ad_event,ravn_private.ad_refund from public,anon,authenticated;

create function public.advertising(op text,args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); owner_ok boolean:=exists(select from ravn_private.site_owner where user_id=uid);
 cfg ravn_private.ad_settings%rowtype; c ravn_private.campaign%rowtype; cid uuid:=nullif(args->>'id','')::uuid;
 sku text:=args->>'package'; price int; visitor_key text; slot text:=args->>'slot'; payload jsonb;
begin
 if uid is null then raise exception 'Sign in required'; end if;
 select * into strict cfg from ravn_private.ad_settings;
 if op='dashboard' then
  return jsonb_build_object('owner',owner_ok,'submissions',cfg.submissions or owner_ok,'test',cfg.test_mode,'sales',cfg.sales and cfg.delivery,'delivery',cfg.delivery,'campaigns',coalesce((
   select jsonb_agg(to_jsonb(x) order by x.created desc) from (
    select sandbox,advertiser=uid as mine,id,package,amount,brand,headline,copy,destination,media,created,starts,ends,reason,views,clicks,reports,
    case when ends<=now() and status in ('active','paused') then 'expired'
         when status='approved' and approved<=now()-interval '47 hours' then 'lapsed' else status end as status
    from ravn_private.campaign where advertiser=uid or owner_ok
   ) x),'[]'::jsonb));
 elsif op='submit' then
  if not (cfg.submissions or owner_ok) then raise exception 'Applications closed'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if (select count(*) from ravn_private.campaign where advertiser=uid and created>now()-interval '24 hours')>=6 then raise exception 'Daily submission limit'; end if;
  price:=case sku when 'gym' then 4999 when 'trainer' then 2999 when 'post' then 9999 when 'reel' then 14999 when 'challenge' then 24999 when 'exclusive' then 49999 end;
  if price is null or args->>'terms' is distinct from 'true' or
    not (length(trim(coalesce(args->>'brand',''))) between 2 and 55 and length(trim(coalesce(args->>'headline',''))) between 3 and 80
    and length(trim(coalesce(args->>'copy',''))) between 8 and 320 and length(coalesce(args->>'destination','')) between 12 and 300
    and (args->>'destination') ~ '^https://[a-zA-Z0-9.-]+[.][a-zA-Z]{2,}(/[a-zA-Z0-9._~%/-]*)?$') then raise exception 'Invalid advert'; end if;
  if sku='reel' and not exists(select from storage.objects where bucket_id='ad-reels' and name=args->>'media' and name like uid::text||'/%' and metadata->>'mimetype'='video/mp4') then raise exception 'Upload MP4 first'; end if;
  insert into ravn_private.campaign(advertiser,package,amount,brand,headline,copy,destination,media)
  values(uid,sku,price,trim(args->>'brand'),trim(args->>'headline'),trim(args->>'copy'),args->>'destination',case when sku='reel' then args->>'media' end) returning id into cid;
  return jsonb_build_object('id',cid);
 elsif op in ('approve','reject','pause','resume','cancel') then
  perform pg_advisory_xact_lock(14099121);
  select * into strict c from ravn_private.campaign where id=cid for update;
  if op='cancel' and c.advertiser=uid and c.status='pending' then
   update ravn_private.campaign set status='cancelled' where id=cid;
  elsif not owner_ok then raise exception 'Owner only';
  elsif op='approve' and c.status='pending' then
   if c.package in ('challenge','exclusive') and exists(select from ravn_private.campaign a
    where a.sandbox=cfg.test_mode and a.package in ('challenge','exclusive') and (c.package='exclusive' or a.package='exclusive')
    and ((a.status='approved' and (a.checkout is not null or a.approved>now()-interval '48 hours')) or (a.status in ('active','paused') and a.ends>now()))) then raise exception 'Arena already reserved'; end if;
   update ravn_private.campaign set sandbox=cfg.test_mode,status='approved',approved=now() where id=cid;
  elsif op='reject' and c.status='pending' then
   update ravn_private.campaign set status='rejected',reason=left(args->>'reason',180) where id=cid;
  elsif (op='pause' and c.status='active') or (op='resume' and c.status='paused' and c.ends>now()) then
   update ravn_private.campaign set status=case op when 'pause' then 'paused' else 'active' end where id=cid;
  else raise exception 'Invalid change'; end if;
  return '{"ok":true}';
 end if;
 if exists(select from ravn_private.ai_period where member=uid and plan='premium' and not revoked and starts<=now() and ends>now()) then return '{"ads":[]}'; end if;
 if op='serve' and slot in ('feed','reels','arena') then
  if cfg.delivery and not cfg.test_mode then
   select jsonb_agg(to_jsonb(x)) into payload from (
    select id,brand,headline,copy,destination,media,package,ends from ravn_private.campaign
    where not sandbox and status='active' and starts<=now() and ends>now() and advertiser<>uid and payment is not null
    and case slot when 'feed' then package in ('trainer','gym','post') when 'reels' then package='reel' else package in ('exclusive','challenge') end
    order by random() limit 100) x;
  end if;
  return jsonb_build_object('ads',coalesce(payload,'[]'::jsonb),'google',cfg.google and not cfg.test_mode and exists(select from ravn_private.ad_adults where member=uid and verified_until>now()) and slot in ('feed','reels'));
 elsif op in ('view','click','report') and cfg.delivery and not cfg.test_mode then
  if not exists(select from ravn_private.campaign where id=cid and not sandbox and advertiser<>uid and status='active' and payment is not null and starts<=now() and ends>now()) then return '{}'; end if;
  visitor_key:=md5(cfg.salt::text||uid::text||cid::text||current_date::text);
  insert into ravn_private.ad_event values(cid,current_date,visitor_key,op) on conflict do nothing;
  if found then
   update ravn_private.campaign set views=views+(op='view')::int,clicks=clicks+(op='click')::int,reports=reports+(op='report')::int where id=cid;
   delete from ravn_private.ad_event where day<current_date-2;
  end if;
  return '{"ok":true}';
 else raise exception 'Unsupported action'; end if;
end; $$;
revoke all on function public.advertising(text,jsonb) from public,anon;
grant execute on function public.advertising(text,jsonb) to authenticated;

create function public.ad_payment(op text,cid uuid,member_id uuid,session_ref text,payment_ref text,pence int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c ravn_private.campaign%rowtype;
begin
 perform pg_advisory_xact_lock(14099121);
 if op='unbind' and not exists(select from ravn_private.campaign where checkout=session_ref) then return '{}'; end if;
 if op='refund' and length(payment_ref)>0 then
  insert into ravn_private.ad_refund values(payment_ref) on conflict do nothing;
  update ravn_private.campaign set status='refunded' where payment=payment_ref;
  return '{"ok":true}';
 end if;
 select * into strict c from ravn_private.campaign where id=cid for update;
 if op='paid' and c.payment=payment_ref and c.checkout=session_ref then return '{"ok":true}'; end if;
 if member_id is null or c.advertiser is distinct from member_id or c.status<>'approved' then raise exception 'Not approved'; end if;
 if op='quote' then
  if c.sandbox is distinct from (select test_mode from ravn_private.ad_settings) or c.approved<now()-interval '47 hours' or not exists(select from ravn_private.ad_settings where sales and delivery and (not test_mode or exists(select from ravn_private.site_owner where user_id=member_id))) then raise exception 'Sales unavailable'; end if;
  return jsonb_build_object('amount',c.amount,'package',c.package,'checkout',c.checkout,'test',(select test_mode from ravn_private.ad_settings));
 elsif op='bind' and c.approved>now()-interval '47 hours' and c.checkout is null and length(session_ref)>0 and c.amount=pence then
  update ravn_private.campaign set sandbox=(select test_mode from ravn_private.ad_settings),checkout=session_ref where id=cid;
 elsif op='paid' and c.checkout=session_ref and length(payment_ref)>0 and c.amount=pence then
  update ravn_private.campaign set payment=payment_ref,starts=now(),ends=now()+interval '30 days',
  status=case when exists(select from ravn_private.ad_refund where payment=payment_ref) then 'refunded' else 'active' end where id=cid;
 elsif op='unbind' and c.checkout=session_ref then
  update ravn_private.campaign set checkout=null where id=cid;
 else raise exception 'Payment mismatch'; end if;
 return '{"ok":true}';
end; $$;
revoke all on function public.ad_payment(text,uuid,uuid,text,text,int) from public,anon,authenticated;
grant execute on function public.ad_payment(text,uuid,uuid,text,text,int) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ad-reels','ad-reels',false,15728640,array['video/mp4']);
create function public.ad_media_allowed(obj text,writing boolean)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and case when writing then
  (exists(select from ravn_private.ad_settings where submissions) or exists(select from ravn_private.site_owner where user_id=auth.uid())) and split_part(obj,'/',1)=auth.uid()::text and obj ~ '^[a-f0-9-]+/[a-f0-9-]+[.]mp4$'
  and (select count(*) from storage.objects where bucket_id='ad-reels' and split_part(name,'/',1)=auth.uid()::text)<10
 else exists(select from ravn_private.campaign where media=obj and (advertiser=auth.uid()
 or exists(select from ravn_private.site_owner where user_id=auth.uid())
 or (not sandbox and status='active' and starts<=now() and ends>now() and payment is not null and exists(select from ravn_private.ad_settings where delivery and not test_mode)))) end
$$;
revoke all on function public.ad_media_allowed(text,boolean) from public,anon;
grant execute on function public.ad_media_allowed(text,boolean) to authenticated;
create policy ad_reel_submit on storage.objects for insert to authenticated with check(bucket_id='ad-reels' and public.ad_media_allowed(name,true));
create policy ad_reel_read on storage.objects for select to authenticated using(bucket_id='ad-reels' and public.ad_media_allowed(name,false));
