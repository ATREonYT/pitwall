"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChartTip } from "@/components/charts/tip";
import { linear, niceTicks } from "@/components/charts/scale";
import { useRootScale } from "@/components/charts/use-root-scale";
import { useWidth } from "@/components/charts/use-width";
import { formatMinutes } from "@/components/build/time";
import type { Day } from "@/lib/build/model";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.build.momentum;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * The team's work on the car, day by day for two weeks: one column a day, the height the
 * minutes logged. Quiet days are simply empty; there is no streak to keep. Hover, tap or focus
 * it and use the arrow keys for a day's figures.
 */
export function MomentumChart({ days, today, className }: { days: Day[]; today: Date; className?: string }) {
  const { ref, width } = useWidth<HTMLDivElement>(320);
  const scale = useRootScale();
  const hintId = useId();
  const [active, setActive] = useState<number | null>(null);
  const height = 104 * scale;
  const pad = { top: 10 * scale, right: 4 * scale, bottom: 20 * scale, left: 28 * scale };
  const most = Math.max(60, ...days.map((day) => day.minutes));
  const ticks = niceTicks(0, most, 2);
  const top = ticks[ticks.length - 1] ?? most;
  const y = linear([0, top], [height - pad.bottom, pad.top]);
  const slot = (width - pad.left - pad.right) / Math.max(1, days.length);
  const thickness = Math.min(18 * scale, Math.max(4, slot * 0.62));
  const dateOf = (daysAgo: number) => new Date(today.getTime() - daysAgo * 86_400_000);
  const centre = (index: number) => pad.left + slot * index + slot / 2;

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor((event.clientX - box.left - pad.left) / slot);
    setActive(index >= 0 && index < days.length ? index : null);
  }

  function keys(event: KeyboardEvent<HTMLDivElement>) {
    const at = active ?? days.length - 1;
    const moves: Record<string, number> = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: days.length - 1 };
    if (event.key === "Escape") return setActive(null);
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive(Math.max(0, Math.min(days.length - 1, moves[event.key]!)));
  }

  const focus = active !== null ? days[active] : undefined;
  const focusDate = focus ? dateOf(focus.daysAgo) : null;

  return (
    <div
      ref={ref}
      tabIndex={0}
      role="group"
      aria-label={t.label}
      aria-describedby={hintId}
      onPointerMove={point}
      onPointerDown={point}
      onPointerLeave={() => setActive(null)}
      onKeyDown={keys}
      onFocus={(event) => (event.currentTarget.matches(":focus-visible") ? setActive((value) => value ?? days.length - 1) : undefined)}
      onBlur={() => setActive(null)}
      className={cn("focus-visible:ring-ring/50 relative w-full min-w-0 rounded-lg outline-none select-none focus-visible:ring-2", className)}
    >
      <span id={hintId} className="sr-only">
        {days.map((day) => `${WEEKDAYS[dateOf(day.daysAgo).getUTCDay()]} ${formatMinutes(day.minutes)}`).join(", ")}
      </span>
      <svg width={width} height={height} aria-hidden="true" className="block overflow-visible">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className={tick === 0 ? "stroke-border" : "stroke-hairline"} />
            {tick > 0 ? (
              <text x={pad.left - 6 * scale} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-muted-foreground font-mono text-[0.6875rem]">
                {tick}
              </text>
            ) : null}
          </g>
        ))}
        {days.map((day, index) => {
          const x = centre(index) - thickness / 2;
          const yTop = y(day.minutes);
          const h = Math.max(0, height - pad.bottom - yTop);
          const r = Math.min(4 * scale, h, thickness / 2);
          const d = `M${x} ${height - pad.bottom} V${yTop + r} Q${x} ${yTop} ${x + r} ${yTop} H${x + thickness - r} Q${x + thickness} ${yTop} ${x + thickness} ${yTop + r} V${height - pad.bottom} Z`;
          const isToday = day.daysAgo === 0;
          const date = dateOf(day.daysAgo);
          return (
            <g key={day.daysAgo}>
              {h > 0 ? <path d={d} style={{ fill: "var(--brand)" }} opacity={active === index || isToday ? 1 : 0.55} /> : null}
              <text x={centre(index)} y={height - 5 * scale} textAnchor="middle" className={cn("font-mono text-[0.5625rem]", isToday ? "fill-foreground font-medium" : "fill-muted-foreground")}>
                {WEEKDAYS[date.getUTCDay()]!.charAt(0)}
              </text>
            </g>
          );
        })}
      </svg>
      {focus && focusDate && active !== null ? (
        <ChartTip
          x={centre(active)}
          y={y(focus.minutes)}
          width={width}
          title={focus.daysAgo === 0 ? t.today : `${WEEKDAYS[focusDate.getUTCDay()]} ${focusDate.getUTCDate()} ${MONTHS[focusDate.getUTCMonth()]}`}
          rows={[
            { color: "var(--brand)", label: t.minutes, value: formatMinutes(focus.minutes) },
            { label: t.people, value: focus.people },
          ]}
        />
      ) : null}
    </div>
  );
}
