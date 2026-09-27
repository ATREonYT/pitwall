"use client";

import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/lib/workspace-navigation";
import { cn } from "@/lib/utils";

export interface TabRowItem {
  key: string;
  label: string;
  icon?: LucideIcon;
  active: boolean;
  /** Another page: the item is a link. */
  href?: string;
  /** A view of this page: the item switches in place. */
  onSelect?: () => void;
}

/**
 * The row of places under a page's title. A row wider than the screen fades at the edge it runs
 * on under, with an arrow that moves it along, and the current place is scrolled into sight, so
 * nobody has to guess that the row can be dragged to find the rest.
 */
export function TabRow({ label, items, className }: { label: string; items: TabRowItem[]; className?: string }) {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ before: false, after: false });

  const measure = useCallback(() => {
    const element = row.current;
    if (!element) return;
    const before = element.scrollLeft > 2;
    const after = element.scrollLeft + element.clientWidth < element.scrollWidth - 2;
    setEdges((now) => (now.before === before && now.after === after ? now : { before, after }));
  }, []);

  useEffect(() => {
    const element = row.current;
    if (!element) return;
    measure();
    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    sized?.observe(element);
    element.addEventListener("scroll", measure, { passive: true });
    return () => {
      sized?.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, [measure]);

  const current = items.find((item) => item.active)?.key;
  useEffect(() => {
    const element = row.current;
    const here = element?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!element || !here) return;
    // Along the row only: the page itself must not jump.
    const start = here.offsetLeft - 24;
    const end = here.offsetLeft + here.offsetWidth + 24 - element.clientWidth;
    if (element.scrollLeft > start) element.scrollLeft = Math.max(0, start);
    else if (element.scrollLeft < end) element.scrollLeft = end;
    measure();
  }, [current, measure]);

  const move = (direction: 1 | -1) => {
    const element = row.current;
    if (!element) return;
    const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * Math.max(120, element.clientWidth * 0.6), behavior: still ? "auto" : "smooth" });
  };

  const itemClass = (active: boolean) =>
    cn(
      "relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
      active ? "text-foreground after:bg-foreground after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <nav aria-label={label} className={cn("tab-row border-hairline relative border-b", className)}>
      <div ref={row} className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => {
          const Icon = item.icon;
          const body = (
            <>
              {Icon ? <Icon className="size-3.5" aria-hidden="true" /> : null}
              {item.label}
            </>
          );
          return item.href && !item.onSelect ? (
            <Link key={item.key} href={item.href} aria-current={item.active ? "page" : undefined} className={itemClass(item.active)}>
              {body}
            </Link>
          ) : (
            <button key={item.key} type="button" onClick={item.onSelect} aria-current={item.active ? "page" : undefined} className={itemClass(item.active)}>
              {body}
            </button>
          );
        })}
      </div>
      {/* The arrows only move the row; every place in it is reachable with the keyboard as it is. */}
      {edges.before ? (
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => move(-1)} className="from-background via-background/90 text-muted-foreground hover:text-foreground absolute inset-y-0 left-0 flex w-10 items-center justify-start bg-gradient-to-r to-transparent">
          <ChevronLeft className="size-4" />
        </button>
      ) : null}
      {edges.after ? (
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => move(1)} className="from-background via-background/90 text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex w-10 items-center justify-end bg-gradient-to-l to-transparent">
          <ChevronRight className="size-4" />
        </button>
      ) : null}
    </nav>
  );
}
