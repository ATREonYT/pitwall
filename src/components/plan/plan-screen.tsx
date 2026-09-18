"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Due } from "@/components/workspace/due";
import { Gantt, type GanttItem } from "@/components/workspace/gantt";
import { Kanban, KanbanColumn } from "@/components/workspace/kanban";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { Pill, StatusIcon, Who } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { WorkloadBars } from "@/components/workspace/bars";
import { messages } from "@/lib/messages";
import { OVERLOAD_HOURS_PER_WEEK, criticalPath, memberById, milestoneById, milestoneProgress, workload } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { TaskStatus } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { replaceQuery } from "@/lib/season/url";
import { warningText } from "@/lib/season/warning-text";
import { warnings } from "@/lib/season/warnings";
import { cn } from "@/lib/utils";

const t = messages.screens.plan;
const w = messages.workspace;
const STATUSES: TaskStatus[] = ["todo", "doing", "blocked", "done"];

/** Plan (SPEC §4.3) on the season: Timeline, Board, Workload, Risks. Deep-linkable by ?tab= and ?filter=. */
export function PlanScreen() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const params = useSearchParams();
  const filter = params.get("filter") ?? "all";
  const critical = criticalPath(season);
  const items: GanttItem[] = season.milestones.map((milestone) => ({
    id: milestone.id,
    title: milestone.title,
    owner: milestone.ownerRole,
    start: milestone.start,
    end: milestone.end,
    buffer: milestone.bufferWeeks,
    critical: critical.has(milestone.id),
    progress: milestoneProgress(season, milestone),
    milestone: milestone.point,
    risk: milestone.id === "m-cncbooked" && warnings(season).some((warning) => warning.kind === "cnc_after_buffer"),
  }));
  const load = workload(season);
  const list = warnings(season);
  const tabs = [
    { value: "timeline", label: t.tabs.timeline },
    { value: "board", label: t.tabs.board },
    { value: "workload", label: t.tabs.workload },
    { value: "risks", label: t.tabs.risks },
  ];
  const tasks = season.tasks.filter((task) => (filter === "mine" ? task.assigneeId === season.me : filter === "unassigned" ? task.assigneeId === null : true));
  return (
    <ViewTabs
      title={t.title}
      tabs={tabs}
      defaultValue="timeline"
      actions={
        <Button size="sm" className="rounded-full" onClick={() => open({ kind: "new-task" })}>
          <Plus />
          {t.board.newTask}
        </Button>
      }
    >
      <ViewTab value="timeline" className="flex flex-col">
        <div className="text-muted-foreground flex flex-wrap items-center gap-4 border-b px-4 py-2 text-xs md:px-5">
          <span className="flex items-center gap-1.5"><span className="border-brand inline-block h-2.5 w-4 rounded-sm border" /> {t.timeline.legend.critical}</span>
          <span className="flex items-center gap-1.5"><span className="bg-brand/35 inline-block h-2.5 w-4 rounded-sm" /> {t.timeline.legend.progress}</span>
          <span className="flex items-center gap-1.5"><span className="bg-muted-foreground/40 inline-block h-2.5 w-4 rounded-sm" /> {t.timeline.legend.buffer}</span>
          <span className="flex items-center gap-1.5"><span className="bg-danger inline-block h-2.5 w-px" /> {t.timeline.legend.today}</span>
          <span className="ml-auto">{t.timeline.open}</span>
        </div>
        <Gantt items={items} weeks={season.team.totalWeeks} today={season.team.week} labels={{ week: t.timeline.week, today: t.timeline.today, buffer: t.timeline.buffer }} onSelect={(id) => open({ kind: "milestone", id })} />
      </ViewTab>

      <ViewTab value="board" className="flex flex-col">
        <div className="flex items-center gap-1 border-b px-3 py-1.5 md:px-4">
          {(["all", "mine", "unassigned"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => replaceQuery({ filter: key === "all" ? null : key })}
              className={cn("h-7 rounded-full px-2.5 text-xs transition-colors", filter === key ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              {t.board.filters[key]}
            </button>
          ))}
        </div>
        <Kanban>
          {STATUSES.map((status) => {
            const column = tasks.filter((task) => task.status === status);
            return (
              <KanbanColumn key={status} label={w.status[status]} count={column.length} tone={status === "doing" ? "brand" : status === "done" ? "ok" : status === "blocked" ? "danger" : "muted"}>
                {column.length === 0 ? <EmptyRow>{w.none}</EmptyRow> : null}
                {column.map((task) => {
                  const owner = memberById(season, task.assigneeId);
                  return (
                    <Row
                      key={task.id}
                      size="tall"
                      className="px-3 md:px-3"
                      leading={<StatusIcon status={status} label={w.status[status]} />}
                      title={task.title}
                      meta={`${task.key} · ${milestoneById(season, task.milestoneId)?.title ?? ""}`}
                      trailing={
                        <>
                          <Due days={task.dueInDays} />
                          {owner ? <Who name={owner.name} /> : <Pill tone="warn">{w.unassigned}</Pill>}
                        </>
                      }
                      onClick={() => open({ kind: "task", id: task.id })}
                    />
                  );
                })}
              </KanbanColumn>
            );
          })}
        </Kanban>
      </ViewTab>

      <ViewTab value="workload">
        <div className="text-muted-foreground border-b px-4 py-2 text-xs md:px-5">
          {t.workload.next} · {t.workload.limitNote}
        </div>
        <WorkloadBars rows={load.rows.map((row) => ({ id: row.member.id, name: row.member.name, hours: row.hours, blackout: row.member.id === "u-dan" ? "12 to 14 Oct" : undefined }))} limit={OVERLOAD_HOURS_PER_WEEK * 2} unassignedHours={load.unassignedHours} labels={{ hours: t.workload.hours, limit: t.workload.limit, unassigned: t.workload.unassigned, blackout: t.workload.blackout }} />
      </ViewTab>

      <ViewTab value="risks" className="flex flex-col">
        <Section label={t.risks.register} count={season.risks.length}>
          <div className="text-muted-foreground row-hairline hidden grid-cols-[1fr_4rem_4rem_4rem_6rem_4rem_5rem] gap-3 px-4 py-2 md:grid md:px-5">
            {(["title", "impact", "probability", "score", "response", "owner", "status"] as const).map((column) => (
              <span key={column} className={cn("label-mono", column !== "title" && column !== "response" && "text-right")}>
                {t.risks.columns[column]}
              </span>
            ))}
          </div>
          {season.risks.map((risk) => {
            const score = risk.impact * risk.probability;
            return (
              <div key={risk.id} className="row-hairline grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 text-[13px] md:grid-cols-[1fr_4rem_4rem_4rem_6rem_4rem_5rem] md:px-5">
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
              trailing={
                warning.link.taskId ? (
                  <Button variant="ghost" size="xs" className="text-brand-foreground rounded-full" onClick={() => open({ kind: "task", id: warning.link.taskId! })}>
                    {t.risks.turn}
                  </Button>
                ) : (
                  <Button variant="ghost" size="xs" className="text-brand-foreground rounded-full" asChild>
                    <Link href={warning.link.href}>{t.risks.turn}</Link>
                  </Button>
                )
              }
            />
          ))}
        </Section>
      </ViewTab>
    </ViewTabs>
  );
}
