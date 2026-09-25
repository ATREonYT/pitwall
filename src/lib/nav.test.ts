import { describe, expect, it } from "vitest";
import { BAR_ITEMS, MORE_ITEMS, RAIL_GROUPS, RAIL_ITEMS, activeKey, isActive } from "@/lib/nav";

describe("navigation model (SPEC §3)", () => {
  it("lists every product section once, in IA order", () => {
    expect(RAIL_ITEMS.map((item) => item.key)).toEqual([
      "today",
      "plan",
      "car",
      "race",
      "money",
      "marketing",
      "pitch",
      "portfolio",
      "chat",
      "team",
      "settings",
    ]);
  });

  it("gives phones four direct slots and puts the other seven behind More", () => {
    expect(BAR_ITEMS.map((item) => item.key)).toEqual(["today", "plan", "car", "chat"]);
    expect(MORE_ITEMS.map((item) => item.key)).toEqual(["race", "money", "marketing", "pitch", "portfolio", "team", "settings"]);
    const phoneKeys = [...BAR_ITEMS, ...MORE_ITEMS].map((item) => item.key).sort();
    expect(phoneKeys).toEqual(RAIL_ITEMS.map((item) => item.key).sort());
  });

  it("routes every section under /app", () => {
    for (const item of RAIL_ITEMS) {
      expect(item.href).toBe(`/app/${item.key}`);
    }
  });

  it("treats nested routes as part of their section", () => {
    expect(isActive("/app/car", "/app/car")).toBe(true);
    expect(isActive("/app/car/v/123", "/app/car")).toBe(true);
    expect(isActive("/app/chat", "/app/car")).toBe(false);
    expect(isActive("/app/teamwork", "/app/team")).toBe(false);
    expect(activeKey("/app/team/handbook")).toBe("team");
    expect(activeKey("/app")).toBeNull();
    expect(activeKey("/")).toBeNull();
  });

  it("gives every section its own shortcut letter", () => {
    const letters = RAIL_ITEMS.map((item) => item.shortcut);
    expect(new Set(letters).size).toBe(letters.length);
  });

  it("puts every section in exactly one of the three groups, in rail order", () => {
    const keys = RAIL_GROUPS.flatMap((group) => group.items.map((item) => item.key));
    expect(keys).toEqual(RAIL_ITEMS.map((item) => item.key));
    expect(RAIL_GROUPS.map((group) => group.key)).toEqual(["build", "enterprise", "people"]);
  });
});
