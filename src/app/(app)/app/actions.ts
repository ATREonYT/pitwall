"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import { canSwitchTo, setActiveTeamCookie } from "@/lib/team";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Top-bar team switcher (SPEC §2). Only teams the user belongs to can become active. */
export async function switchTeamAction(teamId: string): Promise<void> {
  if (!UUID.test(teamId)) return;
  const user = await getUser();
  if (!user) return;
  if (!(await canSwitchTo(user.id, teamId))) return;
  await setActiveTeamCookie(teamId);
  revalidatePath("/app", "layout");
}
