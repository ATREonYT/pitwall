"use client";

import { CalendarDays, ChartGantt, Columns3, GripVertical, UserPlus } from "lucide-react";
import { useSearchParams } from "@/lib/workspace-navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarTab } from "@/components/plan/calendar";
import { PlaybookTab } from "@/components/plan/playbook-tab";
import { BurnUp } from "@/components/charts/burn-up";
import { Matrix } from "@/components/charts/matrix";
import { Button } from "@/components/ui/button";
import { WorkloadBars, type LoadTask } from "@/components/workspace/bars";
import { DragGhost, useColumnDrag } from "@/components/workspace/drag";
import { Due } from "@/components/workspace/due";
import { Gantt, type GanttItem } from "@/components/workspace/gantt";
import { Kanban, KanbanColumn } from "@/components/workspace/kanban";
import { Row, Screen, Section } from "@/components/workspace/row";
import { Meter } from "@/components/workspace/stat";
import { Pill, StatusIcon, Who } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { ViewSwitch } from "@/components/workspace/view-switch";
import { fill, messages } from "@/lib/messages";
import { OVERLOAD_HOURS_PER_WEEK, burnUp, criticalPath, hoursByWeek, memberById, milestoneById, milestoneProgress, shortDate, tasksForMilestone, todayDate, weekPosition, weekStart, workload } from "@/lib/season/derive";
import { exampleSettings } from "@/lib/season/example";
import { useSeason } from "@/lib/season/store";
import type { Task, TaskStatus } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { replaceQuery } from "@/lib/season/url";
import { warningText } from "@/lib/season/warning-text";
import { warnings, type Warning } from "@/lib/season/warnings";
import { cn } from "@/lib/utils";
import { isObserver } from "@/lib/season/roles";

const t = messages.screens.plan;
const w = messages.workspace;
const STATUSES: TaskStatus[] = ["todo", "doing", "blocked", "done"];
const hours = (tasks: Task[]) => Math.round((tasks.reduce((sum, task) => sum + task.estimateMin, 0) / 60) * 10) / 10;

/** The calendar, the timeline and the board show the same work, so they are views of one tab. */
const SCHEDULE_VIEWS = ["calendar", "timeline", "board"] as const;
type ScheduleView = (typeof SCHEDULE_VIEWS)[number];
const VIEW_ICONS = { calendar: CalendarDays, timeline: ChartGantt, board: Columns3 } as const;
const VIEW_KEY = "pitwall.plan.view";
const asView = (value: string | null | undefined): ScheduleView | null => ((SCHEDULE_VIEWS as readonly string[]).includes(value ?? "") ? (value as ScheduleView) : null);

/**
 * Plan (SPEC §4.3) on the season, in four tabs: the Schedule (calendar, timeline or board, one
 * switch between them, and the person's last choice remembered), the Playbook, Workload and Risks.
 * Deep-linkable by ?tab=, ?view= and ?filter=; the old ?tab=calendar, timeline and board links
 * still open their view.
 */
