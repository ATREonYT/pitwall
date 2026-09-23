import { stagesFor, stepOf } from "@/lib/build/model";
import { fill, messages } from "@/lib/messages";
import type { BuildPart } from "@/lib/season/types";
import { cn } from "@/lib/utils";

const b = messages.build;

/**
 * A part's own path as a row of short bars: the steps behind it solid, the one it is on half
 * filled, the rest a track. Bought parts have a shorter path, so they read shorter.
 */
export function StageTrack({ part, className }: { part: Pick<BuildPart, "stage" | "process" | "done">; className?: string }) {
  const path = stagesFor(part.process);
  const at = part.done ? path.length : stepOf(part);
  const label = part.done ? b.finished : fill(b.trackLabel, { stage: b.stages[part.stage].name, n: at + 1, total: path.length });
  return (
    <span role="img" aria-label={label} className={cn("flex items-center gap-0.5", className)}>
      {path.map((stage, index) => (
        <span key={stage} className={cn("h-1.5 w-3 rounded-[2px]", index < at ? "bg-foreground" : index === at ? "bg-foreground/40" : "bg-foreground/10")} />
      ))}
    </span>
  );
}
