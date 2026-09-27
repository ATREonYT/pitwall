"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { Button } from "@/components/ui/button";
import { useOpenLink } from "@/components/workspace/open-link";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { fill, messages } from "@/lib/messages";
import { needsYou, type Need } from "@/lib/season/needs";
import { useSeason } from "@/lib/season/store";
import { useUi } from "@/lib/season/ui-store";
import { linkShort } from "@/lib/season/links";
import { warningText } from "@/lib/season/warning-text";
import { cn } from "@/lib/utils";

const n = messages.screens.today.needsYou;
/** Rows before "show more": the three most pressing, enough to act on and few enough to take in at a glance. */
const SHOWN = 3;

/** Red for what is late or holding someone up, amber for what is at risk, grey for the routine. */
function tone(need: Need): "danger" | "warn" | "muted" | "brand" {
  if (need.kind === "waiting") return "danger";
  if (need.kind === "mention") return "brand";
  if (need.kind === "warning") return need.warning.kind === "overdue_task" || need.warning.kind === "cnc_after_buffer" ? "danger" : "warn";
  if (need.kind === "checkin" || need.kind === "handover") return "muted";
  return "warn";
}

/**
 * Everything on Today that asks something of the reader, most pressing first, each with the one
 * step that clears it. It is the only block on the screen with a count, so the count means
 * something: nought is the goal, and the empty state says so plainly.
 */
export function NeedsYou() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const startSession = useSeason((state) => state.startSession);
  const openLink = useOpenLink();
  const [all, setAll] = useState(false);
  const list = useMemo(() => needsYou(season, season.me), [season]);
  const shown = all ? list : list.slice(0, SHOWN);

  const row = (need: Need) => {
    const dot = <span className={cn("size-1.5 rounded-full", { danger: "bg-danger", warn: "bg-warn", muted: "bg-muted-foreground/40", brand: "bg-cobalt" }[tone(need)])} aria-hidden="true" />;
    const action = (label: string, run: () => void) => (
      <Button size="xs" variant="outline" onClick={run}>
        {label}
      </Button>
    );
    switch (need.kind) {
      case "waiting":
        return <Row key={need.id} wrap leading={dot} title={fill(n.waiting, { name: need.name, key: need.key })} meta={need.title} trailing={action(n.open, () => open({ kind: "task", id: need.taskId }))} />;
      case "stuck":
        return <Row key={need.id} wrap leading={dot} title={need.name ? fill(n.stuck, { name: need.name, part: need.part }) : fill(n.stuckNobody, { part: need.part })} meta={need.note} trailing={action(n.help, () => open({ kind: "part", id: need.partId }))} />;
      case "mention":
        return <Row key={need.id} wrap leading={dot} title={fill(n.mention, { name: need.name, what: linkShort(season, need.on) })} meta={need.text} trailing={action(n.answer, () => openLink(need.on, { pinned: need.pinned, commentId: need.commentId }))} />;
      case "handover":
        return <Row key={need.id} wrap leading={dot} title={fill(n.handover, { name: need.name, part: need.part })} meta={need.next ? fill(n.handoverMeta, { next: need.next }) : undefined} trailing={action(n.pickUp, () => startSession({ partId: need.partId, goal: need.next }))} />;
      case "checkin":
        return <Row key={need.id} wrap leading={dot} title={fill(n.checkin, { week: need.week })} meta={n.checkinMeta} trailing={action(n.start, () => open({ kind: "checkin" }))} />;
      case "unowned":
        return <Row key={need.id} wrap leading={dot} title={need.count === 1 ? n.unownedOne : fill(n.unowned, { count: need.count })} meta={n.unownedMeta} trailing={action(n.handOut, () => open({ kind: "assign" }))} />;
      case "warning": {
        const { warning } = need;
        return (
          <Row
            key={need.id}
            wrap
            leading={dot}
            title={<span className="font-normal">{warningText(warning)}</span>}
            trailing={
              warning.link.taskId ? (
                action(n.show, () => open({ kind: "task", id: warning.link.taskId! }))
              ) : (
                <Button size="xs" variant="outline" asChild>
                  <Link href={warning.link.href}>
                    {n.show}
                    <ArrowRight />
                  </Link>
                </Button>
              )
            }
          />
        );
      }
    }
  };

  return (
    <Section
      label={n.title}
      count={list.length > 0 ? list.length : undefined}
      action={
        list.length > SHOWN ? (
          <button type="button" onClick={() => setAll((value) => !value)} aria-expanded={all} className="text-muted-foreground hover:text-foreground rounded-md px-1.5 text-xs transition-colors">
            {all ? n.fewer : fill(n.more, { count: list.length - SHOWN })}
          </button>
        ) : null
      }
    >
      {list.length === 0 ? <EmptyRow>{n.none}</EmptyRow> : shown.map(row)}
    </Section>
  );
}
