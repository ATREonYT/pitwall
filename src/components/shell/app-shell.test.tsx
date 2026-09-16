import { fireEvent, render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/shell/app-shell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/plan",
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/(app)/app/actions", () => ({
  switchTeamAction: vi.fn(async () => undefined),
}));

// Plain anchors stand in for next/link so clicks do not ask jsdom to navigate.
vi.mock("next/link", () => ({
  default: ({ href, children, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode }) => (
    <a
      href={href}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        event.preventDefault();
      }}
      {...rest}
    >
      {children}
    </a>
  ),
}));

const team = { id: "11111111-1111-4111-8111-111111111111", name: "Team Alpha", role: "manager" as const };
const otherTeam = { id: "22222222-2222-4222-8222-222222222222", name: "Team Beta" };

function renderShell(teams: { id: string; name: string }[] = [team]) {
  return render(
    <AppShell team={team} teams={teams}>
      <p>content</p>
    </AppShell>,
  );
}

describe("AppShell", () => {
  it("marks the current section in both navigations and renders the page", () => {
    renderShell();
    const rail = within(screen.getByTestId("rail"));
    const bar = within(screen.getByTestId("bottom-bar"));

    expect(rail.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");
    expect(rail.getByRole("link", { name: "Today" })).not.toHaveAttribute("aria-current");
    expect(bar.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("main")).toHaveTextContent("content");
  });

  it("shows the active team, and a switcher only when there is a choice", () => {
    renderShell();
    expect(screen.getByTestId("active-team")).toHaveTextContent("Team Alpha");
    expect(screen.queryByRole("combobox", { name: "Switch team" })).toBeNull();
  });

  it("offers a switcher for members of several teams", () => {
    renderShell([team, otherTeam]);
    const switcher = screen.getByRole("combobox", { name: "Switch team" });
    expect(switcher).toHaveValue(team.id);
    expect(within(switcher).getAllByRole("option").map((option) => option.textContent)).toEqual(["Team Alpha", "Team Beta"]);
  });

  it("opens More with the four secondary sections and closes it on navigation", () => {
    renderShell();
    const more = screen.getByRole("button", { name: "More" });
    const sheet = screen.getByTestId("more-sheet");

    expect(sheet).not.toBeVisible();
    fireEvent.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    expect(sheet).toBeVisible();
    expect(within(sheet).getAllByRole("link").map((link) => link.textContent?.trim())).toEqual([
      "Money",
      "Portfolio",
      "Team",
      "Settings",
    ]);

    fireEvent.click(within(sheet).getByRole("link", { name: "Team" }));
    expect(sheet).not.toBeVisible();
    expect(more).toHaveAttribute("aria-expanded", "false");
  });

  it("closes More on Escape", () => {
    renderShell();
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    const sheet = screen.getByRole("region", { name: "More sections" });
    expect(sheet).toBeVisible();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(sheet).not.toBeVisible();
  });

  it("collapses and expands the rail while keeping labels for screen readers", () => {
    renderShell();
    fireEvent.click(screen.getByRole("button", { name: "Collapse navigation" }));
    const expand = screen.getByRole("button", { name: "Expand navigation" });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(within(screen.getByTestId("rail")).getByRole("link", { name: "Settings" })).toBeInTheDocument();
    fireEvent.click(expand);
    expect(screen.getByRole("button", { name: "Collapse navigation" })).toHaveAttribute("aria-expanded", "true");
  });
});
