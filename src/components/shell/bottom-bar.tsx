"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { useState } from "react";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { messages } from "@/lib/messages";
import { BAR_ITEMS, MORE_ITEMS, MORE_KEYS, activeKey, isActive, type NavItem, type NavKey } from "@/lib/nav";
import { cn } from "@/lib/utils";

const itemClasses = "relative flex h-full w-full flex-col items-center justify-center gap-1 transition-colors duration-150 text-muted-foreground";

/** Phone navigation: Today · Plan · Car · Chat · More, 56px plus the safe area (SPEC §3). More opens a sheet. */
export function BottomBar({ pathname, className }: { pathname: string; className?: string }) {
  const t = messages.nav;
  const [moreOpen, setMoreOpen] = useState(false);
  const current = activeKey(pathname);
  const moreHoldsCurrent = current !== null && (MORE_KEYS as readonly NavKey[]).includes(current);

  return (
    <>
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="pb-safe" aria-describedby={undefined}>
          <SheetHeader>
            <SheetTitle>{t.moreSheet}</SheetTitle>
            <SheetDescription className="sr-only">{t.moreSheet}</SheetDescription>
          </SheetHeader>
          <ul className="flex flex-col px-2 pb-2">
            {MORE_ITEMS.map((item) => {
              const Icon = NAV_ICONS[item.key];
              const active = isActive(pathname, item.href);
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn("hover:bg-accent row-item flex h-12 items-center gap-3 px-3 text-[0.9375rem] font-medium", active ? "text-brand-foreground" : "text-foreground")}
                  >
                    <Icon className="size-5" />
                    {messages.nav[item.key]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
      <nav
        aria-label={t.main}
        data-testid="bottom-bar"
        className={cn("pb-safe bg-background/95 fixed inset-x-0 bottom-0 z-40 backdrop-blur-[2px]", className)}
      >
        <ul className="grid h-14 grid-cols-5">
          {BAR_ITEMS.map((item) => (
            <li key={item.key}>
              <BarLink item={item} active={isActive(pathname, item.href)} />
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              className={cn(itemClasses, (moreOpen || moreHoldsCurrent) && "text-brand-foreground")}
            >
              <MoreHorizontal className="size-5" />
              <span className="label-mono">{t.more}</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}

function BarLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = NAV_ICONS[item.key];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(itemClasses, active && "text-brand-foreground")}
    >
      {active ? <span className="bg-brand/15 absolute inset-x-2 inset-y-1 rounded-lg" aria-hidden="true" /> : null}
      <Icon className="relative size-5" />
      <span className="label-mono relative">{messages.nav[item.key]}</span>
    </Link>
  );
}
