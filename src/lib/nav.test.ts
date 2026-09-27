import { describe, expect, it } from "vitest";
import { AREAS, AREA_SECTIONS, BAR_AREAS, MORE_ITEMS, RAIL_ITEMS, activeArea, activeKey, activeSection, isActive } from "@/lib/nav";

describe("navigation model (SPEC §3)", () => {
  it("lists every page once, in the order the navigation reads", () => {
    expect(RAIL_ITEMS.map((item) => item.key)).toEqual(["today", "plan", "car", "race", "money", "marketing", "pitch", "portfolio", "share", "chat", "team", "settings"]);
  });

  it("puts five places at the top, and every page in exactly one of them", () => {
    expect(AREAS.map((area) => area.key)).toEqual(["today", "plan", "engineering", "enterprise", "more"]);
    expect(AREAS.flatMap((area) => area.pages)).toEqual(RAIL_ITEMS.map((item) => item.key));
    expect(AREAS.find((area) => area.key === "engineering")!.pages).toEqual(["car", "race"]);
    expect(AREAS.find((area) => area.key === "enterprise")!.pages).toEqual(["money", "marketing", "pitch", "portfolio", "share"]);
  });

  it("gives phones the same four places and More, which holds the chat, the people and the settings", () => {
    expect(BAR_AREAS).toEqual(["today", "plan", "engineering", "enterprise"]);
    expect(MORE_ITEMS.map((item) => item.key)).toEqual(["chat", "team", "settings"]);
  });

  it("keeps every page at the address it always had", () => {
    for (const item of RAIL_ITEMS) expect(item.href).toBe(`/app/${item.key}`);
  });

  it("treats nested routes as part of their page", () => {
    expect(isActive("/app/car", "/app/car")).toBe(true);
    expect(isActive("/app/car/v/123", "/app/car")).toBe(true);
    expect(isActive("/app/chat", "/app/car")).toBe(false);
    expect(isActive("/app/teamwork", "/app/team")).toBe(false);
    expect(activeKey("/app/team/handbook")).toBe("team");
    expect(activeKey("/app")).toBeNull();
    expect(activeKey("/")).toBeNull();
  });

  it("knows which place a page and its view belong to", () => {
    expect(activeArea("/app/race")).toBe("engineering");
    expect(activeArea("/app/pitch")).toBe("enterprise");
    expect(activeArea("/app/team")).toBe("more");
    expect(activeSection("engineering", "/app/car", null)?.key).toBe("build");
    expect(activeSection("engineering", "/app/car", "aero")?.key).toBe("aero");
    expect(activeSection("engineering", "/app/car", "nonsense")?.key).toBe("build");
    expect(activeSection("engineering", "/app/car/v/v4", null)?.key).toBe("versions");
    expect(activeSection("engineering", "/app/race", "runs")?.key).toBe("race");
    expect(activeSection("enterprise", "/app/marketing", "sponsors")?.key).toBe("marketing");
    expect(activeSection("enterprise", "/app/today", null)).toBeNull();
  });

  it("lists Engineering from the build to the race, and Team from the money to what it shares", () => {
    expect(AREA_SECTIONS.engineering.map((section) => section.key)).toEqual(["build", "versions", "aero", "viewer", "spec", "workshop", "race"]);
    expect(AREA_SECTIONS.enterprise.map((section) => section.key)).toEqual(["money", "marketing", "pitch", "portfolio", "share"]);
  });

  it("gives every page its own shortcut letter", () => {
    const letters = RAIL_ITEMS.map((item) => item.shortcut);
    expect(new Set(letters).size).toBe(letters.length);
  });
});
