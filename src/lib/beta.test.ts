import { describe, expect, it } from "vitest";
import { betaRequestSchema } from "@/lib/beta";

describe("betaRequestSchema", () => {
  it("accepts a normal request and trims it", () => {
    const parsed = betaRequestSchema.safeParse({ email: " alex@example.com ", teamName: " Team Alpha ", country: "IL", message: "" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("alex@example.com");
      expect(parsed.data.teamName).toBe("Team Alpha");
      expect(parsed.data.message).toBeUndefined();
    }
  });

  it("rejects bad emails, missing team names and non-ISO countries", () => {
    expect(betaRequestSchema.safeParse({ email: "nope", teamName: "A", country: "IL" }).success).toBe(false);
    expect(betaRequestSchema.safeParse({ email: "a@b.co", teamName: "", country: "IL" }).success).toBe(false);
    expect(betaRequestSchema.safeParse({ email: "a@b.co", teamName: "A", country: "Israel" }).success).toBe(false);
  });
});
