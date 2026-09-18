import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.workspace;

/** Days until due as a compact mono readout: "2d", "Tomorrow", "Today", "Overdue 3d". */
export function Due({ days, className }: { days: number; className?: string }) {
  const label = days < 0 ? `${t.overdue} ${-days}d` : days === 0 ? t.today : days === 1 ? t.tomorrow : `${days}d`;
  return <span className={cn("num text-xs", days <= 1 ? "text-danger" : "text-muted-foreground", className)}>{label}</span>;
}
