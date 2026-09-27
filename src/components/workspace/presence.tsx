"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "@/lib/workspace-navigation";
import { Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { pollNow } from "@/lib/season/sync";
import { placeLabel, usePresence, type Here } from "@/lib/season/presence";
import { useSeason } from "@/lib/season/store";
import { useUi, type Drawer } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const p = messages.workspace.presence;

/** Where this person is, as a place: the thing open in a drawer first, then the car being looked at, then the screen. */
export function placeFor(pathname: string, params: URLSearchParams | null, drawer: Drawer, latestVersion: string | null): string {
  if (drawer?.kind === "task") return `task:${drawer.id}`;
  if (drawer?.kind === "part") return `part:${drawer.id}`;
  if (drawer?.kind === "run") return `run:${drawer.id}`;
  const version = /^\/app\/car\/v\/([a-z0-9-]+)/.exec(pathname)?.[1];
  if (version) return `car:${version}`;
  if (pathname === "/app/car" && params?.get("tab") === "viewer") {
    const shown = params.get("version") ?? latestVersion;
    if (shown) return `car:${shown}`;
  }
  const screen = pathname.split("/")[2] ?? "";
  return screen.replace(/[^a-z0-9-]/g, "").slice(0, 32);
}

/**
 * Tells the sync where this person is as they move about, so the next poll carries it, and asks
 * for that poll a moment later rather than at its usual time, so a teammate sees them arrive.
 */
export function PresenceTracker() {
  const pathname = usePathname();
  const params = useSearchParams();
  const drawer = useUi((state) => state.drawer);
  const latest = useSeason((state) => state.season.versions[0]?.id ?? null);
  const setPlace = usePresence((state) => state.setPlace);
  const place = placeFor(pathname, params, drawer, latest);
  useEffect(() => {
    setPlace(place);
    const timer = window.setTimeout(pollNow, 1500);
    return () => window.clearTimeout(timer);
  }, [place, setPlace]);
  return null;
}

/** Everyone else here now who is on the team, most recent first. */
function useOthers(): (Here & { name: string })[] {
  const others = usePresence((state) => state.others);
  const members = useSeason((state) => state.season.members);
  const me = useSeason((state) => state.season.me);
  return others.filter((entry) => entry.memberId !== me).flatMap((entry) => {
    const member = members.find((person) => person.id === entry.memberId);
    return member ? [{ ...entry, name: member.name }] : [];
  });
}

/** The faces of whoever else is in the workspace now, each saying where they are. */
export function PresenceStack({ className }: { className?: string }) {
  const season = useSeason((state) => state.season);
  const others = useOthers();
  if (others.length === 0) return null;
  const shown = others.slice(0, 3);
  return (
    <ul aria-label={p.label} className={cn("flex items-center", className)}>
      {shown.map((entry, index) => {
        const doing = fill(p.person, { name: entry.name, doing: placeLabel(season, entry.place) });
        return (
          <li key={entry.memberId} title={doing} className={cn("relative", index > 0 && "-ml-1.5")}>
            <Who name={entry.name} className="ring-background size-6 text-[0.625rem] ring-2" />
            <span className="bg-ok ring-background absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2" aria-hidden="true" />
            <span className="sr-only">{doing}</span>
          </li>
        );
      })}
      {others.length > shown.length ? <li className="text-muted-foreground ml-1.5 text-xs">{fill(p.more, { count: others.length - shown.length })}</li> : null}
    </ul>
  );
}

/** "Noa is viewing this", on the thing itself, while someone else has it open. */
export function HereNow({ place, className }: { place: string; className?: string }) {
  const others = useOthers().filter((entry) => entry.place === place);
  if (others.length === 0) return null;
  const names = others.map((entry) => entry.name);
  const text = names.length === 1 ? fill(p.isViewing, { name: names[0]! }) : fill(p.areViewing, { names: names.join(", ") });
  return (
    <span className={cn("text-ok bg-ok/10 inline-flex max-w-full items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-1 text-xs font-medium", className)} role="status">
      <span className="flex items-center">
        {others.slice(0, 3).map((entry, index) => (
          <Who key={entry.memberId} name={entry.name} className={cn("ring-background size-5 text-[0.5625rem] ring-2", index > 0 && "-ml-1")} />
        ))}
      </span>
      <span className="truncate">{text}</span>
    </span>
  );
}
