"use client";

import { useMemo } from "react";
import { Reminder } from "@/components/plan/calendar";
import { calendarEntries, dueTomorrow, overdue } from "@/lib/season/calendar";
import { todayDate } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";

/**
 * What lands tomorrow, on the screen people actually open in the morning. The calendar has the same
 * band at the top of it; this is the one that catches somebody who never opens the calendar.
 */
export function TomorrowBand({ skip = [] }: { skip?: string[] }) {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const today = useMemo(() => todayDate(season), [season]);
  const entries = useMemo(() => calendarEntries(season, season.blackouts), [season]);
  const skipKey = skip.join(",");
  // A task already on screen as the next move is not worth saying twice.
  const tomorrow = useMemo(() => dueTomorrow(entries, today).filter((entry) => !(entry.link?.type === "task" && skipKey.split(",").includes(entry.link.id))), [entries, today, skipKey]);
  const late = useMemo(() => overdue(entries, today), [entries, today]);
  if (tomorrow.length === 0 && late.length === 0) return null;
  return <Reminder count={tomorrow.length} late={late.length} items={tomorrow} onOpen={open} />;
}
