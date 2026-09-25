/**
 * Product navigation (SPEC §3). Pure data so the shell and its tests share one source.
 */
export type NavKey = "today" | "plan" | "car" | "race" | "money" | "marketing" | "pitch" | "portfolio" | "chat" | "team" | "settings";

export interface NavItem {
  key: NavKey;
  href: `/app/${NavKey}`;
  /** The letter after "g" that jumps here. Unique per section. */
  shortcut: string;
}

/** Every section in IA order. The desktop rail shows all of them. */
export const RAIL_ITEMS: readonly NavItem[] = [
  { key: "today", href: "/app/today", shortcut: "t" },
  { key: "plan", href: "/app/plan", shortcut: "p" },
  { key: "car", href: "/app/car", shortcut: "c" },
  { key: "race", href: "/app/race", shortcut: "r" },
  { key: "money", href: "/app/money", shortcut: "m" },
  { key: "marketing", href: "/app/marketing", shortcut: "k" },
  { key: "pitch", href: "/app/pitch", shortcut: "i" },
  { key: "portfolio", href: "/app/portfolio", shortcut: "f" },
  { key: "chat", href: "/app/chat", shortcut: "h" },
  { key: "team", href: "/app/team", shortcut: "e" },
  { key: "settings", href: "/app/settings", shortcut: "s" },
];

export type NavGroupKey = "build" | "enterprise" | "people";

/** The rail in three groups: the car and its season, the enterprise side, the people. */
export const RAIL_GROUPS: readonly { key: NavGroupKey; keys: readonly NavKey[]; items: readonly NavItem[] }[] = (
  [
    { key: "build", keys: ["today", "plan", "car", "race"] },
    { key: "enterprise", keys: ["money", "marketing", "pitch", "portfolio"] },
    { key: "people", keys: ["chat", "team", "settings"] },
  ] as const
).map((group) => ({ ...group, items: group.keys.map((key) => RAIL_ITEMS.find((item) => item.key === key)!) }));

/** Phone bottom bar: four direct slots; the fifth is "More" (SPEC §3). */
export const BAR_KEYS = ["today", "plan", "car", "chat"] as const satisfies readonly NavKey[];

/** Sections behind "More" on phones. */
export const MORE_KEYS = ["race", "money", "marketing", "pitch", "portfolio", "team", "settings"] as const satisfies readonly NavKey[];

const BY_KEY = Object.fromEntries(RAIL_ITEMS.map((item) => [item.key, item])) as Record<NavKey, NavItem>;

export const BAR_ITEMS: readonly NavItem[] = BAR_KEYS.map((key) => BY_KEY[key]);
export const MORE_ITEMS: readonly NavItem[] = MORE_KEYS.map((key) => BY_KEY[key]);

/** True when `pathname` is the section itself or anything under it. */
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The section that owns `pathname`, or null outside the product. */
export function activeKey(pathname: string): NavKey | null {
  return RAIL_ITEMS.find((item) => isActive(pathname, item.href))?.key ?? null;
}
