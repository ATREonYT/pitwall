/**
 * The accent a team can pick for its workspace. Each one replaces the brand tokens only: the
 * categorical chart colours and the status colours (pass, warning, penalty) never move, because a
 * team's colour must never be mistaken for "this is fine" or "this is late".
 *
 * `fill` is the colour behind a primary button and under a solid bar; `ink` is what sits on top of
 * it; `text` is the same hue lifted until it reads as a link on the dark ground; `signal` ends the
 * brand gradient. Every `text` value clears 4.5:1 on `--background` (#0B0F17) and every `ink`
 * clears 4.5:1 on its own `fill`.
 */
export interface Accent {
  key: AccentKey;
  fill: string;
  ink: string;
  text: string;
  signal: string;
}

export type AccentKey = "blue" | "cyan" | "green" | "lime" | "orange" | "pink" | "violet" | "steel";

export const ACCENTS: Accent[] = [
  { key: "blue", fill: "#5B8DEF", ink: "#07101F", text: "#8FB3FF", signal: "#4FD1F9" },
  { key: "cyan", fill: "#2BB6D8", ink: "#03161C", text: "#6FD8F0", signal: "#57E0D2" },
  { key: "green", fill: "#35BE88", ink: "#04140D", text: "#6FDFB2", signal: "#8AE0A8" },
  { key: "lime", fill: "#A3C63F", ink: "#111804", text: "#C8E077", signal: "#D8E88A" },
  { key: "orange", fill: "#EE7F43", ink: "#1B0B03", text: "#FFA878", signal: "#F7B267" },
  { key: "pink", fill: "#E05B9F", ink: "#1C0712", text: "#F692C4", signal: "#F09BD8" },
  { key: "violet", fill: "#8E7CF3", ink: "#0D0822", text: "#B4A7FF", signal: "#A78BFA" },
  { key: "steel", fill: "#93A6C2", ink: "#080C14", text: "#BECCE0", signal: "#A8C4DE" },
];

export const DEFAULT_ACCENT: AccentKey = "blue";

export function accentByKey(key: string | null | undefined): Accent {
  return ACCENTS.find((accent) => accent.key === key) ?? ACCENTS[0]!;
}
