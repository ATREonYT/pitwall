"use client";

import { useState, type CSSProperties } from "react";
import drawings from "../../../public/site/car-drawing.json";
import { fill, messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const e = messages.site.engineering;
type View = "side" | "top";
const VIEWS: View[] = ["side", "top"];
const mm = (value: number) => fill(e.mm, { value: Math.round(value) });

/**
 * A dimension in the drafting style: two short extension lines off the car, a thin line between
 * them with end ticks, and the measurement sitting on it. Positions are fractions of the picture,
 * from where the drawing script measured the car.
 */
function Dimension({ orientation, from, to, at, label }: { orientation: "across" | "up"; from: number; to: number; at: number; label: string }) {
  const style: CSSProperties =
    orientation === "across"
      ? { left: `${from * 100}%`, width: `${(to - from) * 100}%`, top: `${at * 100}%` }
      : { top: `${from * 100}%`, height: `${(to - from) * 100}%`, left: `${at * 100}%` };
  return (
    <span className={cn("eng-dim", orientation === "across" ? "is-across" : "is-up")} style={style} aria-hidden="true">
      <span className="eng-dim-label">{label}</span>
    </span>
  );
}

/**
 * The car as an engineer sees it: a side or top drawing made from the sample car's own model,
 * with its real dimensions laid over it, and the exploded and see-through renders beside. Both
 * drawings are always in the page, so the packaged copy of the site shows either one.
 */
export function EngineeringBand() {
  const [view, setView] = useState<View>("side");
  const side = drawings.side;
  const top = drawings.top;
  return (
    <div className="eng">
      <div className="eng-sheet">
        <div className="eng-bar">
          <div role="tablist" aria-label={e.viewsLabel} className="eng-tabs">
            {VIEWS.map((key) => (
              <button key={key} type="button" role="tab" id={`eng-tab-${key}`} aria-selected={view === key} aria-controls={`eng-view-${key}`} onClick={() => setView(key)} className={cn(view === key && "is-on")}>
                {e.views[key]}
              </button>
            ))}
          </div>
          <dl className="eng-specs">
            <div>
              <dt>{e.length}</dt>
              <dd>{mm(side.raw.x)}</dd>
            </div>
            <div>
              <dt>{e.width}</dt>
              <dd>{mm(side.raw.z)}</dd>
            </div>
            <div>
              <dt>{e.height}</dt>
              <dd>{mm(side.raw.y)}</dd>
            </div>
            <div className="eng-spec-model">
              <dt>{e.model}</dt>
              <dd>{e.modelValue}</dd>
            </div>
          </dl>
        </div>
        <figure id="eng-view-side" role="tabpanel" aria-labelledby="eng-tab-side" hidden={view !== "side"} className="eng-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/site/car-drawing-side.png" alt={e.drawingAlt.side} width={1400} height={520} loading="lazy" />
          <Dimension orientation="across" from={side.box.left} to={side.box.right} at={Math.min(0.95, side.box.bottom + 0.075)} label={mm(side.raw.x)} />
          <Dimension orientation="up" from={side.box.top} to={side.box.bottom} at={Math.min(0.975, side.box.right + 0.035)} label={mm(side.raw.y)} />
        </figure>
        <figure id="eng-view-top" role="tabpanel" aria-labelledby="eng-tab-top" hidden={view !== "top"} className="eng-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/site/car-drawing-top.png" alt={e.drawingAlt.top} width={1400} height={520} loading="lazy" />
          <Dimension orientation="across" from={top.box.left} to={top.box.right} at={Math.min(0.95, top.box.bottom + 0.075)} label={mm(top.raw.x)} />
          <Dimension orientation="up" from={top.box.top} to={top.box.bottom} at={Math.min(0.975, top.box.right + 0.035)} label={mm(top.raw.z)} />
        </figure>
      </div>
      <div className="eng-pair">
        {(["exploded", "inside"] as const).map((key) => (
          <figure key={key} className="eng-render">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/site/car-${key}.jpg`} alt={e[key].alt} width={1200} height={800} loading="lazy" />
            <figcaption>
              <strong>{e[key].title}</strong>
              <span>{e[key].body}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="eng-note">{e.note}</p>
    </div>
  );
}
