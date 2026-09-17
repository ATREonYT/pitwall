import { Chip, ScreenFrame } from "@/components/marketing/screens/frame";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.marketing.screens.versions;

export function VersionsScreen() {
  const times = t.rows.map((row) => row.timeValue);
  const min = Math.min(...times);
  const max = Math.max(...times);
  const points = times
    .slice()
    .reverse()
    .map((time, index) => `${(index / (times.length - 1)) * 100},${max === min ? 50 : ((time - min) / (max - min)) * 80 + 10}`)
    .join(" ");
  return (
    <ScreenFrame title={t.title} meta={<Chip tone="brand">{t.decision}</Chip>}>
      <div className="grid sm:grid-cols-[1fr_11rem]">
        <ul className="text-xs">
          {t.rows.map((row, index) => (
            <li key={row.version} className={cn("grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-2.5 last:border-b-0", index === 0 && "bg-brand/5")}>
              <span className="num text-brand">{row.version}</span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{row.name}</span>
                <span className="num text-muted-foreground text-[10px]">
                  {row.drag} · {row.mass}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <span className="num">{row.time}</span>
                {index === 0 ? <Chip tone="ok">{t.best}</Chip> : null}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col justify-between gap-3 border-t p-4 sm:border-t-0 sm:border-l">
          <span className="label-mono text-muted-foreground">{t.trend}</span>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="h-16 w-full">
            <polyline points={points} fill="none" className="stroke-brand" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="num text-2xl font-bold">{t.rows[0]?.time}</span>
        </div>
      </div>
    </ScreenFrame>
  );
}
