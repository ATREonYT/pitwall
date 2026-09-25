"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Play } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Due } from "@/components/workspace/due";
import { Pill } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { criticalPath, milestoneById } from "@/lib/season/derive";
import { PLAY_WHERE, playById } from "@/lib/season/playbook";
import { WIP_LIMIT, nextUp, playCopy } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import type { Task } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";
import { isUnplanned } from "@/lib/season/derive";

const f = messages.screens.today.focus;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

function estimate(task: Task): string {
  return task.estimateMin >= 60 ? fill(f.hours, { n: Math.round((task.estimateMin / 60) * 10) / 10 }) : fill(f.minutes, { n: task.estimateMin });
}

/**
 * The one thing to do next, and only two after it. The card says why the task matters and what
 * done looks like, from the playbook, so nobody has to ask; everything else waits out of sight
 * until it is its turn. Finishing it brings the next one up in its place.
 */
export function NextMove() {
  const season = useSeason((state) => state.season);
  const unplanned = isUnplanned(season);
  const later = useSeason((state) => state.later);
  const putOff = useSeason((state) => state.putOff);
  const setTaskStatus = useSeason((state) => state.setTaskStatus);
  const completeTask = useSeason((state) => state.completeTask);
  const open = useUi((state) => state.open);
  const reduced = useReducedMotion();

  const queue = nextUp(season, season.me, later);
  const focus = queue.focus;
  const play = focus?.playId ? playById(focus.playId) : undefined;
  const copy = focus?.playId ? playCopy(focus.playId) : undefined;
  const milestone = focus ? milestoneById(season, focus.milestoneId) : undefined;
  const critical = focus ? criticalPath(season).has(focus.milestoneId) : false;
  const note = focus && focus.description && focus.description !== copy?.done ? focus.description : "";
  const ready = 1 + queue.then.length + queue.later;

  return (
    <section aria-labelledby="next-move-title" data-tour="next-move" className="next-move flex flex-col gap-2.5">
      <div className="flex h-7 items-center gap-2.5 px-1">
        <h2 id="next-move-title" className="section-title">
          {f.title}
        </h2>
        {focus ? (
          <span className="label-mono text-muted-foreground ml-auto truncate">
            {focus.key}
            {play ? ` · ${messages.playbook.phases[play.phase].title}` : ""}
          </span>
        ) : null}
      </div>

      <div className="relative">
        <AnimatePresence mode="popLayout" initial={false}>
          {focus ? (
            <motion.article
              key={focus.id}
              aria-label={focus.title}
              className="next-move-card"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: EASE_OUT } }}
              exit={reduced ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, y: -8, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } }}
            >
              <div className="flex flex-col gap-1.5">
                <h3 className="next-move-title">{focus.title}</h3>
                <p className="next-move-meta">
                  <Due days={focus.dueInDays} className="text-[0.8125rem]" />
                  <span aria-hidden="true">·</span>
                  <span>{estimate(focus)}</span>
                  {milestone ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">
                        {fill(f.part, { milestone: milestone.title })}
                        {critical ? `, ${f.critical}` : ""}
                      </span>
                    </>
                  ) : null}
                  {focus.status === "doing" ? <Pill tone="ink" className="ml-1">{f.inProgress}</Pill> : null}
                </p>
              </div>

              {note ? <p className="next-move-note">{note}</p> : null}

              {copy ? (
                <dl className="next-move-facts">
                  <div>
                    <dt>{f.why}</dt>
                    <dd>{copy.why}</dd>
                  </div>
                  <div>
                    <dt>{f.doneLooks}</dt>
                    <dd>{copy.done}</dd>
                  </div>
                  {focus?.playId && PLAY_WHERE[focus.playId] ? (
                    <div>
                      <dt className="sr-only">{f.open}</dt>
                      <dd>
                        <Link href={PLAY_WHERE[focus.playId]!} className="text-foreground inline-flex items-center gap-1 text-xs font-medium underline-offset-4 hover:underline">
                          {f.open}
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </Link>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}

              {queue.inProgress > WIP_LIMIT ? <p className="text-warn text-xs leading-relaxed">{fill(f.wip, { count: queue.inProgress })}</p> : null}

              <div className="next-move-actions">
                <Button size="sm" onClick={() => completeTask(focus.id)}>
                  <Check />
                  {f.done}
                </Button>
                {focus.status === "todo" ? (
                  <Button variant="outline" size="sm" onClick={() => setTaskStatus(focus.id, "doing")}>
                    <Play />
                    {f.start}
                  </Button>
                ) : null}
                <Button variant="ghost" size="sm" onClick={() => open({ kind: "task", id: focus.id })} aria-label={`${f.details}: ${focus.title}`}>
                  {f.details}
                </Button>
                {ready > 1 ? (
                  <Button variant="ghost" size="sm" className="text-muted-foreground ml-auto" onClick={() => putOff(focus.id)}>
                    {f.notNow}
                  </Button>
                ) : null}
              </div>
            </motion.article>
          ) : (
            <motion.div key="clear" className="next-move-card next-move-clear" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.2 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
              <h3 className="next-move-title">{unplanned ? f.setupTitle : f.clearTitle}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{unplanned ? f.setupBody : f.clearBody}</p>
              <div className="next-move-actions">
                <Button size="sm" asChild>
                  <Link href={unplanned ? "/app/plan?tab=playbook&setup=1" : "/app/plan?tab=playbook"}>
                    {unplanned ? f.setup : f.openPlaybook}
                    <ArrowRight />
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/app/plan?tab=board">{f.board}</Link>
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {queue.then.length > 0 ? (
        <div className="flex flex-col gap-1 pt-1">
          <h3 className="col-head px-1">{f.then}</h3>
          <ul className="section-body flex flex-col" aria-label={f.then}>
            <AnimatePresence initial={false}>
              {queue.then.map((task) => (
                <motion.li
                  key={task.id}
                  layout={!reduced}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  className="row-item hover:bg-accent/60 flex min-h-11 items-center gap-3 px-3"
                >
                  <Checkbox id={`then-${task.id}`} aria-label={`${f.done}: ${task.title}`} onCheckedChange={() => completeTask(task.id)} className="size-[1.125rem] rounded-md" />
                  <span className="num text-muted-foreground w-12 shrink-0 text-xs">{task.key}</span>
                  <button type="button" onClick={() => open({ kind: "task", id: task.id })} aria-label={`${messages.workspace.openTask}: ${task.title}`} className="flex min-w-0 flex-1 items-center py-2 text-left">
                    <span className="row-title truncate">{task.title}</span>
                  </button>
                  <Due days={task.dueInDays} done={task.status === "done"} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      ) : null}

      {queue.later > 0 || queue.waiting > 0 ? (
        <p className={cn("text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs")}>
          {queue.later > 0 ? <span>{queue.later === 1 ? f.laterOne : fill(f.later, { count: queue.later })}</span> : null}
          {queue.waiting > 0 ? <span>{queue.waiting === 1 ? f.waitingOne : fill(f.waiting, { count: queue.waiting })}</span> : null}
          <Link href="/app/plan?tab=board&filter=mine" className="text-foreground/80 hover:text-foreground underline-offset-4 hover:underline">
            {f.board}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
