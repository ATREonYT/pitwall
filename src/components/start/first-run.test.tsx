import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { StartScreen } from "@/components/start/first-run";
import { useModels } from "@/lib/car/models";
import { blankSeason } from "@/lib/season/blank";
import { isUnplanned } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Member } from "@/lib/season/types";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }), usePathname: () => "/app/start", useSearchParams: () => new URLSearchParams() }));

const ana: Member = { id: "u-ana", name: "Ana", email: "ana@example.com", role: "manager", job: "", joinedWeek: 1 };
const ben: Member = { id: "u-ben", name: "Ben", email: "ben@example.com", role: "member", job: "", joinedWeek: 1 };
const newTeam = (members: Member[] = [ana]) => blankSeason({ team: { id: `t-${members.length}`, name: "North Star Racing", className: "development", inviteCode: "ABCDEF", fundraisingTarget: null }, members, me: "u-ana", today: "2026-09-25" });
const steps = () => within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem");

describe("a new team's first five minutes", () => {
  beforeAll(() => {
    Object.defineProperty(window, "matchMedia", { writable: true, value: (query: string) => ({ matches: false, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }) });
  });
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    push.mockClear();
    useModels.setState({ models: {}, samples: {} });
  });

  it("goes from the event to Today, each step leaving its result", () => {
    useSeason.setState({ season: newTeam() });
    render(<StartScreen />);
    expect(screen.getByText("0 of 6 done")).toBeInTheDocument();

    // 1. The event and the class, at least a week away.
    fireEvent.change(screen.getByLabelText("Event"), { target: { value: "Northern regional final" } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-09-28" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("alert")).toHaveTextContent("at least a week away");
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2027-01-23" } });
    fireEvent.click(screen.getByLabelText("Professional"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(steps()[0]).toHaveTextContent("Northern regional final on 23 Jan · Professional · 17 weeks away");

    // 2. One teammate: the code is there to share, and nobody is made to wait.
    expect(screen.getByTestId("invite-code")).toHaveTextContent("ABCDEF");
    expect(screen.getByRole("status")).toHaveTextContent("Nobody has joined yet");
    fireEvent.click(screen.getByRole("button", { name: "Carry on, they can join later" }));
    expect(steps()[1]).toHaveTextContent("Code shared, nobody in yet");

    // 3. The car: the sample, on the team's first version, kept for after a reload.
    fireEvent.click(screen.getByRole("button", { name: /Use the sample car/ }));
    expect(useSeason.getState().season.versions.map((version) => version.id)).toEqual(["v1"]);
    expect(useModels.getState().samples).toEqual({ v1: "v4" });
    expect(steps()[2]).toHaveTextContent("v1 · the sample car, for now");

    // 4. The plan, drawn back from the event.
    fireEvent.click(screen.getByRole("button", { name: "Make the plan" }));
    const season = useSeason.getState().season;
    expect(isUnplanned(season)).toBe(false);
    expect(season.team).toMatchObject({ className: "Professional", event: { name: "Northern regional final", set: true } });
    expect(steps()[3]).toHaveTextContent(`${season.tasks.length} steps over ${season.team.totalWeeks} weeks`);

    // 5. The plan's first step, done.
    const title = screen.getByRole("heading", { level: 3 }).textContent!;
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(useSeason.getState().season.tasks.find((task) => task.title === title)?.status).toBe("done");
    expect(steps()[4]).toHaveTextContent(`${title}: done`);

    // 6. Today, as the team sees it.
    expect(screen.getByText("5 of 6 done")).toBeInTheDocument();
    // The latest change on the team's Today is the step just finished.
    expect(screen.getByText("Latest").nextSibling).toHaveTextContent(/finished/);
    fireEvent.click(screen.getByRole("button", { name: "Open Today" }));
    expect(push.mock.calls[0]?.[0]).toBe("/app/today");
  });

  it("counts a teammate who has joined, and lets the first step go to them", () => {
    useSeason.setState({ season: newTeam([ana, ben]) });
    render(<StartScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(steps()[1]).toHaveTextContent("Ben joined");
    fireEvent.click(screen.getByRole("button", { name: /Use the sample car/ }));
    fireEvent.click(screen.getByRole("button", { name: "Make the plan" }));
    const title = screen.getByRole("heading", { level: 3 }).textContent!;
    fireEvent.click(screen.getByRole("button", { name: "Give it to Ben" }));
    const task = useSeason.getState().season.tasks.find((entry) => entry.title === title)!;
    expect(task.assigneeId).toBe("u-ben");
    expect(steps()[4]).toHaveTextContent(`${task.key} is with Ben`);
    expect(screen.getByText("Ben sees the same")).toBeInTheDocument();
  });

  it("shows a team that is already under way where it stands, with nothing to redo", () => {
    useSeason.getState().reset();
    render(<StartScreen />);
    expect(screen.getByText("5 of 6 done")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Make the plan" })).not.toBeInTheDocument();
    expect(screen.queryByText("Part-way through a season already?")).not.toBeInTheDocument();
  });
});
