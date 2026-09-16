import { and, asc, eq, sql } from "drizzle-orm";
import type { Tx } from "@/lib/db/client";
import { members, teams, type MemberRole, type Team, type TeamClass } from "@/lib/db/schema";

export interface CreateTeamInput {
  name: string;
  country: string;
  class: TeamClass;
  seasonLabel: string;
  timezone: string;
}

export interface Membership {
  team: Team;
  role: MemberRole;
}

/** Creates the team and makes the caller its manager, in one transaction (SPEC §4.1). */
export async function createTeam(tx: Tx, input: CreateTeamInput): Promise<Team> {
  const rows = await tx.execute(
    sql`select id from public.create_team(${input.name}, ${input.country}, ${input.class}::public.team_class, ${input.seasonLabel}, ${input.timezone})`,
  );
  return requireTeam(tx, idFrom(rows, "create_team"));
}

/** Adds the caller to the team behind `code` as a member (SPEC §4.1). Throws P0002 for an unknown code. */
export async function joinTeam(tx: Tx, code: string): Promise<Team> {
  const rows = await tx.execute(sql`select id from public.join_team(${code})`);
  return requireTeam(tx, idFrom(rows, "join_team"));
}

/** Teams the user belongs to, with their role, alphabetical. */
export async function listMemberships(tx: Tx, userId: string): Promise<Membership[]> {
  return tx
    .select({ team: teams, role: members.role })
    .from(members)
    .innerJoin(teams, eq(teams.id, members.teamId))
    .where(eq(members.userId, userId))
    .orderBy(asc(teams.name));
}

export async function isMemberOf(tx: Tx, teamId: string, userId: string): Promise<boolean> {
  const rows = await tx
    .select({ teamId: members.teamId })
    .from(members)
    .where(and(eq(members.teamId, teamId), eq(members.userId, userId)))
    .limit(1);
  return rows.length > 0;
}

function idFrom(rows: Iterable<Record<string, unknown>>, fn: string): string {
  const first = [...rows][0];
  const id = first?.id;
  if (typeof id !== "string") throw new Error(`${fn} returned no row`);
  return id;
}

async function requireTeam(tx: Tx, id: string): Promise<Team> {
  const [team] = await tx.select().from(teams).where(eq(teams.id, id));
  if (!team) throw new Error(`team ${id} is not visible to the caller`);
  return team;
}
