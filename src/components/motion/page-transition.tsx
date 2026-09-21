"use client";

import { motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Sections arrive with a short fade and lift. Nothing animates out: the old screen is replaced the
 * moment the new one is ready, so a click never leaves an empty frame behind.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  if (reduced) return <>{children}</>;
  return (
    <motion.div key={pathname} initial={{ opacity: 0, transform: "translateY(4px)" }} animate={{ opacity: 1, transform: "translateY(0px)" }} transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }} className="flex flex-1 flex-col">
      {children}
    </motion.div>
  );
}
