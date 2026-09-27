-- Pages a team shares outside itself (docs/DECISIONS.md, 27 Sep 2026).
--
-- A team can show anyone its car, its sponsors and how its season is going (a profile), and give
-- a judge or a teacher a private look at its portfolio and its plan (a review). Each is a link
-- holding a long random token. Most people on a team are children, so a link works only once an
-- adult on the team (a teacher or a mentor) has approved it, and a review link lapses within a
-- month. What a page shows is cut to the work by the allow-lists in `shared_record`: no names, no
-- photos, no chat, no money, no contact details, and never the invite code.

create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  kind text not null check (kind in ('profile', 'review')),
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{24,64}$'),
  created_by uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  approved_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz
);
--> statement-breakpoint
create index if not exists share_links_team on public.share_links (team_id);
--> statement-breakpoint
alter table public.share_links enable row level security;
--> statement-breakpoint
-- Everyone on the team sees the team's links, so nothing is shared behind anyone's back.
create policy share_links_select on public.share_links
  as permissive for select to authenticated
  using (public.is_member(team_id));
--> statement-breakpoint
-- A manager asks for a link, which waits for an adult. An adult may make one, approved as they
-- make it. A review link ends within a month.
create policy share_links_insert on public.share_links
  as permissive for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (public.is_manager(team_id) or public.is_teacher(team_id))
    and revoked_at is null
    and (
      (approved_by is null and approved_at is null)
      or (approved_by = (select auth.uid()) and approved_at is not null and public.is_teacher(team_id))
    )
    and (kind <> 'review' or (expires_at is not null and expires_at <= now() + interval '31 days'))
  );
--> statement-breakpoint
-- An adult approves or stops a link; a manager or whoever asked for it may stop it.
create policy share_links_update on public.share_links
  as permissive for update to authenticated
  using (public.is_member(team_id) and (public.is_teacher(team_id) or public.is_manager(team_id) or created_by = (select auth.uid())))
  with check (public.is_member(team_id));
--> statement-breakpoint
create or replace function public.guard_share_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if new.team_id <> old.team_id or new.kind <> old.kind or new.token <> old.token or new.created_by <> old.created_by or new.created_at <> old.created_at or new.expires_at is distinct from old.expires_at then
    raise exception 'a share link keeps what it was made as' using errcode = '42501';
  end if;
  if new.approved_by is distinct from old.approved_by or new.approved_at is distinct from old.approved_at then
    if old.approved_at is not null or actor is null or new.approved_by is distinct from actor or new.approved_at is null or not public.is_teacher(old.team_id) then
      raise exception 'only an adult on the team approves a share link' using errcode = '42501';
    end if;
  end if;
  if old.revoked_at is not null and new.revoked_at is distinct from old.revoked_at then
    raise exception 'a stopped link stays stopped' using errcode = '42501';
  end if;
  return new;
end;
$$;
--> statement-breakpoint
drop trigger if exists share_link_guard on public.share_links;
--> statement-breakpoint
create trigger share_link_guard
  before update on public.share_links
  for each row
  execute function public.guard_share_link();
