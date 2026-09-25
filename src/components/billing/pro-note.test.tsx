import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProNote } from "@/components/billing/pro-note";
import { PlanSection } from "@/components/billing/plan-section";
import { usePlan } from "@/lib/billing/store";
import { useSeason } from "@/lib/season/store";

let path = "/app/race";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => path, useSearchParams: () => new URLSearchParams() }));

describe("Pro where a student can see it", () => {
  beforeEach(() => {
    useSeason.getState().reset();
    path = "/app/race";
  });

  it("tells a student who manages the plan, with no button and no price", () => {
    usePlan.setState({ role: "member" });
    const { container } = render(<ProNote feature="whatIf" />);
    expect(screen.getByText("Your team's plan is managed by your teacher or mentor.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/£/);
  });

  it("gives the teacher the way to switch it on", () => {
    usePlan.setState({ role: "teacher" });
    render(<ProNote feature="whatIf" />);
    expect(screen.getByRole("button", { name: "Switch on Pro" })).toBeInTheDocument();
    expect(screen.queryByText("Your team's plan is managed by your teacher or mentor.")).not.toBeInTheDocument();
  });

  it("shows a student the team's plan and allowances, but no way into buying", () => {
    usePlan.setState({ role: "member" });
    render(<PlanSection />);
    expect(screen.getByText("Car versions in 3D")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Your team's plan is managed by your teacher or mentor.")).toBeInTheDocument();
  });

  it("keeps the sample workspace's preview button for visitors", () => {
    path = "/preview/race";
    usePlan.setState({ role: null });
    render(<ProNote feature="whatIf" />);
    expect(screen.getByRole("button", { name: "Show the sample team on Pro" })).toBeInTheDocument();
  });
});
