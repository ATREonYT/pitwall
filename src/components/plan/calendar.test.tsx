import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CalendarTab } from "@/components/plan/calendar";
import { blankSeason } from "@/lib/season/blank";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import type { Member } from "@/lib/season/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/plan", useSearchParams: () => new URLSearchParams() }));

const people: Member[] = [
  { id: "u-ana", name: "Ana", email: "ana@example.com", role: "manager", job: "Team manager", joinedWeek: 1 },
  { id: "u-ben", name: "Ben", email: "ben@example.com", role: "member", job: "Design engineer", joinedWeek: 1 },
];

describe("the calendar", () => {
  beforeAll(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({ matches: false, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }),
    });
  });
  beforeEach(() => {
    useSeason.getState().reset();
    useUi.setState({ drawer: null });
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("puts the key above the grid, numbers the season's weeks and names the deadline apart from the event", () => {
    render(<CalendarTab />);
    expect(screen.getByText("Key")).toBeInTheDocument();
    for (const kind of ["Task", "Milestone", "Workshop", "Exams", "Deadline", "Event"]) expect(screen.getAllByText(kind).length).toBeGreaterThan(0);
    expect(screen.getByTitle("Season week 6")).toHaveTextContent("W6");
    expect(screen.getByRole("group", { name: "Show" })).toBeInTheDocument();
    // A team well into its season with every early step planned is not shown the head start again.
    expect(screen.queryByText("Get ahead")).not.toBeInTheDocument();
  });

  it("explains itself behind the month's information mark, which opens by itself once and then waits to be asked", async () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(<CalendarTab />);
      expect(screen.queryByText(/Anything with a date lands here by itself/)).not.toBeInTheDocument();
      await act(async () => {
        vi.advanceTimersByTime(800);
      });
      expect(screen.getByText(/Anything with a date lands here by itself/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Got it" }));
      expect(screen.queryByText(/Anything with a date lands here by itself/)).not.toBeInTheDocument();
      unmount();
      render(<CalendarTab />);
      await act(async () => {
        vi.advanceTimersByTime(800);
      });
      expect(screen.queryByText(/Anything with a date lands here by itself/)).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "How the calendar works" }));
      expect(screen.getByText(/Anything with a date lands here by itself/)).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("adds to the day that is picked: a task opens due that day", () => {
    render(<CalendarTab />);
    const add = screen.getByText("Add to this day").parentElement!;
    for (const name of ["Task", "Workshop session", "Days off"]) expect(within(add).getByRole("button", { name })).toBeInTheDocument();
    fireEvent.click(within(add).getByRole("button", { name: "Task" }));
    expect(useUi.getState().drawer).toEqual({ kind: "new-task", dueInDays: 0 });
  });

  it("gives a new team its season to set up and a head start it can plan in one press", () => {
    useSeason.setState({ season: blankSeason({ team: { id: "t", name: "North Star Racing", className: "entry", inviteCode: "ABCDEF", fundraisingTarget: null }, members: people, me: "u-ana", today: "2026-09-25" }) });
    render(<CalendarTab />);
    expect(screen.getByText("Your season is not on the calendar yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Set up the season" })).toBeInTheDocument();
    expect(screen.getByText("Get ahead")).toBeInTheDocument();
    // The steps are listed, with why each pays to start early, before anything is planned.
    expect(screen.getByText("Blocks and kit parts can take weeks to arrive.")).toBeInTheDocument();
    // Nothing is due yet, so there is no empty reminder between the team and its month.
    expect(screen.queryByText("Due tomorrow")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Put 8 in our plan" }));
    expect(useSeason.getState().season.tasks.filter((task) => task.playId).length).toBe(8);
    expect(screen.getByText("You are ahead: all 8 are planned or done.")).toBeInTheDocument();
    // The list stays open, so the dates and owners just given can be read.
    expect(screen.getAllByText(/ · Ana$/).length).toBeGreaterThan(0);
  });

  it("opens the list when a team's season arrives after the first render", () => {
    render(<CalendarTab />);
    act(() => useSeason.setState({ season: blankSeason({ team: { id: "t", name: "North Star Racing", className: "entry", inviteCode: "ABCDEF", fundraisingTarget: null }, members: people, me: "u-ana", today: "2026-09-25" }) }));
    expect(screen.getByText("Blocks and kit parts can take weeks to arrive.")).toBeInTheDocument();
  });

  it("shows a member the head start without the button, and says who can plan it", () => {
    useSeason.setState({ season: blankSeason({ team: { id: "t", name: "North Star Racing", className: "entry", inviteCode: "ABCDEF", fundraisingTarget: null }, members: people, me: "u-ben", today: "2026-09-25" }) });
    render(<CalendarTab />);
    expect(screen.queryByRole("button", { name: /in our plan/ })).not.toBeInTheDocument();
    expect(screen.getByText("Your team manager can put these in the plan.")).toBeInTheDocument();
  });
});
