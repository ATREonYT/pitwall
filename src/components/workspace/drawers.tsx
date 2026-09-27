"use client";

import { ArrowUpRight, Bell, Check, Pencil, Upload } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Comments } from "@/components/workspace/comments";
import { Connected } from "@/components/workspace/connected";
import { History } from "@/components/workspace/history";
import { Due } from "@/components/workspace/due";
import { HereNow } from "@/components/workspace/presence";
import { Frame, Line } from "@/components/workspace/drawer-frame";
import { LogDrawer, PartDrawer } from "@/components/build/drawers";
import { RunDrawer } from "@/components/race/run-drawer";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { Row } from "@/components/workspace/row";
import { Pill, StatusIcon, Who } from "@/components/workspace/status";
import { Segmented } from "@/components/charts/segmented";
import { fill, messages } from "@/lib/messages";
import { dayKey, daysBetween } from "@/lib/season/calendar";
import { addDays, isOpen, milestoneById, milestoneProgress, taskById, tasksForMilestone, todayDate, workload } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Id, TaskStatus } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { ACCENTS } from "@/lib/team/accents";
import { useIdentity } from "@/lib/team/identity";
import { TeamMark } from "@/components/workspace/team-mark";
import { cn } from "@/lib/utils";
import { isObserver } from "@/lib/season/roles";

const t = messages.workspace;
const STATUSES: TaskStatus[] = ["todo", "doing", "blocked", "done"];

