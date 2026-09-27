"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "@/lib/workspace-navigation";
import { Segmented } from "@/components/charts/segmented";
import { fill, messages } from "@/lib/messages";
import { currentPhase, weekProgress } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";

const t = messages.screens.today.week;

/** A number that steps up when it changes, so finishing something is felt as well as seen. */
function Count({ value }: { value: number }) {
  const reduced = useReducedMotion();
  return (
    <span className="relative inline-flex overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} className="metric" initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}>
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * This week at a glance: what you finished, what is still due before Sunday, what the team
 * finished, and which part of the season the team is in.
 */
export function WeekCard() {
  const season = useSeason((state) => state.season);
  const progress = weekProgress(season, season.me);
  const phase = currentPhase(season);
  const total = progress.done + progress.left;
  return (
    <section aria-labelledby="week-card-title" className="week-card flex flex-col gap-3">
      <div className="flex h-7 items-center gap-2.5 px-1">
        <h2 id="week-card-title" className="section-title">
          {t.title}
        </h2>
        <span className="label-quiet text-muted-foreground ml-auto">{fill(t.of, { week: season.team.week, total: season.team.totalWeeks })}</span>
      </div>
      <div className="week-card-body flex flex-col gap-3.5">
        <dl className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-1">
            <dt className="col-head">{t.you}</dt>
            <dd>
              <Count value={progress.done} />
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="col-head">{t.left}</dt>
            <dd>
              <Count value={progress.left} />
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="col-head">{t.team}</dt>
            <dd>
              <Count value={progress.teamDone} />
            </dd>
          </div>
        </dl>
        {total > 0 ? <Segmented done={progress.done} total={total} label={t.you} className="w-full" /> : null}
        <p className="text-muted-foreground flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs">
          <span className="flex items-baseline gap-2">
            <span className="col-head">{t.phase}</span>
            <span className="text-foreground font-medium">{messages.playbook.phases[phase].title}</span>
          </span>
          <Link href="/app/plan?tab=playbook" className="text-foreground/80 hover:text-foreground ml-auto underline-offset-4 hover:underline">
            {t.playbook}
          </Link>
        </p>
      </div>
    </section>
  );
}
