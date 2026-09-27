import { NextResponse } from "next/server";
import { z } from "zod";
import { withUser } from "@/lib/db/client";
import { PG_INSUFFICIENT_PRIVILEGE, pgErrorCode } from "@/lib/db/errors";
import { approveShareLink, createShareLink, listShareLinks, stopShareLink } from "@/lib/db/queries/shares";
import { loadMembers } from "@/lib/db/queries/workspace";
import { isObserver } from "@/lib/season/roles";
import { getUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Team = z.string().uuid();
const Create = z.object({ team: Team, kind: z.enum(["profile", "review"]) });
const Change = z.object({ team: Team, id: z.string().uuid(), action: z.enum(["approve", "stop"]) });
const noStore = { "cache-control": "no-store" };

/** Row-level security's refusal is a 403; anything else is the server's fault. */
const refusedOr = (error: unknown) =>
  pgErrorCode(error) === PG_INSUFFICIENT_PRIVILEGE ? NextResponse.json({ error: "not allowed" }, { status: 403, headers: noStore }) : NextResponse.json({ error: "failed" }, { status: 500, headers: noStore });

/** The team's links to pages outside the workspace, as the caller may see them. */
export async function GET(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "signed out" }, { status: 401, headers: noStore });
  const team = Team.safeParse(new URL(request.url).searchParams.get("team"));
  if (!team.success) return NextResponse.json({ error: "bad request" }, { status: 400, headers: noStore });
  const links = await withUser(user.id, (tx) => listShareLinks(tx, team.data));
  return NextResponse.json({ links }, { headers: noStore });
}

/**
 * Makes a link. A teacher's or a mentor's is approved as it is made; a manager's waits for one of
 * them. Row-level security refuses everyone else, and whatever the caller claims about themselves.
 */
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "signed out" }, { status: 401, headers: noStore });
  const body = Create.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "bad request" }, { status: 400, headers: noStore });
  try {
    const link = await withUser(user.id, async (tx) => {
      const role = (await loadMembers(tx, body.data.team)).find((member) => member.userId === user.id)?.role;
      return createShareLink(tx, { teamId: body.data.team, userId: user.id, kind: body.data.kind, adult: isObserver(role) });
    });
    return NextResponse.json({ link }, { headers: noStore });
  } catch (error) {
    return refusedOr(error);
  }
}

/** Approves a waiting link (an adult on the team) or stops one for good. */
export async function PATCH(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "signed out" }, { status: 401, headers: noStore });
  const body = Change.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "bad request" }, { status: 400, headers: noStore });
  try {
    const link = await withUser(user.id, (tx) => (body.data.action === "approve" ? approveShareLink(tx, body.data.id, user.id) : stopShareLink(tx, body.data.id)));
    if (!link) return NextResponse.json({ error: "not found" }, { status: 404, headers: noStore });
    return NextResponse.json({ link }, { headers: noStore });
  } catch (error) {
    return refusedOr(error);
  }
}
