"use client";

import Link from "next/link";
import { IconMore, NAV_ICONS } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { messages } from "@/lib/messages";
import { BAR_ITEMS, MORE_ITEMS, MORE_KEYS, activeKey, isActive, type NavItem, type NavKey } from "@/lib/nav";

export interface BottomBarProps {
  pathname: string;
  moreOpen: boolean;
  onMoreToggle: () => void;
  onNavigate: () => void;
}

const itemClasses = "flex h-full w-full flex-col items-center justify-center gap-1 border-t-2 transition-colors duration-150";

/** Phone bottom bar: Today · Plan · Car · Chat · More, 56px plus the safe area (SPEC §3, DESIGN.md §3). */
export function BottomBar({ pathname, moreOpen, onMoreToggle, onNavigate }: BottomBarProps) {
  const t = messages.nav;
  const current = activeKey(pathname);
  const moreHoldsCurrent = current !== null && (MORE_KEYS as readonly NavKey[]).includes(current);

  return (
    <>
      {moreOpen ? (
        <button type="button" aria-label={t.closeMore} onClick={onMoreToggle} className="fixed inset-0 z-30 bg-bg/60 lg:hidden" />
      ) : null}
      <div
        id="more-sheet"
        data-testid="more-sheet"
        role="region"
        aria-label={t.moreSheet}
        hidden={!moreOpen}
        className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] z-40 border-t border-line bg-line lg:hidden"
      >
        <ul className="grid grid-cols-2 gap-px">
          {MORE_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.key];
            const active = isActive(pathname, item.href);
            return (
              <li key={item.key} className="bg-panel">
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex h-14 items-center gap-3 px-4 text-15 font-medium", active ? "text-accent" : "text-ink")}
                >
                  <Icon />
                  {messages.nav[item.key]}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <nav aria-label={t.main} data-testid="bottom-bar" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-bg-2 pb-safe lg:hidden">
        <ul className="grid h-14 grid-cols-5">
          {BAR_ITEMS.map((item) => (
            <li key={item.key}>
              <BarLink item={item} active={isActive(pathname, item.href)} onClick={onNavigate} />
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={onMoreToggle}
              aria-expanded={moreOpen}
              aria-controls="more-sheet"
              className={cn(itemClasses, moreOpen || moreHoldsCurrent ? "border-accent text-accent" : "border-transparent text-muted")}
            >
              <IconMore />
              <span className="label-mono">{t.more}</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}

function BarLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick: () => void }) {
  const Icon = NAV_ICONS[item.key];
  return (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(itemClasses, active ? "border-accent text-accent" : "border-transparent text-muted")}
    >
      <Icon />
      <span className="label-mono">{messages.nav[item.key]}</span>
    </Link>
  );
}
