import { fireEvent, render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/shell/app-shell";

const where = vi.hoisted(() => ({ pathname: "/app/plan", search: "" }));
vi.mock("next/navigation", () => ({
  usePathname: () => where.pathname,
  useRouter: () => ({ refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(where.search),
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

function renderShell(teams: { id: string; name: string }[] = [team], pathname = "/app/plan", search = "") {
  where.pathname = pathname;
  where.search = search;
  return render(
    <AppShell team={team} teams={teams} user={user}>
      <p>content</p>
    </AppShell>,
  );
}

describe("AppShell", () => {
  it("shows five places, marks the current one in the sidebar and the bottom bar, and renders the page", () => {
    renderShell();
    const sidebar = within(screen.getByTestId("app-sidebar"));
    const bar = within(screen.getByTestId("bottom-bar"));

    expect(sidebar.getByRole("link", { name: "Plan" })).toHaveAttribute("aria-current", "page");
    expect(sidebar.getByRole("link", { name: "Today" })).not.toHaveAttribute("aria-current");
    // The wordmark, then the four places with pages; More is a button that opens.
    expect(sidebar.getAllByRole("link").map((link) => link.textContent)).toEqual(["SubOne", "Today", "Plan", "Engineering", "Team"]);
    expect(sidebar.getByRole("button", { name: "More" })).toHaveAttribute("aria-expanded", "false");
    expect(bar.getAllByRole("link").map((link) => link.textContent)).toEqual(["Today", "Plan", "Engineering", "Team"]);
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

  it("opens More on the bottom bar with the chat, the people and the settings, and closes it on navigation", () => {
    renderShell();
    const more = within(screen.getByTestId("bottom-bar")).getByRole("button", { name: "More" });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(more);
    const sheet = screen.getByRole("dialog", { name: "More" });
    expect(within(sheet).getAllByRole("link").map((link) => link.textContent?.trim())).toEqual(["Chat", "People", "Settings"]);

    fireEvent.click(within(sheet).getByRole("link", { name: "People" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens Engineering to its places while you are in it, from the build to the race", () => {
    renderShell([team], "/app/car", "tab=aero");
    const sidebar = within(screen.getByTestId("app-sidebar"));
    for (const name of ["Build", "Versions", "Aero", "3D viewer", "Spec check", "Workshop", "Race"]) expect(sidebar.getByRole("link", { name })).toBeInTheDocument();
    expect(sidebar.getByRole("link", { name: "Aero" })).toHaveAttribute("aria-current", "page");
    expect(sidebar.getByRole("link", { name: "Race" })).toHaveAttribute("href", "/app/race");
    expect(sidebar.queryByRole("link", { name: "Money" })).toBeNull();
    const crumbs = within(screen.getByTestId("workspace-bar"));
    expect(crumbs.getByRole("navigation", { name: "Where you are" })).toHaveTextContent(/Team Alpha.*Engineering.*Aero/);
  });

  it("opens More in the sidebar on a press, and on its own on one of its pages", () => {
    renderShell();
    const sidebar = within(screen.getByTestId("app-sidebar"));
    fireEvent.click(sidebar.getByRole("button", { name: "More" }));
    expect(sidebar.getByRole("link", { name: "Chat" })).toBeInTheDocument();
    expect(sidebar.getByRole("link", { name: "People" })).toHaveAttribute("href", "/app/team");
  });

  it("names the presentation, and its place in Team, on its page", () => {
    renderShell([team], "/app/pitch");
    const sidebar = within(screen.getByTestId("app-sidebar"));
    expect(sidebar.getByRole("link", { name: "Presentation" })).toHaveAttribute("aria-current", "page");
    expect(within(screen.getByTestId("bottom-bar")).getByRole("link", { name: "Team" })).toHaveAttribute("aria-current", "page");
  });
});
