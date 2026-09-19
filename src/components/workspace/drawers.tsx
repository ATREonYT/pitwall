"use client";

import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Due } from "@/components/workspace/due";
import { Row } from "@/components/workspace/row";
import { Pill, StatusIcon, Who } from "@/components/workspace/status";
import { Segmented } from "@/components/charts/segmented";
import { fill, messages } from "@/lib/messages";
import { milestoneById, milestoneProgress, taskById, tasksForMilestone } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Id, TaskStatus } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";

const t = messages.workspace;
const STATUSES: TaskStatus[] = ["todo", "doing", "blocked", "done"];

/** Label/value line inside a drawer. */
function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="row-item flex min-h-10 items-center gap-4 px-5 py-2 text-[0.8125rem]">
      <span className="text-muted-foreground w-24 shrink-0">{label}</span>
      <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
    </div>
  );
}

function Frame({ open, title, kicker, description, children }: { open: boolean; title: React.ReactNode; kicker?: React.ReactNode; description: string; children: React.ReactNode }) {
  const close = useUi((state) => state.close);
  return (
    <Sheet open={open} onOpenChange={(next) => !next && close()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="gap-1 border-b px-5 py-4">
          {kicker ? <div className="label-mono text-muted-foreground">{kicker}</div> : null}
          <SheetTitle className="text-[0.9375rem] leading-snug font-semibold">{title}</SheetTitle>
          <SheetDescription className="sr-only">{description}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col overflow-y-auto">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

function TaskDrawer({ id }: { id: Id }) {
  const season = useSeason((state) => state.season);
  const setTaskStatus = useSeason((state) => state.setTaskStatus);
  const assignTask = useSeason((state) => state.assignTask);
  const open = useUi((state) => state.open);
  const close = useUi((state) => state.close);
  const task = taskById(season, id);
  if (!task) return null;
  const milestone = milestoneById(season, task.milestoneId);
  const thread = task.threadId ? season.channels.find((channel) => channel.id === task.threadId) : undefined;
  const threadCount = thread ? season.messages.filter((message) => message.channelId === thread.id).length : 0;
  return (
    <Frame open title={task.title} kicker={task.key} description={t.task.title}>
      <Line label={t.task.status}>
        <div className="flex flex-wrap gap-1">
          {STATUSES.map((status) => (
            <button key={status} type="button" onClick={() => setTaskStatus(task.id, status)} className={cn("flex h-7 items-center gap-1.5 rounded-sm border px-2 text-xs transition-colors", task.status === status ? "border-brand/60 bg-brand/10 text-foreground" : "text-muted-foreground hover:text-foreground")}>
              <StatusIcon status={status} label={t.status[status]} className="size-3.5" />
              {t.status[status]}
            </button>
          ))}
        </div>
      </Line>
      <Line label={t.task.assignee}>
        <div className="flex flex-wrap gap-1">
          <button type="button" onClick={() => assignTask(task.id, null)} className={cn("h-7 rounded-sm border px-2 text-xs", task.assigneeId === null ? "border-brand/60 bg-brand/10" : "text-muted-foreground hover:text-foreground")}>
            {t.unassigned}
          </button>
          {season.members
            .filter((member) => member.role !== "teacher")
            .map((member) => (
              <button key={member.id} type="button" onClick={() => assignTask(task.id, member.id)} className={cn("flex h-7 items-center gap-1.5 rounded-sm border px-2 text-xs", task.assigneeId === member.id ? "border-brand/60 bg-brand/10" : "text-muted-foreground hover:text-foreground")}>
                <Who name={member.name} className="size-4 text-[0.5625rem]" />
                {member.name}
              </button>
            ))}
        </div>
      </Line>
      <Line label={t.task.milestone}>
        {milestone ? (
          <button type="button" onClick={() => open({ kind: "milestone", id: milestone.id })} className="text-brand-foreground inline-flex items-center gap-1 hover:underline">
            {milestone.title}
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </button>
        ) : null}
      </Line>
      <Line label={t.task.due}>
        <Due days={task.dueInDays} done={task.status === "done"} className="text-[0.8125rem]" />
      </Line>
      <Line label={t.task.estimate}>
        <span className="num">{task.estimateMin} min</span>
      </Line>
      <Line label={t.task.priority}>
        <span>{t.priority[String(task.priority) as "0" | "1" | "2" | "3"]}</span>
      </Line>
      {task.blockedBy.length > 0 ? (
        <Line label={t.task.blockedBy}>
          <div className="flex flex-wrap gap-1">
            {task.blockedBy.map((blockerId) => {
              const blocker = taskById(season, blockerId);
              return blocker ? (
                <button key={blockerId} type="button" onClick={() => open({ kind: "task", id: blockerId })} className="num text-brand-foreground text-xs hover:underline">
                  {blocker.key}
                </button>
              ) : null;
            })}
          </div>
        </Line>
      ) : null}
      <div className="row-item px-5 py-3">
        <div className="label-mono text-muted-foreground mb-1.5">{t.task.description}</div>
        <p className={cn("text-[0.8125rem] leading-relaxed", !task.description && "text-muted-foreground")}>{task.description || t.task.noDescription}</p>
      </div>
      <div className="row-item flex items-center justify-between px-5 py-3">
        <span className="text-[0.8125rem]">
          <span className="label-mono text-muted-foreground mr-2">{t.thread}</span>
          {thread ? <span className="text-xs">{fill(t.task.inThread, { name: thread.name })} <span className="num text-muted-foreground">· {threadCount}</span></span> : <span className="text-muted-foreground text-xs">{t.noThread}</span>}
        </span>
        {thread ? (
          <Button variant="ghost" size="xs" className="text-brand-foreground" asChild>
            <Link href={`/app/chat?channel=${thread.id}`} onClick={close}>
              {t.openThread}
              <ArrowUpRight />
            </Link>
          </Button>
        ) : null}
      </div>
      <div className="mt-auto flex justify-end gap-2 border-t px-5 py-3">
        {task.status === "done" ? (
          <Button variant="outline" size="sm" onClick={() => setTaskStatus(task.id, "todo")}>
            {t.task.reopen}
          </Button>
        ) : (
          <Button size="sm" onClick={() => setTaskStatus(task.id, "done")}>
            <Check />
            {t.task.markDone}
          </Button>
        )}
      </div>
    </Frame>
  );
}

function MilestoneDrawer({ id }: { id: Id }) {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const milestone = milestoneById(season, id);
  if (!milestone) return null;
  const tasks = tasksForMilestone(season, milestone.id);
  const progress = milestoneProgress(season, milestone);
  return (
    <Frame open title={milestone.title} kicker={fill(t.milestone.window, { start: milestone.start, end: milestone.end })} description={t.milestone.title}>
      <Line label={t.milestone.owner}>{milestone.ownerRole}</Line>
      <Line label={t.milestone.progress}>
        <span className="num w-10">{Math.round(progress * 100)}%</span>
        <Segmented done={Math.round(progress * tasks.length)} total={tasks.length} className="w-32" />
      </Line>
      {milestone.bufferWeeks > 0 ? <Line label={t.timelineBuffer}>{fill(t.milestone.buffer, { weeks: milestone.bufferWeeks })}</Line> : null}
      {milestone.critical ? (
        <Line label={t.milestone.path}>
          <Pill tone="brand">{t.milestone.critical}</Pill>
        </Line>
      ) : null}
      {milestone.dependsOn.length > 0 ? (
        <Line label={t.milestone.dependsOn}>
          <div className="flex flex-wrap gap-1">
            {milestone.dependsOn.map((depId) => {
              const dep = milestoneById(season, depId);
              return dep ? (
                <button key={depId} type="button" onClick={() => open({ kind: "milestone", id: depId })} className="hover:border-brand/60 h-7 rounded-sm border px-2.5 text-xs transition-colors">
                  {dep.title}
                </button>
              ) : null;
            })}
          </div>
        </Line>
      ) : null}
      <div className="flex h-9 items-center justify-between px-5">
        <span className="label-mono text-muted-foreground">
          {t.milestone.tasks} <span className="num">{tasks.length}</span>
        </span>
        <Button variant="ghost" size="xs" className="text-brand-foreground" onClick={() => open({ kind: "new-task", milestoneId: milestone.id })}>
          {t.milestone.addTask}
        </Button>
      </div>
      <div className="border-t">
        {tasks.map((task) => (
          <Row key={task.id} id={task.key} leading={<StatusIcon status={task.status} label={t.status[task.status]} />} title={task.title} trailing={<Due days={task.dueInDays} done={task.status === "done"} />} onClick={() => open({ kind: "task", id: task.id })} />
        ))}
      </div>
    </Frame>
  );
}

function SponsorDrawer({ id }: { id: Id }) {
  const season = useSeason((state) => state.season);
  const toggle = useSeason((state) => state.toggleObligation);
  const sponsor = season.sponsors.find((entry) => entry.id === id);
  if (!sponsor) return null;
  const done = sponsor.obligations.filter((obligation) => obligation.done).length;
  return (
    <Frame open title={sponsor.name} kicker={messages.screens.money.sponsors.stages[sponsor.stage]} description={t.sponsor.title}>
      <Line label={t.sponsor.contact}>{sponsor.contact}</Line>
      <Line label={t.sponsor.amount}>
        <span className="num">{sponsor.amount ? sponsor.amount.toLocaleString("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }) : t.none}</span>
      </Line>
      {sponsor.inKind ? <Line label={t.sponsor.inKind}>{sponsor.inKind}</Line> : null}
      <div className="flex h-9 items-center justify-between px-5">
        <span className="label-mono text-muted-foreground">{t.sponsor.obligations}</span>
        <span className="num text-muted-foreground text-xs">{fill(t.sponsor.done, { done, total: sponsor.obligations.length })}</span>
      </div>
      <div className="border-t">
        {sponsor.obligations.map((obligation, index) => (
          <label key={obligation.label} className="row-item hover:bg-accent/40 flex min-h-10 cursor-pointer items-center gap-3 px-5 text-[0.8125rem]">
            <Checkbox checked={obligation.done} onCheckedChange={() => toggle(sponsor.id, index)} className="size-4 rounded-[3px]" />
            <span className={cn(obligation.done && "text-muted-foreground line-through")}>{obligation.label}</span>
          </label>
        ))}
      </div>
    </Frame>
  );
}

function CheckinDrawer() {
  const season = useSeason((state) => state.season);
  const submit = useSeason((state) => state.submitCheckin);
  const close = useUi((state) => state.close);
  const [form, setForm] = useState({ done: "", doing: "", stuck: "" });
  const fields = (["done", "doing", "stuck"] as const).map((key) => ({ key, label: t.checkin[key], placeholder: t.checkin[`placeholder${key[0]!.toUpperCase()}${key.slice(1)}` as "placeholderDone" | "placeholderDoing" | "placeholderStuck"] }));
  return (
    <Frame open title={t.checkin.title} kicker={fill(t.checkin.week, { week: season.team.week })} description={t.checkin.title}>
      <form
        className="flex flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          submit(form);
          close();
        }}
      >
        {fields.map((field) => (
          <div key={field.key} className="row-item flex flex-col gap-1.5 px-5 py-3">
            <label htmlFor={`checkin-${field.key}`} className="label-mono text-muted-foreground">
              {field.label}
            </label>
            <textarea id={`checkin-${field.key}`} value={form[field.key]} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} placeholder={field.placeholder} rows={2} className="placeholder:text-muted-foreground/70 focus-visible:border-brand w-full resize-none rounded-sm border bg-transparent px-2.5 py-2 text-[0.8125rem] outline-none" />
          </div>
        ))}
        <p className="text-muted-foreground px-5 py-3 text-xs">{t.checkin.thanks}</p>
        <div className="mt-auto flex justify-end border-t px-5 py-3">
          <Button type="submit" size="sm" disabled={!form.done.trim() && !form.doing.trim()}>
            {t.checkin.submit}
          </Button>
        </div>
      </form>
    </Frame>
  );
}

function NewTaskDrawer({ milestoneId }: { milestoneId?: Id }) {
  const season = useSeason((state) => state.season);
  const addTask = useSeason((state) => state.addTask);
  const open = useUi((state) => state.open);
  const [title, setTitle] = useState("");
  const [milestone, setMilestone] = useState<Id>(milestoneId ?? season.milestones.find((entry) => entry.end >= season.team.week)?.id ?? season.milestones[0]!.id);
  const [assignee, setAssignee] = useState<Id | null>(season.me);
  const [estimate, setEstimate] = useState(30);
  const [due, setDue] = useState(7);
  return (
    <Frame open title={t.newTask.title} kicker={t.newTask.hint} description={t.newTask.title}>
      <form
        className="flex flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim()) return;
          const task = addTask({ title: title.trim(), milestoneId: milestone, assigneeId: assignee, estimateMin: estimate, dueInDays: due });
          open({ kind: "task", id: task.id });
        }}
      >
        <div className="row-item px-5 py-3">
          <label htmlFor="new-task-title" className="label-mono text-muted-foreground mb-1.5 block">
            {t.newTask.name}
          </label>
          <input id="new-task-title" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t.newTask.namePlaceholder} className="placeholder:text-muted-foreground/70 focus-visible:border-brand h-9 w-full rounded-sm border bg-transparent px-2.5 text-[0.8125rem] outline-none" />
        </div>
        <Line label={t.task.milestone}>
          <select value={milestone} onChange={(event) => setMilestone(event.target.value)} className="focus-visible:border-brand h-8 max-w-full rounded-sm border bg-transparent px-2 text-[0.8125rem] outline-none">
            {season.milestones.map((entry) => (
              <option key={entry.id} value={entry.id} className="bg-popover">
                {entry.title}
              </option>
            ))}
          </select>
        </Line>
        <Line label={t.task.assignee}>
          <select value={assignee ?? ""} onChange={(event) => setAssignee(event.target.value || null)} className="focus-visible:border-brand h-8 rounded-sm border bg-transparent px-2 text-[0.8125rem] outline-none">
            <option value="" className="bg-popover">
              {t.unassigned}
            </option>
            {season.members
              .filter((member) => member.role !== "teacher")
              .map((member) => (
                <option key={member.id} value={member.id} className="bg-popover">
                  {member.name}
                </option>
              ))}
          </select>
        </Line>
        <Line label={t.task.estimate}>
          <input type="number" min={5} step={5} value={estimate} onChange={(event) => setEstimate(Number(event.target.value))} className="num focus-visible:border-brand h-8 w-20 rounded-sm border bg-transparent px-2 text-right text-[0.8125rem] outline-none" />
          <span className="text-muted-foreground text-xs">min</span>
        </Line>
        <Line label={t.task.due}>
          <input type="number" min={0} value={due} onChange={(event) => setDue(Number(event.target.value))} className="num focus-visible:border-brand h-8 w-20 rounded-sm border bg-transparent px-2 text-right text-[0.8125rem] outline-none" />
          <span className="text-muted-foreground text-xs">{t.newTask.dueUnit}</span>
        </Line>
        <div className="mt-auto flex justify-end border-t px-5 py-3">
          <Button type="submit" size="sm" disabled={!title.trim()}>
            {t.newTask.create}
          </Button>
        </div>
      </form>
    </Frame>
  );
}

/** Mounted once in the shell. Renders whichever drawer the UI store says is open. */
export function Drawers() {
  const drawer = useUi((state) => state.drawer);
  if (!drawer) return null;
  switch (drawer.kind) {
    case "task":
      return <TaskDrawer key={drawer.id} id={drawer.id} />;
    case "milestone":
      return <MilestoneDrawer key={drawer.id} id={drawer.id} />;
    case "sponsor":
      return <SponsorDrawer key={drawer.id} id={drawer.id} />;
    case "checkin":
      return <CheckinDrawer />;
    case "new-task":
      return <NewTaskDrawer milestoneId={drawer.milestoneId} />;
  }
}

/** A small link that opens the task drawer, for cards and warnings. */
export function TaskLink({ id, children, className }: { id: Id; children: React.ReactNode; className?: string }) {
  const open = useUi((state) => state.open);
  return (
    <button type="button" onClick={() => open({ kind: "task", id })} className={cn("text-brand-foreground hover:underline", className)}>
      {children}
    </button>
  );
}

