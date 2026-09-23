import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { fill, messages } from "@/lib/messages";
import { secs } from "@/lib/race/format";
import type { RaceSample } from "@/lib/race/sample";

const t = messages.site.race;
const levers = messages.screens.race.levers;
/** The reaction chart runs from the lights going out to a quarter of a second. */
const REACTION_SCALE_S = 0.25;

/**
 * Race time on the public site: the sample car's time still to find and what each change would
 * take off it, measured against that gap, then the start lights and who is quickest on them.
 * Every figure is the workspace's own, worked out on the server from the sample team's runs.
 */
export function RaceBand({ race }: { race: RaceSample }) {
  const largest = Math.max(0, ...race.levers.map((lever) => lever.savingS));
  const scale = race.gapS > 0 ? Math.max(race.gapS, largest) : largest || 1;
  const best = race.starters.find((starter) => starter.best);
  const spoken = race.levers.map((lever) => `${levers[lever.key].title} ${fill(t.levers.saving, { time: secs(lever.savingS) })}`).join(", ");
  return (
    <>
      <div className="site-grid">
        <article className="site-cell site-cell-wide">
          <div>
            <h3>{t.levers.title}</h3>
            <p>{t.levers.body}</p>
          </div>
          <figure role="img" aria-label={fill(t.levers.label, { version: race.version, items: spoken })}>
            <div className="race-head" aria-hidden="true">
              <span>{fill(t.levers.head, { version: race.version, best: secs(race.bestS), target: secs(race.targetS) })}</span>
              {race.gapS > 0 ? <b>{fill(t.levers.toFind, { gap: secs(race.gapS) })}</b> : null}
            </div>
            <ol className="race-levers" aria-hidden="true">
              {race.levers.map((lever) => (
                <li key={lever.key} style={{ "--share": lever.savingS / scale } as React.CSSProperties}>
                  <span>{levers[lever.key].title}</span>
                  <i className={race.gapS > 0 ? undefined : "is-bare"} />
                  <b>{fill(t.levers.saving, { time: secs(lever.savingS) })}</b>
                </li>
              ))}
            </ol>
          </figure>
        </article>
        <article className="site-cell">
          <div>
            <h3>{t.lights.title}</h3>
            <p>{t.lights.body}</p>
          </div>
          <figure className="race-react" role="img" aria-label={fill(t.lights.label, { items: race.starters.map((starter) => `${starter.name} ${fill(t.lights.average, { time: secs(starter.trainerS) })}`).join(", ") })}>
            {/* Five lamps drawn out: the moment the clock starts. Each bar runs from there to the press. */}
            <div className="race-lamps" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => (
                <i key={index} />
              ))}
              <span>{t.lights.out}</span>
            </div>
            <div className="race-react-axis" aria-hidden="true">
              {[0, 0.1, 0.2].map((tick) => (
                <span key={tick} style={{ "--x": tick / REACTION_SCALE_S } as React.CSSProperties}>
                  {tick === 0 ? "0" : tick.toFixed(1)}
                </span>
              ))}
            </div>
            <ul aria-hidden="true">
              {race.starters.map((starter) => (
                <li key={starter.name}>
                  <span>{starter.name}</span>
                  <i style={{ "--w": Math.min(1, starter.trainerS / REACTION_SCALE_S) } as React.CSSProperties} />
                  <b>{fill(t.lights.average, { time: secs(starter.trainerS) })}</b>
                </li>
              ))}
            </ul>
            {best ? <p aria-hidden="true">{fill(t.lights.best, { name: best.name })}</p> : null}
          </figure>
        </article>
      </div>
      <p className="race-note">
        <span>{t.note}</span>
        <Link href="/preview/race">
          {t.open}
          <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </p>
    </>
  );
}
