"use client";

import { useMemo } from "react";
import { StartLights } from "@/components/race/start-lights";
import { WheelChangeSection } from "@/components/race/wheel-change";
import { Screen, Section, SplitScreen } from "@/components/workspace/row";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { raceSummary, STARTS_NEEDED } from "@/lib/race/derive";
import { secs } from "@/lib/race/format";
import { useSeason } from "@/lib/season/store";

const t = messages.screens.race;

/**
 * The Starts view: the lights to practise on, and who should be on the trigger. Every go on the
 * lights counts towards the table beside them, so the choice of starter comes from practice
 * rather than from who happens to be standing nearest.
 */
export function StartsView() {
  const season = useSeason((state) => state.season);
  const recordStart = useSeason((state) => state.recordStart);
  const summary = useMemo(() => raceSummary(season), [season]);
  const me = season.members.find((member) => member.id === season.me);
  const mine = season.starts.filter((start) => start.memberId === season.me);
  const clean = mine.filter((start) => start.ms !== null).map((start) => start.ms as number);
  const recent = clean.slice(0, 10);

  if (!me) return <Screen>{null}</Screen>;

  return (
    <SplitScreen
      main={
        <Section label={t.lights.title}>
          <div className="flex flex-col gap-5 px-2 py-2">
            <p className="text-muted-foreground max-w-xl text-[0.8125rem] leading-relaxed text-pretty">{t.lights.body}</p>
            <StartLights who={me.name} onGo={recordStart} />
            <StatStrip className="justify-center">
              <Stat label={t.lights.yourBest} value={clean.length ? Math.min(...clean) : "–"} unit={clean.length ? "ms" : undefined} />
              <Stat label={t.lights.yourAverage} value={recent.length ? Math.round(recent.reduce((sum, ms) => sum + ms, 0) / recent.length) : "–"} unit={recent.length ? "ms" : undefined} />
              <Stat label={t.lights.goes} value={mine.length} />
            </StatStrip>
          </div>
        </Section>
      }
      rail={
        <>
        <Section label={t.starters.title} count={summary.starters.length}>
          <ul className="flex flex-col">
            {summary.starters.map((starter) => {
              const recommended = summary.bestStarter?.memberId === starter.memberId;
              const current = summary.currentStarter?.memberId === starter.memberId;
              const figures = [
                `${t.starters.trainer} ${Number.isNaN(starter.trainerS) ? "–" : `${secs(starter.trainerS)} s`}`,
                Number.isNaN(starter.gateS) ? null : `${t.starters.gate} ${secs(starter.gateS)} s`,
                starter.jumps ? `${t.starters.jumps} ${starter.jumps}` : null,
              ].filter(Boolean);
              return (
                <li key={starter.memberId} className="flex items-start gap-3 rounded-lg px-2 py-2.5">
                  <Who name={starter.name} className="mt-0.5" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="row-title truncate">{starter.name}</span>
                    <span className="row-meta text-pretty tabular-nums">{figures.join(" · ")}</span>
                    {recommended || current ? (
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        {recommended ? <Pill tone="ok">{t.starters.recommended}</Pill> : null}
                        {current ? <Pill tone="muted">{t.starters.current}</Pill> : null}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-muted-foreground shrink-0 pt-0.5 text-xs">{starter.ready ? t.starters.ready : starter.goes >= STARTS_NEEDED ? t.starters.tooManyJumps : STARTS_NEEDED - starter.goes === 1 ? t.starters.needsOne : fill(t.starters.needs, { count: STARTS_NEEDED - starter.goes })}</span>
                </li>
              );
            })}
          </ul>
          <p className="text-muted-foreground px-2 pt-2 pb-1 text-xs text-pretty">{t.starters.note}</p>
        </Section>
        <WheelChangeSection />
        </>
      }
    />
  );
}
