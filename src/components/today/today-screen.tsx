"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { ArrowRight, ClipboardPen, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Callout } from "@/components/workspace/callout";
import { Due } from "@/components/workspace/due";
import { PageHeader } from "@/components/workspace/page-header";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { StatusIcon, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { blockingFor, memberById, milestoneById, nextTasksFor, unreadTotal } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { warningText } from "@/lib/season/warning-text";
import { warnings } from "@/lib/season/warnings";
import { cn } from "@/lib/utils";

const t = messages.screens.today;
const w = messages.workspace;
const VISIBLE = 3;

/**
 * Today (SPEC §4.2), computed from the season: countdown, check-in, my next three tasks, who I am
 * blocking, warnings with a way to the cause, unread chat.
 */
export function TodayScreen({ embedded = false, className }: { embedded?: boolean; className?: string }) {
  const season = useSeason((state) => state.season);
  const completeTask = useSeason((state) => state.completeTask);
  const open = useUi((state) => state.open);
  const reduced = useReducedMotion();

  const me = season.me;
  const queue = nextTasksFor(season, me);
  const visible = queue.slice(0, VISIBLE);
  const blocking = blockingFor(season, me);
  const list = warnings(season);
  const checkedIn = season.checkins.some((checkin) => checkin.memberId === me && checkin.week === season.team.week);
  const latest = [...season.messages].reverse().find((message) => season.channels.find((channel) => channel.id === message.channelId)?.kind === "channel" && message.authorId !== me);
  const latestChannel = latest ? season.channels.find((channel) => channel.id === latest.channelId) : undefined;
  const { event } = season.team;

  return (
    <div className={cn("flex flex-col", className)}>
      {embedded ? (
        <div className="flex h-11 items-center gap-3 border-b px-4 md:px-5">
          <span className="text-[14px] font-semibold tracking-tight">{t.title}</span>
          <span className="text-muted-foreground text-xs">{season.team.name}</span>
          <span className="label-mono text-muted-foreground ml-auto">{w.example}</span>
        </div>
      ) : (
        <PageHeader title={t.title} example />
      )}

      <StatStrip>
        <Stat label={`${t.countdown.event} · ${event.name}`} value={`T−${event.daysOut}`} unit={t.countdown.days} tone={event.daysOut <= 7 ? "danger" : "default"} />
        <Stat label={t.countdown.deadline} value={`T−${event.deadlineDaysOut}`} unit={t.countdown.days} tone={event.deadlineDaysOut <= 7 ? "danger" : "default"} />
        <Stat label={t.countdown.week} value={`${season.team.week} / ${season.team.totalWeeks}`} />
      </StatStrip>

      {checkedIn ? (
        <Callout icon={<ClipboardPen className="size-4" />}>
          <span className="text-muted-foreground">{t.checkin.done}</span>
        </Callout>
      ) : (
        <Callout
          icon={<ClipboardPen className="size-4" />}
          action={
            <Button size="xs" className="rounded-full" onClick={() => open({ kind: "checkin" })}>
              {t.checkin.action}
              <ArrowRight />
            </Button>
          }
        >
          <span className="font-medium">{t.checkin.title}</span> <span className="text-muted-foreground">· {fill(t.checkin.week, { week: season.team.week })} · {t.checkin.body}</span>
        </Callout>
      )}

      <Section label={t.tasks.title} count={queue.length}>
        <ul className="flex flex-col" aria-label={t.tasks.title}>
          <AnimatePresence initial={false}>
            {visible.map((task) => (
              <motion.li
                key={task.id}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, x: 20, transition: { duration: 0.18 } }}
                transition={{ type: "spring", stiffness: 320, damping: 30 }}
                className="row-hairline hover:bg-accent/40 flex min-h-10 items-center gap-3 px-4 transition-colors md:px-5"
              >
                <Checkbox id={`task-${task.id}`} aria-label={`${t.tasks.done}: ${task.title}`} onCheckedChange={() => completeTask(task.id)} className="size-4 rounded-full" />
                <span className="num text-muted-foreground w-12 shrink-0 text-xs">{task.key}</span>
                <button type="button" onClick={() => open({ kind: "task", id: task.id })} className="flex min-w-0 flex-1 items-center gap-3 py-2 text-left">
                  <span className="truncate text-[13px] font-medium">{task.title}</span>
                  <span className="text-muted-foreground hidden truncate text-xs sm:inline">{milestoneById(season, task.milestoneId)?.title}</span>
                </button>
                <Due days={task.dueInDays} />
                <span className="num text-muted-foreground hidden w-12 text-right text-xs sm:inline">
                  {task.estimateMin} {t.tasks.estimate}
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
          {visible.length === 0 ? (
            <li>
              <EmptyRow>{t.tasks.allDone}</EmptyRow>
            </li>
          ) : null}
        </ul>
      </Section>

      <Section label={t.blocking.title} count={blocking.length}>
        {blocking.length === 0 ? (
          <EmptyRow>{t.blocking.empty}</EmptyRow>
        ) : (
          blocking.map(({ task, waitsOn }) => (
            <Row
              key={task.id}
              id={task.key}
              leading={<StatusIcon status={task.status} label={w.status[task.status]} />}
              title={task.title}
              meta={`${memberById(season, task.assigneeId)?.name ?? ""} ${t.blocking.waitsOn} ${waitsOn.key}`}
              trailing={<Who name={memberById(season, task.assigneeId)?.name ?? "?"} />}
              onClick={() => open({ kind: "task", id: task.id })}
            />
          ))
        )}
      </Section>

      <Section label={t.warnings.title} count={list.length}>
        {list.length === 0 ? <EmptyRow>{t.warnings.none}</EmptyRow> : null}
        {list.map((warning) => (
          <Row
            key={warning.id}
            leading={<span className={cn("size-1.5 rounded-full", warning.kind === "overdue_task" || warning.kind === "cnc_after_buffer" ? "bg-danger" : "bg-warn")} aria-hidden="true" />}
            title={<span className="font-normal">{warningText(warning)}</span>}
            trailing={
              warning.link.taskId ? (
                <Button variant="ghost" size="xs" className="text-brand-foreground rounded-full" onClick={() => open({ kind: "task", id: warning.link.taskId! })}>
                  {t.warnings.show}
                  <ArrowRight />
                </Button>
              ) : (
                <Button variant="ghost" size="xs" className="text-brand-foreground rounded-full" asChild>
                  <Link href={warning.link.href}>
                    {t.warnings.show}
                    <ArrowRight />
                  </Link>
                </Button>
              )
            }
          />
        ))}
      </Section>

      <Section label={t.chat.title} count={unreadTotal(season)}>
        {latest && latestChannel ? (
          <Row
            leading={<MessageSquare className="text-brand-foreground size-4" aria-hidden="true" />}
            title={`${memberById(season, latest.authorId)?.name ?? ""}: ${latest.body}`}
            meta={`#${latestChannel.name} · ${latest.when}`}
            size="tall"
            trailing={<span className="num text-brand-foreground text-xs">{fill(t.chat.unread, { count: unreadTotal(season) })}</span>}
            href={`/app/chat?channel=${latestChannel.id}`}
          />
        ) : null}
      </Section>
    </div>
  );
}
