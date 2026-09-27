"use server";

import { createClient } from "@supabase/supabase-js";
import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getAdminDb, withUser } from "@/lib/db/client";
import { PG_INSUFFICIENT_PRIVILEGE, pgErrorCode } from "@/lib/db/errors";
import { emailConfigured, sendEmail, siteUrl } from "@/lib/email";
import { fill, messages } from "@/lib/messages";
import { createSupabaseServerClient, getUser } from "@/lib/supabase/server";
import { clearActiveTeamCookie } from "@/lib/team";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLES = new Set(["manager", "member", "teacher", "mentor"]);

export type ActionError = "signed-out" | "not-allowed" | "last-manager" | "invalid" | "not-configured" | "failed";
export type ActionResult<T = null> = { ok: true; value: T } | { ok: false; error: ActionError; detail?: string };

function failure(error: unknown): ActionResult<never> {
  const code = pgErrorCode(error);
  if (code === PG_INSUFFICIENT_PRIVILEGE) return { ok: false, error: "not-allowed" };
  if (code === "P0001") return { ok: false, error: "last-manager" };
  if (code === "22023" || code === "22P02") return { ok: false, error: "invalid" };
  console.error("team action failed", code);
  return { ok: false, error: "failed" };
}

function rows(result: unknown): Record<string, unknown>[] {
  return [...(result as Iterable<Record<string, unknown>>)];
}

/** A new invite code for the team; the old one stops working at once. Managers only. */
export async function rotateCodeAction(teamId: string): Promise<ActionResult<string>> {
  if (!UUID.test(teamId)) return { ok: false, error: "invalid" };
  const user = await getUser();
  if (!user) return { ok: false, error: "signed-out" };
  try {
    const [row] = rows(await withUser(user.id, (tx) => tx.execute(sql`select public.rotate_invite_code(${teamId}::uuid) as code`)));
    return { ok: true, value: String(row?.code ?? "") };
  } catch (error) {
    return failure(error);
  }
}

/**
 * Invites a teacher by email. The link is emailed when email is set up for the workspace, and
 * always returned, so a manager can pass it on by hand either way.
 */
export async function inviteTeacherAction(teamId: string, email: string): Promise<ActionResult<{ link: string; emailed: boolean }>> {
  if (!UUID.test(teamId)) return { ok: false, error: "invalid" };
  const user = await getUser();
  if (!user) return { ok: false, error: "signed-out" };
  const address = email.trim().toLowerCase();
  try {
    const [row] = rows(await withUser(user.id, (tx) => tx.execute(sql`select public.invite_teacher(${teamId}::uuid, ${address}) as token, (select name from public.teams where id = ${teamId}::uuid) as team`)));
    const link = `${siteUrl(await headers())}/join/${String(row?.token)}`;
    const e = messages.email.teacherInvite;
    const manager = (user.user_metadata?.full_name as string | undefined) ?? user.email ?? "";
    const emailed = emailConfigured() ? await sendEmail({ to: address, subject: fill(e.subject, { team: String(row?.team ?? "") }), text: fill(e.body, { manager, team: String(row?.team ?? ""), link }) }) : false;
    return { ok: true, value: { link, emailed } };
  } catch (error) {
    return failure(error);
  }
}

export async function setRoleAction(teamId: string, userId: string, role: string): Promise<ActionResult> {
  if (!UUID.test(teamId) || !UUID.test(userId) || !ROLES.has(role)) return { ok: false, error: "invalid" };
  const user = await getUser();
  if (!user) return { ok: false, error: "signed-out" };
  try {
    await withUser(user.id, (tx) => tx.execute(sql`select public.set_member_role(${teamId}::uuid, ${userId}::uuid, ${role}::public.member_role)`));
    return { ok: true, value: null };
  } catch (error) {
    return failure(error);
  }
}

export async function removeMemberAction(teamId: string, userId: string): Promise<ActionResult> {
  if (!UUID.test(teamId) || !UUID.test(userId)) return { ok: false, error: "invalid" };
  const user = await getUser();
  if (!user) return { ok: false, error: "signed-out" };
  if (userId === user.id) return { ok: false, error: "invalid" };
  try {
    await withUser(user.id, (tx) => tx.execute(sql`select public.remove_member(${teamId}::uuid, ${userId}::uuid)`));
    return { ok: true, value: null };
  } catch (error) {
    return failure(error);
  }
}

/** Leaves the team. The last manager hands the team on first. */
export async function leaveTeamAction(teamId: string): Promise<ActionResult> {
  if (!UUID.test(teamId)) return { ok: false, error: "invalid" };
  const user = await getUser();
  if (!user) return { ok: false, error: "signed-out" };
  try {
    await withUser(user.id, (tx) => tx.execute(sql`select public.leave_team(${teamId}::uuid)`));
    await clearActiveTeamCookie();
    revalidatePath("/app", "layout");
    return { ok: true, value: null };
  } catch (error) {
    return failure(error);
  }
}

/**
 * Deletes the signed-in person's account (UK GDPR, the right to erasure). Teams they are the only
 * member of go with them. A team where they are the last manager and others remain is handed on
 * first, so nobody is left in a team no one can run.
 */
export async function deleteAccountAction(): Promise<ActionResult<null>> {
  const user = await getUser();
  if (!user) return { ok: false, error: "signed-out" };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return { ok: false, error: "not-configured" };

  const admin = getAdminDb();
  const teams = rows(
    await admin.execute(sql`
      select t.id, t.name,
        (select count(*) from public.members m where m.team_id = t.id) as people,
        (select count(*) from public.members m where m.team_id = t.id and m.role = 'manager' and m.user_id <> ${user.id}::uuid) as other_managers,
        me.role
      from public.members me
      join public.teams t on t.id = me.team_id
      where me.user_id = ${user.id}::uuid`),
  );
  const stranded = teams.filter((team) => team.role === "manager" && Number(team.people) > 1 && Number(team.other_managers) === 0);
  if (stranded.length > 0) return { ok: false, error: "last-manager", detail: stranded.map((team) => String(team.name)).join(", ") };

  const alone = teams.filter((team) => Number(team.people) === 1).map((team) => String(team.id));
  for (const id of alone) await admin.execute(sql`delete from public.teams where id = ${id}::uuid`);
  const { error } = await createClient(url, serviceKey, { auth: { persistSession: false } }).auth.admin.deleteUser(user.id);
  if (error) {
    console.error("account deletion failed", error.status);
    return { ok: false, error: "failed" };
  }
  await (await createSupabaseServerClient()).auth.signOut();
  await clearActiveTeamCookie();
  return { ok: true, value: null };
}
