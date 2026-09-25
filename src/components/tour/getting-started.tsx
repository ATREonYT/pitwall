"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { useEffect } from "react";
import Link from "@/lib/workspace-navigation";
import { Segmented } from "@/components/charts/segmented";
import { fill, messages } from "@/lib/messages";
import { START_KEYS_MANAGER, START_KEYS_MEMBER, startDone, useOnboarding, type StartKey } from "@/lib/onboarding";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { useTour } from "@/lib/tour";
import { cn } from "@/lib/utils";

const s = messages.start;

/**
 * Whether the setup list still has something to do, so Today can put it where the team feed goes
 * until it is finished or hidden. False until the list has loaded from this browser.
 */
export function useSetupOpen(): boolean {
  const season = useSeason((state) => state.season);
  const ready = useOnboarding((state) => state.ready);
  const done = useOnboarding((state) => state.done);
  const hidden = useOnboarding((state) => state.hidden);
  const hydrate = useOnboarding((state) => state.hydrate);
  useEffect(() => hydrate(), [hydrate]);
  if (!ready || hidden) return false;
  const manager = season.members.find((member) => member.id === season.me)?.role === "manager";
  return !(manager ? START_KEYS_MANAGER : START_KEYS_MEMBER).every((key) => startDone(key, done));
}

/**
 * Five things that teach the whole loop, each a button that does it. They tick themselves when
 * the thing is actually done anywhere in the workspace, so the list never asks to be ticked.
 */
export function GettingStarted() {
  const season = useSeason((state) => state.season);
  const ready = useOnboarding((state) => state.ready);
  const done = useOnboarding((state) => state.done);
  const hidden = useOnboarding((state) => state.hidden);
  const hydrate = useOnboarding((state) => state.hydrate);
  const hide = useOnboarding((state) => state.hide);
  const open = useUi((state) => state.open);
  const startTour = useTour((state) => state.start);
  const reduced = useReducedMotion();
  useEffect(() => hydrate(), [hydrate]);

  if (!ready || hidden) return null;
  const manager = season.members.find((member) => member.id === season.me)?.role === "manager";
  const keys = manager ? START_KEYS_MANAGER : START_KEYS_MEMBER;
  const count = keys.filter((key) => startDone(key, done)).length;
  const complete = count === keys.length;

  const focusNextMove = () => {
    const node = document.getElementById("next-move-title");
    node?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    node?.closest("section")?.querySelector<HTMLButtonElement>(".next-move-actions button")?.focus({ preventScroll: true });
  };

  const actions: Record<StartKey, { href?: string; run?: () => void }> = {
    joined: {},
    tour: { run: startTour },
    finish: { run: focusNextMove },
    plan: { href: "/app/plan?tab=playbook" },
    checkin: { run: () => open({ kind: "checkin" }) },
    handout: { run: () => open({ kind: "assign" }) },
    evidence: { href: "/app/portfolio" },
  };

  return (
    <section aria-labelledby="getting-started-title" className="flex flex-col gap-2">
      <div className="flex h-7 items-center gap-2.5 px-1">
        <h2 id="getting-started-title" className="section-title">
          {complete ? s.doneTitle : s.title}
        </h2>
        <span className="num text-muted-foreground text-[0.6875rem]">{fill(s.progress, { done: count, total: keys.length })}</span>
        <button type="button" onClick={hide} className="text-muted-foreground hover:text-foreground ml-auto rounded-md px-1.5 text-xs transition-colors">
          {s.hide}
        </button>
      </div>
      <div className="section-body flex flex-col gap-2 pt-2.5">
        <Segmented done={count} total={keys.length} label={s.title} className="mx-2 w-auto" />
        {complete ? (
          <p className="text-muted-foreground px-2 pb-1 text-[0.8125rem] leading-relaxed">{s.doneBody}</p>
        ) : (
          <ul className="flex flex-col">
            {keys.map((key) => {
              const finished = startDone(key, done);
              const action = actions[key];
              const inner = (
                <>
                  <span className={cn("start-check", finished && "is-done")} aria-hidden="true">
                    <AnimatePresence initial={false}>
                      {finished ? (
                        <motion.span key="tick" className="flex" initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}>
                          <Check className="size-3" strokeWidth={3} />
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </span>
                  <span className={cn("min-w-0 flex-1 truncate", finished ? "text-muted-foreground" : "text-foreground")}>{s.steps[key]}</span>
                  {finished ? null : <ChevronRight className="text-muted-foreground/60 size-3.5 shrink-0" aria-hidden="true" />}
                </>
              );
              const classes = "row-item hover:bg-accent/60 flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[0.8125rem] transition-colors";
              return (
                <li key={key}>
                  {finished ? (
                    <div className={cn(classes, "hover:bg-transparent")}>
                      {inner}
                      <span className="sr-only">{messages.workspace.status.done}</span>
                    </div>
                  ) : action.href ? (
                    <Link href={action.href} className={classes}>
                      {inner}
                    </Link>
                  ) : (
                    <button type="button" onClick={action.run} className={classes}>
                      {inner}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
