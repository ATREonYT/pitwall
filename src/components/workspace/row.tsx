import Link from "@/lib/workspace-navigation";
import type { ReactNode } from "react";
import { InfoTip } from "@/components/workspace/info-tip";
import { fill, messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

/** What a section is for, kept behind an information mark by its title; `auto` shows it once, on first use. */
export interface SectionInfo {
  id: string;
  body: ReactNode;
  auto?: boolean;
}

/**
 * A titled block of content. The panel and the whitespace around it do the separating, so nothing
 * inside needs a dividing line. What the section is for sits behind the mark by its title, not
 * over its work.
 */
export function Section({ label, count, action, info, children, className, flush = false }: { label?: string; count?: number; action?: ReactNode; info?: SectionInfo; children: ReactNode; className?: string; /** Content that draws its own surface, like a calendar or a chart. */ flush?: boolean }) {
  return (
    <section className={cn("work-section flex flex-col gap-2", className)}>
      {label || action ? (
        <div className="flex h-7 items-center gap-2.5 px-1">
          {label ? <h2 className="section-title">{label}</h2> : null}
          {label && info ? (
            <InfoTip id={info.id} title={label} label={fill(messages.workspace.tip.about, { topic: label })} auto={info.auto} heading={false} className="-ml-1.5 size-6">
              {typeof info.body === "string" ? <p>{info.body}</p> : info.body}
            </InfoTip>
          ) : null}
          {typeof count === "number" ? <span className="num bg-accent/70 text-muted-foreground rounded-full px-1.5 py-0.5 text-[0.75rem] font-medium">{count}</span> : null}
          {action ? <div className="ml-auto">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn("section-body", flush ? "section-flush overflow-hidden" : "p-1")}>{children}</div>
    </section>
  );
}

export interface RowProps {
  leading?: ReactNode;
  /** Mono identifier before the title, like FR-12. */
  id?: string;
  title: ReactNode;
  meta?: ReactNode;
  trailing?: ReactNode;
  /** Opens something in place (a drawer). */
  onClick?: () => void;
  /** Goes somewhere: the row becomes a link. */
  href?: string;
  className?: string;
  size?: "default" | "tall";
  active?: boolean;
  /** Lets a long title run onto a second line instead of being cut, for prose rows like warnings. */
  wrap?: boolean;
}

/** One row: 40 px (48 px with two lines). It lifts on hover instead of sitting on a rule. */
export function Row({ leading, id, title, meta, trailing, onClick, href, className, size = "default", active = false, wrap = false }: RowProps) {
  const interactive = Boolean(onClick || href);
  const classes = cn(
    "row-item flex w-full items-center gap-3 px-3 text-left",
    size === "tall" ? "min-h-(--row-min-tall) py-2" : "min-h-(--row-min) py-1.5",
    wrap && "items-start py-2.5",
    interactive && "group hover:bg-accent/60 cursor-pointer",
    active && "bg-accent/70",
    className,
  );
  const content = (
    <>
      {leading ? <span className={cn("flex w-4 shrink-0 items-center justify-center", wrap && "mt-1")}>{leading}</span> : null}
      {id ? <span className="num text-muted-foreground w-12 shrink-0 text-xs">{id}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn("row-title", wrap ? "text-pretty" : "truncate")}>{title}</span>
        {meta ? <span className={cn("row-meta", !wrap && "truncate")}>{meta}</span> : null}
      </span>
      {trailing ? <span className="flex shrink-0 items-center gap-3">{trailing}</span> : null}
      {interactive && !wrap ? <span className="row-open" aria-hidden="true">{messages.workspace.rowOpen}</span> : null}
    </>
  );
  if (href) {
    return (
      <Link href={href} onClick={onClick} className={classes}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    );
  }
  return <div className={classes}>{content}</div>;
}

export function EmptyRow({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground px-3 py-4 text-sm">{children}</p>;
}

/** The padded column every screen's body sits in. */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("gutter flex flex-col gap-(--screen-gap) px-4 py-4 md:px-6 md:py-5", className)}>{children}</div>;
}

/**
 * A screen that splits into a wide working column and a narrower rail once there is room, so a
 * large monitor shows the day in one view instead of one long column with empty sides.
 */
export function SplitScreen({ main, rail, className }: { main: ReactNode; rail: ReactNode; className?: string }) {
  return (
    <div className={cn("gutter grid gap-(--screen-gap) px-4 py-4 md:px-6 md:py-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(20rem,1fr)] 2xl:grid-cols-[minmax(0,2.2fr)_minmax(22rem,1fr)]", className)}>
      <div className="flex min-w-0 flex-col gap-(--screen-gap)">{main}</div>
      <div className="flex min-w-0 flex-col gap-(--screen-gap)">{rail}</div>
    </div>
  );
}
