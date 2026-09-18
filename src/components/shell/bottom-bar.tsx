"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { messages } from "@/lib/messages";
import { BAR_ITEMS, MORE_ITEMS, MORE_KEYS, activeKey, isActive, type NavItem, type NavKey } from "@/lib/nav";
import { cn } from "@/lib/utils";

const itemClasses = "flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-150 text-muted-foreground";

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
          <ul className="grid grid-cols-2 gap-2 px-4 pb-4">
            {MORE_ITEMS.map((item) => {
              const Icon = NAV_ICONS[item.key];
              const active = isActive(pathname, item.href);
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "bg-card hover:bg-accent flex h-14 items-center gap-3 rounded-2xl border px-4 text-base font-medium",
                      active ? "text-primary border-primary/50" : "text-foreground",
                    )}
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
        className={cn("pb-safe fixed inset-x-3 bottom-3 z-40", className)}
      >
        <ul className="bg-sidebar/90 border-sidebar-border grid h-16 grid-cols-5 rounded-full border p-1.5 shadow-xl backdrop-blur-xl">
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
              className={cn(itemClasses, (moreOpen || moreHoldsCurrent) && "bg-sidebar-accent text-primary")}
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
      className={cn(itemClasses, active && "bg-sidebar-accent text-primary")}
    >
      <Icon className="size-5" />
      <span className="label-mono">{messages.nav[item.key]}</span>
    </Link>
  );
}
