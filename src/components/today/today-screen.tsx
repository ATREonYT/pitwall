"use client";

import { useState } from "react";
import Link from "@/lib/workspace-navigation";
import { ArrowRight, ClipboardPen, MessageSquare, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TomorrowBand } from "@/components/plan/tomorrow-band";
import { WorkCard } from "@/components/build/work-card";
import { RaceCard } from "@/components/race/race-card";
import { PitchCard } from "@/components/pitch/pitch-card";
import { CatchUpCard } from "@/components/today/catch-up";
import { NextMove } from "@/components/today/next-move";
import { TeamToday } from "@/components/today/team-today";
import { WeekCard } from "@/components/today/week-card";
import { GettingStarted } from "@/components/tour/getting-started";
import { TourWelcome } from "@/components/tour/welcome";
import { ActivityFeed } from "@/components/workspace/activity";
import { Callout } from "@/components/workspace/callout";
import { PageHeader } from "@/components/workspace/page-header";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { SeasonStrip } from "@/components/workspace/season-strip";
import { Meter } from "@/components/workspace/stat";
import { StatusIcon, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { blockingFor, isOpen, memberById, tasksForMilestone, unreadTotal } from "@/lib/season/derive";
import { nextUp } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { warningText } from "@/lib/season/warning-text";
import { warnings } from "@/lib/season/warnings";
import { cn } from "@/lib/utils";

const t = messages.screens.today;
const w = messages.workspace;
/** Warnings shown before "show more": the two that matter most, not the whole list. */
const ATTENTION = 2;

/**
 * Today (SPEC §4.2). It opens with the one thing to do next, never with everything at once: the
 * season strip, the next move with why it matters, who is waiting on me, this week's progress,
 * and only the two warnings that matter most. Managers also get the four team counts.
 */
export function TodayScreen({ embedded = false, className }: { embedded?: boolean; className?: string }) {
  const season = useSeason((state) => state.season);
  const later = useSeason((state) => state.later);
  const open = useUi((state) => state.open);
  const [allWarnings, setAllWarnings] = useState(false);

  const me = season.me;
  const queue = nextUp(season, me, later);
  const shownTasks = [queue.focus?.id, ...queue.then.map((task) => task.id)].filter((id): id is string => Boolean(id));
  const blocking = blockingFor(season, me);
  const list = warnings(season);
  const checkedIn = season.checkins.some((checkin) => checkin.memberId === me && checkin.week === season.team.week);
  const isManager = season.members.find((member) => member.id === me)?.role === "manager";
  const running = season.milestones.filter((milestone) => milestone.start <= season.team.week && season.team.week <= milestone.end);
  const latest = [...season.messages].reverse().find((message) => season.channels.find((channel) => channel.id === message.channelId)?.kind === "channel" && message.authorId !== me);
  const latestChannel = latest ? season.channels.find((channel) => channel.id === latest.channelId) : undefined;

  const open_ = season.tasks.filter(isOpen);
  const counts = [
    { key: "overdue", label: t.needs.overdue, value: open_.filter((task) => task.dueInDays < 0).length, tone: "danger" as const, href: "/app/plan?tab=board" },
    { key: "dueWeek", label: t.needs.dueWeek, value: open_.filter((task) => task.dueInDays >= 0 && task.dueInDays <= 7).length, tone: "warn" as const, href: "/app/plan?tab=board" },
    { key: "blocked", label: t.needs.blocked, value: open_.filter((task) => task.status === "blocked").length, tone: "danger" as const, href: "/app/plan?tab=board" },
    { key: "unowned", label: t.needs.unowned, value: open_.filter((task) => task.assigneeId === null).length, tone: "warn" as const, href: "/app/plan?tab=board&filter=unassigned" },
  ];

  return (
    <div className={cn("today-screen flex flex-col", className)}>
      {embedded ? (
        <div className="gutter flex h-12 items-center gap-3 px-4 md:px-6">
          <span className="text-[1.0625rem] font-semibold tracking-[-0.01em]">{t.title}</span>
          <span className="label-mono text-muted-foreground/70 ml-auto">{w.example}</span>
        </div>
      ) : (
        <PageHeader
          title={t.title}
          subtitle={t.blurb}
          example
          actions={
            isManager ? (
              <Button variant="outline" size="sm" onClick={() => open({ kind: "assign" })} aria-label={w.assign.button}>
                <UserPlus />
                <span className="hidden lg:inline">{w.assign.button}</span>
              </Button>
            ) : null
          }
        />
      )}

      <div className="gutter grid gap-(--screen-gap) px-4 py-4 md:px-6 md:py-5 xl:grid-cols-[minmax(0,1.85fr)_minmax(21rem,1fr)] 2xl:grid-cols-[minmax(0,2.3fr)_minmax(23rem,1fr)]">
        <div className="xl:col-span-2">
          <SeasonStrip className="px-1" />
        </div>
        {isManager ? (
        <div className="xl:col-span-2">
        <div className="attention-strip grid grid-cols-2 md:grid-cols-4">
          {counts.map((count) => (
            <div key={count.key} className="attention-item group relative flex items-center justify-between gap-2 px-4 py-3 transition-colors">
              <Link href={count.href} className="flex min-w-0 flex-1 flex-row-reverse items-center justify-end gap-3 after:absolute after:inset-0 after:content-['']">
                <span className="col-head truncate">{count.label}</span>
                <span className={cn("metric-xl", count.value === 0 ? "text-muted-foreground/50" : count.tone === "danger" ? "text-danger" : "text-warn")}>{count.value}</span>
              </Link>
              {count.key === "unowned" && count.value > 0 && isManager ? (
                <Button variant="outline" size="xs" className="relative z-10 mb-1" onClick={() => open({ kind: "assign" })}>
                  {t.needs.handOut}
                </Button>
              ) : (
                <ArrowRight className="text-muted-foreground/0 group-hover:text-muted-foreground mb-1.5 size-4 shrink-0 transition-colors" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
        </div>
        ) : null}

        <div className="flex min-w-0 flex-col gap-(--screen-gap)">
        {embedded ? null : <TourWelcome />}
        <NextMove />
        {embedded ? null : <CatchUpCard />}
        <TomorrowBand skip={shownTasks} />
        <TeamToday />
        <Section label={t.thisWeek.title} count={running.length}>
          {running.length === 0 ? <EmptyRow>{t.thisWeek.none}</EmptyRow> : null}
          {running.map((milestone) => {
            const tasks = tasksForMilestone(season, milestone.id);
            const done = tasks.filter((task) => task.status === "done").length;
            return (
              <Row
                key={milestone.id}
                title={milestone.title}
                meta={`${milestone.ownerRole} · ${fill(t.thisWeek.weeks, { from: milestone.start, to: milestone.end })}`}
                onClick={() => open({ kind: "milestone", id: milestone.id })}
                size="tall"
                trailing={
                  <>
                    <span className="num text-muted-foreground hidden text-xs sm:inline">
                      {done}/{tasks.length}
                    </span>
                    <Meter value={done} max={Math.max(tasks.length, 1)} tone={done === tasks.length && tasks.length > 0 ? "ok" : "brand"} className="h-1 w-20" />
                  </>
                }
              />
            );
          })}
        </Section>

        {blocking.length > 0 ? (
          <Section label={t.blocking.title} count={blocking.length}>
            {blocking.map(({ task, waitsOn }) => (
              <Row
                key={task.id}
                id={task.key}
                leading={<StatusIcon status={task.status} label={w.status[task.status]} />}
                title={task.title}
                meta={`${memberById(season, task.assigneeId)?.name ?? ""} ${t.blocking.waitsOn} ${waitsOn.key}`}
                trailing={<Who name={memberById(season, task.assigneeId)?.name ?? "?"} />}
                onClick={() => open({ kind: "task", id: task.id })}
              />
            ))}
          </Section>
        ) : null}

        </div>

        <div className="flex min-w-0 flex-col gap-(--screen-gap)">
        <WorkCard />
        <RaceCard />
        <PitchCard />
        <WeekCard />
        {embedded ? null : <GettingStarted />}
        {checkedIn ? null : (
          <Callout
            icon={<ClipboardPen className="size-4" />}
            action={
              <Button size="xs" onClick={() => open({ kind: "checkin" })}>
                {t.checkin.action}
                <ArrowRight />
              </Button>
            }
          >
            <span className="font-medium">{t.checkin.title}</span> <span className="text-muted-foreground whitespace-nowrap">· {fill(t.checkin.week, { week: season.team.week })}</span>
          </Callout>
        )}
        <Section
          label={t.attention.title}
          count={list.length}
          action={
            list.length > ATTENTION ? (
              <button type="button" onClick={() => setAllWarnings((value) => !value)} aria-expanded={allWarnings} className="text-muted-foreground hover:text-foreground rounded-md px-1.5 text-xs transition-colors">
                {allWarnings ? t.attention.fewer : fill(t.attention.more, { count: list.length - ATTENTION })}
              </button>
            ) : null
          }
        >
          {list.length === 0 ? <EmptyRow>{t.warnings.none}</EmptyRow> : null}
          {(allWarnings ? list : list.slice(0, ATTENTION)).map((warning) => (
            <Row
              key={warning.id}
              wrap
              leading={<span className={cn("size-1.5 rounded-full", warning.kind === "overdue_task" || warning.kind === "cnc_after_buffer" ? "bg-danger" : "bg-warn")} aria-hidden="true" />}
              title={<span className="font-normal">{warningText(warning)}</span>}
              trailing={
                warning.link.taskId ? (
                  <Button variant="ghost" size="xs" className="text-brand-foreground" onClick={() => open({ kind: "task", id: warning.link.taskId! })}>
                    {t.warnings.show}
                    <ArrowRight />
                  </Button>
                ) : (
                  <Button variant="ghost" size="xs" className="text-brand-foreground" asChild>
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

        <Section label={w.activity.title}>
          <ActivityFeed limit={4} />
        </Section>

        {latest && latestChannel ? (
          <Section label={t.chat.title} count={unreadTotal(season)}>
            <Row
              leading={<MessageSquare className="text-brand-foreground size-4" aria-hidden="true" />}
              title={`${memberById(season, latest.authorId)?.name ?? ""}: ${latest.body}`}
              meta={`#${latestChannel.name} · ${latest.when}`}
              size="tall"
              trailing={<span className="num text-brand-foreground text-xs">{fill(t.chat.unread, { count: unreadTotal(season) })}</span>}
              href={`/app/chat?channel=${latestChannel.id}`}
            />
          </Section>
        ) : null}
        </div>
      </div>
    </div>
  );
}