--> statement-breakpoint
grant select, insert, update on table public.share_links to authenticated;
--> statement-breakpoint
grant all privileges on table public.share_links to service_role;
--> statement-breakpoint
-- What of each record a shared page may show: the work, by allow-list, so a field added later
-- stays private until it is added here. `_on` is the day a record's relative dates count from.
create or replace function public.shared_record(record_kind text, record jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_strip_nulls(case record_kind
    when 'teamMeta' then jsonb_build_object('prefix', record -> 'prefix', 'className', record -> 'className', 'eventName', record -> 'eventName', 'eventOn', record -> 'eventOn', 'deadlineOn', record -> 'deadlineOn', 'eventSet', record -> 'eventSet', 'startDate', record -> 'startDate', 'totalWeeks', record -> 'totalWeeks')
    when 'race' then jsonb_build_object('targetS', record -> 'targetS')
    when 'buildMeta' then jsonb_build_object('versionId', record -> 'versionId')
    when 'identity' then jsonb_build_object('colours', record -> 'colours', 'tagline', record -> 'tagline')
    when 'versions' then jsonb_build_object('id', record -> 'id', 'name', record -> 'name', 'date', record -> 'date', 'source', record -> 'source', 'massG', record -> 'massG', 'dragN', record -> 'dragN', 'bestS', record -> 'bestS', 'decision', record -> 'decision', 'why', record -> 'why', 'changelog', record -> 'changelog', 'parts', record -> 'parts', 'bboxMm', record -> 'bboxMm', '_on', record -> '_on')
    when 'trackRuns' then jsonb_build_object('id', record -> 'id', 'versionId', record -> 'versionId', 'daysAgo', record -> 'daysAgo', 'timeS', record -> 'timeS', 'reactionS', record -> 'reactionS', '_on', record -> '_on')
    when 'milestones' then jsonb_build_object('id', record -> 'id', 'title', record -> 'title', 'ownerRole', record -> 'ownerRole', 'start', record -> 'start', 'end', record -> 'end', 'bufferWeeks', record -> 'bufferWeeks', 'dependsOn', record -> 'dependsOn', 'critical', record -> 'critical', 'point', record -> 'point', 'phase', record -> 'phase')
    when 'sponsors' then case when record ->> 'stage' in ('pledged', 'received') then jsonb_build_object('id', record -> 'id', 'name', record -> 'name', 'stage', record -> 'stage', 'inKind', record -> 'inKind') end
    when 'portfolios' then jsonb_build_object('key', record -> 'key', 'section', record -> 'section', 'pages', record -> 'pages', 'draftPages', record -> 'draftPages', 'criteria', record -> 'criteria')
    when 'evidence' then jsonb_build_object('id', record -> 'id', 'type', record -> 'type', 'title', record -> 'title', 'section', record -> 'section', 'when', record -> 'when', '_on', record -> '_on')
    when 'evidenceTags' then record
    when 'specRecords' then jsonb_build_object('id', record -> 'id', 'versionId', record -> 'versionId', 'when', record -> 'when', 'passed', record -> 'passed', 'total', record -> 'total', 'penalty', record -> 'penalty', 'score', record -> 'score', '_on', record -> '_on')
    when 'aero' then jsonb_build_object('id', record -> 'id', 'versionId', record -> 'versionId', 'method', record -> 'method', 'speedMs', record -> 'speedMs', 'dragN', record -> 'dragN', 'liftN', record -> 'liftN', '_on', record -> '_on')
  end)
$$;
--> statement-breakpoint
-- The page behind a token, for anyone holding it, signed in or not: the team's name and class,
-- and the records its kind of page shows, each cut to what `shared_record` allows. A token that
-- is unknown, waiting for approval, stopped or out of date shows nothing.
create or replace function public.shared_page(link_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  link public.share_links;
  wanted text[];
begin
  if link_token is null or link_token !~ '^[A-Za-z0-9_-]{24,64}$' then
    return null;
  end if;
  select * into link
  from public.share_links s
  where s.token = link_token
    and s.approved_at is not null
    and s.revoked_at is null
    and (s.expires_at is null or s.expires_at > now());
  if not found then
    return null;
  end if;
  wanted := case link.kind
    when 'profile' then array['teamMeta', 'race', 'buildMeta', 'identity', 'versions', 'trackRuns', 'milestones', 'sponsors']
    else array['teamMeta', 'race', 'buildMeta', 'identity', 'versions', 'trackRuns', 'milestones', 'sponsors', 'portfolios', 'evidence', 'evidenceTags', 'specRecords', 'aero']
  end;
  return jsonb_build_object(
    'kind', link.kind,
    'expiresAt', link.expires_at,
    'team', (select jsonb_build_object('name', t.name, 'country', t.country, 'className', t.class) from public.teams t where t.id = link.team_id),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object('kind', e.kind, 'id', e.id, 'data', public.shared_record(e.kind, e.data), 'seq', e.seq) order by e.seq)
      from public.workspace_entities e
      where e.team_id = link.team_id
        and not e.deleted
        and e.data is not null
        and e.kind = any(wanted)
        and public.shared_record(e.kind, e.data) is not null
    ), '[]'::jsonb)
  );
end;
$$;
--> statement-breakpoint
revoke all on function public.shared_page(text) from public;
--> statement-breakpoint
grant execute on function public.shared_page(text) to anon, authenticated, service_role;
