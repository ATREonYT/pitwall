/**
 * The accent a team can pick for its workspace. It colours the marks only: the wordmark's flag,
 * the active item in the navigation, today on the calendar, the current week, progress. Buttons
 * stay ink whatever the team picks, and the categorical chart colours and the status colours
 * (pass, warning, penalty) never move, because a team's colour must never be mistaken for
 * "this is fine" or "this is late".
 *
 * `fill` is the solid colour under a mark or a bar; `ink` is what sits on top of it; `text` is the
 * same hue at a weight that reads on white; `signal` is the lighter companion at the end of a
 * gradient. Every `text` clears 4.5:1 on white and every `ink` clears 4.5:1 on its own `fill`.
 */
export interface Accent {
  key: AccentKey;
  fill: string;
  ink: string;
  text: string;
  signal: string;
}

export type AccentKey = "graphite" | "blue" | "cyan" | "green" | "lime" | "orange" | "pink" | "violet" | "steel";

export const ACCENTS: Accent[] = [
  { key: "graphite", fill: "#1F1F1F", ink: "#FFFFFF", text: "#1F1F1F", signal: "#7A7A75" },
  { key: "blue", fill: "#2F6FDB", ink: "#FFFFFF", text: "#2459B8", signal: "#7FA6EE" },
  { key: "cyan", fill: "#0E7C99", ink: "#FFFFFF", text: "#0B6B84", signal: "#5FB8CF" },
  { key: "green", fill: "#197A43", ink: "#FFFFFF", text: "#176E3D", signal: "#6DBE8E" },
  { key: "lime", fill: "#5E7A0E", ink: "#FFFFFF", text: "#55700C", signal: "#A3C63F" },
  { key: "orange", fill: "#C2471A", ink: "#FFFFFF", text: "#B0401A", signal: "#EE9A6C" },
  { key: "pink", fill: "#C42A7C", ink: "#FFFFFF", text: "#B0246E", signal: "#E88BBE" },
  { key: "violet", fill: "#6B58D9", ink: "#FFFFFF", text: "#5A48C8", signal: "#A79AF0" },
  { key: "steel", fill: "#5A6B85", ink: "#FFFFFF", text: "#4F5F78", signal: "#A3B2C8" },
];

export const DEFAULT_ACCENT: AccentKey = "graphite";

export function accentByKey(key: string | null | undefined): Accent {
  return ACCENTS.find((accent) => accent.key === key) ?? ACCENTS[0]!;
}
