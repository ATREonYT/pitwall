"use client";

import { CircleQuestionMark, Compass } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { useEffect } from "react";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { messages } from "@/lib/messages";
import { RAIL_ITEMS } from "@/lib/nav";
import { COMMANDS } from "@/lib/season/commands";
import { useUi } from "@/lib/season/ui-store";
import { lettersOn } from "@/lib/season/prefs";
import { tourHref, useTour } from "@/lib/tour";

const h = messages.workspace.help;

/**
 * One sheet that answers "where am I and what can I do here", on ? or the help button. It names
 * every section in a sentence rather than listing keys alone, because getting lost is a question
 * about the place, not about the keyboard.
 */
export function Shortcuts() {
  const open = useUi((state) => state.help);
  const setOpen = useUi((state) => state.setHelp);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (typing || event.metaKey || event.ctrlKey || event.altKey || !lettersOn()) return;
      if (event.key === "?") {
        event.preventDefault();
        setOpen(!useUi.getState().help);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogTitle className="page-title">{h.title}</DialogTitle>
        <DialogDescription className="text-muted-foreground text-sm">{h.description}</DialogDescription>

        <div className="grid gap-6 pt-1 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section className="flex flex-col gap-2">
            <h3 className="col-head">{h.sections}</h3>
            <ul className="flex flex-col">
              {RAIL_ITEMS.map((item) => {
                const Icon = NAV_ICONS[item.key];
                return (
                  <li key={item.key} className="row-item flex items-start gap-3 px-2 py-2">
                    <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="row-title">{messages.nav[item.key]}</div>
                      <p className="text-muted-foreground text-xs">{h.whatFor[item.key]}</p>
                    </div>
                    <kbd className="num text-muted-foreground bg-accent/70 shrink-0 rounded px-1.5 py-0.5 text-[0.625rem]">g {item.shortcut}</kbd>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-2">
              <h3 className="col-head">{h.tour}</h3>
              <p className="text-muted-foreground text-xs text-pretty">{h.tourBody}</p>
              <Button variant="outline" size="sm" className="self-start" asChild>
                <Link
                  href={tourHref(0)}
                  onClick={() => {
                    setOpen(false);
                    useTour.getState().start();
                  }}
                >
                  <Compass />
                  {h.tour}
                </Link>
              </Button>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="col-head">{h.keys}</h3>
              <ul className="flex flex-col gap-1.5">
                <Key combo="⌘ K" label={h.keyList.palette} />
                <Key combo="c" label={h.keyList.newTask} />
                <Key combo="g" label={h.keyList.goto} />
                <Key combo="?" label={h.keyList.help} />
                <Key combo="esc" label={h.keyList.escape} />
              </ul>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="col-head">{h.chat}</h3>
              <ul className="flex flex-col gap-1">
                {COMMANDS.map((command) => (
                  <li key={command.name} className="flex items-baseline gap-2 text-xs">
                    <span className="num text-brand-foreground shrink-0">/{command.name}</span>
                    <span className="text-muted-foreground text-pretty">{command.help}</span>
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground/70 text-xs">{h.chatNote}</p>
            </section>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Key({ combo, label }: { combo: string; label: string }) {
  return (
    <li className="flex items-baseline gap-2.5">
      <kbd className="num bg-accent/70 text-foreground/80 w-12 shrink-0 rounded px-1.5 py-0.5 text-center text-[0.625rem]">{combo}</kbd>
      <span className="text-muted-foreground text-xs">{label}</span>
    </li>
  );
}

/** The one place a mouse can reach the sheet above. */
export function HelpButton({ className }: { className?: string }) {
  const setHelp = useUi((state) => state.setHelp);
  return (
    <button type="button" onClick={() => setHelp(true)} aria-label={h.button} title={h.button} data-tour="help" className={className ?? "text-muted-foreground hover:text-foreground inline-flex size-9 items-center justify-center rounded-full"}>
      <CircleQuestionMark className="size-4" aria-hidden="true" />
    </button>
  );
}
