import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HereNow, PresenceStack, placeFor } from "@/components/workspace/presence";
import { placeLabel, usePresence } from "@/lib/season/presence";
import { useSeason } from "@/lib/season/store";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams() }));

/** Who else is here and what they have open: "Noa is viewing v4". */
describe("presence", () => {
  beforeEach(() => {
    useSeason.getState().reset();
    usePresence.setState({ place: "", others: [] });
  });

  it("names where someone is by the thing open in front of them, then the car, then the screen", () => {
    expect(placeFor("/app/plan", null, null, "v4")).toBe("plan");
    expect(placeFor("/app/car/v/v3", null, null, "v4")).toBe("car:v3");
    expect(placeFor("/app/car", new URLSearchParams("tab=viewer"), null, "v4")).toBe("car:v4");
    expect(placeFor("/app/car", new URLSearchParams("tab=viewer&version=v2"), null, "v4")).toBe("car:v2");
    expect(placeFor("/app/race", null, { kind: "run", id: "tr-17" }, "v4")).toBe("run:tr-17");
    expect(placeFor("/app/today", null, { kind: "task", id: "t-1" }, "v4")).toBe("task:t-1");
  });

  it("says what they are doing in words", () => {
    const { season } = useSeason.getState();
    expect(placeLabel(season, "car:v4")).toBe("viewing v4");
    expect(placeLabel(season, "part:bp-wheels")).toBe("viewing Wheels");
    expect(placeLabel(season, "plan")).toBe("on Plan");
    expect(placeLabel(season, "somewhere-new")).toBe("in the workspace");
  });

  it("shows on the thing who else has it open, never this person", () => {
    const now = Date.now();
    usePresence.setState({ others: [{ memberId: "u-noa", place: "car:v4", at: now }, { memberId: "u-alex", place: "car:v4", at: now }] });
    const { rerender } = render(<HereNow place="car:v4" />);
    expect(screen.getByRole("status")).toHaveTextContent("Noa is viewing this");
    usePresence.setState({ others: [{ memberId: "u-noa", place: "car:v4", at: now }, { memberId: "u-maya", place: "car:v4", at: now }] });
    rerender(<HereNow place="car:v4" />);
    expect(screen.getByRole("status")).toHaveTextContent("Noa, Maya are viewing this");
    rerender(<HereNow place="car:v3" />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("puts the faces of whoever else is in the workspace in the bar, each saying where", () => {
    usePresence.setState({ others: [{ memberId: "u-noa", place: "car:v4", at: Date.now() }, { memberId: "u-dan", place: "plan", at: Date.now() }] });
    render(<PresenceStack />);
    const list = screen.getByRole("list", { name: "Here now" });
    expect(list).toHaveTextContent("Noa, viewing v4");
    expect(list).toHaveTextContent("Dan, on Plan");
  });
});
