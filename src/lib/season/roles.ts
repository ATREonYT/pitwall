import type { Role } from "@/lib/season/types";

/**
 * An adult who follows the team rather than works in it: a teacher, or a mentor from outside the
 * school. They read the plan, the car, the money and the portfolio, and comment on the work; they
 * change nothing, never read the team's chat, and do none of the team's jobs.
 */
export function isObserver(role: Role | null | undefined): boolean {
  return role === "teacher" || role === "mentor";
}
