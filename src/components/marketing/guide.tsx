"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ChartTip } from "@/components/charts/tip";
import { useWidth } from "@/components/charts/use-width";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-chrome";
import { fill, messages } from "@/lib/messages";
import { AREAS, AREA_POINTS, PHASES, PLAYS, type PhaseKey, type Play } from "@/lib/season/playbook";
import { startTour } from "@/lib/tour";
import { cn } from "@/lib/utils";

const g = messages.guide;
const book = messages.playbook;
const PLAY_COPY = book.plays as Record<string, { title: string }>;
/** In the template the portfolios go in about three weeks before the event. */
const DEADLINE_WEEKS = 3;
/** Hours one person gives a week, which turns a step's hours into the weeks it takes. */
const HOURS_PER_WEEK = 6;
const EARLIEST = 21;
const LATEST = -3;

const weeksOut = (play: Play) => play.weeksBefore + (play.anchor === "deadline" ? DEADLINE_WEEKS : 0);

/** When each phase's work happens, in weeks before the event: from its first step's start to its last step's date. */
const WINDOWS = PHASES.map((phase) => {
  const plays = PLAYS.filter((play) => play.phase === phase && play.tier !== "stretch" && play.id !== "race-day");
  const from = Math.max(...plays.map((play) => weeksOut(play) + play.hours / HOURS_PER_WEEK));
  const to = Math.min(...plays.map((play) => weeksOut(play)));
  return { phase, from: Math.round(from * 2) / 2, to: Math.round(to * 2) / 2, count: plays.length };
});

const MARKERS = [
  { key: "freeze", at: weeksOut(PLAYS.find((play) => play.id === "cad-freeze")!) },
  { key: "deadline", at: DEADLINE_WEEKS },
  { key: "event", at: 0 },
] as const;

function windowText(from: number, to: number) {
  return to < 0 ? fill(g.timeline.windowAfter, { from, to: -to }) : fill(g.timeline.window, { from, to });
}

/**
 * The season on one chart: a bar per phase across the weeks before the event, with the design
 * freeze, the portfolio deadline and the event as lines through all of them. One ink, labelled
 * directly; hovering a bar says its window, and a table carries the same for a screen reader.
 */
