import { Chip, ScreenFrame } from "@/components/marketing/screens/frame";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.marketing.screens.planner;
const WEEKS = 14;
const TODAY = 6;

const tones = { done: "bg-ok-dim", critical: "bg-brand", risk: "bg-danger-dim", normal: "bg-accent", milestone: "bg-foreground" } as const;

export function PlannerScreen() {
  return (
    <ScreenFrame
      title={t.title}
      meta={
        <>
          <Chip tone="brand">{t.criticalPath}</Chip>
          <Chip>{t.buffers}</Chip>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(6rem,11rem)_minmax(0,1fr)] text-xs">
        <div className="border-r">
          <div className="label-mono text-muted-foreground border-b px-3 py-2">{t.milestone}</div>
          {t.rows.map((row) => (
            <div key={row.name} className="flex h-10 flex-col justify-center border-b px-3 last:border-b-0">
              <span className="truncate font-medium">{row.name}</span>
              <span className="text-muted-foreground truncate text-[10px]">{row.owner}</span>
            </div>
          ))}
        </div>
        <div className="relative overflow-hidden">
          <div className="grid border-b" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}>
            {Array.from({ length: WEEKS }, (_, week) => (
              <div key={week} className={cn("label-mono text-muted-foreground border-r py-2 text-center text-[10px] last:border-r-0", week + 1 === TODAY && "text-brand")}>
                <span className={cn(week % 2 === 1 && "hidden sm:inline")}>W{week + 1}</span>
              </div>
            ))}
          </div>
          {t.rows.map((row) => (
            <div key={row.name} className="grid h-10 items-center border-b last:border-b-0" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}>
              <div
                className={cn("num flex h-5 min-w-0 items-center overflow-hidden rounded-sm px-1.5 text-[10px] whitespace-nowrap", tones[row.tone as keyof typeof tones], row.tone === "critical" || row.tone === "milestone" ? "text-primary-foreground" : "text-foreground/80", row.tone === "milestone" && "w-3 justify-center rounded-full px-0")}
                style={{ gridColumn: `${row.start} / span ${row.span}` }}
              >
                <span className="truncate">{row.tone === "milestone" ? "" : row.label}</span>
              </div>
            </div>
          ))}
          <div aria-hidden="true" className="bg-danger absolute top-0 bottom-0 w-px opacity-80" style={{ left: `${((TODAY - 0.5) / WEEKS) * 100}%` }} />
        </div>
      </div>
      <div className="text-warn flex items-center gap-2 border-t px-4 py-2.5 text-xs">
        <span className="bg-warn inline-block size-1.5 rounded-full" aria-hidden="true" />
        {t.warning}
      </div>
    </ScreenFrame>
  );
}
