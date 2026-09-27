import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Comments } from "@/components/workspace/comments";
import { History } from "@/components/workspace/history";
import { useSeason } from "@/lib/season/store";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/car", useSearchParams: () => new URLSearchParams() }));

const v4 = { type: "version", id: "v4" } as const;
const halo = { type: "part", id: "bp-halo" } as const;
const asRole = (role: "teacher" | "mentor" | "member") => useSeason.setState((state) => ({ season: { ...state.season, members: state.season.members.map((member) => (member.id === state.season.me ? { ...member, role } : member)) } }));

describe("Comments beside the work", () => {
  beforeEach(() => useSeason.getState().reset());

  it("shows each thread with its replies and its point on the car, and says who reads them", () => {
    render(<Comments on={v4} />);
    const thread = screen.getByText(/endplate flexed/).closest("li")!;
    expect(within(thread).getByText("Point 1")).toBeInTheDocument();
    expect(within(thread).getByText(/0.4 mm puts about 0.3 g on/)).toBeInTheDocument();
    expect(screen.getByText("Everyone on the team reads comments, teachers and mentors included.")).toBeInTheDocument();
  });

  it("offers the team's names after @, and sends with Ctrl and Enter", () => {
    render(<Comments on={halo} />);
    const box = screen.getByRole("textbox", { name: "Add a comment" });
    fireEvent.change(box, { target: { value: "@No" } });
    const listbox = screen.getByRole("listbox", { name: "People on the team" });
    expect(within(listbox).getByRole("option", { name: /Noa/ })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(box, { key: "Enter" });
    expect(box).toHaveValue("@Noa ");
    fireEvent.change(box, { target: { value: "@Noa is the halo at the rules size?" } });
    fireEvent.keyDown(box, { key: "Enter", ctrlKey: true });
    expect(box).toHaveValue("");
    const sent = useSeason.getState().season.comments.at(-1)!;
    expect(sent).toMatchObject({ on: halo, body: "@Noa is the halo at the rules size?", mentions: ["u-noa"], authorId: "u-alex" });
    // The name reads as a name in the thread.
    expect(screen.getByText("@Noa", { selector: "strong" })).toBeInTheDocument();
  });

  it("folds a resolved thread to one line that still opens", () => {
    render(<Comments on={v4} />);
    fireEvent.click(screen.getByRole("button", { name: "Resolve" }));
    expect(screen.queryByText(/0.4 mm puts about 0.3 g on/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Resolved by Alex/ }));
    expect(screen.getByText(/0.4 mm puts about 0.3 g on/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reopen" })).toBeInTheDocument();
  });

  it("turns a comment into a task for the person it named", () => {
    render(<Comments on={v4} />);
    fireEvent.click(screen.getByRole("button", { name: "Make it a task" }));
    const form = screen.getByRole("textbox", { name: "The task" }).closest("form")!;
    // The comment without its @names, cut to a title's length.
    expect((within(form).getByRole("textbox", { name: "The task" }) as HTMLInputElement).value).toMatch(/^The front wing's endplate flexed on the rig at 20 m\/s\. can we go .+…$/);
    // Noa wrote it and named Alex, so it is for Alex until someone says otherwise.
    expect(within(form).getByRole("combobox", { name: "For" })).toHaveValue("u-alex");
    fireEvent.click(within(form).getByRole("button", { name: "Make it a task" }));
    const task = useSeason.getState().season.tasks[0]!;
    expect(screen.getByRole("button", { name: `Became ${task.key}` })).toBeInTheDocument();
  });

  it("lets a teacher or mentor comment and reply, but not resolve or make work", () => {
    asRole("mentor");
    render(<Comments on={v4} />);
    expect(screen.queryByRole("button", { name: "Resolve" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Make it a task" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reply" })).toBeInTheDocument();
    expect(screen.getByText(/You can comment on the team's work/)).toBeInTheDocument();
  });

  it("asks for words for a point picked on the car, and can let it go", () => {
    const cancel = vi.fn();
    render(<Comments on={v4} pin={{ point: [0, 0, 0], normal: [0, 1, 0] }} onPinCancel={cancel} />);
    const box = screen.getByRole("textbox", { name: "Comment on this point of the car" });
    expect(box).toHaveFocus();
    fireEvent.click(screen.getAllByRole("button", { name: "Cancel" })[0]!);
    expect(cancel).toHaveBeenCalled();
  });
});

describe("History beside the work", () => {
  beforeEach(() => useSeason.getState().reset());

  it("lists what changed and who changed it, with the reason under it", () => {
    render(<History on={{ type: "task", id: "t-5" }} />);
    expect(screen.getByText("Alex moved FR-9 to Blocked")).toBeInTheDocument();
    expect(screen.getByText("No CNC slot until FR-12 is booked with Northgate.")).toBeInTheDocument();
  });

  it("shows the newest few and the rest on asking", () => {
    for (const status of ["doing", "todo", "doing", "todo", "doing"] as const) useSeason.getState().setTaskStatus("t-2", status);
    render(<History on={{ type: "task", id: "t-2" }} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Show all 5" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });

  it("says so when nothing has happened yet", () => {
    render(<History on={{ type: "task", id: "t-11" }} />);
    expect(screen.getByText("Nothing has changed since it was made.")).toBeInTheDocument();
  });
});
