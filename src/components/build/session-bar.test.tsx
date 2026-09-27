import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SessionBar, elapsedLabel } from "@/components/build/session-bar";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams() }));

describe("the session bar", () => {
  beforeEach(() => {
    useSeason.getState().reset();
    useUi.setState({ drawer: null });
  });

  it("is not there without a session of mine", () => {
    useSeason.getState().endSession();
    const { container } = render(<SessionBar />);
    expect(container).toBeEmptyDOMElement();
  });

  it("keeps the part, the version, the goal and the three things a session needs in sight", () => {
    useSeason.getState().startSession({ partId: "bp-halo", goal: "Halo modelled at the rules' size" });
    render(<SessionBar />);
    const bar = screen.getByRole("region", { name: "Your session" });
    expect(bar).toHaveTextContent("Halo");
    expect(bar).toHaveTextContent("for v4");
    expect(bar).toHaveTextContent("By the end: Halo modelled at the rules' size");
    for (const name of ["Photo", "Stuck", "Park it"]) expect(screen.getByRole("button", { name: new RegExp(name) })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Park it" }));
    expect(useUi.getState().drawer).toEqual({ kind: "log", partId: "bp-halo", park: true });
  });

  it("tells the team what is in the way", () => {
    useSeason.getState().startSession({ partId: "bp-halo", goal: "Halo modelled" });
    render(<SessionBar />);
    fireEvent.click(screen.getByRole("button", { name: /Stuck/ }));
    fireEvent.change(screen.getByLabelText("What is in the way?"), { target: { value: "No halo width in the rules" } });
    fireEvent.click(screen.getByRole("button", { name: "Ask for help" }));
    expect(useSeason.getState().season.build.parts.find((part) => part.id === "bp-halo")?.stuck).toBe("No halo width in the rules");
  });

  it("says how long in minutes, then hours and minutes", () => {
    expect(elapsedLabel(23)).toBe("23 min");
    expect(elapsedLabel(65)).toBe("1 h 05 min");
  });
});