function SeasonChart() {
  const { ref, width } = useWidth<HTMLDivElement>(900);
  const [hover, setHover] = useState<PhaseKey | null>(null);
  const wide = width >= 640;
  const labelWidth = wide ? 210 : 0;
  const rowHeight = wide ? 36 : 46;
  const top = wide ? 26 : 8;
  const bottom = 24;
  const left = labelWidth + 8;
  const right = width - 12;
  const x = (weeks: number) => left + ((EARLIEST - weeks) / (EARLIEST - LATEST)) * (right - left);
  const rowsBottom = top + WINDOWS.length * rowHeight;
  const height = rowsBottom + bottom;
  const barY = (index: number) => top + index * rowHeight + (wide ? rowHeight / 2 - 5 : rowHeight - 16);
  const ticks = [20, 15, 10, 5];
  const current = hover ? WINDOWS.findIndex((entry) => entry.phase === hover) : -1;

  return (
    <div ref={ref} className="guide-chart relative w-full" onPointerLeave={() => setHover(null)}>
      <svg width={width} height={height} role="img" aria-label={g.timeline.title} className="block overflow-visible">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={top} y2={rowsBottom} className="stroke-hairline" />
            <text x={x(tick)} y={height - 6} textAnchor="middle" className="fill-muted-foreground font-mono text-[0.6875rem]">
              {wide ? fill(g.timeline.out, { weeks: tick }) : tick}
            </text>
          </g>
        ))}
        {MARKERS.map((marker) => (
          <g key={marker.key}>
            <line x1={x(marker.at)} x2={x(marker.at)} y1={wide ? top - 8 : top} y2={rowsBottom} className="stroke-foreground" strokeWidth={1} />
            {wide ? (
              <text x={x(marker.at) + (marker.key === "event" ? 5 : -5)} y={top - 12} textAnchor={marker.key === "event" ? "start" : "end"} className="fill-foreground font-mono text-[0.6875rem] font-medium">
                {g.timeline[marker.key]}
              </text>
            ) : null}
          </g>
        ))}
        {WINDOWS.map((entry, index) => {
          const x1 = x(entry.from);
          const x2 = Math.max(x1 + 6, x(entry.to));
          const y = barY(index);
          return (
            <g key={entry.phase} onPointerEnter={() => setHover(entry.phase)} className={cn("transition-opacity duration-150", hover && hover !== entry.phase && "opacity-40")}>
              <rect x={0} y={top + index * rowHeight} width={width} height={rowHeight} fill="transparent" />
              <text x={wide ? 0 : left} y={wide ? y + 5 : y - 7} dy={wide ? "0.35em" : 0} className="guide-chart-label fill-foreground text-[0.8125rem] font-medium">
                {book.phases[entry.phase].title}
              </text>
              <rect x={x1} y={y} width={x2 - x1} height={10} rx={4} className="fill-foreground" />
            </g>
          );
        })}
      </svg>
      {wide ? null : (
        <p className="text-muted-foreground mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.6875rem]">
          <span>{g.timeline.axis}</span>
          {MARKERS.map((marker) => (
            <span key={marker.key} className="text-foreground">
              {g.timeline[marker.key]}
              {marker.at > 0 ? ` ${marker.at}` : ""}
            </span>
          ))}
        </p>
      )}
      {current >= 0 ? (
        <ChartTip
          x={(x(WINDOWS[current]!.from) + x(WINDOWS[current]!.to)) / 2}
          y={barY(current) + 14}
          width={width}
          title={book.phases[WINDOWS[current]!.phase].title}
          rows={[
            { label: g.timeline.when, value: windowText(WINDOWS[current]!.from, WINDOWS[current]!.to) },
            { label: "", value: fill(g.timeline.steps, { count: WINDOWS[current]!.count }) },
          ]}
        />
      ) : null}
      <table className="sr-only">
        <caption>{g.timeline.title}</caption>
        <thead>
          <tr>
            <th scope="col">{g.timeline.phase}</th>
            <th scope="col">{g.timeline.when}</th>
          </tr>
        </thead>
        <tbody>
          {WINDOWS.map((entry) => (
            <tr key={entry.phase}>
              <th scope="row">{book.phases[entry.phase].title}</th>
              <td>{windowText(entry.from, entry.to)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Points per judged area as bars of one ink, each with how the area's points are split. */
function PointsChart() {
  const most = Math.max(...AREAS.map((area) => AREA_POINTS[area]));
  return (
    <ul className="guide-points">
      {AREAS.map((area) => (
        <li key={area}>
          <div className="guide-points-head">
            <strong>{book.areas[area]}</strong>
            <span className="guide-points-value">{fill(g.points.pts, { points: AREA_POINTS[area] })}</span>
          </div>
          <span className="guide-points-track" aria-hidden="true">
            <span className="guide-points-bar" style={{ width: `${(AREA_POINTS[area] / most) * 100}%` }} />
          </span>
          <span className="guide-points-split">{g.points.split[area]}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The public season guide: when each phase happens, where the points are, and every step in the
 * order it has to happen, from the same playbook the workspace plans with.
 */
export function Guide() {
  return (
    <main className="site" id="top">
      <SiteHeader />

      <section className="site-hero guide-hero">
        <div className="site-wrap">
          <div className="site-hero-copy">
            <span className="guide-kicker" data-in style={{ "--i": 0 } as React.CSSProperties}>
              {g.kicker}
            </span>
            <h1 data-in style={{ "--i": 0 } as React.CSSProperties}>
              {g.title}
            </h1>
            <p data-in style={{ "--i": 1 } as React.CSSProperties}>
              {g.lead}
            </p>
            <div className="site-cta" data-in style={{ "--i": 2 } as React.CSSProperties}>
              <Link href="/preview/today?tour=1" onClick={() => startTour()} className="site-button site-button-ink site-button-lg">
                {g.tour}
              </Link>
              <Link href="/preview" className="site-button site-button-outline site-button-lg">
                {g.explore}
              </Link>
            </div>
          </div>
          <figure className="site-hero-art" data-in style={{ "--i": 2 } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/site/car-exploded.jpg" alt={g.artAlt} width={1200} height={800} fetchPriority="high" />
          </figure>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <h2>{g.timeline.title}</h2>
          <p>{g.timeline.lead}</p>
          <div className="guide-panel">
            <SeasonChart />
          </div>
          <p className="guide-note">{g.timeline.note}</p>
        </div>
      </section>

      <section id="judging" className="site-section">
        <div className="site-wrap">
          <h2>{g.points.title}</h2>
          <p>{g.points.lead}</p>
          <div className="guide-panel">
            <PointsChart />
          </div>
          <p className="guide-note">{g.points.note}</p>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <h2>{g.phases.title}</h2>
          <p>{g.phases.lead}</p>
          <ol className="guide-phases">
            {PHASES.map((phase, index) => {
              const plays = PLAYS.filter((play) => play.phase === phase);
              return (
                <li key={phase} className="guide-phase">
                  <div className="guide-phase-head">
                    <span className="site-step-n">{String(index + 1).padStart(2, "0")}</span>
                    <h3>{book.phases[phase].title}</h3>
                  </div>
                  <p>{book.phases[phase].blurb}</p>
                  <ul>
                    {plays.map((play) => (
                      <li key={play.id} className={cn(play.tier !== "core" && "is-extra")}>
                        <span>{PLAY_COPY[play.id]?.title}</span>
                        {play.tier !== "core" ? <em>{book.tiers[play.tier]}</em> : null}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="site-section">
        <div className="site-wrap">
          <h2>{g.insights.title}</h2>
          <ul className="guide-insights">
            {book.insights.map((insight) => (
              <li key={insight}>{insight}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="site-beta">
        <div className="site-wrap">
          <div className="site-beta-panel guide-cta">
            <div>
              <h2>{g.cta.title}</h2>
              <p>{g.cta.lead}</p>
            </div>
            <div className="site-cta">
              <Link href="/preview/today?tour=1" onClick={() => startTour()} className="site-button site-button-ink site-button-lg">
                {g.cta.primary}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href="/#beta" className="site-button site-button-outline site-button-lg">
                {g.cta.secondary}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
