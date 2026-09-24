-- Running a team after it is made (SPEC §4.8): a new invite code, teachers invited by email and
-- accepting by link, roles changed, members removed and people leaving. Each is one function so
-- the rules hold wherever it is called from: only a manager changes the team, and a team always
-- keeps at least one manager.

create or replace function public.rotate_invite_code(p_team uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  fresh text;
  attempts int := 0;
begin
  if not public.is_manager(p_team) then
    raise exception 'only a manager can change the invite code' using errcode = '42501';
  end if;
  loop
    attempts := attempts + 1;
    begin
      fresh := public.generate_invite_code();
      update public.teams set invite_code = fresh where id = p_team;
      return fresh;
    exception when unique_violation then
      if attempts >= 5 then
        raise;
      end if;
    end;
  end loop;
end;
$$;
--> statement-breakpoint
create or replace function public.invite_teacher(p_team uuid, p_email text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  normalised text := lower(btrim(coalesce(p_email, '')));
  existing uuid;
  created uuid;
begin
  if not public.is_manager(p_team) then
    raise exception 'only a manager can invite a teacher' using errcode = '42501';
  end if;
  if normalised !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'not an email address' using errcode = '22023';
  end if;
  -- Asking again sends the same link rather than piling up invites.
  select i.token into existing from public.invites i where i.team_id = p_team and lower(i.email) = normalised and i.accepted_at is null limit 1;
  if existing is not null then
    return existing;
  end if;
  insert into public.invites (team_id, email, role) values (p_team, normalised, 'teacher') returning token into created;
  return created;
end;
$$;
--> statement-breakpoint
-- Accepting an invite joins the team in the role it names. The link works only for the address it
-- was sent to, and only once, and only within thirty days.
create or replace function public.accept_invite(p_token uuid)
returns public.teams
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  caller_email text;
  found public.invites;
  joined public.teams;
begin
  if caller is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into found from public.invites i where i.token = p_token;
  if found.id is null or found.accepted_at is not null or found.created_at < now() - interval '30 days' then
    raise exception 'invite is not valid' using errcode = 'P0002';
  end if;
  select lower(u.email) into caller_email from public.users u where u.id = caller;
  if caller_email is distinct from lower(found.email) then
    raise exception 'invite is for another address' using errcode = '42501';
  end if;
  insert into public.members (team_id, user_id, role) values (found.team_id, caller, found.role)
  on conflict (team_id, user_id) do nothing;
  update public.invites set accepted_at = now() where id = found.id;
  select * into joined from public.teams t where t.id = found.team_id;
  return joined;
end;
$$;
--> statement-breakpoint
create or replace function public.set_member_role(p_team uuid, p_user uuid, p_role public.member_role)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_manager(p_team) then
    raise exception 'only a manager can change roles' using errcode = '42501';
  end if;
  if p_role <> 'manager' and not exists (
    select 1 from public.members m where m.team_id = p_team and m.role = 'manager' and m.user_id <> p_user
  ) then
    raise exception 'a team keeps at least one manager' using errcode = 'P0001';
  end if;
  update public.members set role = p_role where team_id = p_team and user_id = p_user;
end;
$$;
--> statement-breakpoint
create or replace function public.remove_member(p_team uuid, p_user uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_manager(p_team) then
    raise exception 'only a manager can remove someone' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.members m where m.team_id = p_team and m.role = 'manager' and m.user_id <> p_user
  ) then
    raise exception 'a team keeps at least one manager' using errcode = 'P0001';
  end if;
  delete from public.members where team_id = p_team and user_id = p_user;
end;
$$;
--> statement-breakpoint
create or replace function public.leave_team(p_team uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null or not public.is_member(p_team) then
    raise exception 'not on this team' using errcode = '42501';
  end if;
  if public.is_manager(p_team) and not exists (
    select 1 from public.members m where m.team_id = p_team and m.role = 'manager' and m.user_id <> caller
  ) then
    raise exception 'a team keeps at least one manager' using errcode = 'P0001';
  end if;
  delete from public.members where team_id = p_team and user_id = caller;
end;
$$;
--> statement-breakpoint
revoke execute on function public.rotate_invite_code(uuid), public.invite_teacher(uuid, text), public.accept_invite(uuid), public.set_member_role(uuid, uuid, public.member_role), public.remove_member(uuid, uuid), public.leave_team(uuid) from public;
--> statement-breakpoint
grant execute on function public.rotate_invite_code(uuid), public.invite_teacher(uuid, text), public.accept_invite(uuid), public.set_member_role(uuid, uuid, public.member_role), public.remove_member(uuid, uuid), public.leave_team(uuid) to authenticated, service_role;
