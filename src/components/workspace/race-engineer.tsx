"use client";

import { Bot } from "lucide-react";
import { minMassG } from "@/lib/car/engineering";
import { fill, messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";
import type { Season } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { teamRuleset } from "@/lib/spec/team";
import { isObserver } from "@/lib/season/roles";

const a = messages.screens.today.ask;

/** Two questions worth asking about this team's newest car, from its own rules and version. */
export function engineerSuggestions(season: Season): string[] {
  const version = season.versions[0]?.name;
  if (!version) return [];
  const second = minMassG(teamRuleset(season)) !== null ? a.ballast : a.closest;
  return [fill(a.legal, { version }), fill(second, { version })];
}

/**
 * Where a question goes: the rules check on the newest version, with the question waiting to be
 * sent, so nothing is spent until the person presses the button there.
 */
export function askHref(question: string): string {
  return `/app/car?tab=spec&ask=${encodeURIComponent(question.trim().slice(0, 500))}`;
}

/** Whether this person may ask. A teacher or mentor writes nothing and asks nothing. */
export function useCanAsk(): boolean {
  return useSeason((state) => !isObserver(state.season.members.find((member) => member.id === state.season.me)?.role));
}

/**
 * The race engineer, one press away from every screen: it opens the command menu ready for a
 * question. In the sidebar under search, and beside search in the phone header.
 */
export function AskButton({ variant }: { variant: "sidebar" | "icon" }) {
  const setPalette = useUi((state) => state.setPalette);
  const canAsk = useCanAsk();
  if (!canAsk) return null;
  if (variant === "icon") {
    return (
      <button type="button" onClick={() => setPalette(true, true)} aria-label={a.button} className="text-muted-foreground hover:text-foreground inline-flex size-9 items-center justify-center rounded-sm">
        <Bot className="size-4" aria-hidden="true" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setPalette(true, true)}
      className="text-muted-foreground hover:text-foreground hover:bg-sidebar-accent flex h-8 w-full items-center gap-2 rounded-sm px-2 text-[0.875rem] transition-colors group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
    >
      <Bot className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate group-data-[collapsible=icon]:hidden">{a.button}</span>
      <span className="label-mono text-muted-foreground ml-auto text-[0.6875rem] group-data-[collapsible=icon]:hidden">{a.label}</span>
    </button>
  );
}
