import { describe, expect, it } from "vitest";
import { enabledOAuthProviders } from "@/lib/auth/providers";

describe("enabledOAuthProviders", () => {
  it("shows nothing until configured", () => {
    expect(enabledOAuthProviders("")).toEqual([]);
  });

  it("reads a comma-separated list in a fixed order and ignores unknown names", () => {
    expect(enabledOAuthProviders("apple, google")).toEqual(["google", "apple"]);
    expect(enabledOAuthProviders("GOOGLE,github")).toEqual(["google"]);
  });
});
