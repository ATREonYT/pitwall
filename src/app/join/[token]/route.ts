import { sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { withUser } from "@/lib/db/client";
import { pgErrorCode } from "@/lib/db/errors";
import { getUser } from "@/lib/supabase/server";
import { setActiveTeamCookie } from "@/lib/team";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A teacher's invite link. Signed out, it goes through sign-in and comes back here; signed in, it
 * joins the team in the role the invite names and opens Today. A link for another address, used,
 * or older than thirty days says so instead.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));
  if (!UUID.test(token)) return to("/join?invite=invalid");
  const user = await getUser();
  if (!user) return to(`/login?next=${encodeURIComponent(`/join/${token}`)}`);
  try {
    const [team] = [...((await withUser(user.id, (tx) => tx.execute(sql`select id from public.accept_invite(${token}::uuid)`))) as Iterable<{ id: string }>)];
    if (!team) return to("/join?invite=invalid");
    await setActiveTeamCookie(team.id);
    return to("/app/today");
  } catch (error) {
    return to(`/join?invite=${pgErrorCode(error) === "42501" ? "other" : "invalid"}`);
  }
}
