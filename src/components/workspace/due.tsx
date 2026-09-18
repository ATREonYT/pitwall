import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.workspace;

/**
 * Days until due as a compact mono readout: "2d", "Tomorrow", "Today", "Overdue 3d". A finished
 * task is never late, so it shows nothing.
 */
export function Due({ days, done = false, className }: { days: number; done?: boolean; className?: string }) {
  if (done) return null;
  const label = days < 0 ? `${t.overdue} ${-days}d` : days === 0 ? t.today : days === 1 ? t.tomorrow : `${days}d`;
  return <span className={cn("num text-xs", days <= 1 ? "text-danger" : "text-muted-foreground", className)}>{label}</span>;
}
