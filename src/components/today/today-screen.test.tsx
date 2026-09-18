import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { TodayScreen } from "@/components/today/today-screen";
import { exampleToday } from "@/lib/today/example";

describe("TodayScreen", () => {
  beforeAll(() => {
    // Reduced motion: the exit animation is skipped, so a ticked row leaves the DOM at once.
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({ matches: /prefers-reduced-motion/.test(query), media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }),
    });
  });

  it("shows the countdown, three tasks, blocking, check-in, warnings and chat", () => {
    render(<TodayScreen data={exampleToday()} />);
    expect(screen.getByRole("heading", { level: 1, name: "Today" })).toBeInTheDocument();
    expect(screen.getByText("Example data")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "My next three tasks" });
    expect(within(list).getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.getByText("You're blocking")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start check-in" })).toBeInTheDocument();
    expect(screen.getByText("7 unread")).toBeInTheDocument();
  });

  it("ticking a task removes it and the next one steps up", () => {
    const data = exampleToday();
    render(<TodayScreen data={data} />);
    const list = screen.getByRole("list", { name: "My next three tasks" });
    const first = data.tasks[0]!;
    const fourth = data.tasks[3]!;
    expect(within(list).queryByText(fourth.title)).not.toBeInTheDocument();
    fireEvent.click(within(list).getByRole("checkbox", { name: `Done: ${first.title}` }));
    expect(within(list).queryByRole("checkbox", { name: `Done: ${first.title}` })).not.toBeInTheDocument();
    expect(within(list).getByText(fourth.title)).toBeInTheDocument();
  });
});
