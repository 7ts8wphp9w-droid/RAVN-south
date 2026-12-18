create or replace function public.repbook_mutual_awards(member_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
select case when auth.uid() <> member_id
and exists(select from public.vault_follows where follower_id=auth.uid() and followed_id=member_id)
and exists(select from public.vault_follows where followed_id=auth.uid() and follower_id=member_id)
and not exists(select from repbook_dm.blocks where (blocker_id=member_id and blocked_id=auth.uid()) or (blocked_id=member_id and blocker_id=auth.uid()))
then (with totals as (
select name,coalesce(p.badges,0) badges,coalesce(p.bronze+p.badges/10,0) bronze,
coalesce(p.silver+p.badges/50,0) silver,coalesce(p.badges/100,0)+
(select count(*) from public.arena_tag_matches where winner_id=member_id and gold_step=name) gold
from (values ('Motivation'),('Determination'),('Gratification'),('Sustainability'),('Maintenance')) steps(name)
left join public.vault_progress p on p.user_id=member_id and p.step=name)
select jsonb_build_object('steps',jsonb_agg(to_jsonb(totals)),
'honours',coalesce((select jsonb_agg(a.honour order by a.honour)
 from dashboard_private.hidden_honour_awards a where a.member_id=$1
 and a.honour in ('gym-rat','the-goat','the-raven')),'[]'::jsonb),
'platinum',case when min(gold)>=10 then exists(select from public.arena_full_month_leaders where user_id=member_id) else false end)
from totals) end
$$;
revoke all on function public.repbook_mutual_awards(uuid) from public,anon;
grant execute on function public.repbook_mutual_awards(uuid) to authenticated;