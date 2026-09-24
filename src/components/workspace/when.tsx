"use client";

import { useNow } from "@/components/build/use-now";
import { whenText } from "@/lib/season/when";

/** How long ago something happened, filled in once the page runs in the browser so both clocks agree. */
export function When({ at }: { at: number }) {
  const now = useNow(60_000);
  return <span suppressHydrationWarning>{now === null ? "" : whenText(at, now)}</span>;
}
