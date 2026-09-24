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
    expect(screen.getByText(/FR-9 waits on|waits on FR-12/)).toBeInTheDocument();
    expect(screen.getByText(/CNC slot is in week 12/)).toBeInTheDocument();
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

  it("shows the two warnings that matter most and the rest on request", () => {
    render(<TodayScreen />);
    const more = screen.getByRole("button", { name: /^Show \d+ more$/ });
    const before = screen.getAllByText(/./, { selector: ".row-title .font-normal" }).length;
    fireEvent.click(more);
    expect(screen.getAllByText(/./, { selector: ".row-title .font-normal" }).length).toBeGreaterThan(before);
  });
});
