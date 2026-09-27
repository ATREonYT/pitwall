"use client";

import { Bot, Search } from "lucide-react";
import { useRouter } from "@/lib/workspace-navigation";
import { useEffect, useMemo, useState } from "react";
import { NAV_ICONS, SECTION_ICONS } from "@/components/shell/nav-icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { askHref, engineerSuggestions, useCanAsk } from "@/components/workspace/race-engineer";
import { fill, messages } from "@/lib/messages";
import { AREA_SECTIONS, RAIL_ITEMS } from "@/lib/nav";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { lettersOn } from "@/lib/season/prefs";
import { cn } from "@/lib/utils";
import { ClipboardPen, Plus } from "lucide-react";

const t = messages.workspace.command;
const a = messages.screens.today.ask;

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
 *
 * It is also where the race engineer is asked. Anything typed can be sent to it as a question, and
 * the Ask button opens the menu ready for one, with two questions about the team's own car. A
 * question opens the rules check with it typed in, so nothing is spent until it is sent there.
 */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const asking = useUi((state) => state.ask);
  const canAsk = useCanAsk();
  const season = useSeason((state) => state.season);

  const openDrawer = useUi((state) => state.open);
  const commands = useMemo<Command[]>(
    () => [
      { id: "new-task", label: t.newTask, hint: "c", icon: Plus, run: () => openDrawer({ kind: "new-task" }) },
      { id: "checkin", label: t.checkin, icon: ClipboardPen, run: () => openDrawer({ kind: "checkin" }) },
      ...RAIL_ITEMS.map((item) => ({
        id: item.key,
        label: `${t.goTo} ${messages.nav[item.key]}`,
        hint: `g ${item.shortcut}`,
        icon: NAV_ICONS[item.key],
        run: () => router.push(item.href),
      })),
      // Engineering's places inside the car's page, so the aero or the rules check can be found by name.
      ...AREA_SECTIONS.engineering
        .filter((section) => section.tab !== null)
        .map((section) => ({
          id: `section-${section.key}`,
          label: `${t.goTo} ${messages.nav.sections[section.key]}`,
          icon: SECTION_ICONS[section.key],
          run: () => router.push(section.href),
        })),
    ],
    [router, openDrawer],
  );
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const question = query.trim();
    const ask: Command[] = canAsk && question.length >= 3 ? [{ id: "ask", label: fill(a.askThis, { question }), icon: Bot, run: () => router.push(askHref(question)) }] : [];
    if (asking) {
      const suggested: Command[] = question ? [] : engineerSuggestions(season).map((text, index) => ({ id: `suggested-${index}`, label: text, icon: Bot, run: () => router.push(askHref(text)) }));
      return [...ask, ...suggested];
    }
    return [...(q ? commands.filter((command) => command.label.toLowerCase().includes(q)) : commands), ...ask];
  }, [commands, query, asking, canAsk, season, router]);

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
      <DialogContent className="top-[18%] translate-y-0 gap-0 overflow-hidden rounded-md p-0 sm:max-w-lg" showCloseButton={false}>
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
            placeholder={asking ? a.placeholder : canAsk ? t.placeholderAsk : t.placeholder}
            aria-label={asking ? a.button : t.title}
            className="placeholder:text-muted-foreground h-12 w-full bg-transparent text-sm outline-none"
          />
          <kbd className="label-mono text-muted-foreground rounded border px-1.5 py-0.5 text-[0.6875rem]">esc</kbd>
        </div>
        <ul role="listbox" aria-label={asking ? a.button : t.title} className="max-h-72 overflow-y-auto py-1">
          {matches.length === 0 ? <li className="text-muted-foreground px-4 py-3 text-sm">{asking ? a.placeholder : t.empty}</li> : null}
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
                {command.hint ? <kbd className="label-mono text-muted-foreground text-[0.6875rem]">{command.hint}</kbd> : null}
              </li>
            );
          })}
        </ul>
        {asking ? <p className="text-muted-foreground border-t px-4 py-2.5 text-xs text-pretty">{a.note}</p> : null}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Wires ⌘K / Ctrl+K, "c" for a new task and the "g then letter" sequences, and renders the one
 * command menu. Mounted once by the shell; `SearchButton` opens it from anywhere.
 */
export function CommandKeys() {
  const router = useRouter();
  const open = useUi((state) => state.palette);
  const setOpen = useUi((state) => state.setPalette);
  const openDrawer = useUi((state) => state.open);

  useEffect(() => {
    let pendingG = false;
    let timer = 0;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(!useUi.getState().palette);
        return;
      }
      // Single letters only when this person has them on (Settings, Keyboard).
      if (typing || event.metaKey || event.ctrlKey || event.altKey || !lettersOn()) return;
      if (event.key === "c" && !pendingG) {
        event.preventDefault();
        openDrawer({ kind: "new-task" });
        return;
      }
      if (event.key === "g") {
        pendingG = true;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => (pendingG = false), 1200);
        return;
      }
      if (pendingG) {
        const item = RAIL_ITEMS.find((entry) => entry.shortcut === event.key.toLowerCase());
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
  }, [router, openDrawer, setOpen]);

  return <CommandPalette open={open} onOpenChange={setOpen} />;
}

/** Opens the command menu: the search row in the sidebar, or an icon in the phone header. */
export function SearchButton({ variant }: { variant: "sidebar" | "icon" }) {
  const setOpen = useUi((state) => state.setPalette);
  if (variant === "icon") {
    return (
      <button type="button" onClick={() => setOpen(true)} aria-label={t.button} className="text-muted-foreground hover:text-foreground inline-flex size-9 items-center justify-center rounded-sm">
        <Search className="size-4" aria-hidden="true" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="text-muted-foreground hover:text-foreground hover:bg-sidebar-accent group-data-[collapsible=icon]:justify-center flex h-8 w-full items-center gap-2 rounded-sm border px-2 text-[0.875rem] transition-colors group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:px-0"
    >
      <Search className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="flex-1 text-left group-data-[collapsible=icon]:hidden">{t.button}</span>
      <kbd className="label-mono text-[0.6875rem] group-data-[collapsible=icon]:hidden">⌘K</kbd>
    </button>
  );
}
