import { fill, messages } from "@/lib/messages";
import { secs } from "@/lib/race/format";
import type { RaceSample } from "@/lib/race/sample";

const t = messages.site.product.worth;
const levers = messages.screens.race.levers;

/** What the sample car's changes are worth, said in words for a screen reader. */
export function leversLabel(race: RaceSample): string {
  const items = race.levers.map((lever) => `${levers[lever.key].title} ${fill(t.saving, { time: secs(lever.savingS) })}`).join(", ");
  return fill(t.label, { version: race.version, items });
}

/**
 * The sample car's time still to find and what each change would take off it, measured against
 * that gap, biggest first. Every figure is the workspace's own, worked out on the server from the
 * sample team's runs.
 */
export function Levers({ race }: { race: RaceSample }) {
  const largest = Math.max(0, ...race.levers.map((lever) => lever.savingS));
  const scale = race.gapS > 0 ? Math.max(race.gapS, largest) : largest || 1;
  return (
    <>
      <div className="race-head">
        <span>{fill(t.head, { version: race.version, best: secs(race.bestS), target: secs(race.targetS) })}</span>
        {race.gapS > 0 ? <b>{fill(t.toFind, { gap: secs(race.gapS) })}</b> : null}
      </div>
      <ol className="race-levers">
        {race.levers.map((lever) => (
          <li key={lever.key} style={{ "--share": lever.savingS / scale } as React.CSSProperties}>
            <span>{levers[lever.key].title}</span>
            <i className={race.gapS > 0 ? undefined : "is-bare"} />
            <b>{fill(t.saving, { time: secs(lever.savingS) })}</b>
          </li>
        ))}
      </ol>
    </>
  );
}
