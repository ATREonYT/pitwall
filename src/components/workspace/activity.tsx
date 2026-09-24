"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { Who } from "@/components/workspace/status";
import { When } from "@/components/workspace/when";
import { cn } from "@/lib/utils";

const t = messages.workspace.activity;

const TONE: Record<string, string> = {
  status: "bg-brand",
  done: "bg-ok",
  assigned: "bg-cat-4",
  commented: "bg-cat-3",
  nudge: "bg-warn",
  created: "bg-brand",
  due: "bg-warn",
  checkin: "bg-ok",
  evidence: "bg-cat-2",
  sponsor: "bg-cat-2",
  spec: "bg-cat-3",
};

/**
 * The team's trail, newest first: who moved what, so coming back after two days is reading a list
 * rather than asking around. New entries slide in as they happen.
 */
export function ActivityFeed({ limit = 6, className }: { limit?: number; className?: string }) {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const reduced = useReducedMotion();
  const entries = season.activity.slice(0, limit);

  if (entries.length === 0) return <p className="text-muted-foreground px-3 py-4 text-sm">{t.none}</p>;

  return (
    <ul className={cn("flex flex-col", className)} aria-label={t.title}>
      <AnimatePresence initial={false}>
        {entries.map((entry) => {
          const who = season.members.find((member) => member.id === entry.byId);
          const clickable = entry.link?.type === "task";
          const body = (
            <>
              <Who name={who?.name ?? "?"} className="size-6 shrink-0 text-[0.5625rem]" />
              <span className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-pretty">{entry.text}</span>
              <span className="num text-muted-foreground/80 shrink-0 text-[0.625rem]">{entry.at ? <When at={entry.at} /> : entry.when}</span>
            </>
          );
          return (
            <motion.li
              key={entry.id}
              layout={!reduced}
              initial={reduced ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              className="relative"
            >
              <span className={cn("absolute top-1/2 left-1 size-1 -translate-y-1/2 rounded-full", TONE[entry.kind] ?? "bg-muted-foreground")} aria-hidden="true" />
              {clickable ? (
                <button type="button" onClick={() => open({ kind: "task", id: entry.link!.id })} className="row-item hover:bg-accent/50 flex w-full items-center gap-2.5 py-1.5 pr-3 pl-4 text-left">
                  {body}
                </button>
              ) : (
                <span className="row-item flex items-center gap-2.5 py-1.5 pr-3 pl-4">{body}</span>
              )}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