function TaskDrawer({ id }: { id: Id }) {
  const season = useSeason((state) => state.season);
  const setTaskStatus = useSeason((state) => state.setTaskStatus);
  const assignTask = useSeason((state) => state.assignTask);
  const setTaskDue = useSeason((state) => state.setTaskDue);
  const editTask = useSeason((state) => state.editTask);
  const nudge = useSeason((state) => state.nudgeTask);
  const open = useUi((state) => state.open);
  const close = useUi((state) => state.close);
  const [editing, setEditing] = useState<"none" | "title" | "description">("none");
  const [draft, setDraft] = useState("");
  // Marking a task blocked asks what is in the way, so the next person knows without asking.
  const [blocking, setBlocking] = useState(false);
  const [reason, setReason] = useState("");
  const task = taskById(season, id);
  if (!task) return null;
  const milestone = milestoneById(season, task.milestoneId);
  const thread = task.threadId ? season.channels.find((channel) => channel.id === task.threadId) : undefined;
  const owner = season.members.find((member) => member.id === task.assigneeId);

  return (
    <Frame open title={task.title} kicker={task.key} description={t.task.title}>
      <div className="flex px-5 pt-3 empty:hidden">
        <HereNow place={`task:${task.id}`} />
      </div>
      <div className="px-5 pt-3 pb-1 empty:hidden">
        <Connected on={{ type: "task", id: task.id }} heading />
      </div>
      {editing === "title" ? (
        <div className="row-item flex items-center gap-2 px-5 py-3">
          <input
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                editTask(task.id, { title: draft.trim() || task.title });
                setEditing("none");
              }
              if (event.key === "Escape") setEditing("none");
            }}
            className="focus-visible:border-brand h-9 flex-1 rounded-lg border bg-transparent px-2.5 text-[0.875rem] outline-none"
            aria-label={t.task.editTitle}
          />
          <Button size="xs" onClick={() => { editTask(task.id, { title: draft.trim() || task.title }); setEditing("none"); }}>{t.task.save}</Button>
          <Button variant="ghost" size="xs" onClick={() => setEditing("none")}>{t.task.cancel}</Button>
        </div>
      ) : (
        <button type="button" onClick={() => { setDraft(task.title); setEditing("title"); }} className="row-item hover:bg-accent/40 flex items-center gap-2 px-5 py-2 text-left">
          <Pencil className="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
          <span className="text-muted-foreground text-xs">{t.task.editTitle}</span>
        </button>
      )}

      <Line label={t.task.status}>
        <div className="flex flex-wrap gap-1">
          {STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={task.status === status}
              onClick={() => {
                if (status === "blocked" && task.status !== "blocked") return setBlocking(true);
                setBlocking(false);
                setTaskStatus(task.id, status);
              }}
              className={cn("flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors", task.status === status ? "border-brand/60 bg-brand/10 text-foreground" : "text-muted-foreground hover:text-foreground hover:border-border")}>
              <StatusIcon status={status} label={t.status[status]} className="size-3.5" />
              {t.status[status]}
            </button>
          ))}
        </div>
      </Line>
      {blocking ? (
        <form
          className="bg-accent/40 mx-5 my-2 flex flex-col gap-2 rounded-lg p-3"
          onSubmit={(event) => {
            event.preventDefault();
            setTaskStatus(task.id, "blocked", reason);
            setBlocking(false);
            setReason("");
          }}
        >
          <label htmlFor="block-reason" className="text-xs font-medium">
            {t.task.blockWhy}
          </label>
          <input id="block-reason" autoFocus value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t.task.blockPlaceholder} className="focus-visible:border-foreground/40 bg-background h-9 rounded-md border px-2.5 text-sm outline-none" />
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm">
              {t.task.block}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setBlocking(false)}>
              {t.task.cancel}
            </Button>
          </div>
        </form>
      ) : null}

      <Line label={t.task.assignee}>
        <div className="flex flex-wrap gap-1">
          <button type="button" onClick={() => assignTask(task.id, null)} className={cn("h-7 rounded-full border px-2.5 text-xs transition-colors", task.assigneeId === null ? "border-brand/60 bg-brand/10" : "text-muted-foreground hover:text-foreground hover:border-border")}>
            {t.unassigned}
          </button>
          {season.members
            .filter((member) => !isObserver(member.role))
            .map((member) => (
              <button key={member.id} type="button" onClick={() => assignTask(task.id, member.id)} className={cn("flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors", task.assigneeId === member.id ? "border-brand/60 bg-brand/10" : "text-muted-foreground hover:text-foreground hover:border-border")}>
                <Who name={member.name} className="size-4 text-[0.5625rem]" />
                {member.name}
              </button>
            ))}
        </div>
      </Line>

      <Line label={t.task.due}>
        <Due days={task.dueInDays} done={task.status === "done"} className="text-[0.875rem]" />
        <span className="ml-auto flex items-center gap-1">
          {([["dueToday", 0], ["due1d", 1], ["due1w", 7]] as const).map(([key, days]) => (
            <button key={key} type="button" onClick={() => setTaskDue(task.id, days)} className={cn("h-7 rounded-full border px-2.5 text-xs transition-colors", task.dueInDays === days ? "border-brand/60 bg-brand/10" : "text-muted-foreground hover:text-foreground hover:border-border")}>
              {t.task[key]}
            </button>
          ))}
        </span>
      </Line>

      <Line label={t.task.milestone}>
        {milestone ? (
          <button type="button" onClick={() => open({ kind: "milestone", id: milestone.id })} className="text-brand-foreground inline-flex items-center gap-1 hover:underline">
            {milestone.title}
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </button>
        ) : null}
      </Line>

      <Line label={t.task.estimate}>
        <span className="num">{task.estimateMin} min</span>
        <span className="text-muted-foreground ml-auto text-xs">{t.priority[String(task.priority) as "0" | "1" | "2" | "3"]}</span>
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
        <div className="col-head mb-1.5">{t.task.description}</div>
        {editing === "description" ? (
          <div className="flex flex-col gap-2">
            <textarea
              autoFocus
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={4}
              placeholder={t.task.editDescription}
              className="placeholder:text-muted-foreground/80 focus-visible:border-brand w-full resize-none rounded-lg border bg-transparent px-2.5 py-2 text-[0.875rem] leading-relaxed outline-none"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="xs" onClick={() => setEditing("none")}>{t.task.cancel}</Button>
              <Button size="xs" onClick={() => { editTask(task.id, { description: draft }); setEditing("none"); }}>{t.task.save}</Button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => { setDraft(task.description); setEditing("description"); }} className="hover:bg-accent/40 -mx-1.5 block w-[calc(100%+0.75rem)] rounded-lg px-1.5 py-1 text-left">
            <p className={cn("text-[0.875rem] leading-relaxed", !task.description && "text-muted-foreground")}>{task.description || t.task.editDescription}</p>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3 px-5 py-4">
        <div className="flex items-center gap-2">
          <span className="col-head">{messages.workspace.comments.title}</span>
          {thread ? (
            <Button variant="ghost" size="xs" className="text-brand-foreground ml-auto" asChild>
              <Link href={`/app/chat?channel=${thread.id}`} onClick={close}>
                {t.openThread}
                <ArrowUpRight />
              </Link>
            </Button>
          ) : null}
        </div>
        <Comments on={{ type: "task", id: task.id }} />
      </div>

      <div className="flex flex-col gap-3 border-t px-5 py-4">
        <span className="col-head">{messages.workspace.history.title}</span>
        <History on={{ type: "task", id: task.id }} />
      </div>

      <div className="mt-auto flex items-center gap-2 border-t px-5 py-3">
        {owner && owner.id !== season.me ? (
          <Button variant="outline" size="sm" onClick={() => nudge(task.id)}>
            <Bell />
            {t.comment.nudge}
          </Button>
        ) : null}
        <span className="ml-auto" />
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
        <span className="label-quiet text-muted-foreground">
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
      {sponsor.inKind ? <Line label={t.sponsor.inKind}>{sponsor.inKindValue ? fill(t.sponsor.worth, { what: sponsor.inKind, amount: sponsor.inKindValue.toLocaleString("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }) }) : sponsor.inKind}</Line> : null}
      <div className="flex justify-end px-5 pb-1">
        <EditSponsor sponsorId={sponsor.id} />
      </div>
      <div className="flex h-9 items-center justify-between px-5">
        <span className="col-head">{t.sponsor.obligations}</span>
        <span className="num text-muted-foreground text-xs">{fill(t.sponsor.done, { done, total: sponsor.obligations.length })}</span>
      </div>
      <div className="border-t">
        {sponsor.obligations.map((obligation, index) => (
          <label key={obligation.label} className="row-item hover:bg-accent/40 flex min-h-10 cursor-pointer items-center gap-3 px-5 text-[0.875rem]">
            <Checkbox checked={obligation.done} onCheckedChange={() => toggle(sponsor.id, index)} className="size-4 rounded-[3px]" />
            <span className={cn(obligation.done && "text-muted-foreground line-through")}>{obligation.label}</span>
          </label>
        ))}
      </div>
    </Frame>
  );
}

/** Cash and support in kind for one sponsor, both of which count. */
function EditSponsor({ sponsorId }: { sponsorId: Id }) {
  const sponsor = useSeason((state) => state.season.sponsors.find((entry) => entry.id === sponsorId));
  const updateSponsor = useSeason((state) => state.updateSponsor);
  const d = t.sponsor.editDialog;
  if (!sponsor) return null;
  return (
    <QuickDialog
      trigger={
        <Button size="xs" variant="ghost">
          {t.sponsor.edit}
        </Button>
      }
      title={d.title}
      description={d.description}
      fields={[
        { key: "amount", label: d.amount, type: "number", initial: String(sponsor.amount) },
        { key: "inKind", label: d.inKind, initial: sponsor.inKind },
        { key: "inKindValue", label: d.inKindValue, type: "number", initial: sponsor.inKindValue ? String(sponsor.inKindValue) : "" },
      ]}
      submit={d.submit}
      onSubmit={(values) => {
        const amount = values.amount?.trim() ? Number(values.amount) : 0;
        const worth = values.inKindValue?.trim() ? Number(values.inKindValue) : null;
        if (!Number.isFinite(amount) || amount < 0 || (worth !== null && (!Number.isFinite(worth) || worth < 0))) return d.invalid;
        updateSponsor(sponsor.id, { amount, inKind: values.inKind?.trim() ?? "", inKindValue: worth });
      }}
      success={fill(d.saved, { name: sponsor.name })}
    />
  );
}

function CheckinDrawer() {
  const season = useSeason((state) => state.season);
  const submit = useSeason((state) => state.submitCheckin);
  const close = useUi((state) => state.close);
  // What I logged on the car this week is most of "done" already, so it starts there.
  const logged = season.buildLog.filter((entry) => entry.memberId === season.me && entry.daysAgo < 7).map((entry) => entry.text);
  const [form, setForm] = useState({ done: logged.join(". "), doing: "", stuck: "" });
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
            <label htmlFor={`checkin-${field.key}`} className="col-head">
              {field.label}
            </label>
            <textarea id={`checkin-${field.key}`} value={form[field.key]} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} placeholder={field.placeholder} rows={2} className="placeholder:text-muted-foreground/80 focus-visible:border-brand w-full resize-none rounded-sm border bg-transparent px-2.5 py-2 text-[0.875rem] outline-none" />
          </div>
        ))}
        {logged.length > 0 ? <p className="text-muted-foreground px-5 pt-1 text-xs">{t.checkin.fromLog}</p> : null}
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

function NewTaskDrawer({ milestoneId, dueInDays }: { milestoneId?: Id; dueInDays?: number }) {
  const season = useSeason((state) => state.season);
  const addTask = useSeason((state) => state.addTask);
  const open = useUi((state) => state.open);
  const [title, setTitle] = useState("");
  // A team with no milestones yet gets one made for the task (see addTask), so the choice is hidden.
  const [milestone, setMilestone] = useState<Id>(milestoneId ?? season.milestones.find((entry) => entry.end >= season.team.week)?.id ?? season.milestones[0]?.id ?? "");
  // Nobody by default: a task is handed to someone on purpose, not because they happened to write it.
  const [assignee, setAssignee] = useState<Id | null>(null);
  const [estimate, setEstimate] = useState(30);
  const [due, setDue] = useState(dueInDays ?? 7);
  const today = todayDate(season);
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
          <label htmlFor="new-task-title" className="col-head mb-1.5 block">
            {t.newTask.name}
          </label>
          <input id="new-task-title" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t.newTask.namePlaceholder} className="placeholder:text-muted-foreground/80 focus-visible:border-brand h-9 w-full rounded-sm border bg-transparent px-2.5 text-[0.875rem] outline-none" />
        </div>
        {season.milestones.length > 0 ? (
          <Line label={t.task.milestone}>
            <select value={milestone} onChange={(event) => setMilestone(event.target.value)} className="focus-visible:border-brand h-8 max-w-full rounded-sm border bg-transparent px-2 text-[0.875rem] outline-none">
              {season.milestones.map((entry) => (
                <option key={entry.id} value={entry.id} className="bg-popover">
                  {entry.title}
                </option>
              ))}
            </select>
          </Line>
        ) : null}
        <Line label={t.task.assignee}>
          <select value={assignee ?? ""} onChange={(event) => setAssignee(event.target.value || null)} className="focus-visible:border-brand h-8 rounded-sm border bg-transparent px-2 text-[0.875rem] outline-none">
            <option value="" className="bg-popover">
              {t.unassigned}
            </option>
            {season.members
              .filter((member) => !isObserver(member.role))
              .map((member) => (
                <option key={member.id} value={member.id} className="bg-popover">
                  {member.id === season.me ? fill(t.newTask.you, { name: member.name }) : member.name}
                </option>
              ))}
          </select>
        </Line>
        <Line label={t.task.estimate}>
          <input type="number" min={5} step={5} value={estimate} onChange={(event) => setEstimate(Number(event.target.value))} className="num focus-visible:border-brand h-8 w-20 rounded-sm border bg-transparent px-2 text-right text-[0.875rem] outline-none" />
          <span className="text-muted-foreground text-xs">min</span>
        </Line>
        <Line label={t.task.due}>
          <span className="flex flex-col gap-1 py-1">
            <input
              type="date"
              aria-label={t.task.due}
              aria-describedby="new-task-due-hint"
              value={dayKey(addDays(today, due))}
              min={dayKey(today)}
              onChange={(event) => {
                const picked = new Date(`${event.target.value}T00:00:00Z`);
                if (!Number.isNaN(picked.getTime())) setDue(Math.max(0, daysBetween(today, picked)));
              }}
              className="num focus-visible:border-brand h-8 w-40 rounded-sm border bg-transparent px-2 text-[0.875rem] outline-none"
            />
            <span id="new-task-due-hint" className="text-muted-foreground text-xs">
              {due === 0 ? t.newTask.fromNow.today : due === 1 ? t.newTask.fromNow.tomorrow : fill(t.newTask.fromNow.days, { count: due })}
            </span>
          </span>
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
      return <NewTaskDrawer milestoneId={drawer.milestoneId} dueInDays={drawer.dueInDays} />;
    case "assign":
      return <AssignDrawer memberId={drawer.memberId} />;
    case "identity":
      return <IdentityDrawer />;
    case "part":
      return <PartDrawer key={drawer.id} id={drawer.id} />;
    case "log":
      return <LogDrawer key={drawer.partId ?? "car"} partId={drawer.partId} park={drawer.park} />;
    case "run":
      return <RunDrawer key={drawer.id} id={drawer.id} />;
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


/** Every open task the manager could still hand out, with the person picker above it. */
function AssignDrawer({ memberId }: { memberId?: Id }) {
  const season = useSeason((state) => state.season);
  const assignTask = useSeason((state) => state.assignTask);
  const open = useUi((state) => state.open);
  const load = workload(season);
  const [to, setTo] = useState<Id | null>(memberId ?? null);
  const [tab, setTab] = useState<"unowned" | "late" | "open">("unowned");
  const [last, setLast] = useState<string | null>(null);

  const openTasks = season.tasks.filter(isOpen);
  const lists = {
    unowned: openTasks.filter((task) => task.assigneeId === null),
    late: openTasks.filter((task) => task.dueInDays < 0 || task.status === "blocked"),
    open: openTasks,
  };
  const tasks = lists[tab];
  const toName = season.members.find((member) => member.id === to)?.name ?? "";

  return (
    <Frame open title={t.assign.title} kicker={t.assign.button} description={t.assign.description}>
      <p className="text-muted-foreground px-5 pt-3 pb-1 text-xs">{t.assign.description}</p>

      <div className="flex flex-col gap-2 px-5 py-3">
        <span className="col-head">{t.assign.to}</span>
        <div className="flex flex-wrap gap-1.5">
          {season.members
            .filter((member) => !isObserver(member.role))
            .map((member) => {
              const hours = load.rows.find((row) => row.member.id === member.id)?.hours ?? 0;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setTo(member.id === to ? null : member.id)}
                  className={cn("flex h-9 items-center gap-2 rounded-full border px-2.5 text-xs transition-colors", member.id === to ? "border-brand/70 bg-brand/10 text-foreground" : "text-muted-foreground hover:text-foreground hover:border-border")}
                >
                  <Who name={member.name} className="size-5 text-[0.5625rem]" />
                  <span className="font-medium">{member.name}</span>
                  <span className="num text-muted-foreground">{fill(t.assign.load, { hours: Math.round(hours * 10) / 10 })}</span>
                </button>
              );
            })}
        </div>
      </div>

      <div className="flex items-center gap-1 px-5 pb-2">
        {(["unowned", "late", "open"] as const).map((key) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={cn("flex h-7 items-center gap-1.5 rounded-full px-3 text-xs transition-colors", tab === key ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {t.assign.tabs[key]}
            <span className="num opacity-70">{lists[key].length}</span>
          </button>
        ))}
      </div>

      <div className="border-t">
        {tasks.length === 0 ? <p className="text-muted-foreground px-5 py-6 text-sm">{t.assign.none}</p> : null}
        {tasks.map((task) => {
          const current = season.members.find((member) => member.id === task.assigneeId);
          return (
            <div key={task.id} className="row-item hover:bg-accent/40 flex min-h-12 items-center gap-3 px-5 py-2">
              <button type="button" onClick={() => open({ kind: "task", id: task.id })} className="flex min-w-0 flex-1 flex-col text-left">
                <span className="flex items-center gap-2">
                  <span className="num text-muted-foreground text-xs">{task.key}</span>
                  <span className="row-title truncate">{task.title}</span>
                </span>
                <span className="row-meta truncate">{milestoneById(season, task.milestoneId)?.title}</span>
              </button>
              <Due days={task.dueInDays} done={false} />
              {to && task.assigneeId !== to ? (
                <Button
                  size="xs"
                  onClick={() => {
                    assignTask(task.id, to);
                    setLast(fill(t.assign.gave, { key: task.key, name: toName }));
                  }}
                >
                  {fill(t.assign.give, { name: toName })}
                </Button>
              ) : current ? (
                <Who name={current.name} />
              ) : (
                <span className="text-muted-foreground text-xs">{t.assign.pick}</span>
              )}
            </div>
          );
        })}
      </div>

      {last ? <p className="text-ok border-t px-5 py-2.5 text-xs">{last}</p> : null}
    </Frame>
  );
}

