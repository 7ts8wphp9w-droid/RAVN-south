-- Sandbox customer bindings never affect live entitlements.
create table ravn_private.premium_sandbox (
  member uuid primary key references auth.users(id) on delete cascade,
  customer text unique check (customer ~ '^cus_[A-Za-z0-9]+$')
);
alter table ravn_private.premium_sandbox enable row level security;
revoke all on ravn_private.premium_sandbox from public, anon, authenticated;

create function public.premium_sandbox_binding(member_id uuid, new_customer text default null)
returns text language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from ravn_private.site_owner where user_id=member_id) then
    return null;
  end if;
  insert into ravn_private.premium_sandbox(member,customer) values(member_id,new_customer)
    on conflict(member) do update set customer=excluded.customer
    where premium_sandbox.customer is null and excluded.customer is not null;
  return coalesce((select customer from ravn_private.premium_sandbox where member=member_id),'');
end;
$$;
revoke execute on function public.premium_sandbox_binding(uuid,text) from public,anon,authenticated;
grant execute on function public.premium_sandbox_binding(uuid,text) to service_role;
