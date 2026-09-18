"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { messages } from "@/lib/messages";
import { RAIL_ITEMS } from "@/lib/nav";
import { cn } from "@/lib/utils";

const t = messages.workspace.command;

interface Command {
  id: string;
  label: string;
  hint?: string;
  run: () => void;
  icon?: React.ComponentType<{ className?: string }>;
}

/**
 * The command menu, opened with ⌘K or Ctrl+K, and "g" then a letter to jump to a section,
 * the way Linear does it. Every section is reachable from here; actions arrive with their tickets.
 */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const commands = useMemo<Command[]>(
    () =>
      RAIL_ITEMS.map((item) => ({
        id: item.key,
        label: `${t.goTo} ${messages.nav[item.key]}`,
        hint: `g ${messages.nav[item.key][0]?.toLowerCase()}`,
        icon: NAV_ICONS[item.key],
        run: () => router.push(item.href),
      })),
    [router],
  );
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? commands.filter((command) => command.label.toLowerCase().includes(q)) : commands;
  }, [commands, query]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  function choose(command: Command) {
    onOpenChange(false);
    command.run();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[18%] translate-y-0 gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg" showCloseButton={false}>
        <DialogTitle className="sr-only">{t.title}</DialogTitle>
        <DialogDescription className="sr-only">{t.description}</DialogDescription>
        <div className="flex items-center gap-2 border-b px-4">
          <Search className="text-muted-foreground size-4" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((index) => Math.min(matches.length - 1, index + 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((index) => Math.max(0, index - 1));
              } else if (event.key === "Enter" && matches[active]) {
                choose(matches[active]);
              }
            }}
            placeholder={t.placeholder}
            aria-label={t.title}
            className="placeholder:text-muted-foreground h-12 w-full bg-transparent text-sm outline-none"
          />
          <kbd className="label-mono text-muted-foreground rounded border px-1.5 py-0.5 text-[10px]">esc</kbd>
        </div>
        <ul role="listbox" aria-label={t.title} className="max-h-72 overflow-y-auto py-1">
          {matches.length === 0 ? <li className="text-muted-foreground px-4 py-3 text-sm">{t.empty}</li> : null}
          {matches.map((command, index) => {
            const Icon = command.icon;
            return (
              <li
                key={command.id}
                role="option"
                aria-selected={index === active}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(command)}
                className={cn("flex h-10 cursor-pointer items-center gap-3 px-4 text-sm", index === active && "bg-accent/60")}
              >
                {Icon ? <Icon className="text-muted-foreground size-4" /> : null}
                <span className="flex-1">{command.label}</span>
                {command.hint ? <kbd className="label-mono text-muted-foreground text-[10px]">{command.hint}</kbd> : null}
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/** Wires ⌘K / Ctrl+K and the "g then letter" sequences. Renders the palette. */
export function CommandKeys() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let pendingG = false;
    let timer = 0;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
        return;
      }
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "g") {
        pendingG = true;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => (pendingG = false), 1200);
        return;
      }
      if (pendingG) {
        const item = RAIL_ITEMS.find((entry) => messages.nav[entry.key][0]?.toLowerCase() === event.key.toLowerCase());
        pendingG = false;
        if (item) {
          event.preventDefault();
          router.push(item.href);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [router]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:text-foreground hover:bg-accent/60 hidden h-8 items-center gap-2 rounded-lg border px-2.5 text-xs transition-colors md:inline-flex"
      >
        <Search className="size-3.5" aria-hidden="true" />
        <span>{t.button}</span>
        <kbd className="label-mono text-[10px]">⌘K</kbd>
      </button>
      <button type="button" onClick={() => setOpen(true)} aria-label={t.button} className="text-muted-foreground hover:text-foreground inline-flex size-9 items-center justify-center rounded-lg md:hidden">
        <Search className="size-4" aria-hidden="true" />
      </button>
      <CommandPalette open={open} onOpenChange={setOpen} />
    </>
  );
}
