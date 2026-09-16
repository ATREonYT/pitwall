import en from "@/messages/en.json";

/**
 * Every UI string lives in src/messages/en.json (SPEC §13, localisation-ready).
 * Import `messages` rather than writing copy inline.
 */
export const messages = en;

export type Messages = typeof en;

/** Replaces `{name}` placeholders. Unknown names are left as they are. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
