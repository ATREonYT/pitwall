"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyRow, Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import type { TodayTask } from "@/lib/today/types";
import { cn } from "@/lib/utils";

const t = messages.screens.today.tasks;
const VISIBLE = 3;

function dueLabel(days: number): string {
  if (days <= 0) return t.dueToday;
  if (days === 1) return t.dueTomorrow;
  return fill(t.dueIn, { days });
}

/**
 * My next three tasks as rows. Ticking is optimistic: the row leaves at once and the next task
 * steps up. Persistence arrives with T5; `onDone` is the hook for it.
 */
export function TaskList({ tasks, onDone }: { tasks: TodayTask[]; onDone?: (id: string) => void }) {
  const [open, setOpen] = useState(tasks);
  const reduced = useReducedMotion();
  const visible = open.slice(0, VISIBLE);

  function tick(id: string) {
    setOpen((current) => current.filter((task) => task.id !== id));
    onDone?.(id);
  }

  return (
    <Section label={t.title} count={open.length}>
      <ul className="flex flex-col" aria-label={t.title}>
        <AnimatePresence initial={false}>
          {visible.map((task) => (
            <motion.li
              key={task.id}
              layout={!reduced}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, x: 20, transition: { duration: 0.18 } }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
              className="row-hairline hover:bg-accent/40 flex min-h-11 items-center gap-3 px-4 transition-colors md:px-6"
            >
              <Checkbox id={`task-${task.id}`} aria-label={`${t.done}: ${task.title}`} onCheckedChange={() => tick(task.id)} className="size-4 rounded-full" />
              <label htmlFor={`task-${task.id}`} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2">
                <span className="truncate text-[13.5px] font-medium">{task.title}</span>
                <span className="text-muted-foreground hidden truncate text-xs sm:inline">{task.milestone}</span>
              </label>
              <Pill tone={task.dueInDays <= 1 ? "danger" : "muted"}>{dueLabel(task.dueInDays)}</Pill>
              <span className={cn("num text-muted-foreground hidden w-12 text-right text-xs sm:inline")}>
                {task.estimateMin} {t.estimate}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
        {visible.length === 0 ? (
          <li>
            <EmptyRow>{t.allDone}</EmptyRow>
          </li>
        ) : null}
      </ul>
    </Section>
  );
}
