import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TodayScreen } from "@/components/today/today-screen";
import { useSeason } from "@/lib/season/store";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams() }));

describe("TodayScreen", () => {
  beforeAll(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({ matches: /prefers-reduced-motion/.test(query), media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }),
    });
  });
  beforeEach(() => useSeason.getState().reset());

  it("shows the countdown, three tasks from my queue, blocking and computed warnings", () => {
    render(<TodayScreen />);
    expect(screen.getByRole("heading", { level: 1, name: "Today" })).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "My next three tasks" });
    expect(within(list).getAllByRole("checkbox")).toHaveLength(3);
    expect(within(list).getByText("FR-12")).toBeInTheDocument();
    expect(screen.getByText(/FR-9 waits on|waits on FR-12/)).toBeInTheDocument();
    expect(screen.getByText(/CNC slot is in week 12/)).toBeInTheDocument();
  });

  it("ticking a task removes it and the next one steps up", () => {
    render(<TodayScreen />);
    const list = screen.getByRole("list", { name: "My next three tasks" });
    expect(within(list).queryByText("FR-15")).not.toBeInTheDocument();
    fireEvent.click(within(list).getByRole("checkbox", { name: /Done: Book the CNC slot/ }));
    expect(within(list).queryByText("FR-12")).not.toBeInTheDocument();
    expect(within(list).getByText("FR-14")).toBeInTheDocument();
  });
});
