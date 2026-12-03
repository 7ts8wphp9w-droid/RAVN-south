-- A trusted verification callback records successful 16+ checks here.
create table public.membership_age_checks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  verified_at timestamptz not null default now()
);
alter table public.membership_age_checks enable row level security;
revoke all on public.membership_age_checks from public, anon, authenticated;
grant select, insert, delete on public.membership_age_checks to service_role;

create function public.my_membership_age_verified()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membership_age_checks where user_id = (select auth.uid())
  );
$$;
revoke all on function public.my_membership_age_verified() from public, anon;
grant execute on function public.my_membership_age_verified() to authenticated;
