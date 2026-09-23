// @vitest-environment node
import { describe, expect, it } from "vitest";
import { splitName } from "@/lib/brand";
import { messages } from "@/lib/messages";

describe("the name", () => {
  it("splits into its heavy and light halves at the second capital", () => {
    expect(splitName("SubOne")).toEqual(["Sub", "One"]);
    expect(splitName(messages.app.name).join("")).toBe(messages.app.name);
  });

  it("keeps a name with one capital whole", () => {
    expect(splitName("Paddock")).toEqual(["Paddock", ""]);
  });
});
