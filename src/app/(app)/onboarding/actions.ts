"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { withUser } from "@/lib/db/client";
import { PG_NO_DATA_FOUND, pgErrorCode } from "@/lib/db/errors";
import { createTeam, joinTeam } from "@/lib/db/queries/teams";
import { isValidInviteCode, normalizeInviteCode } from "@/lib/invite-code";
import { messages } from "@/lib/messages";
import { isCountryCode } from "@/lib/regions";
import { getUser } from "@/lib/supabase/server";
import { setActiveTeamCookie } from "@/lib/team";

const t = messages.onboarding;

export interface FormState {
  error: string | null;
  /** Submitted values, echoed back so the form keeps them after an error. */
  fields?: Record<string, string>;
}

function fieldsOf(formData: FormData, names: readonly string[]): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, String(formData.get(name) ?? "")]));
}

function validTimezone(zone: string): string {
  try {
    return Intl.supportedValuesOf("timeZone").includes(zone) ? zone : "UTC";
  } catch {
    return "UTC";
  }
}

export async function joinTeamAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const fields = fieldsOf(formData, ["code"]);
  const user = await getUser();
  if (!user) return { error: t.errors.notSignedIn, fields };

  const code = normalizeInviteCode(fields.code ?? "");
  if (!isValidInviteCode(code)) return { error: t.join.invalid, fields };

  let teamId: string;
  try {
    const team = await withUser(user.id, (tx) => joinTeam(tx, code));
    teamId = team.id;
  } catch (error) {
    return { error: pgErrorCode(error) === PG_NO_DATA_FOUND ? t.join.notFound : t.errors.generic, fields };
  }
  await setActiveTeamCookie(teamId);
  redirect("/app/today");
}

const createTeamSchema = z.object({
  name: z.string().trim().min(1).max(80),
  country: z.string().regex(/^[A-Z]{2}$/).refine(isCountryCode),
  class: z.enum(["entry", "development", "professional"]),
  seasonLabel: z.string().trim().min(1).max(20),
  timezone: z.string().trim().min(1).max(64),
});

export async function createTeamAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const fields = fieldsOf(formData, ["name", "country", "class", "seasonLabel", "timezone"]);
  const user = await getUser();
  if (!user) return { error: t.errors.notSignedIn, fields };

  const parsed = createTeamSchema.safeParse(fields);
  if (!parsed.success) return { error: t.create.invalid, fields };

  let teamId: string;
  try {
    const team = await withUser(user.id, (tx) =>
      createTeam(tx, { ...parsed.data, timezone: validTimezone(parsed.data.timezone) }),
    );
    teamId = team.id;
  } catch {
    return { error: t.errors.generic, fields };
  }
  await setActiveTeamCookie(teamId);
  // The team's first five minutes: the event, a teammate (the invite is its second step), the car
  // and the plan, then Today (docs/DECISIONS.md, 27 Sep 2026).
  redirect("/app/start");
}
