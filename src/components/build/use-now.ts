"use client";

import { useEffect, useState } from "react";

/**
 * The time now, refreshed every half minute, or null until the page is running in the browser: a
 * clock read on the server would disagree with the one in the browser and break hydration.
 */
export function useNow(every = 30_000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(timer);
  }, [every]);
  return now;
}
