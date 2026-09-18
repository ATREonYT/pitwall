"use client";

/**
 * Change the query of the current URL in place. Next syncs `useSearchParams` with native
 * `history.replaceState`, so tabs and filters change without a server round trip.
 */
export function replaceQuery(updates: Record<string, string | null>) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(updates)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  // A null state lets Next copy its own history state in and sync the router; passing the current state would skip that.
  window.history.replaceState(null, "", url.pathname + (url.search ? url.search : "") + url.hash);
}
