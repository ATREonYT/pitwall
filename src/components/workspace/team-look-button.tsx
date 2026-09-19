"use client";

import { ChevronRight, Palette } from "lucide-react";
import { messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { accentByKey } from "@/lib/team/accents";
import { useIdentity } from "@/lib/team/identity";
import { TeamMark } from "@/components/workspace/team-mark";

const w = messages.workspace;

/** The row in settings that opens the team-look drawer, showing what is set right now. */
export function TeamLookButton() {
  const open = useUi((state) => state.open);
  const season = useSeason((state) => state.season);
  const accent = useIdentity((state) => state.accent);
  const density = useIdentity((state) => state.density);
  const name = useIdentity((state) => state.name);
  return (
    <button type="button" onClick={() => open({ kind: "identity" })} className="row-item hover:bg-accent/50 flex w-full items-center gap-3 px-3 py-2.5 text-left">
      <TeamMark prefix={season.team.prefix} className="size-9 text-[0.6875rem]" />
      <span className="min-w-0 flex-1">
        <span className="row-title block truncate">{name ?? season.team.name}</span>
        <span className="row-meta block truncate">{w.identity.description}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span className="size-4 rounded-full" style={{ background: accentByKey(accent).fill }} aria-hidden="true" />
        <span className="text-muted-foreground hidden text-xs sm:inline">{w.identity[density]}</span>
        <Palette className="text-muted-foreground size-4 sm:hidden" aria-hidden="true" />
        <ChevronRight className="text-muted-foreground size-4" aria-hidden="true" />
      </span>
    </button>
  );
}
