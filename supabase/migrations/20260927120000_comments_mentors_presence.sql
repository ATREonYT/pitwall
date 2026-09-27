-- Comments on the work, mentors, and who is looking at what (docs/DECISIONS.md, 27 Sep 2026).
--
-- A mentor is an adult from outside the school who follows a team. Like a teacher, a mentor reads
-- the plan, the car, the money and the portfolio, never the team's chat, and changes nothing.
-- Both may now comment on the work: a comment sits on a task, a part, a car version or a run and
-- is read by everyone on the team, so the adults' part in the team's discussion is always in the
-- open. A comment is rewritten only by its author, and removed only by its author or a manager.

alter type public.member_role add value if not exists 'mentor';
--> statement-breakpoint
-- `is_teacher` has always meant "an adult who reads but does not edit"; a mentor is that too, so
-- every rule written for teachers (no chat, no check-ins, no writes) holds for mentors unchanged.
create or replace function public.is_teacher(team uuid)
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
      and m.role::text in ('teacher', 'mentor')
  );
end;
$$;
--> statement-breakpoint
-- A teacher or a mentor writes their own comments and nothing else. Members already write
-- anything on their team, comments included. A save is an upsert, and Postgres checks the row it
-- proposes to insert even when it goes on to update, so a removal (an empty tombstone) passes
-- here; whose comment it was is then settled by the update rule and the guard below.
create policy workspace_insert_comment on public.workspace_entities
  as permissive for insert to authenticated
  with check (
    kind = 'comments'
    and public.is_member(team_id)
    and (data ->> 'authorId' = (select auth.uid())::text or (deleted and data is null))
    and updated_by = (select auth.uid())
  );
--> statement-breakpoint
create policy workspace_update_comment on public.workspace_entities
  as permissive for update to authenticated
  using (kind = 'comments' and public.is_member(team_id) and data ->> 'authorId' = (select auth.uid())::text)
  with check (
    kind = 'comments'
    and public.is_member(team_id)
    and (deleted or data ->> 'authorId' = (select auth.uid())::text)
    and updated_by = (select auth.uid())
  );
--> statement-breakpoint
-- What a comment says, who said it, when and about what, is changed only by its author; anyone on
-- the team may mark its thread resolved or make a task of it. Only its author or a manager may
-- remove it.
create or replace function public.guard_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  author text := old.data ->> 'authorId';
begin
  if old.kind <> 'comments' or old.data is null then
    return new;
  end if;
  if new.deleted and not old.deleted then
    if new.updated_by::text = author or exists (
      select 1 from public.members m
      where m.team_id = old.team_id and m.user_id = new.updated_by and m.role = 'manager'
    ) then
      return new;
    end if;
    raise exception 'only the author or a manager removes a comment' using errcode = '42501';
  end if;
  if new.data is not null and new.updated_by::text is distinct from author and (
    new.data ->> 'body' is distinct from old.data ->> 'body'
    or new.data ->> 'authorId' is distinct from old.data ->> 'authorId'
    or new.data ->> 'at' is distinct from old.data ->> 'at'
    or new.data -> 'on' is distinct from old.data -> 'on'
    or new.data -> 'pin' is distinct from old.data -> 'pin'
    or new.data ->> 'replyTo' is distinct from old.data ->> 'replyTo'
  ) then
    raise exception 'a comment is changed only by its author' using errcode = '42501';
  end if;
  return new;
end;
$$;
--> statement-breakpoint
drop trigger if exists workspace_comment_guard on public.workspace_entities;
--> statement-breakpoint
create trigger workspace_comment_guard
  before update on public.workspace_entities
  for each row
  when (old.kind = 'comments')
  execute function public.guard_comment();
--> statement-breakpoint
-- Who is looking at what, for "Noa is viewing v4": one row a person a team, touched as they move
-- about and read back for the last minute or so. Nothing else is kept about it.
create table if not exists public.presence (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  place text not null default '',
  seen_at timestamptz not null default now(),
  constraint presence_pk primary key (team_id, user_id),
  constraint presence_place check (place ~ '^[a-z0-9:_-]{0,64}$')
);
--> statement-breakpoint
alter table public.presence enable row level security;
--> statement-breakpoint
create policy presence_select_team on public.presence
  as permissive for select to authenticated
  using (public.is_member(team_id));
--> statement-breakpoint
create policy presence_insert_self on public.presence
  as permissive for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_member(team_id));
--> statement-breakpoint
create policy presence_update_self on public.presence
  as permissive for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_member(team_id));
--> statement-breakpoint
grant select, insert, update on table public.presence to authenticated;
--> statement-breakpoint
grant all privileges on table public.presence to service_role;
