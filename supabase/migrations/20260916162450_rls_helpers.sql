-- Predicates used by every row-level security policy (SPEC §10).
-- SECURITY DEFINER so a policy on "members" can consult "members" without recursing into itself.
-- search_path is pinned, so every reference is schema-qualified.

create or replace function public.is_member(team uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return exists (
    select 1
    from public.members m
    where m.team_id = team
      and m.user_id = (select auth.uid())
  );
end;
$$;
--> statement-breakpoint
create or replace function public.is_manager(team uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return exists (
    select 1
    from public.members m
    where m.team_id = team
      and m.user_id = (select auth.uid())
      and m.role = 'manager'
  );
end;
$$;
--> statement-breakpoint
create or replace function public.shares_team_with(other uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return exists (
    select 1
    from public.members me
    join public.members them on them.team_id = me.team_id
    where me.user_id = (select auth.uid())
      and them.user_id = other
  );
end;
$$;
--> statement-breakpoint
revoke execute on function public.is_member(uuid), public.is_manager(uuid), public.shares_team_with(uuid) from public;
--> statement-breakpoint
grant execute on function public.is_member(uuid), public.is_manager(uuid), public.shares_team_with(uuid) to authenticated, service_role;
