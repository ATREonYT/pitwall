import { sql } from "drizzle-orm";
import type { Tx } from "@/lib/db/client";
import type { Change, StoredRow } from "@/lib/season/persist";

/** Records a client may write in one go: a season's first save fits, a runaway loop does not. */
export const MAX_CHANGES = 2000;
/**
 * How far back a poll looks past its last number. Numbers are handed out when a write starts, so
 * a slow write can land behind a faster one already seen; looking back this far catches it.
 */
const LOOKBACK = sql`interval '30 seconds'`;

export interface TeamRow {
  id: string;
  name: string;
  className: string;
  inviteCode: string;
  fundraisingTarget: number | null;
}

export interface MemberRow {
  userId: string;
  role: "manager" | "member" | "teacher" | "mentor";
  name: string;
  email: string;
  joinedAt: string;
}

function list(result: unknown): Record<string, unknown>[] {
  return [...(result as Iterable<Record<string, unknown>>)];
}

/** The team as its members see it, or null when the caller is not on it. */
export async function loadTeam(tx: Tx, teamId: string): Promise<TeamRow | null> {
  const [row] = list(await tx.execute(sql`select id, name, class, invite_code, fundraising_target from public.teams where id = ${teamId}`));
  if (!row) return null;
  return { id: String(row.id), name: String(row.name), className: String(row.class), inviteCode: String(row.invite_code), fundraisingTarget: row.fundraising_target === null ? null : Number(row.fundraising_target) };
}

/** Everyone on the team, in the order they joined. */
export async function loadMembers(tx: Tx, teamId: string): Promise<MemberRow[]> {
  const rows = list(
    await tx.execute(sql`
      select m.user_id, m.role, m.joined_at, u.display_name, u.email
      from public.members m
      join public.users u on u.id = m.user_id
      where m.team_id = ${teamId}
      order by m.joined_at, u.display_name`),
  );
  return rows.map((row) => ({ userId: String(row.user_id), role: row.role as MemberRow["role"], name: String(row.display_name), email: String(row.email), joinedAt: new Date(String(row.joined_at)).toISOString() }));
}

/** One record the team keeps as a single value, like its rules, or null when it has never saved one. */
export async function loadSingle(tx: Tx, teamId: string, kind: string): Promise<Record<string, unknown> | null> {
  const [row] = list(await tx.execute(sql`select data from public.workspace_entities where team_id = ${teamId} and kind = ${kind} and id = '_' and not deleted`));
  return row && row.data && typeof row.data === "object" ? (row.data as Record<string, unknown>) : null;
}

/** The records written after `since`, and a little before it, in the order they were written. */
export async function loadRows(tx: Tx, teamId: string, since = 0): Promise<{ rows: StoredRow[]; seq: number }> {
  const rows = list(
    await tx.execute(sql`
      select kind, id, data, deleted, seq, created_seq
      from public.workspace_entities
      where team_id = ${teamId}
        and (${since} = 0 or seq > ${since} or updated_at > now() - ${LOOKBACK})
      order by seq`),
  ).map((row) => ({ kind: String(row.kind), id: String(row.id), data: (row.data ?? null) as StoredRow["data"], deleted: Boolean(row.deleted), seq: Number(row.seq), createdSeq: Number(row.created_seq) }));
  return { rows, seq: rows.reduce((max, row) => Math.max(max, row.seq ?? 0), since) };
}

/** Writes records as the caller; row-level security decides whether they may. Returns the last number written. */
export async function saveChanges(tx: Tx, teamId: string, userId: string, changes: readonly Change[]): Promise<number> {
  if (changes.length === 0) return 0;
  const payload = JSON.stringify(changes.map((change) => ({ kind: change.kind, id: change.id, data: change.data })));
  const rows = list(
    await tx.execute(sql`
      insert into public.workspace_entities (team_id, kind, id, data, deleted, updated_by)
      select ${teamId}::uuid, x.kind, x.id, x.data, x.data is null, ${userId}::uuid
      from rows from (jsonb_to_recordset(${payload}::jsonb) as (kind text, id text, data jsonb)) with ordinality as x(kind, id, data, n)
      order by x.n
      on conflict (team_id, kind, id) do update
        set data = excluded.data,
            deleted = excluded.deleted,
            seq = nextval('public.workspace_seq'),
            updated_at = now(),
            updated_by = excluded.updated_by
      returning seq`),
  );
  return rows.reduce((max, row) => Math.max(max, Number(row.seq)), 0);
}

export interface PresenceRow {
  userId: string;
  place: string;
  seenAt: string;
}

/** How long someone counts as here after their page last said so: a little over two polls. */
const HERE_FOR = sql`interval '45 seconds'`;
/** A place in the workspace, the way the client names it: "car:v4", "part:bp-halo", "race". */
export const PLACE = /^[a-z0-9:_-]{0,64}$/;

/** Marks the caller as here now, looking at `place`. */
export async function touchPresence(tx: Tx, teamId: string, userId: string, place: string): Promise<void> {
  await tx.execute(sql`
    insert into public.presence (team_id, user_id, place, seen_at)
    values (${teamId}::uuid, ${userId}::uuid, ${place}, now())
    on conflict (team_id, user_id) do update set place = excluded.place, seen_at = now()`);
}

/** Everyone else on the team whose page said it was open in the last minute or so, and where. */
export async function loadPresence(tx: Tx, teamId: string, userId: string): Promise<PresenceRow[]> {
  const rows = list(
    await tx.execute(sql`
      select user_id, place, seen_at
      from public.presence
      where team_id = ${teamId}::uuid and user_id <> ${userId}::uuid and seen_at > now() - ${HERE_FOR}
      order by seen_at desc`),
  );
  return rows.map((row) => ({ userId: String(row.user_id), place: String(row.place), seenAt: new Date(String(row.seen_at)).toISOString() }));
}