export function PlanScreen() {
  const season = useSeason((state) => state.season);
  const setTaskStatus = useSeason((state) => state.setTaskStatus);
  const open = useUi((state) => state.open);
  const params = useSearchParams();
  const filter = params.get("filter") ?? "all";
  const [milestoneFilter, setMilestoneFilter] = useState<string>("all");
  const [remembered, setRemembered] = useState<ScheduleView | null>(null);
  // Read after the first paint: the server cannot know which view this person used last.
  useEffect(() => {
    try {
      setRemembered(asView(window.localStorage.getItem(VIEW_KEY)));
    } catch {
      // No storage: every visit opens on the calendar.
    }
  }, []);
  const view = asView(params.get("view")) ?? asView(params.get("tab")) ?? remembered ?? "calendar";
  const chooseView = (next: ScheduleView) => {
    replaceQuery({ view: next === "calendar" ? null : next, tab: null });
    setRemembered(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Remembered for this visit only.
    }
  };
  const { drag, handle } = useColumnDrag<TaskStatus>((id, to) => setTaskStatus(id, to));
  const isManager = season.members.find((member) => member.id === season.me)?.role === "manager";

  const critical = criticalPath(season);
  const list = warnings(season);
  const items: GanttItem[] = season.milestones.map((milestone) => {
    const tasks = tasksForMilestone(season, milestone.id);
    return {
      id: milestone.id,
      title: milestone.title,
      owner: milestone.ownerRole,
      start: milestone.start,
      end: milestone.end,
      buffer: milestone.bufferWeeks,
      critical: critical.has(milestone.id),
      progress: milestoneProgress(season, milestone),
      tasksDone: tasks.filter((task) => task.status === "done").length,
      tasksTotal: tasks.length,
      milestone: milestone.point,
      risk: milestone.id === "m-cncbooked" && list.some((warning) => warning.kind === "cnc_after_buffer"),
      dependsOn: milestone.dependsOn,
    };
  });
  const load = workload(season);
  const settings = exampleSettings();
  const burn = burnUp(season);
  const capacity = OVERLOAD_HOURS_PER_WEEK * season.members.filter((member) => !isObserver(member.role)).length;
  const thisWeekHours = hoursByWeek(season)[season.team.week - 1] ?? 0;
  const nowBurn = burn.find((point) => point.week === season.team.week) ?? burn[burn.length - 1]!;
  const tabs = [
    { value: "schedule", label: t.tabs.schedule },
    { value: "playbook", label: t.tabs.playbook },
    { value: "workload", label: t.tabs.workload },
    { value: "risks", label: t.tabs.risks },
  ];
  const tasks = season.tasks.filter((task) => (filter === "mine" ? task.assigneeId === season.me : filter === "unassigned" ? task.assigneeId === null : true)).filter((task) => milestoneFilter === "all" || task.milestoneId === milestoneFilter);
  const dragged = drag ? season.tasks.find((task) => task.id === drag.id) : undefined;

  function Card({ task, status, ghost = false }: { task: Task; status: TaskStatus; ghost?: boolean }) {
    const owner = memberById(season, task.assigneeId);
    const threadCount = task.threadId ? season.messages.filter((message) => message.channelId === task.threadId).length : 0;
    return (
      <div
        {...(ghost ? {} : handle(task.id, status))}
        role={ghost ? undefined : "button"}
        tabIndex={ghost ? undefined : 0}
        onClick={ghost ? undefined : () => open({ kind: "task", id: task.id })}
        onKeyDown={ghost ? undefined : (event) => (event.key === "Enter" || event.key === " " ? (event.preventDefault(), open({ kind: "task", id: task.id })) : undefined)}
        className={cn("group bg-panel border-border/50 hover:border-border/90 hover:bg-panel-raised flex cursor-grab items-start gap-2 rounded-xl border px-2.5 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60 active:cursor-grabbing", ghost && "bg-panel-raised shadow-lg", drag?.id === task.id && !ghost && "opacity-30")}
      >
        <span data-grip className="text-muted-foreground mt-0.5 shrink-0 touch-none opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100" aria-hidden="true">
          <GripVertical className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="row-title truncate">{task.title}</div>
          <div className="num text-muted-foreground truncate text-[0.75rem]">
            {task.key} · {milestoneById(season, task.milestoneId)?.title}
            {threadCount ? ` · ${fill(t.board.threads, { count: threadCount })}` : ""}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Due days={task.dueInDays} done={task.status === "done"} />
          {owner ? <Who name={owner.name} /> : <Pill tone="warn">{w.unassigned}</Pill>}
        </div>
      </div>
    );
  }

  return (
    <ViewTabs
      title={t.title}
      subtitle={t.blurb}
      tabs={tabs}
      defaultValue="schedule"
      actions={
        <>
          {isManager ? (
            <Button variant="outline" size="sm" onClick={() => open({ kind: "assign" })} aria-label={w.assign.button}>
              <UserPlus />
              <span className="hidden lg:inline">{w.assign.button}</span>
            </Button>
          ) : null}
          <Button size="sm" onClick={() => open({ kind: "new-task" })}>
            {t.board.newTask}
          </Button>
        </>
      }
    >
      <ViewTab value="schedule">
        <div className="gutter flex items-center gap-3 px-4 pt-4 md:px-6">
          <ViewSwitch label={t.views} value={view} options={SCHEDULE_VIEWS.map((key) => ({ value: key, label: t.tabs[key], icon: VIEW_ICONS[key] }))} onChange={chooseView} />
        </div>
        {view === "calendar" ? (
          <Screen>
            <CalendarTab />
          </Screen>
        ) : null}
        {view === "timeline" ? (
       <Screen>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,2.1fr)_minmax(15rem,1fr)] [&>*]:min-w-0">
          <div className="bg-panel border-border/50 rounded-xl border px-4 py-3.5">
            <div className="flex h-7 items-center gap-2.5">
              <h2 className="section-title">{t.burnup.title}</h2>
              <span className="text-muted-foreground ml-auto hidden text-xs lg:inline">{t.burnup.note}</span>
            </div>
            <BurnUp
              points={burn}
              todayWeek={season.team.week}
              deadlineWeek={season.team.week + Math.ceil(season.team.event.deadlineDaysOut / 7)}
              labels={{
                scope: t.burnup.scope,
                done: t.burnup.done,
                owed: t.burnup.owed,
                today: t.burnup.today,
                deadline: t.burnup.deadline,
                week: (week) => fill(t.burnup.week, { week }),
                finished: (done, scope) => fill(t.burnup.finished, { done, scope }),
              }}
            />
          </div>
          <div className="bg-panel border-border/50 flex flex-col rounded-xl border px-4 py-3.5">
            <div className="flex h-7 items-center">
              <h2 className="section-title">{t.timeline.health.title}</h2>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-2 xl:grid-cols-2 xl:gap-x-4 xl:gap-y-5">
              <Figure label={t.timeline.health.weeksLeft} value={Math.max(0, season.team.totalWeeks - season.team.week)} />
              <Figure label={t.timeline.health.owed} value={nowBurn.scope - nowBurn.done} tone={nowBurn.scope - nowBurn.done > 0 ? "warn" : "default"} />
              <Figure label={t.timeline.health.critical} value={critical.size} />
              <Figure label={t.board.columns.blocked} value={season.tasks.filter((task) => task.status === "blocked").length} tone={season.tasks.some((task) => task.status === "blocked") ? "danger" : "default"} />
              <Figure label={t.timeline.health.milestones} value={`${season.milestones.filter((milestone) => milestoneProgress(season, milestone) >= 1).length}/${season.milestones.length}`} />
              <Figure label={t.timeline.health.warnings} value={list.length} tone={list.length > 0 ? "warn" : "default"} />
            </div>
            <div className="mt-auto flex flex-col gap-1.5 pt-4">
              <div className="flex items-baseline gap-2">
                <span className="col-head">{t.timeline.health.thisWeek}</span>
                <span className="num text-foreground/80 ml-auto text-[0.75rem] font-medium">
                  {Math.round(thisWeekHours * 10) / 10} {fill(t.timeline.health.ofCapacity, { hours: capacity })}
                </span>
              </div>
              <Meter value={thisWeekHours} max={capacity} tone={thisWeekHours > capacity ? "danger" : "brand"} className="h-1.5" />
            </div>
          </div>
        </div>
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[0.75rem]">
          <span className="flex items-center gap-1.5"><span className="border-brand-foreground inline-block h-2.5 w-4 rounded-[2px] border" /> {t.timeline.legend.critical}</span>
          <span className="flex items-center gap-1.5"><span className="bg-brand/85 inline-block h-2.5 w-4 rounded-[2px]" /> {t.timeline.legend.progress}</span>
          <span className="flex items-center gap-1.5"><span className="hatch inline-block h-2.5 w-4 rounded-[2px]" /> {t.timeline.legend.buffer}</span>
          <span className="flex items-center gap-1.5"><span className="bg-danger inline-block h-2.5 w-px" /> {t.timeline.legend.today}</span>
          <span className="flex items-center gap-1.5"><span className="bg-warn inline-block h-px w-4" /> {t.timeline.capacity}</span>
          <span className="ml-auto hidden md:inline">{t.timeline.open}</span>
        </div>
        <div className="bg-panel border-border/50 overflow-hidden rounded-xl border">
        <Gantt
          items={items}
          weeks={season.team.totalWeeks}
          todayAt={weekPosition(season, todayDate(season))}
          weekDate={(week) => weekStart(season, week)}
          shortDate={shortDate}
          load={hoursByWeek(season)}
          capacity={capacity}
          labels={{
            week: t.timeline.week,
            today: t.timeline.today,
            buffer: t.timeline.buffer,
            capacity: t.timeline.capacity,
            load: t.timeline.load,
            hours: t.timeline.hours,
            owner: t.timeline.owner,
            progress: (done, total) => fill(t.timeline.progress, { done, total }),
            bufferWeeks: (weeks) => fill(t.timeline.bufferWeeks, { weeks }),
            range: (start, end, from, to) => fill(t.timeline.dates, { from, to }),
            todayAt: (date) => fill(t.timeline.todayAt, { date }),
          }}
          onSelect={(id) => open({ kind: "milestone", id })}
        />
        </div>
       </Screen>
        ) : null}

        {view === "board" ? (
       <Screen>
        <div className="flex items-center gap-1.5 px-1">
          {(["all", "mine", "unassigned"] as const).map((key) => (
            <button key={key} type="button" onClick={() => replaceQuery({ filter: key === "all" ? null : key })} className={cn("h-7 rounded-full px-3 text-xs transition-colors", filter === key ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {t.board.filters[key]}
            </button>
          ))}
          <select value={milestoneFilter} onChange={(event) => setMilestoneFilter(event.target.value)} aria-label={t.board.milestone} className="text-muted-foreground hover:text-foreground focus-visible:border-brand border-border/60 ml-1 h-7 max-w-40 rounded-full border bg-transparent px-2.5 text-xs outline-none">
            <option value="all" className="bg-popover">
              {t.board.allMilestones}
            </option>
            {season.milestones.map((milestone) => (
              <option key={milestone.id} value={milestone.id} className="bg-popover">
                {milestone.title}
              </option>
            ))}
          </select>
          <span className="label-quiet text-muted-foreground ml-auto hidden md:inline">{t.board.drag}</span>
        </div>
        <Kanban>
          {STATUSES.map((status) => {
            const column = tasks.filter((task) => task.status === status);
            return (
              <KanbanColumn key={status} column={status} label={t.board.columns[status]} count={column.length} meta={fill(t.board.hours, { hours: hours(column) })} icon={<StatusIcon status={status} label={w.status[status]} className="size-3.5" />} over={drag?.over === status && drag.from !== status}>
                {column.length === 0 ? <p className="text-muted-foreground px-1 py-2 text-xs">{w.none}</p> : null}
                {column.map((task) => (
                  <Card key={task.id} task={task} status={status} />
                ))}
              </KanbanColumn>
            );
          })}
        </Kanban>
        <DragGhost drag={drag}>{dragged ? <Card task={dragged} status={dragged.status} ghost /> : null}</DragGhost>
       </Screen>
        ) : null}
      </ViewTab>

      <ViewTab value="playbook">
        <Screen>
          <PlaybookTab />
        </Screen>
      </ViewTab>

      <ViewTab value="workload">
       <Screen>
        <Section label={t.workload.next} action={<span className="text-muted-foreground text-xs">{t.workload.limitNote}</span>}>
        <WorkloadBars
          rows={load.rows.map((row) => ({
            id: row.member.id,
            name: row.member.name,
            role: messages.topbar.roles[row.member.role],
            tasks: row.tasks.map((task): LoadTask => ({ id: task.id, key: task.key, title: task.title, hours: Math.round((task.estimateMin / 60) * 10) / 10 })),
            blackout: row.member.id === season.me && settings.blackouts[0] ? `${settings.blackouts[0].from} to ${settings.blackouts[0].to}` : undefined,
          }))}
          limit={OVERLOAD_HOURS_PER_WEEK * 2}
          unassigned={season.tasks.filter((task) => task.assigneeId === null && task.status !== "done").map((task) => ({ id: task.id, key: task.key, title: task.title, hours: Math.round((task.estimateMin / 60) * 10) / 10 }))}
          labels={{
            limit: (limitHours) => fill(t.workload.limitLabel, { hours: limitHours }),
            total: (total) => fill(t.workload.total, { hours: Math.round(total * 10) / 10 }),
            unassigned: t.workload.unassigned,
            blackout: t.workload.blackout,
            none: t.workload.noTasks,
            perTask: (taskHours) => fill(t.workload.perTask, { hours: taskHours }),
          }}
          onSelectTask={(id) => open({ kind: "task", id })}
        />
        </Section>
       </Screen>
      </ViewTab>

      <ViewTab value="risks">
       <Screen>
        <Section label={t.risks.matrix}>
          <div className="px-3 py-3">
            <Matrix items={season.risks.map((risk, index) => ({ id: risk.id, key: fill(t.risks.key, { n: index + 1 }), title: risk.title, x: risk.probability, y: risk.impact }))} xLabel={t.risks.probability} yLabel={t.risks.impact} className="max-w-xl" />
          </div>
        </Section>
        <Section label={t.risks.register} count={season.risks.length}>
          <div className="text-muted-foreground hidden grid-cols-[2.5rem_1fr_4rem_4rem_4rem_6rem_4rem_5rem] gap-3 px-3 py-2 md:grid">
            <span className="col-head">#</span>
            {(["title", "impact", "probability", "score", "response", "owner", "status"] as const).map((column) => (
              <span key={column} className={cn("col-head", column !== "title" && column !== "response" && "text-right")}>
                {t.risks.columns[column]}
              </span>
            ))}
          </div>
          {season.risks.map((risk, index) => {
            const score = risk.impact * risk.probability;
            return (
              <div key={risk.id} className="row-item hover:bg-accent/40 grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-3 py-2.5 text-[0.875rem] md:grid-cols-[2.5rem_1fr_4rem_4rem_4rem_6rem_4rem_5rem]">
                <span className="num text-muted-foreground text-xs">{fill(t.risks.key, { n: index + 1 })}</span>
                <span className="truncate font-medium">{risk.title}</span>
                <span className="num hidden text-right md:block">{risk.impact}</span>
                <span className="num hidden text-right md:block">{risk.probability}</span>
                <span className={cn("num text-right font-semibold", score >= 12 ? "text-danger" : score >= 6 ? "text-warn" : "text-ok")}>{score}</span>
                <span className="hidden md:block"><Pill>{t.risks.responses[risk.response]}</Pill></span>
                <span className="hidden justify-end md:flex"><Who name={memberById(season, risk.ownerId)?.name ?? "?"} /></span>
                <span className="hidden justify-end md:flex"><Pill tone={risk.status === "open" ? "warn" : risk.status === "closed" ? "ok" : "muted"}>{t.risks.statuses[risk.status]}</Pill></span>
              </div>
            );
          })}
        </Section>
        <Section label={t.risks.warnings} count={list.length}>
          {list.map((warning) => (
            <Row
              key={warning.id}
              leading={<span className={cn("size-1.5 rounded-full", warning.kind === "overdue_task" || warning.kind === "cnc_after_buffer" ? "bg-danger" : "bg-warn")} aria-hidden="true" />}
              title={<span className="font-normal">{warningText(warning)}</span>}
              trailing={<WarningAction warning={warning} />}
            />
          ))}
        </Section>
       </Screen>
      </ViewTab>
    </ViewTabs>
  );
}

