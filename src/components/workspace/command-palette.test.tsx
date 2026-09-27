import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CommandKeys } from "@/components/workspace/command-palette";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }), usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams() }));

describe("asking the race engineer from search", () => {
  beforeEach(() => {
    useSeason.getState().reset();
    useUi.setState({ palette: false, ask: false });
    push.mockClear();
  });

  it("opens ready for a question, with two about the team's own car, and sends none by itself", () => {
    useUi.getState().setPalette(true, true);
    render(<CommandKeys />);
    expect(screen.getByRole("textbox", { name: "Ask the race engineer" })).toHaveAttribute("placeholder", "Ask about the rules or your car");
    fireEvent.click(screen.getByRole("option", { name: /Is v4-front-wing legal under our class's rules/ }));
    expect(push.mock.calls[0]?.[0]).toMatch(/^\/app\/car\?tab=spec&ask=Is%20v4-front-wing%20legal/);
  });

  it("offers anything typed as a question, after the places and actions it matches", () => {
    useUi.getState().setPalette(true);
    render(<CommandKeys />);
    const box = screen.getByRole("textbox", { name: "Command menu" });
    fireEvent.change(box, { target: { value: "how much ballast" } });
    const options = screen.getAllByRole("option").map((option) => option.textContent);
    expect(options.at(-1)).toBe("Ask the race engineer: how much ballast");
    fireEvent.keyDown(box, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/app/car?tab=spec&ask=how%20much%20ballast", undefined);
  });

  it("finds Engineering's places by name", () => {
    useUi.getState().setPalette(true);
    render(<CommandKeys />);
    fireEvent.change(screen.getByRole("textbox", { name: "Command menu" }), { target: { value: "aero" } });
    fireEvent.click(screen.getByRole("option", { name: "Go to Aero" }));
    expect(push).toHaveBeenCalledWith("/app/car?tab=aero", undefined);
  });

  it("offers a teacher no questions: a teacher asks the engineer nothing", () => {
    const state = useSeason.getState();
    useSeason.setState({ season: { ...state.season, members: state.season.members.map((member) => (member.id === state.season.me ? { ...member, role: "teacher" as const } : member)) } });
    useUi.getState().setPalette(true);
    render(<CommandKeys />);
    fireEvent.change(screen.getByRole("textbox", { name: "Command menu" }), { target: { value: "how much ballast" } });
    expect(screen.queryByRole("option", { name: /Ask the race engineer/ })).not.toBeInTheDocument();
  });
});
