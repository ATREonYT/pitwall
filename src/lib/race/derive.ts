import { measuredFriction, minMassG } from "@/lib/car/engineering";
import { teamRuleset } from "@/lib/spec/team";
import { calibrate, levers, median, simulate, spread, TYPICAL_FRICTION, type Calibration, type Lever } from "@/lib/race/model";
import { compareRuns, type RunComparison } from "@/lib/race/noise";
import type { Id, Season, TrackRun, Version } from "@/lib/season/types";
import { isObserver } from "@/lib/season/roles";

/** Trainer goes needed before a starter's average means much. */
export const STARTS_NEEDED = 5;
/** More jump starts than this in the last goes and a starter is not the safe choice. */
const JUMPS_ALLOWED = 1;
/** How many recent goes a starter is judged on. */
const RECENT = 10;
/** Runs further apart than this, standard deviation in seconds, point at the car rather than the cartridge. */
export const LOOSE_SPREAD_S = 0.008;

export interface VersionRuns {
  version: Version;
  runs: TrackRun[];
  bestS: number;
  medianS: number;
  /** The average run, which the check for a real change compares; NaN with no runs. */
  meanS: number;
  spreadS: number;
}

export interface Starter {
  memberId: Id;
  name: string;
  /** Trainer goes that counted, and the jump starts among the recent ones. */
  goes: number;
  jumps: number;
  /** Average of the recent clean goes on the trainer, in seconds; NaN with none. */
  trainerS: number;
  /** Average reaction the timing gate recorded for them, in seconds; NaN with none. */
  gateS: number;
  /** Enough goes and few enough jump starts to trust on race day. */
  ready: boolean;
}

export interface RaceSummary {
  /** The version on the car now: the newest one. */
  current: VersionRuns | null;
  versions: VersionRuns[];
  targetS: number;
  /** The current version's best, less the target: the time still to find. Negative is already under. */
  gapS: number;
  calibration: Calibration;
  /** The model's time for the current version, next to its median run. */
  modelS: number;
  levers: Lever[];
  /** The class minimum from the team's rules; null until the rules give one. */
  minMassG: number | null;
  starters: Starter[];
  /** The most reliable quick starter, and the race-day reaction they would save over the one starting now. */
  bestStarter: Starter | null;
  currentStarter: Starter | null;
  startSavingS: number;
  /** The current version's runs wander more than a cartridge explains. */
  loose: boolean;
  /** Rolling friction from the current version's roll-downs, when it has any; the model assumes a typical value without. */
  friction: { value: number; count: number } | null;
  /** The current version against the last one that ran before it: a real change, or the cartridges. */
  change: { older: VersionRuns; comparison: RunComparison } | null;
}


const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : Number.NaN);

/** A recorded best time, or nothing: a version that has never run has no best, not the last one's. */
const recorded = (version: Version) => (Number.isFinite(version.bestS) && version.bestS > 0 ? [version.bestS] : []);

/** Every version with its runs, newest version first; a version with no runs keeps its recorded best, if it has one. */
export function versionRuns(season: Season): VersionRuns[] {
  return season.versions.map((version) => {
    const runs = season.trackRuns.filter((run) => run.versionId === version.id);
    const times = runs.map((run) => run.timeS);
    const best = [...times, ...recorded(version)];
    return {
      version,
      runs,
      bestS: best.length ? Math.min(...best) : Number.NaN,
      medianS: times.length ? median(times) : (recorded(version)[0] ?? Number.NaN),
      meanS: mean(times),
      spreadS: spread(times),
    };
  });
}

/**
 * Each version that ran against the last one that ran before it, newest first: whether the gap in
 * their averages is the car or the cartridges.
 */
export function changes(versions: readonly VersionRuns[]): Map<Id, { older: VersionRuns; comparison: RunComparison }> {
  const out = new Map<Id, { older: VersionRuns; comparison: RunComparison }>();
  const ran = versions.filter((entry) => entry.runs.length > 0);
  ran.forEach((entry, index) => {
    const older = ran[index + 1];
    if (older) out.set(entry.version.id, { older, comparison: compareRuns(entry.runs.map((run) => run.timeS), older.runs.map((run) => run.timeS)) });
  });
  return out;
}

/** Each member's starts: the trainer's recent clean goes, jump starts, and what the gate saw. */
export function starters(season: Season): Starter[] {
  return season.members
    .filter((member) => !isObserver(member.role))
    .map((member) => {
      const recent = season.starts.filter((start) => start.memberId === member.id).slice(0, RECENT);
      const clean = recent.filter((start) => start.ms !== null).map((start) => (start.ms as number) / 1000);
      const gate = season.trackRuns.filter((run) => run.starterId === member.id && run.reactionS !== null).map((run) => run.reactionS as number);
      const jumps = recent.length - clean.length;
      return { memberId: member.id, name: member.name, goes: clean.length, jumps, trainerS: mean(clean), gateS: mean(gate), ready: clean.length >= STARTS_NEEDED && jumps <= JUMPS_ALLOWED };
    })
    .sort((a, b) => (Number.isNaN(a.trainerS) ? 1 : Number.isNaN(b.trainerS) ? -1 : a.trainerS - b.trainerS));
}

/**
 * Where the team stands against its target and where the next hundredth is: the model fitted to
 * every version's middle run, the current car's levers ranked, and whether a different starter
 * would take time off every race.
 */
export function raceSummary(season: Season): RaceSummary {
  const versions = versionRuns(season);
  // The car on the track: the newest version that has actually run. A version still in CAD has no
  // time of its own yet, and borrowing the last one's would hide what it does to the car.
  const current = versions.find((entry) => Number.isFinite(entry.bestS)) ?? versions[0] ?? null;
  const friction = current ? measuredFriction(season.frictionTests ?? [], current.version.id) : null;
  const calibration = calibrate(
    versions.filter((entry) => Number.isFinite(entry.medianS)).map((entry) => ({ massG: entry.version.massG, dragN: entry.version.dragN, timeS: entry.medianS })),
    friction?.value ?? TYPICAL_FRICTION,
  );
  const minimum = minMassG(teamRuleset(season));
  const car = current ? { massG: current.version.massG, dragN: current.version.dragN } : null;
  const people = starters(season);
  const latest = season.trackRuns.find((run) => run.starterId !== null);
  const currentStarter = people.find((entry) => entry.memberId === latest?.starterId) ?? null;
  const bestStarter = people.find((entry) => entry.ready) ?? null;
  const reference = (entry: Starter | null) => (entry ? (Number.isNaN(entry.gateS) ? entry.trainerS : entry.gateS) : Number.NaN);
  const saving = reference(currentStarter) - reference(bestStarter);
  return {
    current,
    versions,
    targetS: season.race.targetS,
    gapS: current ? current.bestS - season.race.targetS : Number.NaN,
    calibration,
    modelS: car ? simulate(car, calibration).timeS : Number.NaN,
    levers: car ? levers(car, calibration, minimum) : [],
    minMassG: minimum,
    starters: people,
    bestStarter,
    currentStarter,
    startSavingS: bestStarter && currentStarter && bestStarter.memberId !== currentStarter.memberId && Number.isFinite(saving) && saving > 0 ? saving : 0,
    loose: current ? current.spreadS > LOOSE_SPREAD_S : false,
    friction,
    change: current ? (changes(versions).get(current.version.id) ?? null) : null,
  };
}
