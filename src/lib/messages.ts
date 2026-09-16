import en from "@/messages/en.json";

/**
 * Every UI string lives in src/messages/en.json (SPEC §13, localisation-ready).
 * Import `messages` rather than writing copy inline.
 */
export const messages = en;

export type Messages = typeof en;
