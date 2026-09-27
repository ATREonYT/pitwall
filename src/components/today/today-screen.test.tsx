import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TodayScreen } from "@/components/today/today-screen";
import { useOnboarding } from "@/lib/onboarding";
import { blankSeason } from "@/lib/season/blank";
import { useSeason } from "@/lib/season/store";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }), usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams() }));

describe("TodayScreen", () => {
  beforeAll(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({ matches: /prefers-reduced-motion/.test(query), media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }),
    });
  });
  beforeEach(() => {
    useSeason.getState().reset();
    window.localStorage.clear();
    useOnboarding.setState({ done: [], hidden: false, ready: false });
    push.mockClear();
  });

  it("leads with one next move, why it matters and what done looks like, then two at most", () => {
    render(<TodayScreen />);
    expect(screen.getByRole("heading", { level: 1, name: "Today" })).toBeInTheDocument();
    const next = screen.getByRole("region", { name: "Your next move" });
    const card = within(next).getByRole("article", { name: "Book the CNC slot for body v4" });
    expect(within(card).getByText("Why it matters")).toBeInTheDocument();
    expect(within(card).getByText(/Losing access to a machine/)).toBeInTheDocument();
    expect(within(card).getByText(/Machine time booked before the design freeze/)).toBeInTheDocument();
    const after = within(next).getByRole("list", { name: "After that" });
    expect(within(after).getAllByRole("listitem").length).toBeLessThanOrEqual(2);
    expect(within(after).getByText("FR-14")).toBeInTheDocument();
  });

  it("keeps to the next move, what needs you, a line for the season, and the setup list while it has steps left", () => {
    render(<TodayScreen />);
    const titles = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(titles).toEqual(["Your next move", "Needs you", "Getting started"]);
    // The season is one line that opens the timeline, not a card.
    expect(screen.getByRole("link", { name: /Week 6 of 14.*days to the portfolio deadline/ })).toHaveAttribute("href", "/app/plan?tab=timeline");
    // The things that used to repeat themselves are gone.
    expect(screen.queryByText("What the team changed")).not.toBeInTheDocument();
    expect(screen.queryByText("A tip for today")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Take the tour" })).not.toBeInTheDocument();
  });

  it("leaves nothing in the setup list's place once it is hidden: the team's news lives with the people", () => {
    render(<TodayScreen />);
    act(() => useOnboarding.getState().hide());
    expect(screen.queryByText("Getting started")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /Latest from the team|Since you were last here/ })).not.toBeInTheDocument();
  });

  it("finishing the next move brings the one after it up in its place", () => {
    render(<TodayScreen />);
    const next = screen.getByRole("region", { name: "Your next move" });
    fireEvent.click(within(next).getByRole("button", { name: "Done" }));
    expect(within(next).getByRole("article", { name: "Upload the wing bracket STL" })).toBeInTheDocument();
    expect(useSeason.getState().season.tasks.find((task) => task.key === "FR-12")?.status).toBe("done");
  });

  it("puts the next move off for now without losing it", () => {
    render(<TodayScreen />);
    const next = screen.getByRole("region", { name: "Your next move" });
    fireEvent.click(within(next).getByRole("button", { name: "Not now" }));
    expect(within(next).getByRole("article", { name: "Upload the wing bracket STL" })).toBeInTheDocument();
    expect(within(within(next).getByRole("list", { name: "After that" })).getByText("FR-12")).toBeInTheDocument();
  });

  it("says who is waiting on you first, shows three, and the rest on request", () => {
    render(<TodayScreen />);
    const needs = screen.getByRole("heading", { name: "Needs you" }).closest("section")!;
    expect(within(needs).getByText("Noa is waiting on your FR-12")).toBeInTheDocument();
    expect(within(needs).getByText("Noa named you on v4")).toBeInTheDocument();
    expect(within(needs).getByText("Maya is stuck on Wheels")).toBeInTheDocument();
    expect(within(needs).getAllByRole("button", { name: /^(Open|Answer|Help|Start|Hand out|Show|Pick it up)$/ }).length).toBe(3);
    expect(screen.queryByText(/CNC slot is in week 12/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Show \d+ more$/ }));
    expect(screen.getByText(/CNC slot is in week 12/)).toBeInTheDocument();
  });

  it("puts the race in one line under the season's: the car, its best, the time to find and where most of it is", () => {
    render(<TodayScreen />);
    const pulse = screen.getByRole("link", { name: /^Race: / });
    expect(pulse).toHaveAttribute("href", "/app/race");
    expect(pulse).toHaveTextContent("v4");
    expect(pulse).toHaveTextContent("Best 1.198 s");
    expect(within(pulse).getByText("0.048 s to target")).toHaveClass("text-cobalt");
    expect(pulse).toHaveTextContent("Biggest opportunity: mass");
  });

  it("does not hold the race engineer: that is a press away on every screen", () => {
    render(<TodayScreen />);
    expect(screen.queryByRole("region", { name: "Ask the race engineer" })).not.toBeInTheDocument();
  });

  it("gives a teacher the team's week and warnings, with nothing to do or ask", () => {
    const state = useSeason.getState();
    useSeason.setState({ season: { ...state.season, members: state.season.members.map((member) => (member.id === state.season.me ? { ...member, role: "teacher" as const } : member)) } });
    render(<TodayScreen />);
    expect(screen.queryByRole("region", { name: "Your next move" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Ask the race engineer" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "This week" })).toBeInTheDocument();
  });

  it("shows a new team how to get ahead, folded, and keeps it in place once planned so the dates can be read", () => {
    const people = [
      { id: "u-ana", name: "Ana", email: "ana@example.com", role: "manager" as const, job: "Team manager", joinedWeek: 1 },
      { id: "u-ben", name: "Ben", email: "ben@example.com", role: "member" as const, job: "Design engineer", joinedWeek: 1 },
    ];
    useSeason.setState({ season: blankSeason({ team: { id: "t", name: "North Star Racing", className: "entry", inviteCode: "ABCDEF", fundraisingTarget: null }, members: people, me: "u-ana", today: "2026-09-25" }) });
    render(<TodayScreen />);
    const head = screen.getByRole("region", { name: "Get ahead" });
    // Folded on Today: the steps are one press away, not a list pushing everything else down.
    expect(within(head).queryByText("Blocks and kit parts can take weeks to arrive.")).not.toBeInTheDocument();
    fireEvent.click(within(head).getByRole("button", { name: "Show the 8 steps" }));
    expect(within(head).getByText("Blocks and kit parts can take weeks to arrive.")).toBeInTheDocument();
    fireEvent.click(within(head).getByRole("button", { name: "Put 8 in our plan" }));
    const after = screen.getByRole("region", { name: "Get ahead" });
    expect(within(after).getByText("You are ahead: all 8 are planned or done.")).toBeInTheDocument();
    expect(within(after).getAllByText(/ · (Ana|Ben)$/).length).toBe(8);
  });

  it("does not show the head start to a team past its first weeks with the steps planned", () => {
    render(<TodayScreen />);
    expect(screen.queryByRole("region", { name: "Get ahead" })).not.toBeInTheDocument();
  });
});