function Figure({ label, value, tone = "default" }: { label: string; value: string | number; tone?: "default" | "warn" | "danger" }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="col-head">{label}</span>
      <span className={cn("metric", tone === "warn" && "text-warn", tone === "danger" && "text-danger")}>{value}</span>
    </div>
  );
}

/**
 * What to do about a warning. One about a task opens the task; any other becomes a task in the
 * milestone the team is in now, once, and after that opens the task it became.
 */
function WarningAction({ warning }: { warning: Warning }) {
  const season = useSeason((state) => state.season);
  const addTask = useSeason((state) => state.addTask);
  const open = useUi((state) => state.open);
  const r = messages.screens.plan.risks;
  if (warning.link.taskId) {
    return (
      <Button variant="ghost" size="xs" className="text-brand-foreground" onClick={() => open({ kind: "task", id: warning.link.taskId! })}>
        {r.open}
      </Button>
    );
  }
  const title = warningText(warning);
  const existing = season.tasks.find((task) => task.title === title && task.status !== "done");
  if (existing) {
    return (
      <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={() => open({ kind: "task", id: existing.id })}>
        {fill(r.inPlan, { key: existing.key })}
      </Button>
    );
  }
  const week = season.team.week;
  const milestone = season.milestones.find((entry) => entry.start <= week && week <= entry.end) ?? season.milestones.find((entry) => entry.start > week) ?? season.milestones[season.milestones.length - 1];
  if (!milestone) return null;
  return (
    <Button
      variant="ghost"
      size="xs"
      className="text-brand-foreground"
      onClick={() => {
        const task = addTask({ title, milestoneId: milestone.id, assigneeId: milestone.ownerId ?? null, estimateMin: 60, dueInDays: 3, priority: 2 });
        toast.success(fill(r.made, { key: task.key }));
        open({ kind: "task", id: task.id });
      }}
    >
      {r.turn}
    </Button>
  );
}
