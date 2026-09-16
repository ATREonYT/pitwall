import { describe, expect, it } from "vitest";
import { isValidInviteCode, normalizeInviteCode } from "@/lib/invite-code";

describe("invite codes (SPEC §4.1)", () => {
  it("normalises spaces, dashes and case", () => {
    expect(normalizeInviteCode(" ab2-cd9 ")).toBe("AB2CD9");
    expect(normalizeInviteCode("abc123")).toBe("ABC123");
  });

  it("accepts six characters from the safe alphabet only", () => {
    expect(isValidInviteCode("ABCDEF")).toBe(true);
    expect(isValidInviteCode("H7K2M9")).toBe(true);
    expect(isValidInviteCode("ABCDE")).toBe(false);
    expect(isValidInviteCode("ABCDEFG")).toBe(false);
    expect(isValidInviteCode("ABC0DE")).toBe(false);
    expect(isValidInviteCode("ABCODE")).toBe(false);
    expect(isValidInviteCode("ABC1DE")).toBe(false);
    expect(isValidInviteCode("ABCIDE")).toBe(false);
    expect(isValidInviteCode("abcdef")).toBe(false);
  });
});
