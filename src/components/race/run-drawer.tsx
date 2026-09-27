"use client";

import { ArrowUpRight, MessageSquare } from "lucide-react";
import Link from "@/lib/workspace-navigation";
import { Button } from "@/components/ui/button";
import { Comments } from "@/components/workspace/comments";
import { Connected } from "@/components/workspace/connected";
import { Frame, Line } from "@/components/workspace/drawer-frame";
import { HereNow } from "@/components/workspace/presence";
import { fill, messages } from "@/lib/messages";
import { secs } from "@/lib/race/format";
import { commentCount } from "@/lib/season/comments";
import { runNumber } from "@/lib/season/links";
import { useSeason } from "@/lib/season/store";
import type { Id, TrackRun } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";

const t = messages.screens.race.runs;
const r = messages.screens.race.run;

/**
 * One run off the gate, with what the team said about it: the figures as logged, where it was run,
 * and the thread where a slow one gets explained ("the rear guide was rubbing") so nobody later
 * mistakes it for the car.
 */
export function RunDrawer({ id }: { id: Id }) {
  const season = useSeason((state) => state.season);
  const close = useUi((state) => state.close);
  const run = season.trackRuns.find((entry) => entry.id === id);
  if (!run) return null;
  const version = season.versions.find((entry) => entry.id === run.versionId);
  const starter = run.starterId ? season.members.find((member) => member.id === run.starterId)?.name : undefined;
  const car = run.carId ? season.cars.find((entry) => entry.id === run.carId) : undefined;
  const day = run.sessionId ? season.trackDays.find((entry) => entry.id === run.sessionId) : undefined;
  return (
    <Frame open title={fill(r.title, { n: runNumber(run.id), time: secs(run.timeS) })} kicker={version ? `${version.id} · ${version.name}` : run.versionId} description={r.description}>
      <div className="flex px-5 pt-3 empty:hidden">
        <HereNow place={`run:${run.id}`} />
      </div>
      <div className="px-5 pt-3 pb-1 empty:hidden">
        <Connected on={{ type: "run", id: run.id }} heading />
      </div>
      <Line label={t.version}>
        {version ? (
          <Button variant="ghost" size="xs" className="text-brand-foreground -ml-2" asChild>
            <Link href={`/app/car/v/${version.id}`} onClick={close}>
              {version.id} · {version.name}
              <ArrowUpRight />
            </Link>
          </Button>
        ) : (
          run.versionId
        )}
      </Line>
      <Line label={t.time}>
        <span className="num font-medium">{secs(run.timeS)} s</span>
      </Line>
      <Line label={t.reaction}>
        <span className="num">{run.reactionS === null ? t.notTimed : `${secs(run.reactionS)} s`}</span>
      </Line>
      {starter ? <Line label={t.starter}>{starter}</Line> : null}
      {day || run.lane || car ? <Line label={r.where}>{[day?.venue, run.lane ? fill(r.lane, { lane: run.lane }) : null, car?.label ? fill(r.car, { car: car.label }) : null].filter(Boolean).join(" · ")}</Line> : null}
      {typeof run.cartridgeG === "number" ? (
        <Line label={r.cartridge}>
          <span className="num">{run.cartridgeG.toFixed(2)} g</span>
        </Line>
      ) : null}
      {run.note ? (
        <div className="row-item px-5 py-3">
          <div className="col-head mb-1">{t.note}</div>
          <p className="text-[0.875rem] leading-relaxed text-pretty">{run.note}</p>
        </div>
      ) : null}
      <div className="flex flex-col gap-3 px-5 py-4">
        <span className="col-head">{messages.workspace.comments.title}</span>
        <Comments on={{ type: "run", id: run.id }} />
      </div>
    </Frame>
  );
}

/** The comments on a run, from its row in the table: a count when there are some. */
export function RunCommentsButton({ run }: { run: TrackRun }) {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const count = commentCount(season, { type: "run", id: run.id }).total;
  return (
    <Button variant="ghost" size="xs" onClick={() => open({ kind: "run", id: run.id })} aria-label={fill(r.open, { n: runNumber(run.id) })} className="text-muted-foreground">
      <MessageSquare />
      {count > 0 ? <span className="num">{count}</span> : null}
    </Button>
  );
}
