import { fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CommandKeys } from "@/components/workspace/command-palette";
import { DEFAULT_PREFS, usePrefs } from "@/lib/season/prefs";
import { useUi } from "@/lib/season/ui-store";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }), usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams() }));

describe("letter shortcuts", () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePrefs.setState({ ...DEFAULT_PREFS, ready: false });
    useUi.setState({ palette: false });
    push.mockClear();
  });

  it("jump with g then a letter while they are on", () => {
    render(<CommandKeys />);
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.keyDown(window, { key: "p" });
    expect(push).toHaveBeenCalledWith("/app/plan", undefined);
  });

  it("do nothing once turned off, remembered across visits, while Ctrl+K still opens search", () => {
    usePrefs.getState().hydrate();
    usePrefs.getState().setShortcuts(false);
    expect(JSON.parse(window.localStorage.getItem("pitwall.prefs")!).shortcuts).toBe(false);
    usePrefs.setState({ ...DEFAULT_PREFS, ready: false });
    render(<CommandKeys />);
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.keyDown(window, { key: "p" });
    expect(push).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(useUi.getState().palette).toBe(true);
  });
});
