import { beforeEach, describe, expect, it } from "vitest";
import { commentCount, mentionsIn, openMentions, threadsOn } from "@/lib/season/comments";
import { historyOf } from "@/lib/season/history";
import { useSeason } from "@/lib/season/store";
import type { Member } from "@/lib/season/types";

const DAY = 86_400_000;

/** Comments on the work: who they name, the threads they make, and what they ask of whom. */
describe("comments on the work", () => {
  beforeEach(() => useSeason.getState().reset());
  const state = () => useSeason.getState();
  const v4 = { type: "version", id: "v4" } as const;

  it("reads who a comment names, by full or first name in any case, but not inside an address", () => {
    const members: Member[] = [
      { id: "u-1", name: "Maya Cohen", email: "", role: "member", job: "", joinedWeek: 1 },
      { id: "u-2", name: "Noa", email: "", role: "member", job: "", joinedWeek: 1 },
      { id: "u-3", name: "Dan", email: "", role: "member", job: "", joinedWeek: 1 },
    ];
    expect(mentionsIn("@Maya Cohen can you check this", members)).toEqual(["u-1"]);
    expect(mentionsIn("@maya and @DAN, thoughts?", members).sort()).toEqual(["u-1", "u-3"]);
    expect(mentionsIn("mail dan@school.org about it", members)).toEqual([]);
    expect(mentionsIn("@Danny is not on the team", members)).toEqual([]);
  });

  it("keeps a thread's replies with it, oldest first, and counts what is still open", () => {
    const threads = threadsOn(state().season, v4);
    expect(threads.map((thread) => thread.root.id)).toEqual(["cm-1"]);
    expect(threads[0]!.replies.map((reply) => reply.id)).toEqual(["cm-2"]);
    expect(commentCount(state().season, v4)).toEqual({ total: 2, open: 1 });
    state().resolveThread("cm-1", true);
    expect(commentCount(state().season, v4)).toEqual({ total: 2, open: 0 });
  });

  it("asks the named person to answer until they reply after it or the thread is resolved", () => {
    // Noa named Alex on v4 this morning.
    expect(openMentions(state().season, "u-alex").map((comment) => comment.id)).toEqual(["cm-1"]);
    state().addComment({ on: v4, body: "Yes, 0.4 mm it is.", replyTo: "cm-1" });
    expect(openMentions(state().season, "u-alex")).toEqual([]);

    state().reset();
    state().resolveThread("cm-1", true);
    expect(openMentions(state().season, "u-alex")).toEqual([]);

    // Two weeks on, a mention nobody answered stops asking.
    state().reset();
    expect(openMentions(state().season, "u-alex", Date.now() + 15 * DAY)).toEqual([]);
  });

  it("names people from the text, never the writer, and puts a teammate's comment in the trail", () => {
    const comment = state().addComment({ on: { type: "part", id: "bp-halo" }, body: "@Noa @Alex is the halo at the rules size?", pin: null })!;
    expect(comment.mentions).toEqual(["u-noa"]);
    expect(comment.authorId).toBe("u-alex");
    expect(state().season.activity[0]).toMatchObject({ kind: "comment", link: { type: "part", id: "bp-halo" } });
    expect(state().addComment({ on: v4, body: "   " })).toBeNull();
  });

  it("lets a mentor comment without a line in the trail, which a mentor cannot write", () => {
    useSeason.setState((current) => ({ season: { ...current.season, members: current.season.members.map((member) => (member.id === "u-alex" ? { ...member, role: "mentor" } : member)) } }));
    const before = state().season.activity.length;
    expect(state().addComment({ on: v4, body: "Worth checking the endplate stiffness on the rig first." })).not.toBeNull();
    expect(state().season.activity.length).toBe(before);
  });

  it("takes a thread's replies with it when its first comment is deleted", () => {
    state().deleteComment("cm-1");
    expect(state().season.comments.some((comment) => comment.id === "cm-1" || comment.replyTo === "cm-1")).toBe(false);
    expect(state().season.comments.length).toBeGreaterThan(0);
  });

  it("turns a comment into a task that says where it came from, once, with the comment as its reason", () => {
    const task = state().commentToTask("cm-1", { title: "Thicken the front wing endplate by 0.4 mm", assigneeId: "u-noa", dueInDays: 3 })!;
    const { season } = state();
    expect(task.assigneeId).toBe("u-noa");
    expect(task.description).toContain("endplate flexed");
    expect(season.comments.find((comment) => comment.id === "cm-1")?.taskId).toBe(task.id);
    const history = historyOf(season, { type: "task", id: task.id });
    expect(history.filter((entry) => entry.kind === "created")).toHaveLength(1);
    expect(history[0]).toMatchObject({ text: expect.stringContaining("from a comment on v4"), why: expect.stringContaining("endplate flexed") });
  });
});
