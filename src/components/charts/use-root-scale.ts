"use client";

import { useEffect, useState } from "react";

/**
 * How much bigger the root type is than the 16px baseline. Charts are drawn in SVG pixels, which
 * do not follow rem on their own, so they multiply their geometry by this to stay in proportion
 * with the rest of the interface on a large monitor.
 */
export function useRootScale(): number {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const read = () => {
      const size = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      setScale(Number.isFinite(size) && size > 0 ? size / 16 : 1);
    };
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  return scale;
}
