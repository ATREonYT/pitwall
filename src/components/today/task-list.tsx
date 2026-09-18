"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { fill, messages } from "@/lib/messages";
import type { TodayTask } from "@/lib/today/types";

const t = messages.screens.today.tasks;
const VISIBLE = 3;

function dueLabel(days: number): string {
  if (days <= 0) return t.dueToday;
  if (days === 1) return t.dueTomorrow;
  return fill(t.dueIn, { days });
}

/**
 * My next three tasks. Ticking is optimistic: the row leaves at once and the next task steps
 * up. Persistence arrives with T5; `onDone` is the hook for it.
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
    <Card className="gap-4 py-5">
      <CardHeader className="px-5">
        <CardTitle className="font-display text-xl">{t.title}</CardTitle>
        <CardDescription>{t.subtitle}</CardDescription>
      </CardHeader>
      <ul className="flex flex-col px-2" aria-label={t.title}>
        <AnimatePresence initial={false}>
          {visible.map((task) => (
            <motion.li
              key={task.id}
              layout={!reduced}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, x: 24, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
              className="hover:bg-accent/60 flex items-start gap-3 rounded-xl px-3 py-3 transition-colors"
            >
              <Checkbox id={`task-${task.id}`} aria-label={`${t.done}: ${task.title}`} onCheckedChange={() => tick(task.id)} className="mt-0.5 size-5 rounded-md" />
              <label htmlFor={`task-${task.id}`} className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5">
                <span className="truncate font-medium">{task.title}</span>
                <span className="text-muted-foreground flex flex-wrap gap-x-2 text-xs">
                  <span>{task.milestone}</span>
                  <span aria-hidden="true">·</span>
                  <span className={task.dueInDays <= 1 ? "text-danger" : undefined}>{dueLabel(task.dueInDays)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="num">
                    {task.estimateMin} {t.estimate}
                  </span>
                </span>
              </label>
            </motion.li>
          ))}
        </AnimatePresence>
        {visible.length === 0 ? <li className="text-muted-foreground px-3 py-6 text-center text-sm">{t.allDone}</li> : null}
      </ul>
    </Card>
  );
}
