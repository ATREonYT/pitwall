import { fireEvent, render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/shell/app-shell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/plan",
  useRouter: () => ({ refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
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
const user = { name: "Alice Manager", email: "alice@example.com", avatarUrl: null };

function renderShell(teams: { id: string; name: string }[] = [team]) {
  return render(
    <AppShell team={team} teams={teams} user={user}>
      <p>content</p>
    </AppShell>,
  );
}

describe("AppShell", () => {
  it("marks the current section in the sidebar and the bottom bar, and renders the page", () => {
    renderShell();
    const sidebar = within(screen.getByTestId("app-sidebar"));
    const bar = within(screen.getByTestId("bottom-bar"));

    expect(sidebar.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");
    expect(sidebar.getByRole("link", { name: "Today" })).not.toHaveAttribute("aria-current");
    expect(sidebar.getAllByRole("link").map((link) => link.textContent)).toEqual(
      expect.arrayContaining(["Today", "Plan", "Car", "Money", "Portfolio", "Chat", "Team", "Settings"]),
    );
    expect(bar.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("main")).toHaveTextContent("content");
    const crumbs = within(screen.getByTestId("workspace-bar"));
    expect(crumbs.getByRole("navigation", { name: "Where you are" })).toHaveTextContent("Team Alpha");
    expect(crumbs.getByRole("link", { name: "Plan" })).toHaveAttribute("href", "/app/plan");
  });

  it("shows the active team and the signed-in user in the sidebar", () => {
    renderShell([team, otherTeam]);
    expect(screen.getByTestId("active-team")).toHaveTextContent("Team Alpha");
    expect(screen.getByRole("button", { name: "Switch team" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Account menu" })).toHaveTextContent("alice@example.com");
  });

  it("opens More on the bottom bar with the seven secondary sections and closes it on navigation", () => {
    renderShell();
    const more = screen.getByRole("button", { name: "More" });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(more);
    const sheet = screen.getByRole("dialog", { name: "More sections" });
    expect(within(sheet).getAllByRole("link").map((link) => link.textContent?.trim())).toEqual([
      "Race",
      "Money",
      "Marketing",
      "Pitch",
      "Portfolio",
      "Team",
      "Settings",
    ]);

    fireEvent.click(within(sheet).getByRole("link", { name: "Team" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
