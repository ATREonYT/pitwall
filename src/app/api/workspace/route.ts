import { NextResponse } from "next/server";
import { z } from "zod";
import { withUser } from "@/lib/db/client";
import { PG_INSUFFICIENT_PRIVILEGE, pgErrorCode } from "@/lib/db/errors";
import { loadMembers, loadPresence, loadRows, loadTeam, MAX_CHANGES, PLACE, saveChanges, touchPresence } from "@/lib/db/queries/workspace";
import { KINDS } from "@/lib/season/persist";
import { getUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A request body larger than this is refused unread: a season's first save is well under it. */
const MAX_BYTES = 4_000_000;
const Team = z.string().uuid();
const Change = z.object({
  kind: z.enum(KINDS as [string, ...string[]]),
  id: z.string().min(1).max(96),
  data: z.record(z.string(), z.unknown()).nullable(),
});
const Body = z.object({ team: Team, changes: z.array(Change).max(MAX_CHANGES) });

const noStore = { "cache-control": "no-store" };

/**
 * The team's workspace: everything on first load, then only what changed since the number the
 * caller last saw. Every read runs as the signed-in person under row-level security, so a
 * teacher's copy never holds chat and nobody reads a team they are not on. A poll that says where
 * the caller is (`place`) marks them as here, and comes back with who else is, and where.
 */
export async function GET(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "signed out" }, { status: 401, headers: noStore });
  const url = new URL(request.url);
  const team = Team.safeParse(url.searchParams.get("team"));
  const since = Math.max(0, Math.floor(Number(url.searchParams.get("since") ?? 0)) || 0);
  const place = url.searchParams.get("place");
  if (!team.success || (place !== null && !PLACE.test(place))) return NextResponse.json({ error: "bad request" }, { status: 400, headers: noStore });

  const result = await withUser(user.id, async (tx) => {
    const row = await loadTeam(tx, team.data);
    if (!row) return null;
    if (place !== null) await touchPresence(tx, team.data, user.id, place);
    const [members, records, presence] = await Promise.all([loadMembers(tx, team.data), loadRows(tx, team.data, since), loadPresence(tx, team.data, user.id)]);
    return { team: row, members, ...records, presence };
  });
  if (!result) return NextResponse.json({ error: "not found" }, { status: 404, headers: noStore });
  const role = result.members.find((member) => member.userId === user.id)?.role ?? "member";
  return NextResponse.json({ ...result, me: user.id, role }, { headers: noStore });
}

/** Saves what the caller changed. Row-level security refuses a teacher or anyone off the team. */
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "signed out" }, { status: 401, headers: noStore });
  const text = await request.text();
  if (text.length > MAX_BYTES) return NextResponse.json({ error: "too large" }, { status: 413, headers: noStore });
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Falls through to the schema check below, which refuses it.
  }
  const body = Body.safeParse(json);
  if (!body.success) return NextResponse.json({ error: "bad request" }, { status: 400, headers: noStore });

  try {
    const seq = await withUser(user.id, (tx) => saveChanges(tx, body.data.team, user.id, body.data.changes));
    return NextResponse.json({ seq }, { headers: noStore });
  } catch (error) {
    if (pgErrorCode(error) === PG_INSUFFICIENT_PRIVILEGE) return NextResponse.json({ error: "read only" }, { status: 403, headers: noStore });
    console.error("workspace save failed", pgErrorCode(error));
    return NextResponse.json({ error: "save failed" }, { status: 500, headers: noStore });
  }
}
