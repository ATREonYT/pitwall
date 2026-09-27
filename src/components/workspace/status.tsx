import { AlertTriangle, Check, Circle, CircleDashed, CircleDot } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TaskStatus = "todo" | "doing" | "blocked" | "done";

/** Linear's little status circles: empty, half, warning, check. Colour never alone: the aria-label names it. */
export function StatusIcon({ status, label, className }: { status: TaskStatus; label: string; className?: string }) {
  const base = cn("size-4", className);
  const icon =
    status === "done" ? (
      <span className={cn("bg-ok text-primary-foreground flex items-center justify-center rounded-full", base)}>
        <Check className="size-3" strokeWidth={3} />
      </span>
    ) : status === "doing" ? (
      <CircleDot className={cn(base, "text-brand-foreground")} />
    ) : status === "blocked" ? (
      <AlertTriangle className={cn(base, "text-danger")} />
    ) : (
      <Circle className={cn(base, "text-muted-foreground")} />
    );
  return (
    <span role="img" aria-label={label} className="inline-flex">
      {icon}
    </span>
  );
}

export function DashedIcon({ className }: { className?: string }) {
  return <CircleDashed className={cn("text-muted-foreground size-4", className)} aria-hidden="true" />;
}

/** Tiny property pill. Tones follow the status colours; `brand` for the one thing that matters. */
export function Pill({ tone = "muted", children, className }: { tone?: "muted" | "ok" | "warn" | "danger" | "brand" | "ink"; children: ReactNode; className?: string }) {
  const tones = {
    muted: "bg-accent/70 text-muted-foreground",
    ink: "bg-accent/70 text-foreground",
    ok: "bg-ok-dim text-ok",
    warn: "bg-warn-dim text-warn",
    danger: "bg-danger-dim text-danger",
    brand: "bg-brand/15 text-brand-foreground",
  } as const;
  return <span className={cn("inline-flex h-5 items-center rounded-full px-2 font-mono text-[0.6875rem] font-medium tracking-wide whitespace-nowrap uppercase", tones[tone], className)}>{children}</span>;
}

/** Three little bars for priority, like a signal meter. */
export function PriorityBars({ level, label }: { level: 0 | 1 | 2 | 3; label: string }) {
  return (
    <span role="img" aria-label={label} className="inline-flex items-end gap-px">
      {[1, 2, 3].map((bar) => (
        <span key={bar} className={cn("w-1 rounded-sm", bar === 1 ? "h-1.5" : bar === 2 ? "h-2.5" : "h-3.5", bar <= level ? "bg-foreground/80" : "bg-foreground/20")} />
      ))}
    </span>
  );
}

/** Initials avatar, 20px. */
export function Who({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span title={name} className={cn("bg-accent text-foreground/80 inline-flex size-5 items-center justify-center rounded-full font-mono text-[0.6875rem] font-semibold", className)}>
      {initials}
    </span>
  );
}
