"use client";

import { useEffect, useState } from "react";

/** Thin brand-coloured progress line along the top of the page. */
export function ScrollProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const root = document.documentElement;
      const max = root.scrollHeight - root.clientHeight;
      setProgress(max > 0 ? root.scrollTop / max : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <div aria-hidden="true" className="bg-brand pointer-events-none fixed top-0 left-0 z-60 h-[3px] origin-left transition-transform duration-100 ease-linear" style={{ width: "100%", transform: `scaleX(${progress})` }} />
  );
}
