-- Each team's workspace (SPEC §10): one JSON row per record (a task, a run off the gate, a part of
-- the car), keyed by team, kind and id, with a team-wide sequence number so a client can ask for
-- everything that changed since the last number it saw. Typed tables per kind can follow when a
-- query needs them (docs/DECISIONS.md, 24 Sep 2026). Nothing is ever hard-deleted by a client: a
-- removed record keeps its row with `deleted` set, so other devices learn it went.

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
      and m.role = 'teacher'
  );
end;
$$;
--> statement-breakpoint
revoke execute on function public.is_teacher(uuid) from public;
--> statement-breakpoint
grant execute on function public.is_teacher(uuid) to authenticated, service_role;
--> statement-breakpoint
create sequence if not exists public.workspace_seq;
--> statement-breakpoint
create table if not exists public.workspace_entities (
  team_id uuid not null references public.teams(id) on delete cascade,
  kind text not null,
  id text not null,
  data jsonb,
  deleted boolean not null default false,
  seq bigint not null default nextval('public.workspace_seq'),
  -- The number the record was first written under, which keeps lists in the order they were made.
  created_seq bigint not null default nextval('public.workspace_seq'),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.users(id) on delete set null,
  constraint workspace_entities_pk primary key (team_id, kind, id),
  constraint workspace_entities_kind check (kind ~ '^[a-z][a-zA-Z]{1,31}$'),
  constraint workspace_entities_id check (length(id) between 1 and 96),
  constraint workspace_entities_data check (deleted or data is not null),
  constraint workspace_entities_size check (data is null or octet_length(data::text) <= 200000)
);
--> statement-breakpoint
create index if not exists workspace_entities_team_seq_idx on public.workspace_entities (team_id, seq);
--> statement-breakpoint
alter table public.workspace_entities enable row level security;
--> statement-breakpoint
-- Who may read a record. Members read their team's workspace. A teacher reads the plan, the car,
-- the money and the portfolio, and never the team's conversations: no chat, no check-ins, and no
-- activity line that quotes chat (SPEC §2). A direct message is read only by the two people in it.
create or replace function public.workspace_can_read(team uuid, record_kind text, record jsonb)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid text := (select auth.uid())::text;
  channel jsonb;
begin
  if not public.is_member(team) then
    return false;
  end if;
  if public.is_teacher(team) then
    if record_kind in ('messages', 'channels', 'checkins') then
      return false;
    end if;
    if record_kind = 'activity' and record ->> 'kind' = 'commented' then
      return false;
    end if;
  end if;
  if record_kind = 'channels' and record ->> 'kind' = 'dm' then
    return coalesce(record -> 'members' ? uid, false);
  end if;
  if record_kind = 'messages' then
    select c.data into channel
    from public.workspace_entities c
    where c.team_id = team and c.kind = 'channels' and c.id = record ->> 'channelId';
    if channel is not null and channel ->> 'kind' = 'dm' then
      return coalesce(channel -> 'members' ? uid, false);
    end if;
  end if;
  return true;
end;
$$;
--> statement-breakpoint
revoke execute on function public.workspace_can_read(uuid, text, jsonb) from public;
--> statement-breakpoint
grant execute on function public.workspace_can_read(uuid, text, jsonb) to authenticated, service_role;
--> statement-breakpoint
create policy workspace_select_readable on public.workspace_entities
  as permissive for select to authenticated
  using (public.workspace_can_read(team_id, kind, data));
--> statement-breakpoint
-- Everyone on the team but a teacher writes, and every write names its writer.
create policy workspace_insert_member on public.workspace_entities
  as permissive for insert to authenticated
  with check (public.is_member(team_id) and not public.is_teacher(team_id) and updated_by = (select auth.uid()));
--> statement-breakpoint
create policy workspace_update_member on public.workspace_entities
  as permissive for update to authenticated
  using (public.is_member(team_id) and not public.is_teacher(team_id))
  with check (public.is_member(team_id) and not public.is_teacher(team_id) and updated_by = (select auth.uid()));
--> statement-breakpoint
grant select, insert, update on table public.workspace_entities to authenticated;
--> statement-breakpoint
grant all privileges on table public.workspace_entities to service_role;
--> statement-breakpoint
grant usage, select on sequence public.workspace_seq to authenticated, service_role;
