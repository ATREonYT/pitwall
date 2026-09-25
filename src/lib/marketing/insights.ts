/**
 * What the marketing department can learn from the numbers it already has, worked out here rather
 * than asked of a model: growth, engagement, what kind of post works, whether the cadence the plan
 * promised is being kept, and whether sponsors are getting what they were promised. Every figure
 * on the screen traces back to a line in this file.
 */
import type { ChannelWeek, Post, PostKind, Season, SocialChannel, Sponsor } from "@/lib/season/types";

export interface Growth {
  followers: number;
  /** Followers gained in the latest week. */
  gained: number;
  /** Average gain per week over the whole run. */
  perWeek: number;
  /** Weeks until the target at the current rate, or null when the rate is zero or the target is met. */
  weeksToTarget: number | null;
}

export function growth(channel: SocialChannel, target: number): Growth {
  const weeks = [...channel.weeks].sort((a, b) => a.week - b.week);
  const latest = weeks[weeks.length - 1];
  const first = weeks[0];
  if (!latest || !first) return { followers: 0, gained: 0, perWeek: 0, weeksToTarget: null };
  const previous = weeks[weeks.length - 2];
  const gained = previous ? latest.followers - previous.followers : latest.followers;
  const span = Math.max(1, latest.week - first.week);
  const perWeek = weeks.length > 1 ? (latest.followers - first.followers) / span : latest.followers;
  const remaining = target - latest.followers;
  return {
    followers: latest.followers,
    gained,
    perWeek: Math.round(perWeek * 10) / 10,
    weeksToTarget: remaining <= 0 || perWeek <= 0 ? null : Math.ceil(remaining / perWeek),
  };
}

/** Interactions as a share of reach, which is the rate the channel itself reports. */
export function engagementRate(week: ChannelWeek): number {
  return week.reach > 0 ? week.interactions / week.reach : 0;
}

export interface KindSummary {
  kind: PostKind;
  posts: number;
  /** Mean reach per post of this kind, from posts with a figure. */
  reach: number;
  rate: number;
}

/** Which kind of post earns its keep, from the posts that have their figures back. */
export function byKind(posts: Post[]): KindSummary[] {
  const kinds = new Map<PostKind, { posts: number; reach: number; interactions: number }>();
  for (const post of posts) {
    if (post.status !== "posted" || post.reach === undefined) continue;
    const entry = kinds.get(post.kind) ?? { posts: 0, reach: 0, interactions: 0 };
    entry.posts += 1;
    entry.reach += post.reach;
    entry.interactions += post.interactions ?? 0;
    kinds.set(post.kind, entry);
  }
  return [...kinds.entries()]
    .map(([kind, entry]) => ({ kind, posts: entry.posts, reach: Math.round(entry.reach / entry.posts), rate: entry.reach > 0 ? entry.interactions / entry.reach : 0 }))
    .sort((a, b) => b.reach - a.reach);
}

export interface Cadence {
  promised: number;
  /** Posts per week actually made, over the weeks with figures. */
  actual: number;
  /** Weeks that fell short of the promise. */
  short: number[];
}

export function cadence(channel: SocialChannel, promised: number): Cadence {
  const weeks = channel.weeks;
  const total = weeks.reduce((sum, week) => sum + week.posts, 0);
  return {
    promised,
    actual: weeks.length ? Math.round((total / weeks.length) * 10) / 10 : 0,
    short: weeks.filter((week) => week.posts < promised).map((week) => week.week),
  };
}

export interface SponsorDelivery {
  sponsor: Sponsor;
  promised: number;
  delivered: number;
  /** A sponsor that has paid or given and is still owed something is the one to chase first. */
  owed: boolean;
}

/** What each sponsor was promised against what they have had, from the obligations in Money. */
export function sponsorDelivery(season: Season): SponsorDelivery[] {
  return season.sponsors
    .filter((sponsor) => sponsor.stage === "pledged" || sponsor.stage === "received")
    .map((sponsor) => {
      const delivered = sponsor.obligations.filter((obligation) => obligation.done).length;
      return { sponsor, promised: sponsor.obligations.length, delivered, owed: sponsor.stage === "received" && delivered < sponsor.obligations.length };
    })
    .sort((a, b) => Number(b.owed) - Number(a.owed) || a.delivered / Math.max(1, a.promised) - b.delivered / Math.max(1, b.promised));
}

export interface PhaseProgress {
  phase: Season["marketing"]["objectives"][number]["phase"];
  done: number;
  total: number;
}

export function phaseProgress(season: Season): PhaseProgress[] {
  const order: PhaseProgress["phase"][] = ["awareness", "engagement", "sponsorship", "event"];
  return order.map((phase) => {
    const items = season.marketing.objectives.filter((objective) => objective.phase === phase);
    return { phase, done: items.filter((objective) => objective.done).length, total: items.length };
  });
}

/**
 * The next things to do, in the order they matter, from the numbers alone. Each one names the
 * evidence it rests on so nobody has to take it on trust.
 */
export type Nudge = { kind: "cadence"; weeks: number[] } | { kind: "sponsorOwed"; sponsorId: string } | { kind: "bestKind"; postKind: PostKind } | { kind: "target"; weeks: number } | { kind: "unowned"; count: number };

export function nudges(season: Season, target: number): Nudge[] {
  const out: Nudge[] = [];
  const channel = season.marketing.channels[0];
  if (channel) {
    const pace = cadence(channel, season.marketing.cadence);
    if (pace.short.length > 0) out.push({ kind: "cadence", weeks: pace.short });
  }
  const owed = sponsorDelivery(season).find((entry) => entry.owed);
  if (owed) out.push({ kind: "sponsorOwed", sponsorId: owed.sponsor.id });
  const best = byKind(season.marketing.posts).find((entry) => entry.posts >= 2);
  if (best) out.push({ kind: "bestKind", postKind: best.kind });
  if (channel) {
    const rate = growth(channel, target);
    if (rate.weeksToTarget !== null) out.push({ kind: "target", weeks: rate.weeksToTarget });
  }
  const unowned = season.marketing.posts.filter((post) => post.status !== "posted" && post.ownerId === null).length;
  if (unowned > 0) out.push({ kind: "unowned", count: unowned });
  return out;
}

export interface Beyond {
  /** Average share of views from non-followers, over the posts that have it. */
  averagePct: number;
  count: number;
  best: Post | null;
}

/**
 * How far past its followers the team reaches: the average non-follower share of its posts, and
 * the post that reached furthest. Null until at least one post has the figure.
 */
export function beyondFollowers(posts: readonly Post[]): Beyond | null {
  const measured = posts.filter((post) => post.status === "posted" && typeof post.nonFollowerPct === "number");
  if (measured.length === 0) return null;
  const averagePct = Math.round(measured.reduce((sum, post) => sum + post.nonFollowerPct!, 0) / measured.length);
  const best = measured.reduce<Post | null>((top, post) => (!top || post.nonFollowerPct! > top.nonFollowerPct! ? post : top), null);
  return { averagePct, count: measured.length, best };
}
