import { cookies } from "next/headers";
import { withUser } from "@/lib/db/client";
import { isMemberOf, listMemberships, type Membership } from "@/lib/db/queries/teams";

/** The active team is chosen in the top bar (SPEC §2) and remembered in a cookie. */
export const ACTIVE_TEAM_COOKIE = "pw_team";

export interface ActiveTeam extends Membership {
  memberships: Membership[];
}

/** Only callable from Server Actions and Route Handlers, where cookies can be written. */
export async function setActiveTeamCookie(teamId: string) {
  const store = await cookies();
  store.set(ACTIVE_TEAM_COOKIE, teamId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearActiveTeamCookie() {
  const store = await cookies();
  store.delete(ACTIVE_TEAM_COOKIE);
}

/** The cookie's team when the user still belongs to it, otherwise their first team, otherwise null. */
export async function getActiveTeam(userId: string): Promise<ActiveTeam | null> {
  const memberships = await withUser(userId, (tx) => listMemberships(tx, userId));
  const first = memberships[0];
  if (!first) return null;
  const wanted = (await cookies()).get(ACTIVE_TEAM_COOKIE)?.value;
  const active = memberships.find((membership) => membership.team.id === wanted) ?? first;
  return { ...active, memberships };
}

/** True when `userId` may act as a member of `teamId`, checked under RLS. */
export async function canSwitchTo(userId: string, teamId: string): Promise<boolean> {
  return withUser(userId, (tx) => isMemberOf(tx, teamId, userId));
}
