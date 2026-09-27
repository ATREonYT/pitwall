import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShareScreen } from "@/components/share/share-screen";
import { useSeason } from "@/lib/season/store";
import type { ShareLink } from "@/lib/share/links";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/share", useSearchParams: () => new URLSearchParams() }));

const link = (patch: Partial<ShareLink>): ShareLink => ({ id: "00000000-0000-4000-8000-0000000000c1", kind: "profile", token: "a".repeat(32), createdBy: "u-alex", createdAt: new Date().toISOString(), approvedBy: null, approvedAt: null, expiresAt: null, revokedAt: null, ...patch });
const asRole = (role: "manager" | "member" | "teacher") => useSeason.setState((state) => ({ season: { ...state.season, members: state.season.members.map((member) => (member.id === state.season.me ? { ...member, role } : member)) } }));
const withTeacher = () => useSeason.setState((state) => ({ season: { ...state.season, members: [...state.season.members, { id: "u-teacher", name: "Ms Rivera", email: "rivera@school.example", role: "teacher", job: "", joinedWeek: 1 }] } }));

describe("Share", () => {
  let calls: { method: string; body: unknown }[];
  let links: ShareLink[];
  beforeEach(() => {
    useSeason.getState().reset();
    calls = [];
    links = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: string, init?: RequestInit) => {
        const method = init?.method ?? "GET";
        if (method !== "GET") calls.push({ method, body: JSON.parse(String(init?.body)) });
        return Response.json(method === "GET" ? { links } : { link: links[0] });
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("says what is never shared, and asks for an adult on the team before any link", async () => {
    render(<ShareScreen />);
    expect(screen.getByText(/Nothing shared from here shows anyone's name/)).toBeInTheDocument();
    expect(await screen.findAllByText(/A teacher or mentor needs to be on the team/)).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Make a link" })).not.toBeInTheDocument();
  });

  it("lets the manager ask for a link, which waits for the adult to approve it", async () => {
    withTeacher();
    const { unmount } = render(<ShareScreen />);
    fireEvent.click((await screen.findAllByRole("button", { name: "Make a link" }))[0]!);
    await waitFor(() => expect(calls).toEqual([{ method: "POST", body: { team: useSeason.getState().season.team.id, kind: "profile" } }]));
    unmount();

    links = [link({})];
    asRole("teacher");
    render(<ShareScreen />);
    const block = (await screen.findByText("Waiting for a teacher or mentor to approve it")).closest("li")!;
    fireEvent.click(within(block).getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(calls.at(-1)).toEqual({ method: "PATCH", body: { team: useSeason.getState().season.team.id, id: links[0]!.id, action: "approve" } }));
  });

  it("shows a live link to copy, open or stop, and keeps a member to looking", async () => {
    withTeacher();
    links = [link({ approvedBy: "u-teacher", approvedAt: new Date().toISOString() })];
    asRole("member");
    render(<ShareScreen />);
    expect(await screen.findByText("Live")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute("href", `/s/${"a".repeat(32)}`);
    expect(screen.queryByRole("button", { name: "Stop sharing" })).not.toBeInTheDocument();
    expect(screen.getByText("The team manager or a teacher can make a link.")).toBeInTheDocument();
  });

  it("writes the weekly update and the race card from the season", () => {
    render(<ShareScreen />);
    expect(screen.getByRole("heading", { name: `${useSeason.getState().season.team.name}: week ${useSeason.getState().season.team.week}` })).toBeInTheDocument();
    const card = screen.getByRole("figure", { name: `Race card for ${useSeason.getState().season.team.name}` });
    expect(within(card).getByText("1.198")).toBeInTheDocument();
  });
});
