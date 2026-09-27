"use client";

import { useState } from "react";
import { Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { historyOf } from "@/lib/season/history";
import { agoLabel } from "@/lib/season/labels";
import { useSeason } from "@/lib/season/store";
import type { Id, LinkRef } from "@/lib/season/types";
import { cn } from "@/lib/utils";

const t = messages.workspace.history;
const SHOWN = 4;

/** One line of a history, from the activity or from a record of the thing's own. */
export interface HistoryItem {
  id: Id;
  byId: Id;
  text: string;
  why?: string;
  /** Facts that belong on the same line: who, how long, the stage it moved to. */
  meta?: string;
  /** For the order: when it happened, in milliseconds since 1970. */
  at: number;
  /** When, as shown: "2 h ago", or the day for records that keep only the day. */
  when: string;
}

/**
 * The history of one piece of work, beside it: what changed, who changed it and, when they said,
 * why. The newest few first, and the rest a click away. `extra` adds the thing's own records, such
 * as the stints logged on a part.
 */
export function History({ on, extra = [], empty = t.none, className }: { on: LinkRef; extra?: HistoryItem[]; empty?: string; className?: string }) {
  const season = useSeason((state) => state.season);
  const [all, setAll] = useState(false);
  const entries: HistoryItem[] = [...historyOf(season, on).map((entry) => ({ id: entry.id, byId: entry.byId, text: entry.text, why: entry.why, at: entry.at ?? 0, when: entry.at ? agoLabel(entry.at) : entry.when })), ...extra].sort((x, y) => y.at - x.at);
  if (entries.length === 0) return <p className={cn("text-muted-foreground text-sm", className)}>{empty}</p>;
  const shown = all ? entries : entries.slice(0, SHOWN);
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <ol className="flex flex-col">
        {shown.map((entry, index) => {
          const name = season.members.find((member) => member.id === entry.byId)?.name ?? messages.workspace.comments.someone;
          return (
            <li key={entry.id} className="relative flex gap-2.5 pb-3 last:pb-0">
              {/* The line that joins one change to the one before it. */}
              {index < shown.length - 1 ? <span className="bg-border absolute top-6 bottom-0 left-[9.5px] w-px" aria-hidden="true" /> : null}
              <Who name={name} className="ring-background relative mt-0.5 size-5 shrink-0 text-[0.5625rem] ring-2" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-baseline gap-2">
                  <p className="min-w-0 flex-1 text-sm leading-snug">{entry.text}</p>
                  <span className="text-muted-foreground shrink-0 text-xs">{entry.when}</span>
                </div>
                {entry.meta ? <p className="text-muted-foreground text-xs">{entry.meta}</p> : null}
                {entry.why ? (
                  <p className="text-muted-foreground text-sm leading-snug">
                    <span className="text-foreground/80 font-medium">{t.why}</span> {entry.why}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      {entries.length > SHOWN ? (
        <button type="button" onClick={() => setAll((current) => !current)} aria-expanded={all} className="text-muted-foreground hover:text-foreground w-fit text-xs underline-offset-4 hover:underline">
          {all ? t.fewer : fill(t.all, { count: entries.length })}
        </button>
      ) : null}
    </div>
  );
}
