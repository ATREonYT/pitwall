import { cn } from "@/lib/utils";

export interface GanttItem {
  id: string;
  title: string;
  owner: string;
  /** Week numbers, 1-based, inclusive. */
  start: number;
  end: number;
  buffer: number;
  critical?: boolean;
  progress: number;
  milestone?: boolean;
  risk?: boolean;
}

/**
 * Season timeline as SVG (SPEC §4.3): bars, hatched buffers, the today line, the critical path
 * in the accent colour, progress as fill. Read-only until T7 adds dragging.
 */
export function Gantt({ items, weeks, today, labels, onSelect }: { items: GanttItem[]; weeks: number; today: number; labels: { week: string; today: string; buffer: string }; onSelect?: (id: string) => void }) {
  const labelW = 190;
  const rowH = 36;
  const headH = 28;
  const colW = 44;
  const width = labelW + weeks * colW;
  const height = headH + items.length * rowH;
  const x = (week: number) => labelW + (week - 1) * colW;
  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block text-[11px]" role="img" aria-label={labels.week}>
        <defs>
          <pattern id="gantt-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" className="stroke-muted-foreground/40" strokeWidth="1.5" />
          </pattern>
        </defs>
        {Array.from({ length: weeks }, (_, index) => (
          <g key={index}>
            <line x1={x(index + 1)} y1={0} x2={x(index + 1)} y2={height} className="stroke-border" />
            <text x={x(index + 1) + colW / 2} y={18} textAnchor="middle" className={cn("fill-muted-foreground font-mono", index + 1 === today && "fill-brand-foreground")}>
              {labels.week}
              {index + 1}
            </text>
          </g>
        ))}
        <line x1={0} y1={headH} x2={width} y2={headH} className="stroke-border" />
        {items.map((item, index) => {
          const y = headH + index * rowH;
          const bx = x(item.start);
          const bw = (item.end - item.start + 1) * colW;
          const fillW = Math.round(bw * Math.min(1, Math.max(0, item.progress)));
          return (
            <g key={item.id} onClick={onSelect ? () => onSelect(item.id) : undefined} className={cn(onSelect && "cursor-pointer [&:hover_rect.bg]:fill-accent/60")} role={onSelect ? "button" : undefined} tabIndex={onSelect ? 0 : undefined} onKeyDown={onSelect ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(item.id); } } : undefined} aria-label={onSelect ? item.title : undefined}>
              <rect x={0} y={y} width={width} height={rowH} className="bg fill-transparent" />
              <line x1={0} y1={y + rowH} x2={width} y2={y + rowH} className="stroke-border/70" />
              <text x={12} y={y + 16} className="fill-foreground text-[12px] font-medium">
                {item.title}
              </text>
              <text x={12} y={y + 29} className="fill-muted-foreground">
                {item.owner}
              </text>
              {item.milestone ? (
                <path d={`M${bx + 8} ${y + 10} l8 8 l-8 8 l-8 -8z`} className={cn("fill-foreground", item.critical && "fill-brand")} />
              ) : (
                <>
                  <rect x={bx} y={y + 9} width={bw} height={18} rx="5" className={cn("fill-accent", item.risk && "fill-danger-dim")} />
                  <rect x={bx} y={y + 9} width={fillW} height={18} rx="5" className={cn("fill-brand/35", item.risk && "fill-danger/40")} />
                  {item.critical ? <rect x={bx + 0.5} y={y + 9.5} width={bw - 1} height={17} rx="4.5" fill="none" className="stroke-brand" strokeWidth="1.5" /> : null}
                  {item.buffer > 0 ? <rect x={bx + bw} y={y + 9} width={item.buffer * colW} height={18} rx="5" fill="url(#gantt-hatch)" aria-label={labels.buffer} /> : null}
                </>
              )}
            </g>
          );
        })}
        <line x1={x(today) + colW / 2} y1={headH} x2={x(today) + colW / 2} y2={height} className="stroke-danger" strokeWidth="1.5" strokeDasharray="3 3" aria-label={labels.today} />
      </svg>
    </div>
  );
}
