import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Drawn UI fragments for the modules grid: no photos, no stock, just the product's own
 * shapes in the brand colours. All decorative, so aria-hidden.
 */
type Props = SVGProps<SVGSVGElement>;

function Frame({ className, children, ...props }: Props) {
  return (
    <svg viewBox="0 0 320 200" aria-hidden="true" className={cn("h-auto w-full", className)} {...props}>
      {children}
    </svg>
  );
}

export function MiniGantt({ tall = false, ...props }: Props & { tall?: boolean }) {
  const rows = tall ? 9 : 5;
  const height = tall ? 340 : 200;
  const bars = Array.from({ length: rows }, (_, index) => ({
    y: 28 + index * 30,
    x: 20 + Math.round(index * (210 / Math.max(rows - 1, 1))),
    w: [110, 90, 120, 70, 70, 100, 80, 60, 50][index] ?? 80,
    brand: index === 2 || (tall && index === 6),
  }));
  return (
    <svg viewBox={`0 0 320 ${height}`} aria-hidden="true" className={cn("h-auto w-full", props.className)} {...props}>
      {bars.map((bar) => (
        <g key={bar.y}>
          <rect x={bar.x} y={bar.y} width={bar.w} height="16" rx="3" className={bar.brand ? "fill-brand" : "fill-muted-foreground/40"} />
          <rect x={bar.x + bar.w} y={bar.y} width="14" height="16" rx="3" className="fill-muted-foreground/15" />
        </g>
      ))}
      <line x1="150" y1="16" x2="150" y2={height - 20} className="stroke-danger" strokeWidth="1.5" strokeDasharray="4 4" />
      <line x1="16" y1={height - 20} x2="304" y2={height - 20} className="stroke-border" />
    </svg>
  );
}

export function MiniTasks(props: Props) {
  const rows = [
    { y: 40, w: 150, done: true },
    { y: 90, w: 190, done: false },
    { y: 140, w: 120, done: false },
  ];
  return (
    <Frame {...props}>
      {rows.map((row) => (
        <g key={row.y}>
          <circle cx="38" cy={row.y} r="11" className={row.done ? "fill-brand" : "fill-transparent stroke-muted-foreground/60"} strokeWidth="1.5" />
          {row.done ? <path d="M32 40l4 4 8-8" className="stroke-primary-foreground" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
          <rect x="64" y={row.y - 6} width={row.w} height="12" rx="3" className={row.done ? "fill-muted-foreground/25" : "fill-foreground/70"} />
          <rect x="64" y={row.y + 12} width={row.w * 0.5} height="7" rx="2" className="fill-muted-foreground/30" />
        </g>
      ))}
    </Frame>
  );
}

export function MiniVersions(props: Props) {
  return (
    <Frame {...props}>
      <polyline points="24,120 70,110 116,124 162,96 208,104 254,72 296,60" fill="none" className="stroke-foreground/80" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="296" cy="60" r="5" className="fill-brand" />
      {[24, 92, 160, 228].map((x, index) => (
        <rect key={x} x={x} y="150" width="60" height="22" rx="4" className={index === 3 ? "fill-brand" : "fill-muted-foreground/25"} />
      ))}
    </Frame>
  );
}

export function MiniSpecCheck(props: Props) {
  return (
    <Frame {...props}>
      <rect x="24" y="86" width="272" height="10" rx="5" className="fill-muted-foreground/20" />
      <rect x="96" y="86" width="120" height="10" rx="5" className="fill-ok-dim" />
      <rect x="96" y="80" width="2" height="22" className="fill-ok" />
      <rect x="214" y="80" width="2" height="22" className="fill-ok" />
      <circle cx="176" cy="91" r="9" className="fill-brand" />
      <rect x="24" y="130" width="72" height="26" rx="6" className="fill-ok-dim" />
      <rect x="40" y="141" width="40" height="4" rx="2" className="fill-ok" />
      <rect x="112" y="130" width="86" height="26" rx="6" className="fill-danger-dim" />
      <rect x="128" y="141" width="54" height="4" rx="2" className="fill-danger" />
      <rect x="24" y="40" width="130" height="10" rx="3" className="fill-foreground/70" />
      <rect x="24" y="58" width="70" height="7" rx="2" className="fill-muted-foreground/40" />
    </Frame>
  );
}

export function MiniWorkshop(props: Props) {
  const cells: { c: number; r: number; brand?: boolean }[] = [
    { c: 0, r: 0 },
    { c: 1, r: 1, brand: true },
    { c: 2, r: 0 },
    { c: 3, r: 2 },
    { c: 4, r: 1 },
    { c: 5, r: 3, brand: true },
    { c: 1, r: 3 },
  ];
  return (
    <Frame {...props}>
      {Array.from({ length: 7 }, (_, column) => (
        <line key={column} x1={24 + column * 40} y1="24" x2={24 + column * 40} y2="176" className="stroke-border" />
      ))}
      {cells.map((cell) => (
        <rect key={`${cell.c}-${cell.r}`} x={28 + cell.c * 40} y={30 + cell.r * 36} width="32" height="28" rx="4" className={cell.brand ? "fill-brand" : "fill-muted-foreground/30"} />
      ))}
    </Frame>
  );
}

export function MiniMoney(props: Props) {
  return (
    <Frame {...props}>
      <rect x="24" y="52" width="272" height="18" rx="9" className="fill-muted-foreground/20" />
      <rect x="24" y="52" width="170" height="18" rx="9" className="fill-brand" />
      <rect x="24" y="100" width="150" height="10" rx="3" className="fill-foreground/70" />
      <rect x="24" y="120" width="90" height="7" rx="2" className="fill-muted-foreground/40" />
      <rect x="200" y="98" width="96" height="30" rx="6" className="fill-ok-dim" />
      <rect x="216" y="111" width="64" height="4" rx="2" className="fill-ok" />
    </Frame>
  );
}

export function MiniEvidence(props: Props) {
  return (
    <Frame {...props}>
      {[0, 1, 2].map((column) =>
        [0, 1].map((row) => (
          <g key={`${column}-${row}`}>
            <rect x={24 + column * 94} y={28 + row * 76} width="82" height="62" rx="6" className={column === 1 && row === 0 ? "fill-brand/25 stroke-brand" : "fill-muted-foreground/15 stroke-border"} />
            <rect x={32 + column * 94} y={72 + row * 76} width="40" height="8" rx="2" className="fill-muted-foreground/50" />
          </g>
        )),
      )}
    </Frame>
  );
}

export function MiniHandbook(props: Props) {
  const lines = [
    { y: 36, w: 160, strong: true },
    { y: 64, w: 240 },
    { y: 84, w: 210 },
    { y: 104, w: 226 },
    { y: 140, w: 120, strong: true, brand: true },
    { y: 166, w: 200 },
  ];
  return (
    <Frame {...props}>
      {lines.map((line) => (
        <rect key={line.y} x="24" y={line.y} width={line.w} height={line.strong ? 12 : 7} rx="3" className={line.brand ? "fill-brand" : line.strong ? "fill-foreground/80" : "fill-muted-foreground/35"} />
      ))}
    </Frame>
  );
}
