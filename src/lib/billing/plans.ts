/**
 * What a team gets for nothing, and what Pro adds (docs/LAUNCH.md, "How SubOne makes money").
 *
 * Free runs a whole season: the plan, the board, Today, sessions, chat, the build, sponsors, the
 * portfolio, and the car being built now in 3D. Nothing a team makes is ever locked away from it.
 * Pro is for the part of a season where a team already depends on SubOne and the stakes rise: the
 * history of the car, the full race-time engineering, judge-ready packs and more of the race
 * engineer. Each limit below is where a free team first meets Pro, which is always at the moment
 * the thing is needed, never at sign-up.
 *
 * Pro belongs to the team, not to a person: one plan covers every member. Only an adult on the
 * team (the teacher role) can buy it; students are told what Pro is, plainly, and never asked to
 * persuade anyone.
 */

export type PlanKey = "free" | "pro";

/** Where a subscription stands, as the payment provider reports it. */
export type PlanStatus = "active" | "past_due" | "canceled" | "none";

export interface TeamPlan {
  key: PlanKey;
  status: PlanStatus;
  /** When the paid period ends (ISO date), for the plan page; null on Free. */
  renews: string | null;
  /** How it is paid, for the plan page: a card subscription, a school invoice, or granted by us. */
  via: "card" | "invoice" | "grant" | null;
}

export const FREE_PLAN: TeamPlan = { key: "free", status: "none", renews: null, via: null };

/**
 * The limits of the free plan. Every one of them leaves the thing itself usable: the newest car
 * versions still open in 3D, the top lever is still shown, the first pack is free, and everything
 * a team made can always be exported as plain text.
 */
export const FREE_LIMITS = {
  /** Car versions whose 3D model opens, counting back from the newest. Older ones keep their data. */
  versions3d: 3,
  /** Levers in Race ranked with their worth. The rest are named but not measured. */
  levers: 1,
  /** Judge-ready PDF packs over the whole season. */
  packs: 1,
  /** Race engineer questions a calendar month, for the whole team. */
  questions: 10,
} as const;

/** Pro's own ceilings, which are there to keep the race engineer's cost bounded, not to sell more. */
export const PRO_LIMITS = {
  questions: 200,
} as const;

/** The things Pro changes. Each maps to one place in the product. */
export type Feature =
  /** Opening an older car version in 3D (Car → 3D viewer, Versions). */
  | "carHistory"
  /** Comparing any two car versions, not only the newest with the one before it (Car → Compare). */
  | "compareVersions"
  /** Every lever ranked with what it is worth, and the starter swap (Race → Where the time is). */
  | "raceLevers"
  /** Trying changes to mass, drag and friction before making them (Race → What if). */
  | "whatIf"
  /** Judge-ready PDF packs after the first (Portfolio → Exports). */
  | "exportPacks"
  /** Race engineer questions past the free month's allowance. */
  | "engineer";

/**
 * Prices shown on the site and the plan page. Placeholders until Alex sets them: the checkout
 * charges whatever the payment provider's price says, so changing these changes only the words.
 */
export const PRICES = {
  currency: "GBP",
  /** Pence a month, billed monthly. */
  monthly: 900,
  /** Pence for twelve months, billed once: a school year. */
  yearly: 6900,
} as const;

export type Billing = "monthly" | "yearly";

export function formatPrice(pence: number, currency: string = PRICES.currency): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: pence % 100 === 0 ? 0 : 2 }).format(pence / 100);
}

/** Who may buy Pro for a team: only the supervising adult. Students can read about it, not buy it. */
export function canBuy(role: string | null | undefined): boolean {
  return role === "teacher";
}

/** True when the plan gives Pro features right now. A lapsed card keeps Pro until the provider gives up. */
export function isPro(plan: TeamPlan): boolean {
  return plan.key === "pro" && plan.status !== "canceled" && plan.status !== "none";
}
