-- The Data API reaches only the invoker wrappers in public.
create schema repbook_metrics;
revoke all on schema repbook_metrics from public, anon, authenticated;
grant usage on schema repbook_metrics to anon, authenticated;

-- The existing view rows remain private. Expose only the total for visible reels.
create function repbook_metrics.repbook_reel_view_counts(reel_ids uuid[])
returns table(post_id uuid, views bigint)
language sql stable security definer set search_path = '' as $$
  select p.id, (select count(*) from public.vault_media_views v where v.post_id = p.id)
  from public.vault_posts p
  where (select auth.uid()) is not null
    and cardinality(reel_ids) between 1 and 200
    and p.id = any(reel_ids) and p.kind = 'reel' and p.expires_at > now();
$$;
revoke all on function repbook_metrics.repbook_reel_view_counts(uuid[]) from public, anon, authenticated;
grant execute on function repbook_metrics.repbook_reel_view_counts(uuid[]) to authenticated;

create function public.repbook_reel_view_counts(reel_ids uuid[])
returns table(post_id uuid, views bigint) language sql stable security invoker set search_path = '' as $$
  select * from repbook_metrics.repbook_reel_view_counts(reel_ids);
$$;
revoke all on function public.repbook_reel_view_counts(uuid[]) from public, anon, authenticated;
grant execute on function public.repbook_reel_view_counts(uuid[]) to authenticated;

-- Leave untimestamped activity intact and use server time for new records.
alter table public.vault_likes add column recorded_at timestamptz;
alter table public.vault_media_views add column recorded_at timestamptz;
create function ravn_private.stamp_media_activity() returns trigger language plpgsql set search_path = '' as $$
begin
  new.recorded_at := now();
  return new;
end;
$$;
revoke all on function ravn_private.stamp_media_activity() from public, anon, authenticated;
create trigger stamp_rep before insert on public.vault_likes
for each row execute function ravn_private.stamp_media_activity();
create trigger stamp_media_view before insert on public.vault_media_views
for each row execute function ravn_private.stamp_media_activity();

create index vault_media_views_viewer on public.vault_media_views(viewer_id);

create table ravn_private.arena_campaign_links (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.vault_posts(id) on delete cascade,
  label text not null check (length(label) between 1 and 60),
  created_at timestamptz not null default now(),
  opens bigint not null default 0,
  unique (challenge_id, label),
  unique (id, challenge_id)
);
create table ravn_private.arena_campaign_members (
  challenge_id uuid not null,
  link_id uuid not null,
  member_id uuid not null references auth.users(id) on delete cascade,
  attributed_at timestamptz not null,
  signed_up boolean not null,
  primary key (challenge_id, member_id),
  foreign key (link_id, challenge_id) references ravn_private.arena_campaign_links(id, challenge_id) on delete cascade
);
create index arena_campaign_members_link on ravn_private.arena_campaign_members(link_id);
create index arena_campaign_members_member on ravn_private.arena_campaign_members(member_id);
alter table ravn_private.arena_campaign_links enable row level security;
alter table ravn_private.arena_campaign_members enable row level security;
revoke all on ravn_private.arena_campaign_links, ravn_private.arena_campaign_members from public, anon, authenticated;