/** Team colour, badge, name and row height. Personal to the team, saved in this browser. */
function IdentityDrawer() {
  const season = useSeason((state) => state.season);
  const identity = useIdentity();
  const close = useUi((state) => state.close);
  const [error, setError] = useState<string | null>(null);
  const name = identity.name ?? season.team.name;

  function pickLogo(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError(t.identity.notImage);
    if (file.size > 2_000_000) return setError(t.identity.tooBig);
    const reader = new FileReader();
    reader.onload = () => {
      const source = String(reader.result);
      // SVG scales on its own; a bitmap is squared off at 160px so it stays small in storage.
      if (file.type === "image/svg+xml") return identity.setLogo(source);
      const image = new Image();
      image.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext("2d");
        if (!context) return identity.setLogo(source);
        const scale = Math.min(size / image.width, size / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
        identity.setLogo(canvas.toDataURL("image/png"));
      };
      image.onerror = () => setError(t.identity.notImage);
      image.src = source;
    };
    reader.readAsDataURL(file);
  }

  return (
    <Frame open title={t.identity.title} kicker={t.identity.button} description={t.identity.description}>
      <p className="text-muted-foreground px-5 pt-3 pb-1 text-xs">{t.identity.description}</p>

      <div className="flex flex-col gap-2 px-5 py-3">
        <label htmlFor="identity-name" className="col-head">
          {t.identity.name}
        </label>
        <input
          id="identity-name"
          value={name}
          onChange={(event) => identity.setName(event.target.value)}
          placeholder={t.identity.namePlaceholder}
          className="placeholder:text-muted-foreground/80 focus-visible:border-brand h-9 w-full rounded-lg border bg-transparent px-2.5 text-[0.875rem] outline-none"
        />
      </div>

      <div className="flex flex-col gap-2.5 px-5 py-3">
        <span className="col-head">{t.identity.logo}</span>
        <div className="flex items-center gap-3">
          <TeamMark prefix={season.team.prefix} className="size-14 text-sm" rounded="rounded-2xl" />
          <div className="flex flex-wrap gap-1.5">
            <label className="border-border/60 hover:border-border hover:bg-accent/50 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors">
              <Upload className="size-3.5" aria-hidden="true" />
              {identity.logo ? t.identity.replace : t.identity.upload}
              <input type="file" accept="image/*" className="sr-only" onChange={(event) => pickLogo(event.target.files?.[0])} />
            </label>
            {identity.logo ? (
              <Button variant="ghost" size="xs" onClick={() => identity.setLogo(null)}>
                {t.identity.remove}
              </Button>
            ) : null}
          </div>
        </div>
        {error ? <p className="text-danger text-xs">{error}</p> : <p className="text-muted-foreground text-xs">{t.identity.logoNote}</p>}
      </div>

      <div className="flex flex-col gap-2.5 px-5 py-3">
        <span className="col-head">{t.identity.accent}</span>
        <div className="flex flex-wrap gap-2">
          {ACCENTS.map((accent) => (
            <button
              key={accent.key}
              type="button"
              onClick={() => identity.setAccent(accent.key)}
              aria-label={t.identity.colours[accent.key]}
              aria-pressed={identity.accent === accent.key}
              title={t.identity.colours[accent.key]}
              className={cn("flex size-9 items-center justify-center rounded-full border-2 transition-transform", identity.accent === accent.key ? "border-foreground/80 scale-105" : "border-transparent hover:scale-105")}
            >
              <span className="size-6 rounded-full" style={{ background: accent.fill }} aria-hidden="true" />
            </button>
          ))}
        </div>
        <p className="text-muted-foreground text-xs">{t.identity.accentNote}</p>
      </div>

      <div className="flex flex-col gap-2.5 px-5 py-3">
        <span className="col-head">{t.identity.density}</span>
        <div className="flex gap-1.5">
          {(["comfortable", "compact"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => identity.setDensity(option)}
              className={cn("h-8 rounded-full border px-3 text-xs transition-colors", identity.density === option ? "border-brand/70 bg-brand/10 text-foreground" : "text-muted-foreground hover:text-foreground hover:border-border")}
            >
              {t.identity[option]}
            </button>
          ))}
        </div>
        <p className="text-muted-foreground text-xs">{t.identity.densityNote}</p>
      </div>

      <div className="flex flex-col gap-2 px-5 py-3">
        <span className="col-head">{t.identity.preview}</span>
        <div className="bg-panel border-border/50 flex items-center gap-3 rounded-xl border px-3 py-2.5">
          <Button size="xs">{t.save}</Button>
          <span className="text-brand-foreground text-xs">{name}</span>
          <span className="bg-accent/60 ml-auto h-1.5 w-20 overflow-hidden rounded-full">
            <span className="bg-brand block h-full w-2/3 rounded-full" />
          </span>
        </div>
      </div>

      <div className="mt-auto flex items-center gap-2 border-t px-5 py-3">
        <Button variant="ghost" size="sm" onClick={() => identity.reset()}>
          {t.identity.reset}
        </Button>
        <Button size="sm" className="ml-auto" onClick={close}>
          {t.identity.done}
        </Button>
      </div>
    </Frame>
  );
}
