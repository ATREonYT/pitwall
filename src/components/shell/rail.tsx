"use client";

import Link from "next/link";
import { IconChevronLeft, IconChevronRight, NAV_ICONS } from "@/components/ui/icons";
import { Wordmark } from "@/components/ui/wordmark";
import { cn } from "@/lib/cn";
import { messages } from "@/lib/messages";
import { RAIL_ITEMS, isActive, type NavItem } from "@/lib/nav";

export interface RailProps {
  pathname: string;
  expanded: boolean;
  onToggle: () => void;
}

/** Desktop left rail (≥1024px): 64px collapsed, 220px expanded (DESIGN.md §3). */
export function Rail({ pathname, expanded, onToggle }: RailProps) {
  const t = messages.nav;
  return (
    <nav
      aria-label={t.main}
      data-testid="rail"
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-bg-2 transition-[width] duration-200 ease-ui lg:flex",
        expanded ? "w-55" : "w-16",
      )}
    >
      <div className={cn("flex h-14 items-center border-b border-line", expanded ? "px-4" : "justify-center")}>
        <Wordmark compact={!expanded} />
      </div>
      <ul id="rail-sections" className="flex flex-1 flex-col gap-0.5 p-2">
        {RAIL_ITEMS.map((item) => (
          <li key={item.key}>
            <RailLink item={item} active={isActive(pathname, item.href)} expanded={expanded} />
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls="rail-sections"
        className="flex h-12 items-center justify-center border-t border-line text-muted transition-colors duration-150 hover:text-ink"
      >
        {expanded ? <IconChevronLeft /> : <IconChevronRight />}
        <span className="sr-only">{expanded ? t.collapseRail : t.expandRail}</span>
      </button>
    </nav>
  );
}

function RailLink({ item, active, expanded }: { item: NavItem; active: boolean; expanded: boolean }) {
  const Icon = NAV_ICONS[item.key];
  const label = messages.nav[item.key];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={expanded ? undefined : label}
      className={cn(
        "relative flex h-10 items-center gap-3 rounded-sm text-14 font-medium transition-colors duration-150",
        expanded ? "px-2.5" : "justify-center px-0",
        active ? "text-ink before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:bg-accent" : "text-muted hover:text-ink",
      )}
    >
      <Icon className="shrink-0" />
      <span className={expanded ? "truncate" : "sr-only"}>{label}</span>
    </Link>
  );
}
