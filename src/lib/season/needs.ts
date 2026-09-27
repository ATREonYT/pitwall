import { teamDay } from "@/lib/season/catchup";
import { openMentions } from "@/lib/season/comments";
import { blockingFor, isOpen, memberById } from "@/lib/season/derive";
import type { Id, LinkRef, Season } from "@/lib/season/types";
import { warnings, type Warning } from "@/lib/season/warnings";
import { isObserver } from "@/lib/season/roles";

/** One thing on Today that is waiting on this person, with the one step that clears it. */
export type Need =
  | { id: string; kind: "waiting"; taskId: Id; key: string; name: string; title: string }
  | { id: string; kind: "stuck"; partId: Id; name: string | null; part: string; note: string }
  | { id: string; kind: "handover"; partId: Id; name: string; part: string; next: string }
  | { id: string; kind: "mention"; commentId: Id; on: LinkRef; pinned: boolean; name: string; text: string }
  | { id: string; kind: "checkin"; week: number }
  | { id: string; kind: "unowned"; count: number }
  | { id: string; kind: "warning"; warning: Warning };

/**
 * What needs this person, most pressing first: a teammate waiting on their work, a question put to
 * them in a comment, a teammate stuck, their own check-in, then the loose ends a manager answers for. It is the only list on
 * Today that carries a count, because it is the only one that asks something of the reader.
 * A member sees the warnings about their own tasks; a manager or teacher sees the team's.
 */
export function needsYou(season: Season, me: Id): Need[] {
  const role = season.members.find((member) => member.id === me)?.role ?? "member";
  const teacher = isObserver(role);
  const manager = role === "manager";
  const out: Need[] = [];

  if (!teacher) {
    for (const { task, waitsOn } of blockingFor(season, me)) {
      out.push({ id: `waiting-${task.id}`, kind: "waiting", taskId: waitsOn.id, key: waitsOn.key, name: memberById(season, task.assigneeId)?.name ?? "", title: task.title });
    }
  }
  // Someone named you in a comment on the work and is waiting for your answer.
  for (const comment of openMentions(season, me)) {
    const root = comment.replyTo ? season.comments.find((entry) => entry.id === comment.replyTo) : comment;
    out.push({ id: `mention-${comment.id}`, kind: "mention", commentId: comment.id, on: comment.on, pinned: Boolean(root?.pin), name: memberById(season, comment.authorId)?.name ?? "", text: comment.body });
  }
  for (const part of teamDay(season, me).stuck) {
    // Your own part being stuck is yours to say, not something asking for you.
    if (part.ownerId === me) continue;
    out.push({ id: `stuck-${part.id}`, kind: "stuck", partId: part.id, name: part.ownerId ? (memberById(season, part.ownerId)?.name ?? null) : null, part: part.name, note: part.stuck });
  }
  // A teammate parked one of your parts with a next step: yours to pick up where they stopped.
  for (const part of season.build.parts) {
    if (part.done || part.ownerId !== me || !part.handover || part.handover.byId === me) continue;
    out.push({ id: `handover-${part.id}`, kind: "handover", partId: part.id, name: memberById(season, part.handover.byId)?.name ?? "", part: part.name, next: part.next });
  }
  if (!teacher && !season.checkins.some((checkin) => checkin.memberId === me && checkin.week === season.team.week)) {
    out.push({ id: "checkin", kind: "checkin", week: season.team.week });
  }
  if (manager) {
    const unowned = season.tasks.filter((task) => isOpen(task) && task.assigneeId === null).length;
    if (unowned > 0) out.push({ id: "unowned", kind: "unowned", count: unowned });
  }
  const mine = new Set(season.tasks.filter((task) => task.assigneeId === me).map((task) => task.id));
  for (const warning of warnings(season)) {
    const own = warning.link.taskId !== undefined && mine.has(warning.link.taskId);
    if (!(manager || teacher || own)) continue;
    // The unowned count above already says this, and says it once.
    if (manager && warning.kind === "unowned_milestone_task") continue;
    out.push({ id: `warning-${warning.id}`, kind: "warning", warning });
  }
  return out;
}
