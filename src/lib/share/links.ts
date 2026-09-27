/** What a link can open: the team's page for anyone, or a private review for a judge or a teacher. */
export type ShareKind = "profile" | "review";

/** A link the team has made to a page outside the workspace. */
export interface ShareLink {
  id: string;
  kind: ShareKind;
  token: string;
  createdBy: string;
  createdAt: string;
  approvedBy: string | null;
  approvedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
}

/** A review link lasts a fortnight; making it again gives another fortnight. */
export const REVIEW_DAYS = 14;
/** What a token looks like: long, random and safe in an address. */
export const TOKEN = /^[A-Za-z0-9_-]{24,64}$/;
