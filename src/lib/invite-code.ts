/** Six characters from an alphabet without 0/O/1/I (SPEC §4.1). Mirrors generate_invite_code() in the database. */
export const INVITE_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

/** Upper-cases and strips spaces, dashes and anything else that is not a letter or digit. */
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidInviteCode(code: string): boolean {
  return INVITE_CODE_PATTERN.test(code);
}
