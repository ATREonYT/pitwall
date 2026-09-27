import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Drawers } from "@/components/workspace/drawers";
import { dayKey } from "@/lib/season/calendar";
import { addDays, todayDate } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/today", useSearchParams: () => new URLSearchParams() }));

describe("a new task", () => {
  beforeEach(() => {
    useSeason.getState().reset();
    useUi.setState({ drawer: { kind: "new-task" } });
  });

  it("is due on a date picked from a calendar, said as a distance underneath, and belongs to nobody until someone is chosen", () => {
    render(<Drawers />);
    const today = todayDate(useSeason.getState().season);
    const due = screen.getByLabelText("Due");
    expect(due).toHaveAttribute("type", "date");
    expect(due).toHaveValue(dayKey(addDays(today, 7)));
    expect(screen.getByText("7 days from now")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Unassigned")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /\(you\)$/ })).toBeInTheDocument();

    fireEvent.change(due, { target: { value: dayKey(addDays(today, 1)) } });
    expect(screen.getByText("Tomorrow")).toBeInTheDocument();
    fireEvent.change(due, { target: { value: dayKey(addDays(today, 3)) } });
    expect(screen.getByText("3 days from now")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("What needs doing"), { target: { value: "Sand the nose cone" } });
    fireEvent.click(screen.getByRole("button", { name: "Create task" }));
    const task = useSeason.getState().season.tasks.find((entry) => entry.title === "Sand the nose cone");
    expect(task).toMatchObject({ assigneeId: null, dueInDays: 3 });
  });
});
