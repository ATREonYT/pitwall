import { RACE_CAR } from "@/lib/car/race-dims";
import { messages } from "@/lib/messages";
import type { Version } from "@/lib/season/types";

/** A side elevation scaled from the bounding box, with dimension lines like a drawing sheet. */
export function Drawing({ version }: { version: Version }) {
  const { length, height } = version.bboxMm;
  const W = 700;
  const H = 280;
  const scale = Math.min((W - 180) / length, (H - 130) / height);
  const ox = 70;
  const oy = 36;
  const px = (mm: number) => ox + mm * scale;
  const py = (mm: number) => oy + (height - mm) * scale;
  // The sample car's running gear; the tail is on the left, so the rear axle is measured from it.
  const wheelbase = RACE_CAR.rearAxleX - RACE_CAR.frontAxleX;
  const wheel = RACE_CAR.wheelRadius * 2;
  const rearAxle = RACE_CAR.length / 2 - RACE_CAR.rearAxleX;
  const dims = messages.screens.car.viewer.dims;
  const body = `M${px(0)} ${py(8)} L${px(4)} ${py(height * 0.55)} L${px(length * 0.35)} ${py(height * 0.82)} L${px(length * 0.62)} ${py(height * 0.98)} L${px(length * 0.75)} ${py(height * 0.9)} L${px(length * 0.9)} ${py(height * 0.55)} L${px(length)} ${py(height * 0.42)} L${px(length)} ${py(6)} L${px(length * 0.86)} ${py(4)} L${px(length * 0.7)} ${py(10)} L${px(length * 0.3)} ${py(10)} L${px(length * 0.12)} ${py(4)} Z`;
  return (
    <div className="flex flex-1 items-center justify-center overflow-x-auto px-3 py-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-2xl" role="img" aria-label={messages.screens.car.viewer.drawing}>
        <defs>
          <pattern id="drawing-grid" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M16 0H0V16" fill="none" className="stroke-hairline" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#drawing-grid)" />
        <line x1={px(-10)} x2={px(length + 10)} y1={py(0)} y2={py(0)} className="stroke-muted-foreground/60" />
        <path d={body} fill="none" className="stroke-brand-foreground" strokeWidth={1.5} strokeLinejoin="round" />
        <circle cx={px(rearAxle)} cy={py(wheel / 2)} r={(wheel / 2) * scale} fill="none" className="stroke-brand-foreground" strokeWidth={1.5} />
        <circle cx={px(rearAxle + wheelbase)} cy={py(wheel / 2)} r={(wheel / 2) * scale} fill="none" className="stroke-brand-foreground" strokeWidth={1.5} />
        <circle cx={px(rearAxle)} cy={py(wheel / 2)} r={2} className="fill-brand-foreground" />
        <circle cx={px(rearAxle + wheelbase)} cy={py(wheel / 2)} r={2} className="fill-brand-foreground" />
        <Dim x1={px(0)} x2={px(length)} y={py(0) + 30} label={`${dims.length} ${length.toFixed(0)}`} />
        <Dim x1={px(rearAxle)} x2={px(rearAxle + wheelbase)} y={py(0) + 54} label={`${dims.wheelbase} ${wheelbase}`} />
        <Dim x1={px(rearAxle - wheel / 2)} x2={px(rearAxle + wheel / 2)} y={py(0) + 78} label={`${dims.wheel} ${wheel}`} />
        <DimV x={px(length) + 26} y1={py(height)} y2={py(0)} label={`${dims.height} ${height.toFixed(0)}`} />
        <text x={W - 8} y={H - 8} textAnchor="end" className="fill-muted-foreground font-mono text-[0.6875rem]">
          mm
        </text>
      </svg>
    </div>
  );
}

function DimV({ x, y1, y2, label }: { x: number; y1: number; y2: number; label: string }) {
  return (
    <g className="stroke-muted-foreground">
      <line x1={x - 22} x2={x + 4} y1={y1} y2={y1} strokeWidth={0.75} />
      <line x1={x - 22} x2={x + 4} y1={y2} y2={y2} strokeWidth={0.75} />
      <line x1={x} x2={x} y1={y1} y2={y2} strokeWidth={0.75} />
      <path d={`M${x} ${y1} l-3 6 h6 z M${x} ${y2} l-3 -6 h6 z`} className="fill-muted-foreground" stroke="none" />
      <text x={x + 6} y={(y1 + y2) / 2} dy="0.35em" className="fill-foreground font-mono text-[0.6875rem]" stroke="none">
        {label}
      </text>
    </g>
  );
}

function Dim({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <g className="stroke-muted-foreground">
      <line x1={x1} x2={x1} y1={y - 22} y2={y + 4} strokeWidth={0.75} />
      <line x1={x2} x2={x2} y1={y - 22} y2={y + 4} strokeWidth={0.75} />
      <line x1={x1} x2={x2} y1={y} y2={y} strokeWidth={0.75} />
      <path d={`M${x1} ${y} l6 -3 v6 z M${x2} ${y} l-6 -3 v6 z`} className="fill-muted-foreground" stroke="none" />
      <text x={(x1 + x2) / 2} y={y - 4} textAnchor="middle" className="fill-foreground font-mono text-[0.6875rem]" stroke="none">
        {label}
      </text>
    </g>
  );
}
