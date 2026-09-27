/**
 * Product navigation (SPEC §3). Pure data so the shell and its tests share one source.
 *
 * Five places at the top: Today, Plan, Engineering, Team and More. Engineering is the car and the
 * track, from the build to the race; Team is everything the judges see besides the car, from the
 * money to the portfolio, and what the team shares outside itself; More keeps the chat, the people
 * and the settings. Every page keeps the
 * address it always had, so a link made before still lands where it did.
 */
export type NavKey = "today" | "plan" | "car" | "race" | "money" | "marketing" | "pitch" | "portfolio" | "share" | "chat" | "team" | "settings";

export interface NavItem {
  key: NavKey;
  href: `/app/${NavKey}`;
  /** The letter after "g" that jumps here. Unique per page. */
  shortcut: string;
}

/** Every page, in the order the navigation reads. Search, the shortcuts and the breadcrumb use it. */
export const RAIL_ITEMS: readonly NavItem[] = [
  { key: "today", href: "/app/today", shortcut: "t" },
  { key: "plan", href: "/app/plan", shortcut: "p" },
  { key: "car", href: "/app/car", shortcut: "c" },
  { key: "race", href: "/app/race", shortcut: "r" },
  { key: "money", href: "/app/money", shortcut: "m" },
  { key: "marketing", href: "/app/marketing", shortcut: "k" },
  { key: "pitch", href: "/app/pitch", shortcut: "i" },
  { key: "portfolio", href: "/app/portfolio", shortcut: "f" },
  { key: "share", href: "/app/share", shortcut: "o" },
  { key: "chat", href: "/app/chat", shortcut: "h" },
  { key: "team", href: "/app/team", shortcut: "e" },
  { key: "settings", href: "/app/settings", shortcut: "s" },
];

export type AreaKey = "today" | "plan" | "engineering" | "enterprise" | "more";
/** The areas made of several places, each with a row that moves between them. */
export type SectionArea = "engineering" | "enterprise";

export interface Area {
  key: AreaKey;
  pages: readonly NavKey[];
  /** Where the area opens. More has no page of its own: it only holds the others. */
  href: string | null;
}

/** The five places at the top of the navigation, in order. */
export const AREAS: readonly Area[] = [
  { key: "today", pages: ["today"], href: "/app/today" },
  { key: "plan", pages: ["plan"], href: "/app/plan" },
  { key: "engineering", pages: ["car", "race"], href: "/app/car" },
  { key: "enterprise", pages: ["money", "marketing", "pitch", "portfolio", "share"], href: "/app/money" },
  { key: "more", pages: ["chat", "team", "settings"], href: null },
];

export type SectionKey = "build" | "versions" | "aero" | "viewer" | "spec" | "workshop" | "race" | "money" | "marketing" | "pitch" | "portfolio" | "share";

/** One place inside an area: a page, or one view of a page that holds several. */
export interface Section {
  key: SectionKey;
  page: NavKey;
  /** The page's `?tab=` for this place; null for the view the page opens on. */
  tab: string | null;
  href: string;
}

export const AREA_SECTIONS: Record<SectionArea, readonly Section[]> = {
  engineering: [
    { key: "build", page: "car", tab: null, href: "/app/car" },
    { key: "versions", page: "car", tab: "versions", href: "/app/car?tab=versions" },
    { key: "aero", page: "car", tab: "aero", href: "/app/car?tab=aero" },
    { key: "viewer", page: "car", tab: "viewer", href: "/app/car?tab=viewer" },
    { key: "spec", page: "car", tab: "spec", href: "/app/car?tab=spec" },
    { key: "workshop", page: "car", tab: "workshop", href: "/app/car?tab=workshop" },
    { key: "race", page: "race", tab: null, href: "/app/race" },
  ],
  enterprise: [
    { key: "money", page: "money", tab: null, href: "/app/money" },
    { key: "marketing", page: "marketing", tab: null, href: "/app/marketing" },
    { key: "pitch", page: "pitch", tab: null, href: "/app/pitch" },
    { key: "portfolio", page: "portfolio", tab: null, href: "/app/portfolio" },
    { key: "share", page: "share", tab: null, href: "/app/share" },
  ],
};

/** Phone bottom bar: the four places with pages of their own, then More (SPEC §3). */
export const BAR_AREAS = ["today", "plan", "engineering", "enterprise"] as const satisfies readonly AreaKey[];

/** What More holds, on every screen size. */
export const MORE_KEYS = ["chat", "team", "settings"] as const satisfies readonly NavKey[];

const BY_KEY = Object.fromEntries(RAIL_ITEMS.map((item) => [item.key, item])) as Record<NavKey, NavItem>;

export const MORE_ITEMS: readonly NavItem[] = MORE_KEYS.map((key) => BY_KEY[key]);

/** True when `pathname` is the page itself or anything under it. */
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The page that owns `pathname`, or null outside the product. */
export function activeKey(pathname: string): NavKey | null {
  return RAIL_ITEMS.find((item) => isActive(pathname, item.href))?.key ?? null;
}

/** The area a page belongs to. */
export function areaOf(key: NavKey): AreaKey {
  return AREAS.find((area) => area.pages.includes(key))!.key;
}

/** The area that owns `pathname`, or null outside the product. */
export function activeArea(pathname: string): AreaKey | null {
  const key = activeKey(pathname);
  return key ? areaOf(key) : null;
}

/**
 * The place in an area that `pathname` and its `?tab=` point at. A page's own sub-pages belong to
 * the view they open from: a car version's page is part of Versions.
 */
export function activeSection(area: SectionArea, pathname: string, tab: string | null): Section | null {
  const page = activeKey(pathname);
  const sections = AREA_SECTIONS[area].filter((section) => section.page === page);
  if (sections.length === 0) return null;
  if (sections.length === 1) return sections[0]!;
  if (page === "car" && pathname !== "/app/car") return sections.find((section) => section.tab === "versions") ?? sections[0]!;
  return sections.find((section) => section.tab === tab) ?? sections.find((section) => section.tab === null) ?? sections[0]!;
}
