-- Grants for the API roles. anon has no access in v1; authenticated goes through RLS;
-- service_role bypasses RLS and is only ever used server-side.
grant usage on schema public to anon, authenticated, service_role;
--> statement-breakpoint
grant select, insert, update, delete on table public.users, public.teams, public.members, public.invites to authenticated;
--> statement-breakpoint
grant all privileges on table public.users, public.teams, public.members, public.invites to service_role;
--> statement-breakpoint
-- Every auth user gets a profile row (SPEC §10 users).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.users (id, email, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(btrim(meta ->> 'full_name'), ''),
      nullif(btrim(meta ->> 'name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'New member'
    ),
    coalesce(meta ->> 'avatar_url', meta ->> 'picture')
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;
--> statement-breakpoint
drop trigger if exists on_auth_user_created on auth.users;
--> statement-breakpoint
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
--> statement-breakpoint
-- Invite codes: six characters, no 0/O/1/I so they survive being read aloud (SPEC §4.1).
create or replace function public.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text := '';
begin
  for i in 1..6 loop
    code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return code;
end;
$$;
--> statement-breakpoint
-- Creates a team and makes the caller its manager in one transaction (SPEC §4.1).
create or replace function public.create_team(
  p_name text,
  p_country text,
  p_class public.team_class,
  p_season_label text,
  p_timezone text
)
returns public.teams
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  created public.teams;
  attempts int := 0;
begin
  if caller is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  loop
    attempts := attempts + 1;
    begin
      insert into public.teams (name, country, class, season_label, timezone, invite_code)
      values (btrim(p_name), upper(btrim(p_country)), p_class, btrim(p_season_label), btrim(p_timezone), public.generate_invite_code())
      returning * into created;
      exit;
    exception when unique_violation then
      if attempts >= 5 then
        raise;
      end if;
    end;
  end loop;
  insert into public.members (team_id, user_id, role) values (created.id, caller, 'manager');
  return created;
end;
$$;
--> statement-breakpoint
-- Joins the caller to the team behind an invite code as a member (SPEC §4.1).
create or replace function public.join_team(p_code text)
returns public.teams
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  normalised text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  found_team public.teams;
begin
  if caller is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into found_team from public.teams t where t.invite_code = normalised;
  if not found then
    raise exception 'no team has invite code %', normalised using errcode = 'P0002';
  end if;
  insert into public.members (team_id, user_id, role)
  values (found_team.id, caller, 'member')
  on conflict (team_id, user_id) do nothing;
  return found_team;
end;
$$;
--> statement-breakpoint
revoke execute on function public.generate_invite_code() from public;
--> statement-breakpoint
revoke execute on function public.create_team(text, text, public.team_class, text, text), public.join_team(text) from public;
--> statement-breakpoint
grant execute on function public.create_team(text, text, public.team_class, text, text), public.join_team(text) to authenticated, service_role;
