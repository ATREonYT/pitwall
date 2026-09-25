"use client";

import { AlertTriangle, Bell, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Flag, Hammer, Info, ListChecks, Megaphone, Plus, Trophy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "@/lib/workspace-navigation";
import { HeadStart } from "@/components/plan/head-start";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { ViewSwitch } from "@/components/workspace/view-switch";
import { addMonths, byDay, calendarEntries, dayKey, daysBetween, dueTomorrow, isWeekend, monthMatrix, overdue, sameDay, startOfDay, weekdayName, type CalendarEntry, type EntryKind } from "@/lib/season/calendar";
import { addDays, isUnplanned, shortDate, todayDate, weekStart } from "@/lib/season/derive";
import { headStart } from "@/lib/season/plan";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { fill, messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.screens.plan.calendar;
const off = messages.screens.settings.blackoutDialog;
/** Where the "how it works" note remembers it was read, per browser. */
const HOW_KEY = "pitwall.calendar.how";
/** Entries written out in a day on a wide screen before "+ more"; a phone shows marks instead. */
const IN_CELL = 3;

/** One colour and one mark per kind, so a glance at the grid says what sort of day it is. */
const KIND: Record<EntryKind, { dot: string; bar: string; text: string; icon: typeof Flag }> = {
  milestone: { dot: "bg-(--cat-1)", bar: "border-(--cat-1)", text: "text-(--cat-1)", icon: Flag },
  task: { dot: "bg-(--cat-4)", bar: "border-(--cat-4)", text: "text-(--cat-4)", icon: ListChecks },
  booking: { dot: "bg-(--cat-3)", bar: "border-(--cat-3)", text: "text-(--cat-3)", icon: Hammer },
  blackout: { dot: "bg-warn", bar: "border-warn", text: "text-warn", icon: AlertTriangle },
  deadline: { dot: "bg-danger", bar: "border-danger", text: "text-danger", icon: CalendarDays },
  event: { dot: "bg-ok", bar: "border-ok", text: "text-ok", icon: Trophy },
  post: { dot: "bg-(--cat-2)", bar: "border-(--cat-2)", text: "text-(--cat-2)", icon: Megaphone },
};
/** The order the key reads in: what the team does, then what happens to it. */
const KEY_ORDER: EntryKind[] = ["task", "milestone", "booking", "post", "blackout", "deadline", "event"];

/** "Today", "Tomorrow", "in 4 days", "3 days late": the distance, which is what people act on. */
function whenLabel(days: number): string {
  if (days === 0) return t.today;
  if (days === 1) return t.tomorrow;
  if (days === -1) return t.yesterday;
  if (days > 1) return fill(t.inDays, { count: days });
  return fill(t.late, { count: -days });
}

/** The same distance for a day rather than a piece of work: a day that has passed is not late. */
function dayLabel(days: number): string {
  return days < -1 ? fill(t.daysAgo, { count: -days }) : whenLabel(days);
}

function longDate(date: Date): string {
  return `${weekdayName(date, true)} ${date.getUTCDate()} ${t.months[date.getUTCMonth()]?.slice(0, 3) ?? ""}`;
}

/**
 * Whether the short note on how the calendar works is out of the way. "Got it" is remembered in
 * this browser; opening it again from the month's header lasts for the visit.
 */
function useHowRead(): [boolean, (read: boolean) => void] {
  const [read, setRead] = useState(true);
  useEffect(() => {
    try {
      setRead(window.localStorage.getItem(HOW_KEY) === "read");
    } catch {
      setRead(false);
    }
  }, []);
  return [
    read,
    (value) => {
      setRead(value);
      if (!value) return;
      try {
        window.localStorage.setItem(HOW_KEY, "read");
      } catch {
        // Read for this visit only.
      }
    },
  ];
}

/**
 * The season as a calendar rather than a chart: a month you can page through with the season's
 * week numbers down the side, a fortnight of what is actually coming, and the day-before reminder
 * that is the only one worth having. The month takes the full width until a screen is wide enough
 * for the day beside it, so what is on each day can be read in the grid itself; the key sits above
 * the grid, exam weeks are shaded across every day they cover, and the day you pick is where you
 * add to it. A team at the start of its season sees how to get ahead, and how the calendar works
 * until it says it has read it.
 */
export function CalendarTab() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const today = useMemo(() => todayDate(season), [season]);
  const [month, setMonth] = useState(() => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)));
  const [picked, setPicked] = useState<Date>(today);
  const [who, setWho] = useState<"all" | "me">("all");
  const [howRead, setHowRead] = useHowRead();
  const dayPanel = useRef<HTMLDivElement>(null);
  const teacher = season.members.find((member) => member.id === season.me)?.role === "teacher";
  const unplanned = isUnplanned(season);
  // The head start stays while a step is missing, and through the first weeks so a team sees it done.
  const early = useMemo(() => !teacher && (season.team.week <= 4 || headStart(season).some((item) => item.status === "missing")), [season, teacher]);

  const all = useMemo(() => calendarEntries(season, season.blackouts), [season]);
  const entries = useMemo(() => (who === "me" ? all.filter((entry) => entry.ownerId === season.me) : all), [all, who, season.me]);
  const days = useMemo(() => byDay(entries), [entries]);
  const grid = useMemo(() => monthMatrix(month), [month]);
  const tomorrow = useMemo(() => dueTomorrow(entries, today), [entries, today]);
  const late = useMemo(() => overdue(entries, today), [entries, today]);
  // Every day an exam week or other blackout covers, so the whole stretch is shaded, not just its first day.
  const blocked = useMemo(() => {
    const set = new Set<string>();
    for (const entry of all) {
      if (entry.kind !== "blackout") continue;
      const last = entry.until ?? entry.date;
      for (let day = entry.date; day.getTime() <= last.getTime(); day = addDays(day, 1)) set.add(dayKey(day));
    }
    return set;
  }, [all]);
  const first = weekStart(season, 1);
  const seasonWeek = (date: Date): number | null => {
    const week = Math.floor(daysBetween(first, date) / 7) + 1;
    return week >= 1 && week <= season.team.totalWeeks ? week : null;
  };

  const fortnight = useMemo(
    () =>
      Array.from({ length: 15 }, (_, index) => addDays(startOfDay(today), index))
        .map((date) => ({ date, items: (days.get(dayKey(date)) ?? []).filter((entry) => !entry.done) }))
        .filter((day) => day.items.length > 0),
    [days, today],
  );

  const pickedItems = days.get(dayKey(picked)) ?? [];
  const pickedIn = daysBetween(today, picked);

  /** Picks a day. Below the widest screens its details sit under the month, so they are brought into sight if they are out of it. */
  const pick = (date: Date) => {
    setPicked(date);
    const panel = dayPanel.current;
    if (!panel || panel.getBoundingClientRect().top < window.innerHeight - 96) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    panel.scrollIntoView?.({ block: "nearest", behavior: still ? "auto" : "smooth" });
  };

  return (
    <div className="flex flex-col gap-(--screen-gap)">
      {unplanned ? (
        <div className="border-brand/30 bg-brand/5 flex flex-col gap-3 rounded-xl border px-4 py-4 sm:flex-row sm:items-center">
          <CalendarPlus className="text-brand-foreground size-5 shrink-0" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="section-title">{season.tasks.length > 0 ? t.unplanned.titleSome : t.unplanned.title}</h2>
            <p className="text-muted-foreground max-w-[75ch] text-sm text-pretty">{t.unplanned.body}</p>
          </div>
          {teacher ? null : (
            <Button size="sm" asChild className="self-start sm:self-center">
              <Link href="/app/plan?tab=playbook&setup=1">{t.unplanned.action}</Link>
            </Button>
          )}
        </div>
      ) : null}

      {early ? <HeadStart /> : null}

      {/* Only when there is something to act on: an empty reminder is one more box between you and the month. */}
      {tomorrow.length > 0 || late.length > 0 ? <Reminder count={tomorrow.length} late={late.length} items={tomorrow} onOpen={open} /> : null}

      {howRead ? null : (
        <div id="calendar-how" className="bg-panel border-border/50 flex items-start gap-3 rounded-xl border px-4 py-3.5">
          <Info className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="text-sm font-semibold">{t.how.title}</h2>
            <p className="text-muted-foreground max-w-[80ch] text-sm text-pretty">{t.how.body}</p>
          </div>
          <Button size="xs" variant="outline" onClick={() => setHowRead(true)}>
            {t.how.hide}
          </Button>
        </div>
      )}

      <div className="grid items-start gap-(--screen-gap) 2xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Section
          flush
          label={`${t.months[month.getUTCMonth()]} ${month.getUTCFullYear()}`}
          action={
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="xs" onClick={() => setHowRead(!howRead)} aria-expanded={!howRead} aria-controls={howRead ? undefined : "calendar-how"} className="text-muted-foreground">
                <Info />
                <span className="sr-only sm:not-sr-only">{t.how.open}</span>
              </Button>
              <Button variant="ghost" size="xs" onClick={() => setMonth(addMonths(month, -1))} aria-label={t.prev}>
                <ChevronLeft />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setMonth(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)));
                  setPicked(today);
                }}
              >
                {t.jump}
              </Button>
              <Button variant="ghost" size="xs" onClick={() => setMonth(addMonths(month, 1))} aria-label={t.next}>
                <ChevronRight />
              </Button>
            </div>
          }
        >
          {/* The key and the filter sit above the grid, where they are read before the colours are. */}
          <div className="border-hairline flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2.5">
            <span className="text-foreground/80 text-xs font-medium">{t.legend}</span>
            {KEY_ORDER.map((kind) => (
              <span key={kind} title={t.kindsHelp[kind]} className="text-foreground/80 flex items-center gap-1.5 text-xs">
                <span className={cn("size-2 rounded-full", KIND[kind].dot)} aria-hidden="true" />
                {t.kinds[kind]}
              </span>
            ))}
            <ViewSwitch
              label={t.show}
              value={who}
              onChange={setWho}
              options={[
                { value: "all", label: t.everyone },
                { value: "me", label: t.mine },
              ]}
              className="ml-auto"
            />
          </div>

          <div className="grid grid-cols-[2rem_repeat(7,minmax(0,1fr))] sm:grid-cols-[2.5rem_repeat(7,minmax(0,1fr))]">
            <div className="border-hairline border-r border-b" aria-hidden="true" />
            {t.weekdays.map((day) => (
              <div key={day} className="col-head border-hairline border-b px-2 py-1.5 text-center">
                {day}
              </div>
            ))}
            {grid.map((row) => {
              const week = seasonWeek(row[3]!);
              return [
                <div key={`w-${dayKey(row[0]!)}`} title={week ? fill(t.weekLabel, { week }) : undefined} className="border-hairline text-muted-foreground bg-background/40 flex justify-center border-r border-b pt-2.5 font-mono text-[0.625rem] sm:text-[0.6875rem]">
                  {week ? fill(t.week, { week }) : ""}
                </div>,
                ...row.map((date) => {
                  const items = days.get(dayKey(date)) ?? [];
                  const isToday = sameDay(date, today);
                  const outside = date.getUTCMonth() !== month.getUTCMonth();
                  const isPicked = sameDay(date, picked);
                  const isOff = blocked.has(dayKey(date));
                  const big = items.some((entry) => entry.kind === "deadline" || entry.kind === "event");
                  return (
                    <button
                      key={dayKey(date)}
                      type="button"
                      onClick={() => pick(date)}
                      aria-pressed={isPicked}
                      aria-label={`${longDate(date)}${isToday ? `, ${t.todayMark}` : ""}: ${items.length === 0 ? t.emptyDay : items.map((entry) => `${t.kinds[entry.kind]} ${entry.title}`).join(", ")}`}
                      className={cn(
                        "border-hairline relative flex min-h-[4.5rem] flex-col gap-1 border-r border-b p-1.5 text-left transition-colors outline-none last:border-r-0 focus-visible:ring-2 focus-visible:ring-ring/60 sm:min-h-[6.5rem]",
                        isWeekend(date) && "bg-background/40",
                        isOff && "bg-warn/10",
                        outside && "opacity-40",
                        isPicked ? "bg-brand/10 ring-brand/40 ring-1 ring-inset" : "hover:bg-accent/40",
                        big && "shadow-[inset_0_2px_0_0_var(--danger)]",
                      )}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className={cn("num flex size-6 items-center justify-center rounded-full text-xs", isToday ? "bg-brand text-background font-semibold" : "text-foreground/80")}>{date.getUTCDate()}</span>
                        {isToday ? <span className="text-brand-foreground hidden text-[0.6875rem] font-semibold md:inline">{t.todayMark}</span> : null}
                      </span>
                      {/* A phone has room for marks, not words: the picked day lists them in full. */}
                      <span className="flex flex-wrap gap-1 sm:hidden" aria-hidden="true">
                        {items.slice(0, 4).map((entry) => (
                          <span key={entry.id} className={cn("size-2 rounded-full", KIND[entry.kind].dot, entry.done && "opacity-40")} />
                        ))}
                      </span>
                      <span className="hidden flex-col gap-1 sm:flex" aria-hidden="true">
                        {items.slice(0, IN_CELL).map((entry) => (
                          <span
                            key={entry.id}
                            title={`${t.kinds[entry.kind]}: ${entry.title}`}
                            className={cn(
                              "bg-background/80 truncate rounded-[4px] border-l-2 px-1.5 py-0.5 text-[0.75rem] leading-snug",
                              KIND[entry.kind].bar,
                              entry.kind === "deadline" || entry.kind === "event" ? "text-foreground font-semibold" : "text-foreground/90",
                              entry.done && "text-muted-foreground line-through opacity-70",
                            )}
                          >
                            {entry.title}
                          </span>
                        ))}
                        {items.length > IN_CELL ? <span className="text-muted-foreground pl-1 text-[0.6875rem]">{fill(t.more, { count: items.length - IN_CELL })}</span> : null}
                      </span>
                    </button>
                  );
                }),
              ];
            })}
          </div>
        </Section>

        {/* The picked day and the fortnight: side by side under the month, or beside it on the widest screens. */}
        <div className="grid items-start gap-(--screen-gap) lg:grid-cols-2 2xl:grid-cols-1">
          <div ref={dayPanel} className="scroll-mt-48 scroll-mb-24">
            <Section
              label={longDate(picked)}
              count={pickedItems.length}
              action={<span className={cn("num text-xs", pickedIn === 0 ? "text-brand-foreground font-medium" : "text-muted-foreground")}>{dayLabel(pickedIn)}</span>}
            >
              {teacher ? null : <AddToDay date={picked} dueInDays={pickedIn} onTask={() => open({ kind: "new-task", dueInDays: Math.max(0, pickedIn) })} />}
              {pickedItems.length === 0 ? (
                <p className="text-muted-foreground px-2 py-3 text-sm">{t.emptyDay}</p>
              ) : (
                <ul className="flex flex-col">
                  {pickedItems.map((entry) => (
                    <EntryRow key={entry.id} entry={entry} today={today} onOpen={open} />
                  ))}
                </ul>
              )}
            </Section>
          </div>

          <Section label={t.ahead}>
            {fortnight.length === 0 ? (
              <p className="text-muted-foreground px-2 py-3 text-sm">{t.nothingAhead}</p>
            ) : (
              <ul className="flex flex-col">
                {fortnight.map((day) => (
                  <li key={dayKey(day.date)} className="flex flex-col">
                    <div className="bg-background/40 border-hairline flex items-center gap-2 border-b px-2 py-1.5">
                      <span className="row-title text-[0.8125rem]">{longDate(day.date)}</span>
                      <span className={cn("num text-[0.6875rem]", daysBetween(today, day.date) <= 1 ? "text-danger" : "text-muted-foreground")}>{whenLabel(daysBetween(today, day.date))}</span>
                      <span className="num text-muted-foreground/60 ml-auto text-[0.6875rem]">{day.items.length}</span>
                    </div>
                    <ul className="flex flex-col">
                      {day.items.map((entry) => (
                        <EntryRow key={entry.id} entry={entry} today={today} onOpen={open} />
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

/**
 * Adding to the day that is picked: a task due that day, a workshop session on it, or days the
 * team cannot work starting from it. Each opens with the day already filled in.
 */
function AddToDay({ date, dueInDays, onTask }: { date: Date; dueInDays: number; onTask: () => void }) {
  const season = useSeason((state) => state.season);
  const addBooking = useSeason((state) => state.addBooking);
  const addBlackout = useSeason((state) => state.addBlackout);
  const s = t.session;
  const iso = date.toISOString().slice(0, 10);
  const people = season.members.filter((member) => member.role !== "teacher");
  const first = weekStart(season, 1);
  return (
    <div className="border-hairline flex flex-wrap items-center gap-1.5 border-b px-2 pt-1 pb-2.5">
      <span className="text-muted-foreground mr-1 text-xs">{t.addTo}</span>
      <Button size="xs" variant="outline" onClick={onTask} disabled={dueInDays < 0}>
        <Plus />
        {t.addTask}
      </Button>
      <QuickDialog
        trigger={
          <Button size="xs" variant="outline">
            <Plus />
            {t.addSession}
          </Button>
        }
        title={s.title}
        description={s.body}
        fields={[
          { key: "label", label: s.what, placeholder: s.whatPlaceholder, required: true },
          { key: "machine", label: s.machine, placeholder: s.machinePlaceholder, required: true },
          { key: "day", label: s.day, type: "date", required: true, initial: iso },
          { key: "start", label: s.start, type: "select", options: Array.from({ length: 14 }, (_, index) => ({ value: String(index + 7), label: `${String(index + 7).padStart(2, "0")}:00` })), initial: "15" },
          { key: "hours", label: s.hours, type: "select", options: [1, 2, 3, 4].map((hours) => ({ value: String(hours), label: fill(s.hour, { count: hours }) })), initial: "2" },
          { key: "who", label: s.who, type: "select", options: [{ value: "", label: messages.workspace.unassigned }, ...people.map((member) => ({ value: member.id, label: member.name }))], initial: season.me },
        ]}
        submit={s.submit}
        onSubmit={(values) => {
          const day = new Date(`${values.day}T00:00:00Z`);
          const offset = daysBetween(first, day);
          const week = Math.floor(offset / 7) + 1;
          if (Number.isNaN(offset) || week < 1 || week > season.team.totalWeeks) return s.outside;
          addBooking({ label: values.label!.trim(), machine: values.machine!.trim(), week, day: offset - (week - 1) * 7, startHour: Number(values.start), hours: Number(values.hours), memberId: values.who || null, versionId: null });
        }}
        success={(values) => fill(s.added, { what: values.label!.trim() })}
      />
      <QuickDialog
        trigger={
          <Button size="xs" variant="outline">
            <Plus />
            {t.addOff}
          </Button>
        }
        title={off.title}
        description={off.body}
        fields={[
          { key: "from", label: off.from, type: "date", required: true, initial: iso },
          { key: "to", label: off.to, type: "date", required: true, initial: iso },
          { key: "reason", label: off.reason, placeholder: off.reasonPlaceholder, required: true },
        ]}
        submit={off.submit}
        onSubmit={(values) => {
          const from = new Date(`${values.from}T00:00:00Z`);
          const to = new Date(`${values.to}T00:00:00Z`);
          if (to.getTime() < from.getTime()) return off.order;
          addBlackout({ from: shortDate(from), to: shortDate(to), reason: values.reason!.trim() });
        }}
        success={(values) => fill(off.added, { reason: values.reason!.trim() })}
      />
    </div>
  );
}

function EntryRow({ entry, today, onOpen }: { entry: CalendarEntry; today: Date; onOpen: (target: { kind: "task"; id: string }) => void }) {
  const kind = KIND[entry.kind];
  const Icon = kind.icon;
  const days = daysBetween(today, entry.date);
  const clickable = entry.link?.type === "task";
  return (
    <li
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={clickable ? () => onOpen({ kind: "task", id: entry.link!.id }) : undefined}
      onKeyDown={clickable ? (event) => (event.key === "Enter" || event.key === " " ? (event.preventDefault(), onOpen({ kind: "task", id: entry.link!.id })) : undefined) : undefined}
      className={cn("row-item border-hairline flex items-center gap-2.5 border-b px-2 py-2 last:border-b-0 outline-none", clickable && "hover:bg-accent/40 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/60")}
    >
      <Icon className={cn("size-4 shrink-0", kind.text)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className={cn("row-title truncate", entry.done && "text-muted-foreground line-through")}>{entry.title}</div>
        <div className="row-meta num truncate">
          {t.kinds[entry.kind]}
          {entry.time ? ` · ${entry.time}` : ""}
          {entry.detail ? ` · ${entry.detail}` : ""}
        </div>
      </div>
      {/* Who has it, by name. A job title cannot be chased. */}
      {entry.ownerName ? (
        <span className="flex shrink-0 items-center gap-1.5">
          <Who name={entry.ownerName} />
          <span className="text-muted-foreground hidden text-xs sm:inline">{entry.ownerName}</span>
        </span>
      ) : entry.kind === "task" || entry.kind === "milestone" ? (
        <Pill tone="warn">{t.unassigned}</Pill>
      ) : null}
      {!entry.done && days < 0 ? <span className="num text-danger shrink-0 text-[0.6875rem]">{whenLabel(days)}</span> : null}
    </li>
  );
}

/** The day-before reminder, at the top where it cannot be missed. */
export function Reminder({ count, late, items, onOpen }: { count: number; late: number; items: CalendarEntry[]; onOpen: (target: { kind: "task"; id: string }) => void }) {
  return (
    <div className="border-border/50 bg-panel flex flex-col gap-2 rounded-2xl border px-3.5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Bell className={cn("size-4 shrink-0", count > 0 ? "text-brand" : "text-muted-foreground")} aria-hidden="true" />
        <h3 className="section-title">{t.reminder.title}</h3>
        <span className="text-muted-foreground text-sm">{count === 0 ? t.reminder.none : count === 1 ? t.reminder.one : fill(t.reminder.many, { count })}</span>
        {late > 0 ? (
          <Pill tone="danger" className="ml-auto">
            {fill(t.overdue.count, { count: late })}
          </Pill>
        ) : null}
      </div>
      {count > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {items.map((entry) => {
            const clickable = entry.link?.type === "task";
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={clickable ? () => onOpen({ kind: "task", id: entry.link!.id }) : undefined}
                  className={cn("border-border/60 flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors", clickable ? "hover:border-border hover:bg-accent/50" : "cursor-default")}
                >
                  <span className={cn("size-1.5 rounded-full", KIND[entry.kind].dot)} aria-hidden="true" />
                  <span className="max-w-44 truncate">{entry.title}</span>
                  <span className="text-muted-foreground">{entry.ownerName || t.unassigned}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <p className="text-muted-foreground/70 text-xs">{t.reminder.note}</p>
    </div>
  );
}
