import { Filter, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkloadBars } from "@/components/workspace/bars";
import { Gantt, type GanttItem } from "@/components/workspace/gantt";
import { Kanban, KanbanColumn } from "@/components/workspace/kanban";
import { Row, Section } from "@/components/workspace/row";
import { Pill, PriorityBars, StatusIcon, type TaskStatus, Who } from "@/components/workspace/status";
import { ViewTab, ViewTabs } from "@/components/workspace/view-tabs";
import { fill, messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.screens.plan;
const d = messages.demo.plan;
const STATUSES: TaskStatus[] = ["todo", "doing", "blocked", "done"];

/** Plan (SPEC §4.3): Timeline, Board, Workload, Risks. Example data until T4 to T9. */
export function PlanScreen() {
  const items: GanttItem[] = d.milestones.map((m) => ({ id: m.id, title: m.title, owner: m.owner, start: m.start, end: m.end, buffer: m.buffer, critical: "critical" in m && m.critical, progress: m.progress, milestone: "milestone" in m && m.milestone, risk: "risk" in m && m.risk }));
  const tabs = [
    { value: "timeline", label: t.tabs.timeline },
    { value: "board", label: t.tabs.board },
    { value: "workload", label: t.tabs.workload },
    { value: "risks", label: t.tabs.risks },
  ];
  return (
    <ViewTabs title={t.title} tabs={tabs} defaultValue="timeline" actions={<>
            <Button variant="ghost" size="sm" className="rounded-full">
              <Filter />
              {t.board.filter}
            </Button>
            <Button size="sm" className="rounded-full">
              <Plus />
              {t.board.newTask}
            </Button>
          </>}>

      <ViewTab value="timeline" className="flex flex-col">
        <div className="text-muted-foreground flex flex-wrap items-center gap-4 border-b px-4 py-2 text-xs md:px-6">
          <span className="flex items-center gap-1.5">
            <span className="border-brand inline-block h-2.5 w-4 rounded-sm border" /> {t.timeline.legend.critical}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-brand/35 inline-block h-2.5 w-4 rounded-sm" /> {t.timeline.legend.progress}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-muted-foreground/40 inline-block h-2.5 w-4 rounded-sm" /> {t.timeline.legend.buffer}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-danger inline-block h-2.5 w-px" /> {t.timeline.legend.today}
          </span>
        </div>
        <Gantt items={items} weeks={d.weeks} today={d.today} labels={{ week: t.timeline.week, today: t.timeline.today, buffer: t.timeline.buffer }} />
      </ViewTab>

      <ViewTab value="board">
        <Kanban>
          {STATUSES.map((status) => {
            const tasks = d.tasks.filter((task) => task.status === status);
            return (
              <KanbanColumn key={status} label={t.board.columns[status]} count={tasks.length} tone={status === "doing" ? "brand" : status === "done" ? "ok" : status === "blocked" ? "danger" : "muted"}>
                {tasks.map((task) => (
                  <Row
                    key={task.id}
                    size="tall"
                    className="px-4 md:px-4"
                    leading={<StatusIcon status={status} label={t.board.columns[status]} />}
                    title={task.title}
                    meta={`${task.milestone} · ${task.due}${task.threads ? ` · ${fill(t.board.threads, { count: task.threads })}` : ""}`}
                    trailing={
                      <>
                        <PriorityBars level={task.priority as 0 | 1 | 2 | 3} label={t.board.priority[String(task.priority) as "0" | "1" | "2" | "3"]} />
                        {task.owner ? <Who name={task.owner} /> : <Pill tone="warn">{t.board.unassigned}</Pill>}
                      </>
                    }
                  />
                ))}
              </KanbanColumn>
            );
          })}
        </Kanban>
      </ViewTab>

      <ViewTab value="workload">
        <div className="text-muted-foreground border-b px-4 py-2 text-xs md:px-6">
          {t.workload.next} · {t.workload.limitNote}
        </div>
        <WorkloadBars rows={d.workload.rows} limit={d.workload.limit} unassignedHours={d.workload.unassigned} labels={{ hours: t.workload.hours, limit: t.workload.limit, unassigned: t.workload.unassigned, blackout: t.workload.blackout }} />
      </ViewTab>

      <ViewTab value="risks" className="flex flex-col">
        <Section
          label={t.risks.register}
          count={d.risks.length}
          action={
            <Button variant="ghost" size="xs" className="rounded-full">
              <Plus />
              {t.risks.add}
            </Button>
          }
        >
          <div className="text-muted-foreground row-hairline hidden grid-cols-[1fr_5rem_5rem_4rem_6rem_5rem_5rem] gap-3 px-4 py-2 text-[11px] md:grid md:px-6">
            {(["title", "impact", "probability", "score", "response", "owner", "status"] as const).map((column) => (
              <span key={column} className={cn("label-mono", column !== "title" && column !== "response" && "text-right")}>
                {t.risks.columns[column]}
              </span>
            ))}
          </div>
          {d.risks.map((risk) => {
            const score = risk.impact * risk.probability;
            return (
              <div key={risk.id} className="row-hairline hover:bg-accent/40 grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 text-[13.5px] md:grid-cols-[1fr_5rem_5rem_4rem_6rem_5rem_5rem] md:px-6">
                <span className="truncate font-medium">{risk.title}</span>
                <span className="num hidden text-right md:block">{risk.impact}</span>
                <span className="num hidden text-right md:block">{risk.probability}</span>
                <span className={cn("num text-right font-semibold", score >= 12 ? "text-danger" : score >= 6 ? "text-warn" : "text-ok")}>{score}</span>
                <span className="hidden md:block">
                  <Pill>{t.risks.responses[risk.response as "avoid" | "mitigate" | "transfer" | "accept"]}</Pill>
                </span>
                <span className="hidden justify-end md:flex">
                  <Who name={risk.owner} />
                </span>
                <span className="hidden justify-end md:flex">
                  <Pill tone={risk.status === "open" ? "warn" : risk.status === "closed" ? "ok" : "muted"}>{t.risks.statuses[risk.status as "open" | "watching" | "closed"]}</Pill>
                </span>
              </div>
            );
          })}
        </Section>
        <Section label={t.risks.warnings} count={d.warnings.length}>
          {d.warnings.map((warning) => (
            <Row
              key={warning.id}
              leading={<span className="bg-warn size-1.5 rounded-full" aria-hidden="true" />}
              title={<span className="font-normal">{warning.text}</span>}
              trailing={
                <Button variant="ghost" size="xs" className="text-brand-foreground rounded-full">
                  {t.risks.turn}
                </Button>
              }
            />
          ))}
        </Section>
      </ViewTab>
    </ViewTabs>
  );
}
