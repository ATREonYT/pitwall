import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import type { Tx } from "@/lib/db/client";
import type { StoredRow } from "@/lib/season/persist";
import { REVIEW_DAYS, TOKEN, type ShareKind, type ShareLink } from "@/lib/share/links";

export type { ShareKind, ShareLink } from "@/lib/share/links";

/** What a shared page is built from: the team's name and class, and its records cut to the work. */
export interface SharedPage {
  kind: ShareKind;
  expiresAt: string | null;
  team: { name: string; country: string; className: string };
  rows: StoredRow[];
}


const list = (result: unknown) => (Array.isArray(result) ? result : ((result as { rows?: unknown[] }).rows ?? [])) as Record<string, unknown>[];
const iso = (value: unknown) => (value ? new Date(value as string).toISOString() : null);

function toLink(row: Record<string, unknown>): ShareLink {
  return {
    id: String(row.id),
    kind: row.kind as ShareKind,
    token: String(row.token),
    createdBy: String(row.created_by),
    createdAt: iso(row.created_at)!,
    approvedBy: row.approved_by ? String(row.approved_by) : null,
    approvedAt: iso(row.approved_at),
    expiresAt: iso(row.expires_at),
    revokedAt: iso(row.revoked_at),
  };
}

/** The team's links, newest first, as the caller may see them. */
export async function listShareLinks(tx: Tx, teamId: string): Promise<ShareLink[]> {
  return list(await tx.execute(sql`select * from public.share_links where team_id = ${teamId}::uuid order by created_at desc`)).map(toLink);
}

/**
 * Makes a link as the caller. An adult's is approved as it is made; a manager's waits for one. A
 * review link ends after a fortnight. Row-level security decides whether the caller may.
 */
export async function createShareLink(tx: Tx, input: { teamId: string; userId: string; kind: ShareKind; adult: boolean }): Promise<ShareLink> {
  const token = randomBytes(24).toString("base64url");
  const expires = input.kind === "review" ? sql`now() + make_interval(days => ${REVIEW_DAYS})` : sql`null`;
  const approvedBy = input.adult ? sql`${input.userId}::uuid` : sql`null`;
  const approvedAt = input.adult ? sql`now()` : sql`null`;
  const [row] = list(
    await tx.execute(sql`
      insert into public.share_links (team_id, kind, token, created_by, approved_by, approved_at, expires_at)
      values (${input.teamId}::uuid, ${input.kind}, ${token}, ${input.userId}::uuid, ${approvedBy}, ${approvedAt}, ${expires})
      returning *`),
  );
  return toLink(row!);
}

/** An adult on the team approves a waiting link; the trigger refuses anyone else. */
export async function approveShareLink(tx: Tx, id: string, userId: string): Promise<ShareLink | null> {
  const [row] = list(await tx.execute(sql`update public.share_links set approved_by = ${userId}::uuid, approved_at = now() where id = ${id}::uuid and approved_at is null and revoked_at is null returning *`));
  return row ? toLink(row) : null;
}

/** Stops a link for good. */
export async function stopShareLink(tx: Tx, id: string): Promise<ShareLink | null> {
  const [row] = list(await tx.execute(sql`update public.share_links set revoked_at = now() where id = ${id}::uuid and revoked_at is null returning *`));
  return row ? toLink(row) : null;
}

/** The page behind a token, read as nobody in particular: only what the token allows comes back. */
export async function readSharedPage(tx: Tx, token: string): Promise<SharedPage | null> {
  if (!TOKEN.test(token)) return null;
  const [row] = list(await tx.execute(sql`select public.shared_page(${token}) as page`));
  const page = row?.page as (Omit<SharedPage, "rows"> & { rows: { kind: string; id: string; data: Record<string, unknown>; seq: number }[] }) | null | undefined;
  if (!page) return null;
  return { ...page, rows: page.rows.map((entry) => ({ kind: entry.kind, id: entry.id, data: entry.data, deleted: false, seq: entry.seq, createdSeq: entry.seq })) };
}
