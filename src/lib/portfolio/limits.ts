import type { Portfolio } from "@/lib/season/types";
import type { Ruleset } from "@/lib/spec/types";

export interface PageLimit {
  pages: number;
  /** Where the figure comes from: the team's own rules, or the rule set it races under. */
  source: "team" | "rules";
}

/**
 * A portfolio's page limit: the team's own figure when it typed one in, else the rule set's, else
 * whatever the team had before. Null when nobody knows yet, which the screen says rather than
 * inventing a number, because judges stop reading at the limit.
 */
export function pageLimit(portfolio: Pick<Portfolio, "section" | "pages" | "pagesByTeam">, ruleset: Pick<Ruleset, "portfolioPages">): PageLimit | null {
  if (portfolio.pagesByTeam && portfolio.pages > 0) return { pages: portfolio.pages, source: "team" };
  const rules = ruleset.portfolioPages[portfolio.section];
  if (typeof rules === "number" && rules > 0) return { pages: rules, source: "rules" };
  return portfolio.pages > 0 ? { pages: portfolio.pages, source: "team" } : null;
}
