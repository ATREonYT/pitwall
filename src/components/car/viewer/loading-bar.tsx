import { formatBytes } from "@/lib/car/units";
import { fill, messages } from "@/lib/messages";

const t = messages.screens.car.viewer;

/**
 * How far the model has got: the viewer's code arriving, then the file as a share of its size,
 * then the moment it is turned into a car. Sits low over the still so the car stays in view the
 * whole time. Kept apart from the viewer so the wait can show before three.js has arrived.
 */
export function LoadingBar({ label, bytes = 0, progress = null }: { label: string; bytes?: number; progress?: number | null }) {
  const preparing = progress !== null && progress >= 1;
  const percent = progress === null ? null : Math.round(progress * 100);
  const text = preparing ? t.preparing : label;
  const counting = percent !== null && !preparing;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3 sm:p-4" role="status" aria-live="polite">
      <div className="bg-background/90 border-border/60 flex w-full max-w-xs flex-col gap-2 rounded-xl border px-3.5 py-3 shadow-sm backdrop-blur-sm">
        <div className="flex items-baseline justify-between gap-3 text-xs">
          <span className="text-foreground truncate font-medium">{text}</span>
          {counting && bytes > 0 ? <span className="num text-muted-foreground shrink-0">{fill(t.loadedOf, { done: formatBytes(Math.round(bytes * (progress ?? 0))), total: formatBytes(bytes) })}</span> : null}
        </div>
        <div className="bg-accent relative h-1 overflow-hidden rounded-full" role="progressbar" aria-label={text} aria-valuemin={0} aria-valuemax={100} aria-valuenow={counting ? percent : undefined}>
          {counting ? <div className="bg-brand h-full rounded-full transition-[width] duration-200 ease-out" style={{ width: `${Math.max(percent, 2)}%` }} /> : <div className="viewer-wait bg-brand absolute inset-y-0 w-1/3 rounded-full" />}
        </div>
      </div>
    </div>
  );
}
