"use client";

import { BookOpen, ChevronRight, Flag, Layers, ListTodo, MessageSquare, Paperclip, Timer, TrendingDown, TrendingUp, Wrench, type LucideIcon } from "lucide-react";
import { useOpenLink } from "@/components/workspace/open-link";
import { messages } from "@/lib/messages";
import { connectionsOf, type Connection, type ConnectionKind } from "@/lib/season/connections";
import { useSeason } from "@/lib/season/store";
import type { LinkRef } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";
import { useRouter } from "@/lib/workspace-navigation";

const t = messages.workspace.connected;

const ICONS: Record<ConnectionKind, LucideIcon> = {
  part: Wrench,
  version: Layers,
  run: Timer,
  gain: TrendingDown,
  task: ListTodo,
  comments: MessageSquare,
  evidence: Paperclip,
  handbook: BookOpen,
  milestone: Flag,
};

function Chip({ item, onPick }: { item: Connection; onPick: (item: Connection) => void }) {
  const Icon = item.kind === "gain" && !item.faster ? TrendingUp : ICONS[item.kind];
  return (
    <button type="button" onClick={() => onPick(item)} title={item.title} className="hover:bg-accent/60 hover:border-border inline-flex h-7 max-w-full min-w-0 items-center gap-1.5 rounded-full border border-border/70 px-2.5 text-xs transition-colors">
      <Icon className={cn("size-3.5 shrink-0", item.kind === "gain" && item.faster ? "text-cobalt" : "text-muted-foreground")} aria-hidden="true" />
      <span className={cn("truncate font-medium", item.kind === "gain" && "num", item.kind === "gain" && item.faster && "text-cobalt")}>{item.label}</span>
      {item.detail ? <span className="text-muted-foreground shrink-0">{item.detail}</span> : null}
    </button>
  );
}

/**
 * What the thing on screen is connected to, a click from each: the path a change takes to the
 * clock (front wing, the version that changed it, its best run, the time it gained), then the
 * work and the talk around it (tasks, comments, evidence, handbook pages).
 */
export function Connected({ on, heading = false, className }: { on: LinkRef; /** Its own small title, for a drawer. */ heading?: boolean; className?: string }) {
  const season = useSeason((state) => state.season);
  const close = useUi((state) => state.close);
  const openLink = useOpenLink();
  const router = useRouter();
  const { chain, around } = connectionsOf(season, on);
  if (chain.length + around.length === 0) return null;

  const pick = (item: Connection) => {
    if (item.kind === "comments") {
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      return document.getElementById(`comments-${on.type}-${on.id}`)?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
    if (item.link) {
      // A page replaces the drawer; a drawer opens in its place.
      if (item.link.type === "version") close();
      return openLink(item.link);
    }
    if (item.href) {
      close();
      router.push(item.href);
    }
  };

  return (
    <nav aria-label={t.label} className={cn("flex flex-col gap-1.5", className)}>
      {heading ? <span className="col-head">{t.title}</span> : null}
      {chain.length > 0 ? (
        <ol className="flex flex-wrap items-center gap-1">
          {chain.map((item, index) => (
            <li key={item.key} className="flex min-w-0 items-center gap-1">
              {index > 0 ? <ChevronRight className="text-muted-foreground/70 size-3.5 shrink-0" aria-hidden="true" /> : null}
              <Chip item={item} onPick={pick} />
            </li>
          ))}
        </ol>
      ) : null}
      {around.length > 0 ? (
        <ul className="flex flex-wrap items-center gap-1">
          {around.map((item) => (
            <li key={item.key} className="flex min-w-0">
              <Chip item={item} onPick={pick} />
            </li>
          ))}
        </ul>
      ) : null}
    </nav>
  );
}
