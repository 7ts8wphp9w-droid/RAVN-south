-- Only signed-in members can report their own active session.
-- Other members can see the online bit for discoverable profiles, never timestamps.
create table public.vault_member_presence (
  user_id uuid primary key references public.vault_profiles(id) on delete cascade,
  active_until timestamptz not null
);
alter table public.vault_member_presence enable row level security;
revoke all on public.vault_member_presence from public, anon, authenticated;
grant select (user_id), insert (user_id, active_until), update (active_until)
  on public.vault_member_presence to authenticated;

create policy member_presence_read on public.vault_member_presence
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (active_until > now() and exists (
      select 1 from public.vault_profiles p
      where p.id = user_id and p.discoverable
    ))
  );
create policy member_presence_insert on public.vault_member_presence
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and active_until <= now() + interval '90 seconds'
  );
create policy member_presence_update on public.vault_member_presence
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and active_until <= now() + interval '90 seconds'
  );

create function public.repbook_presence_heartbeat()
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.vault_member_presence (user_id, active_until)
  values ((select auth.uid()), now() + interval '90 seconds')
  on conflict (user_id) do update
    set active_until = now() + interval '90 seconds';
$$;
revoke all on function public.repbook_presence_heartbeat() from public, anon, authenticated;
grant execute on function public.repbook_presence_heartbeat() to authenticated;
