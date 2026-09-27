import type { Comment, Id, LinkRef, Member, Season } from "@/lib/season/types";

/** How long a mention keeps asking to be answered before it is taken as seen. */
export const MENTION_DAYS = 14;
const DAY = 86_400_000;

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Who a comment names with @: a full name ("@Maya Cohen") or a first name ("@Maya"), in any case.
 * Longer names are tried first, so "@Maya Cohen" is never read as someone called Maya plus "Cohen".
 */
export function mentionsIn(body: string, members: readonly Member[]): Id[] {
  const found = new Set<Id>();
  const names = members.flatMap((member) => {
    const first = member.name.trim().split(/\s+/)[0] ?? "";
    return [member.name.trim(), first].filter(Boolean).map((name) => ({ id: member.id, name }));
  });
  names.sort((a, b) => b.name.length - a.name.length);
  let rest = body;
  for (const { id, name } of names) {
    const pattern = new RegExp(`(^|[^\\w@])@${escape(name)}(?![\\w])`, "gi");
    if (pattern.test(rest)) {
      found.add(id);
      rest = rest.replace(pattern, "$1");
    }
  }
  return [...found];
}

export const sameLink = (a: LinkRef | null | undefined, b: LinkRef | null | undefined) => Boolean(a && b && a.type === b.type && a.id === b.id);

export interface Thread {
  root: Comment;
  replies: Comment[];
}

/** The threads on one thing, oldest first, each with its replies in order. */
export function threadsOn(season: Season, on: LinkRef): Thread[] {
  const here = season.comments.filter((comment) => sameLink(comment.on, on));
  const roots = here.filter((comment) => !comment.replyTo).sort((a, b) => a.at - b.at);
  return roots.map((root) => ({ root, replies: here.filter((comment) => comment.replyTo === root.id).sort((a, b) => a.at - b.at) }));
}

/** Comments on one thing, and how many of its threads are still open. */
export function commentCount(season: Season, on: LinkRef): { total: number; open: number } {
  const threads = threadsOn(season, on);
  return { total: threads.reduce((sum, thread) => sum + 1 + thread.replies.length, 0), open: threads.filter((thread) => !thread.root.resolved).length };
}

/**
 * Comments that name this person and still wait on them: not theirs, in a thread nobody has
 * resolved, not answered by them since, and from the last two weeks. Replying or resolving is
 * what clears one, so it clears on every device at once.
 */
export function openMentions(season: Season, me: Id, now = Date.now()): Comment[] {
  return season.comments
    .filter((comment) => comment.mentions.includes(me) && comment.authorId !== me && now - comment.at < MENTION_DAYS * DAY)
    .filter((comment) => {
      const rootId = comment.replyTo ?? comment.id;
      const root = season.comments.find((entry) => entry.id === rootId);
      if (root?.resolved) return false;
      return !season.comments.some((entry) => entry.authorId === me && (entry.replyTo ?? entry.id) === rootId && entry.at > comment.at);
    })
    .sort((a, b) => b.at - a.at);
}
