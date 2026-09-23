import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { fill, messages } from "@/lib/messages";
import { secs } from "@/lib/race/format";
import type { RaceSample } from "@/lib/race/sample";

const t = messages.site.race;
const levers = messages.screens.race.levers;

/**
 * Race time on the public site: the sample car's time still to find and what each change would
 * take off it, measured against that gap, then the start lights and who is quickest on them.
 * Every figure is the workspace's own, worked out on the server from the sample team's runs.
 */
export function RaceBand({ race }: { race: RaceSample }) {
  const largest = Math.max(0, ...race.levers.map((lever) => lever.savingS));
  const scale = race.gapS > 0 ? Math.max(race.gapS, largest) : largest || 1;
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
          <figure>
            <div className="race-lights" role="img" aria-label={t.lights.label}>
              {Array.from({ length: 5 }, (_, index) => (
                <span key={index}>
                  <i />
                  <i />
                </span>
              ))}
            </div>
            <ul className="race-starters">
              {race.starters.map((starter) => (
                <li key={starter.name}>
                  <span>{starter.name}</span>
                  {starter.best ? <small>{t.lights.best}</small> : null}
                  <b>{fill(t.lights.average, { time: secs(starter.trainerS) })}</b>
                </li>
              ))}
            </ul>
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
