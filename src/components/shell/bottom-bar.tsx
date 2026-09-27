"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { useState } from "react";
import { AREA_ICONS, NAV_ICONS } from "@/components/shell/nav-icons";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { messages } from "@/lib/messages";
import { AREAS, BAR_AREAS, MORE_ITEMS, activeArea, isActive } from "@/lib/nav";
import { cn } from "@/lib/utils";

const itemClasses = "relative flex h-full w-full flex-col items-center justify-center gap-1 transition-colors duration-150 text-muted-foreground";

/**
 * Phone navigation: Today · Plan · Engineering · Team · More, 56px plus the safe area (SPEC §3).
 * The same five places as the desktop rail; More opens a sheet with the chat, the people and the
 * settings.
 */
export function BottomBar({ pathname, className }: { pathname: string; className?: string }) {
  const t = messages.nav;
  const [moreOpen, setMoreOpen] = useState(false);
  const area = activeArea(pathname);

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
      <nav aria-label={t.main} data-testid="bottom-bar" className={cn("pb-safe bg-background/95 fixed inset-x-0 bottom-0 z-40 backdrop-blur-[2px]", className)}>
        <ul className="grid h-14 grid-cols-5">
          {BAR_AREAS.map((key) => {
            const Icon = AREA_ICONS[key];
            const active = area === key;
            return (
              <li key={key}>
                <Link href={AREAS.find((entry) => entry.key === key)!.href!} aria-current={active ? "page" : undefined} className={cn(itemClasses, active && "text-brand-foreground")}>
                  {active ? <span className="bg-cobalt absolute inset-x-5 top-0 h-0.5 rounded-full" aria-hidden="true" /> : null}
                  <Icon className="relative size-5" />
                  <span className="relative max-w-full truncate px-0.5 text-[0.6875rem] font-medium">{t.areas[key]}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setMoreOpen(true)} aria-expanded={moreOpen} aria-haspopup="dialog" className={cn(itemClasses, (moreOpen || area === "more") && "text-brand-foreground")}>
              {area === "more" ? <span className="bg-cobalt absolute inset-x-5 top-0 h-0.5 rounded-full" aria-hidden="true" /> : null}
              <MoreHorizontal className="size-5" />
              <span className="text-[0.6875rem] font-medium">{t.more}</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
