"use client";

import { AlertTriangle, Bell, CalendarDays, ChevronLeft, ChevronRight, Flag, Hammer, ListChecks, Megaphone, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { addMonths, byDay, calendarEntries, dayKey, daysBetween, dueTomorrow, isWeekend, monthMatrix, overdue, sameDay, startOfDay, weekdayName, type CalendarEntry, type EntryKind } from "@/lib/season/calendar";
import { addDays, todayDate } from "@/lib/season/derive";
import { exampleSettings } from "@/lib/season/example";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { fill, messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.screens.plan.calendar;

/** One colour and one mark per kind, so a glance at the grid says what sort of day it is. */
const KIND: Record<EntryKind, { dot: string; text: string; icon: typeof Flag }> = {
  milestone: { dot: "bg-(--cat-1)", text: "text-(--cat-1)", icon: Flag },
  task: { dot: "bg-(--cat-4)", text: "text-(--cat-4)", icon: ListChecks },
  booking: { dot: "bg-(--cat-3)", text: "text-(--cat-3)", icon: Hammer },
  blackout: { dot: "bg-warn", text: "text-warn", icon: AlertTriangle },
  deadline: { dot: "bg-danger", text: "text-danger", icon: CalendarDays },
  event: { dot: "bg-ok", text: "text-ok", icon: Trophy },
  post: { dot: "bg-(--cat-2)", text: "text-(--cat-2)", icon: Megaphone },
};

/** "Today", "Tomorrow", "in 4 days", "3 days late": the distance, which is what people act on. */
function whenLabel(days: number): string {
  if (days === 0) return t.today;
  if (days === 1) return t.tomorrow;
  if (days === -1) return t.yesterday;
  if (days > 1) return fill(t.inDays, { count: days });
  return fill(t.late, { count: -days });
}

function longDate(date: Date): string {
  return `${weekdayName(date, true)} ${date.getUTCDate()} ${t.months[date.getUTCMonth()]?.slice(0, 3) ?? ""}`;
}

/**
 * The season as a calendar rather than a chart: a month you can page through, a fortnight of what
 * is actually coming, and the day-before reminder that is the only one worth having. Every line
 * says who has it, because "the design milestone" is not a person and cannot be chased.
 */
export function CalendarTab() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const today = useMemo(() => todayDate(season), [season]);
  const [month, setMonth] = useState(() => new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)));
  const [picked, setPicked] = useState<Date>(today);
  const [onlyMine, setOnlyMine] = useState(false);

  const all = useMemo(() => calendarEntries(season, exampleSettings().blackouts), [season]);
  const entries = useMemo(() => (onlyMine ? all.filter((entry) => entry.ownerId === season.me) : all), [all, onlyMine, season.me]);
  const days = useMemo(() => byDay(entries), [entries]);
  const grid = useMemo(() => monthMatrix(month), [month]);
  const tomorrow = useMemo(() => dueTomorrow(entries, today), [entries, today]);
  const late = useMemo(() => overdue(entries, today), [entries, today]);

  const fortnight = useMemo(
    () =>
      Array.from({ length: 15 }, (_, index) => addDays(startOfDay(today), index))
        .map((date) => ({ date, items: (days.get(dayKey(date)) ?? []).filter((entry) => !entry.done) }))
        .filter((day) => day.items.length > 0),
    [days, today],
  );

  const pickedItems = days.get(dayKey(picked)) ?? [];

  return (
    <div className="flex flex-col gap-(--screen-gap)">
      <Reminder count={tomorrow.length} late={late.length} items={tomorrow} onOpen={open} />

      <div className="grid gap-(--screen-gap) xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        {/* The month follows you down the page at desktop widths, so the day you are reading in
            the agenda is always beside the grid it belongs to. Phones stack and scroll as one. */}
        <div className="xl:sticky xl:top-(--screen-gap) xl:self-start">
        <Section
          flush
          label={`${t.months[month.getUTCMonth()]} ${month.getUTCFullYear()}`}
          action={
            <div className="flex items-center gap-1">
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
              <Button variant="ghost" size="xs" aria-pressed={onlyMine} onClick={() => setOnlyMine((value) => !value)} className={cn(onlyMine && "bg-accent text-foreground")}>
                {onlyMine ? t.mine : t.everyone}
              </Button>
            </div>
          }
        >
          <div className="grid grid-cols-7">
            {t.weekdays.map((day) => (
              <div key={day} className="col-head border-hairline border-b px-2 py-1.5 text-center">
                {day}
              </div>
            ))}
            {grid.flat().map((date) => {
              const items = days.get(dayKey(date)) ?? [];
              const isToday = sameDay(date, today);
              const outside = date.getUTCMonth() !== month.getUTCMonth();
              const isPicked = sameDay(date, picked);
              return (
                <button
                  key={dayKey(date)}
                  type="button"
                  onClick={() => setPicked(date)}
                  aria-pressed={isPicked}
                  aria-label={`${longDate(date)}, ${items.length}`}
                  className={cn(
                    "border-hairline flex min-h-(--row-min-tall) flex-col gap-1 border-r border-b p-1.5 text-left transition-colors last:border-r-0 focus-visible:ring-2 focus-visible:ring-ring/60 outline-none",
                    isWeekend(date) && "bg-background/40",
                    outside && "opacity-35",
                    isPicked ? "bg-brand/10" : "hover:bg-accent/40",
                  )}
                >
                  <span className="flex items-center gap-1">
                    <span className={cn("num flex size-5 items-center justify-center rounded-full text-[0.6875rem]", isToday ? "bg-brand text-brand-ink font-semibold" : "text-muted-foreground")}>{date.getUTCDate()}</span>
                    {items.length > 2 ? <span className="num text-muted-foreground/70 ml-auto text-[0.625rem]">{items.length}</span> : null}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    {items.slice(0, 2).map((entry) => (
                      <span key={entry.id} className="flex items-center gap-1">
                        <span className={cn("size-1.5 shrink-0 rounded-full", KIND[entry.kind].dot, entry.done && "opacity-40")} aria-hidden="true" />
                        <span className={cn("truncate text-[0.6875rem] leading-tight", entry.done ? "text-muted-foreground/60 line-through" : "text-foreground/80")}>{entry.title}</span>
                      </span>
                    ))}
                    {items.length > 2 ? <span className="text-muted-foreground/70 pl-2.5 text-[0.625rem]">{fill(t.more, { count: items.length - 2 })}</span> : null}
                  </span>
                </button>
              );
            })}
          </div>
          {/* Six colours with no key is a puzzle, not a calendar. */}
          <div className="border-hairline flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t px-2.5 py-2">
            <span className="col-head">{t.legend}</span>
            {(Object.keys(KIND) as EntryKind[]).map((kind) => (
              <span key={kind} className="text-muted-foreground flex items-center gap-1.5 text-[0.6875rem]">
                <span className={cn("size-1.5 rounded-full", KIND[kind].dot)} aria-hidden="true" />
                {t.kinds[kind]}
              </span>
            ))}
          </div>
        </Section>
        </div>

        <div className="flex flex-col gap-(--screen-gap)">
          <Section label={longDate(picked)} count={pickedItems.length}>
            {pickedItems.length === 0 ? (
              <p className="text-muted-foreground px-2 py-3 text-sm">{t.nothing}</p>
            ) : (
              <ul className="flex flex-col">
                {pickedItems.map((entry) => (
                  <EntryRow key={entry.id} entry={entry} today={today} onOpen={open} />
                ))}
              </ul>
            )}
          </Section>

          <Section label={t.ahead}>
            {fortnight.length === 0 ? (
              <p className="text-muted-foreground px-2 py-3 text-sm">{t.nothingAhead}</p>
            ) : (
              <ul className="flex flex-col">
                {fortnight.map((day) => (
                  <li key={dayKey(day.date)} className="flex flex-col">
                    {/* The day header sticks, so you always know which day you are reading. */}
                    <div className="bg-panel/95 border-hairline sticky top-0 z-10 flex items-center gap-2 border-b px-2 py-1.5 backdrop-blur">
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
      className={cn("row-item border-hairline flex items-center gap-2 border-b px-2 py-2 last:border-b-0 outline-none", clickable && "hover:bg-accent/40 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/60")}
    >
      <Icon className={cn("size-3.5 shrink-0", kind.text)} aria-hidden="true" />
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
    <div className={cn("flex flex-col gap-2 rounded-2xl border px-3.5 py-3", count > 0 ? "border-brand/40 bg-brand/5" : "border-border/50 bg-panel")}>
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
