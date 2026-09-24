/**
 * When this person was last here, kept in this browser only: the start of "since you were last
 * here". A visit ends after half an hour away, so moving between screens or reloading keeps the
 * same catch-up, and coming back the next day starts a new one. No server, no tracking.
 */
const KEY = "pitwall.seen";
export const VISIT_GAP_MS = 30 * 60_000;

interface Seen {
  /** The last moment of the visit before this one. */
  previous: number;
  /** The last moment of this visit so far. */
  current: number;
}

function read(): Record<string, Seen> {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, Seen>) : {};
  } catch {
    return {};
  }
}

function write(all: Record<string, Seen>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage can be full or blocked; the catch-up then starts from the fallback every visit.
  }
}

/** Notes this moment as part of a visit and returns when the visit before it ended. */
export function visitSince(scope: string, now: number, fallback: number): number {
  const all = read();
  const seen = all[scope];
  if (!seen || !Number.isFinite(seen.previous) || !Number.isFinite(seen.current)) {
    all[scope] = { previous: fallback, current: now };
    write(all);
    return fallback;
  }
  const next = now - seen.current > VISIT_GAP_MS ? { previous: seen.current, current: now } : { previous: seen.previous, current: now };
  all[scope] = next;
  write(all);
  return next.previous;
}

/** Everything up to now has been read. */
export function markSeen(scope: string, now: number) {
  const all = read();
  all[scope] = { previous: now, current: now };
  write(all);
}
