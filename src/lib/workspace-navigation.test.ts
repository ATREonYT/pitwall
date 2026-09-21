import { describe, expect, it } from "vitest";
import { previewHref, routeOf } from "./workspace-navigation";

describe("routeOf", () => {
  it("leaves app and preview routes alone", () => {
    expect(routeOf("/app/plan")).toBe("/app/plan");
    expect(routeOf("/preview/today")).toBe("/preview/today");
    expect(routeOf("/")).toBe("/");
  });

  it("reads a snapshot page as the preview route it was captured from", () => {
    expect(routeOf("/workspace-today.html")).toBe("/preview/today");
    expect(routeOf("/artifact/abc/workspace-plan.html")).toBe("/preview/plan");
    expect(routeOf("/workspace-car-viewer.html")).toBe("/preview/car");
    expect(routeOf("/workspace-version-v2.html")).toBe("/preview/car/v/v2");
  });

  it("does not mistake other html files for a snapshot page", () => {
    expect(routeOf("/landing.html")).toBe("/landing.html");
    expect(routeOf("/index.html")).toBe("/index.html");
  });
});

describe("previewHref", () => {
  it("moves app links into the preview only in preview mode", () => {
    expect(previewHref("/app/plan?tab=board", true)).toBe("/preview/plan?tab=board");
    expect(previewHref("/app/plan", false)).toBe("/app/plan");
    expect(previewHref("/privacy", true)).toBe("/privacy");
  });
});