create function repbook_metrics.arena_create_campaign_link(target_challenge uuid, creator_label text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  link_id uuid;
  name text := trim(creator_label);
begin
  if not exists (select 1 from ravn_private.site_owner o where o.user_id = auth.uid()) then
    raise exception 'Only the site owner can create influencer links';
  end if;
  if not exists (select 1 from public.vault_posts p where p.id = target_challenge and p.user_id = auth.uid()
    and p.kind = 'reel' and p.challenge in ('tag', 'reel') and p.reply_to is null and p.expires_at > now()) then
    raise exception 'Choose one of your active Arena challenges';
  end if;
  if name is null or length(name) not between 1 and 60 then
    raise exception 'Enter a name of up to 60 characters';
  end if;
  insert into ravn_private.arena_campaign_links(challenge_id, label) values (target_challenge, name)
  on conflict (challenge_id, label) do update set label = excluded.label returning id into link_id;
  return link_id;
end;
$$;
revoke all on function repbook_metrics.arena_create_campaign_link(uuid, text) from public, anon, authenticated;
grant execute on function repbook_metrics.arena_create_campaign_link(uuid, text) to authenticated;

create function public.arena_create_campaign_link(target_challenge uuid, creator_label text)
returns uuid language sql security invoker set search_path = '' as $$
  select repbook_metrics.arena_create_campaign_link(target_challenge, creator_label);
$$;
revoke all on function public.arena_create_campaign_link(uuid, text) from public, anon, authenticated;
grant execute on function public.arena_create_campaign_link(uuid, text) to authenticated;

create function repbook_metrics.arena_record_campaign_open(link uuid, target_challenge uuid)
returns void language sql security definer set search_path = '' as $$
  update ravn_private.arena_campaign_links c set opens = c.opens + 1
  from public.vault_posts p
  where c.id = link and c.challenge_id = target_challenge and p.id = target_challenge and p.expires_at > now();
$$;
revoke all on function repbook_metrics.arena_record_campaign_open(uuid, uuid) from public, anon, authenticated;
grant execute on function repbook_metrics.arena_record_campaign_open(uuid, uuid) to anon, authenticated;

create function public.arena_record_campaign_open(link uuid, target_challenge uuid)
returns void language sql security invoker set search_path = '' as $$
  select repbook_metrics.arena_record_campaign_open(link, target_challenge);
$$;
revoke all on function public.arena_record_campaign_open(uuid, uuid) from public, anon, authenticated;
grant execute on function public.arena_record_campaign_open(uuid, uuid) to anon, authenticated;

create function repbook_metrics.arena_attribute_campaign_member(link uuid, target_challenge uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  member uuid := auth.uid();
  signup_at timestamptz;
  signup_link text;
  source record;
  added integer;
  new_signup boolean := false;
begin
  if member is null then return null; end if;
  select u.created_at, u.raw_user_meta_data->>'arena_referral' into signup_at, signup_link
  from auth.users u where u.id = member;

  if signup_link ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    select c.id, c.challenge_id, p.expires_at into source
    from ravn_private.arena_campaign_links c join public.vault_posts p on p.id = c.challenge_id
    where c.id = signup_link::uuid and signup_at >= c.created_at and signup_at < p.expires_at;
    if found then
      insert into ravn_private.arena_campaign_members(challenge_id, link_id, member_id, attributed_at, signed_up)
      values (source.challenge_id, source.id, member, signup_at, true)
      on conflict (challenge_id, member_id) do nothing;
      get diagnostics added = row_count;
      new_signup := added > 0;
      if new_signup and source.expires_at > now() then return source.challenge_id; end if;
    end if;
  end if;

  select c.id, c.challenge_id into source
  from ravn_private.arena_campaign_links c join public.vault_posts p on p.id = c.challenge_id
  where c.id = link and c.challenge_id = target_challenge and p.expires_at > now() and p.user_id <> member;
  if not found then return null; end if;
  insert into ravn_private.arena_campaign_members(challenge_id, link_id, member_id, attributed_at, signed_up)
  values (source.challenge_id, source.id, member, now(), false)
  on conflict (challenge_id, member_id) do nothing;
  return source.challenge_id;
end;
$$;
revoke all on function repbook_metrics.arena_attribute_campaign_member(uuid, uuid) from public, anon, authenticated;
grant execute on function repbook_metrics.arena_attribute_campaign_member(uuid, uuid) to authenticated;

create function public.arena_attribute_campaign_member(link uuid, target_challenge uuid)
returns uuid language sql security invoker set search_path = '' as $$
  select repbook_metrics.arena_attribute_campaign_member(link, target_challenge);
$$;
revoke all on function public.arena_attribute_campaign_member(uuid, uuid) from public, anon, authenticated;
grant execute on function public.arena_attribute_campaign_member(uuid, uuid) to authenticated;

create function repbook_metrics.repbook_analytics()
returns jsonb language sql stable security definer set search_path = '' as $$
  with account as (
    select auth.uid() as member_id, exists (
      select 1 from ravn_private.site_owner o where o.user_id = auth.uid()
    ) as site_owner
  ), recent_reels as (
    select p.id, p.body, p.created_at, p.expires_at, p.challenge, p.reply_to,
      coalesce(case when not a.historical then a.views end,
        (select count(*) from public.vault_media_views v where v.post_id = p.id)) as views,
      coalesce(a.reps, (select count(*) from public.vault_likes r where r.post_id = p.id)) as reps
    from public.vault_posts p cross join account u
    left join public.vault_expiry_alerts a on a.post_id = p.id
    where u.member_id is not null and (p.user_id = u.member_id or u.site_owner)
      and p.kind = 'reel' and p.created_at >= now() - interval '30 days'
    order by p.created_at desc, p.id limit 100
  ), recent_challenges as (
    select p.id, p.body, p.created_at, p.expires_at, p.challenge, p.user_id = u.member_id as own,
      (select max(e.expires_at) from public.vault_posts e where e.reply_to = p.id) as last_entry_expires_at,
      m.reply_deadline, m.resolved_at, totals.views, totals.reps, totals.entries
    from public.vault_posts p cross join account u
    left join public.arena_tag_matches m on m.challenge_id = p.id
    cross join lateral (
      select sum(coalesce(case when not a.historical then a.views end,
          (select count(*) from public.vault_media_views v where v.post_id = e.id))) as views,
        sum(coalesce(a.reps, (select count(*) from public.vault_likes r where r.post_id = e.id))) as reps,
        count(*) filter (where e.reply_to = p.id) as entries
      from public.vault_posts e left join public.vault_expiry_alerts a on a.post_id = e.id
      where e.id = p.id or e.reply_to = p.id
    ) totals
    where u.member_id is not null and (p.user_id = u.member_id or u.site_owner)
      and p.kind = 'reel' and p.challenge in ('tag', 'reel') and p.reply_to is null
      and p.created_at >= now() - interval '30 days'
    order by p.created_at desc, p.id limit 100
  ), campaigns as (
    select c.id, c.challenge_id, c.label, c.opens, c.created_at,
      (select count(*) from ravn_private.arena_campaign_members f where f.link_id = c.id and f.signed_up) as signups,
      (select count(*) from ravn_private.arena_campaign_members f
        join public.vault_media_views v on v.viewer_id = f.member_id and v.recorded_at >= f.attributed_at
        join public.vault_posts e on e.id = v.post_id and (e.id = c.challenge_id or e.reply_to = c.challenge_id)
        where f.link_id = c.id) as views,
      (select count(*) from ravn_private.arena_campaign_members f
        join public.vault_likes r on r.user_id = f.member_id and r.recorded_at >= f.attributed_at
        join public.vault_posts e on e.id = r.post_id and (e.id = c.challenge_id or e.reply_to = c.challenge_id)
        where f.link_id = c.id) as reps
    from ravn_private.arena_campaign_links c join recent_challenges p on p.id = c.challenge_id
    where (select site_owner from account)
  )
  select jsonb_build_object(
    'site_owner', (select site_owner from account),
    'reels', coalesce((select jsonb_agg(r order by r.created_at desc, r.id) from recent_reels r), '[]'::jsonb),
    'challenges', coalesce((select jsonb_agg(p order by p.created_at desc, p.id) from recent_challenges p), '[]'::jsonb),
    'campaigns', coalesce((select jsonb_agg(c order by c.created_at desc, c.id) from campaigns c), '[]'::jsonb)
  );
$$;
revoke all on function repbook_metrics.repbook_analytics() from public, anon, authenticated;
grant execute on function repbook_metrics.repbook_analytics() to authenticated;

create function public.repbook_analytics()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select repbook_metrics.repbook_analytics();
$$;
revoke all on function public.repbook_analytics() from public, anon, authenticated;
grant execute on function public.repbook_analytics() to authenticated;
