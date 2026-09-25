"use client";

import { useMemo, useState } from "react";
import { Plus, Weight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Engineer } from "@/components/car/engineer";
import { RulesPanel, ruleTerms } from "@/components/car/rules-panel";
import { Callout } from "@/components/workspace/callout";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Screen, Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { ballastFor, latestMeasurements, offNominal } from "@/lib/car/engineering";
import { RACE_CAR } from "@/lib/car/race-dims";
import { fill, messages } from "@/lib/messages";
import { MASS_MARGIN_G } from "@/lib/race/model";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Deliverable, Id, Measurement, RaceCar, Season, Version } from "@/lib/season/types";
import { counts, evaluate, NEAR_MARGIN, rangeText, type Measurements } from "@/lib/spec/evaluate";
import { ruleLabel } from "@/lib/spec/rulesets";
import { teamRuleset } from "@/lib/spec/team";
import type { Evaluation, RuleResult, Ruleset } from "@/lib/spec/types";
import { cn } from "@/lib/utils";
import { carName } from "@/lib/car/names";
import { usePreviewMode } from "@/lib/workspace-navigation";

const t = messages.screens.car.spec;
const me = messages.car.measure;
const d = messages.car.deliverables;
const rl = messages.spec.rules;
const STAGES: Measurement["stage"][] = ["made", "finished", "race"];
const KINDS: Deliverable["kind"][] = ["drawing", "render", "cad", "other"];
const NEXT: Record<Deliverable["status"], Deliverable["status"]> = { todo: "draft", draft: "checked", checked: "final", final: "draft" };

/** The sample car's own drawings, which only the sample's versions are built from. */
const SAMPLE_FIGURES: Measurements = { wheelbase_mm: RACE_CAR.rearAxleX - RACE_CAR.frontAxleX, wheel_mm: RACE_CAR.wheelRadius * 2, wing_mm: RACE_CAR.frontWingSpan };

/** The cars that race and are scrutineered: every car of the version but the one on the stand. */
function raceCarsOf(cars: readonly RaceCar[]): RaceCar[] {
  return cars.filter((car) => car.label.trim().toLowerCase() !== "display");
}

/**
 * What the check starts from for a version, or for one car of it: the version's own mass and box,
 * then whatever the last record for it held (declarations included), then anything measured on the
 * car since. So nothing typed on this sheet has to be typed twice.
 */
function startingValues(season: Season, version: Version, carId: Id | null, sample: boolean): Measurements {
  const out: Measurements = {};
  if (version.massG > 0) out.mass_g = version.massG;
  if (version.bboxMm.length > 0) out.length_mm = version.bboxMm.length;
  if (version.bboxMm.width > 0) out.width_mm = version.bboxMm.width;
  if (version.bboxMm.height > 0) out.height_mm = version.bboxMm.height;
  if (sample) Object.assign(out, SAMPLE_FIGURES);
  const record = season.specRecords.find((entry) => entry.versionId === version.id && (entry.carId ?? null) === carId && entry.rules);
  for (const rule of record?.rules ?? []) if (rule.measured !== null) out[rule.key] = rule.measured;
  if (carId) {
    for (const [key, entry] of latestMeasurements(season.measurements, carId)) if (!record?.at || entry.at > record.at) out[key] = entry.measured;
  }
  return out;
}

function sheetPill(result: RuleResult | undefined, ruleset: Ruleset) {
  if (!result) return null;
  if (result.optional) return <Pill tone={result.measured === true ? "brand" : "muted"}>{result.measured === true ? t.entered : t.optional}</Pill>;
  if (result.unset) return <Pill tone="muted">{t.noLimit}</Pill>;
  if (result.measured === null) {
    const rule = ruleset.rules.find((entry) => entry.key === result.key);
    return <Pill tone="muted">{rule?.kind === "boolean" ? t.notChecked : t.notMeasured}</Pill>;
  }
  if (result.pass) return result.near ? <Pill tone="warn">{t.near}</Pill> : <Pill tone="ok">{t.pass}</Pill>;
  if (result.unpriced) return <Pill tone="danger">{t.failNotKnown}</Pill>;
  return <Pill tone="danger">{result.penalty > 0 ? `${t.fail} · −${result.penalty} ${t.points}` : t.fail}</Pill>;
}

/** Whether anyone has checked this car itself: a record saved for it, or something measured on it. */
function carChecked(season: Season, version: Version, carId: Id): boolean {
  return season.specRecords.some((entry) => entry.versionId === version.id && entry.carId === carId) || season.measurements.some((entry) => entry.carId === carId);
}

/** What a car has lost so far, or that nobody has checked it yet. */
function carState(evaluation: Evaluation | null): string {
  if (!evaluation) return t.carUnchecked;
  return evaluation.total > 0 ? fill(t.carLost, { points: evaluation.total }) : t.carClean;
}

/**
 * Spec check (SPEC §4.4, §7.3), laid out like a scrutineer's sheet: every rule in the team's rule
 * set, measured or declared, for the version's CAD figures or one of its made cars. It recalculates
 * as you type, says which passes sit near a limit, what ballast a light car needs, and what cars A
 * and B would score between them, and saves a record with who checked what, rule by rule.
 */
export function SpecCheck({ version }: { version: Version }) {
  const preview = usePreviewMode();
  const season = useSeason((state) => state.season);
  const saveSpecRecord = useSeason((state) => state.saveSpecRecord);
  const togglePreEvent = useSeason((state) => state.togglePreEvent);
  const ruleset = teamRuleset(season);
  const cars = season.cars.filter((car) => car.versionId === version.id);
  const raceCars = raceCarsOf(cars);
  const [source, setSource] = useState<Id | "">(() => raceCars.find((car) => season.measurements.some((entry) => entry.carId === car.id))?.id ?? "");
  const measured = useMemo(() => (source ? latestMeasurements(season.measurements, source) : new Map<string, Measurement>()), [season.measurements, source]);
  const [values, setValues] = useState<Measurements>(() => startingValues(season, version, source || null, preview));
  const [saved, setSaved] = useState(false);
  const result = useMemo(() => evaluate(ruleset, values), [ruleset, values]);
  const numeric = ruleset.rules.filter((rule) => rule.kind === "numeric");
  const booleans = ruleset.rules.filter((rule) => rule.kind === "boolean");
  const byKey = new Map(result.results.map((entry) => [entry.key, entry]));
  const car = cars.find((entry) => entry.id === source);
  const counted = result.results.filter(counts);
  const near = result.results.filter((entry) => entry.near).length;
  const ballast = ballastFor(ruleset, typeof values.mass_g === "number" ? values.mass_g : null);
  // Both race cars are scrutineered and each infringement comes off once per car: the car on the
  // sheet as typed, the other as last recorded.
  // A car nobody has measured or recorded yet has no score of its own, only the CAD's.
  const perCar = raceCars.map((entry) => ({ car: entry, evaluation: entry.id === source ? result : carChecked(season, version, entry.id) ? evaluate(ruleset, startingValues(season, version, entry.id, preview)) : null }));
  const teamScore = perCar.length > 0 ? Math.max(0, ruleset.startPoints - perCar.reduce((sum, entry) => sum + (entry.evaluation?.total ?? 0), 0)) : result.score;
  const unchecked = counted.filter((entry) => entry.measured === null).length;

  function pickSource(next: Id | "") {
    setSource(next);
    setSaved(false);
    setValues(startingValues(season, version, next || null, preview));
  }

  function change(key: string, value: number | boolean | undefined) {
    setSaved(false);
    setValues((current) => ({ ...current, [key]: value }));
  }

  function save() {
    saveSpecRecord(version.id, {
      passed: result.passed,
      total: counted.length,
      penalty: result.total,
      carId: car?.id ?? null,
      rulesetId: ruleset.id,
      score: result.score,
      rules: result.results.map((entry) => ({ key: entry.key, measured: entry.measured ?? null, pass: entry.pass, penalty: entry.penalty, ...(entry.unset ? { unset: true } : {}), ...(entry.unpriced ? { unpriced: true } : {}), ...(entry.near ? { near: true } : {}) })),
    });
    setSaved(true);
  }

  const what = car ? carName(car.label) : version.name;
  return (
    <Screen>
      <RulesPanel />
      <StatStrip>
        <Stat label={fill(t.forVersion, { version: version.name })} value={`${result.passed} / ${counted.length}`} tone={result.failed === 0 ? "ok" : "default"}>
          {unchecked > 0 ? <span className="text-muted-foreground text-xs">{fill(t.unchecked, { count: unchecked })}</span> : null}
        </Stat>
        <Stat label={perCar.length > 1 ? t.teamScore : t.score} value={String(Math.round(teamScore * 100) / 100)} unit={fill(t.scoreOf, { start: ruleset.startPoints })} tone={teamScore < ruleset.startPoints ? "danger" : "ok"}>
          {perCar.length > 0 ? (
            <span className="text-muted-foreground flex flex-wrap gap-x-2 text-xs">
              {perCar.map((entry) => (
                <span key={entry.car.id}>{fill(t.carLine, { car: carName(entry.car.label), state: carState(entry.evaluation) })}</span>
              ))}
            </span>
          ) : null}
        </Stat>
        {near > 0 ? <Stat label={t.nearCount} value={String(near)} tone="default" /> : null}
      </StatStrip>
      {cars.length > 0 ? (
        <label className="text-muted-foreground flex items-center gap-2 px-1 text-xs">
          {t.source}
          <select value={source} onChange={(event) => pickSource(event.target.value)} className="border-border/60 text-foreground focus-visible:border-brand h-7 rounded-md border bg-transparent px-1.5 text-xs outline-none">
            <option value="">{t.cad}</option>
            {cars.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {fill(t.car, { car: carName(entry.label) })}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {ballast ? (
        <Callout tone={ballast.shortG > 0 ? "danger" : "warn"} icon={<Weight className="size-4" />}>
          <span className="flex flex-col gap-0.5 text-pretty">
            <span>{fill(ballast.shortG > 0 ? t.ballast.short : t.ballast.margin, { what, short: ballast.shortG.toFixed(1), min: numeric.find((rule) => rule.key === "mass_g" && rule.kind === "numeric")?.min ?? "", add: ballast.addG.toFixed(1), to: ballast.toG.toFixed(1), margin: MASS_MARGIN_G.toFixed(1) })}</span>
            {ballast.shortG > 0 ? (
              <span className="text-muted-foreground text-xs">
                {ballast.priced && ballast.scrutineerG !== null
                  ? fill(t.ballast.arriving, { points: ballast.penalty, grams: ballast.scrutineerG.toFixed(1) })
                  : ballast.priced
                    ? fill(t.ballast.arrivingPoints, { points: ballast.penalty })
                    : ballast.scrutineerG !== null
                      ? fill(t.ballast.arrivingGrams, { grams: ballast.scrutineerG.toFixed(1) })
                      : t.ballast.arrivingUnknown}
              </span>
            ) : null}
          </span>
        </Callout>
      ) : null}
      <Engineer ruleset={ruleset} values={values} evaluation={result} versionName={version.name} />
      <Section label={t.measured} count={numeric.length}>
        {near > 0 ? <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{fill(t.nearNote, { mm: NEAR_MARGIN.mm, g: NEAR_MARGIN.g })}</p> : null}
        {numeric.map((rule) => {
          const entry = byKey.get(rule.key);
          const value = values[rule.key];
          const taken = measured.get(rule.key);
          const help = rl[rule.key as keyof typeof rl]?.help;
          return (
            <div key={rule.key} className="row-item hover:bg-accent/40 grid grid-cols-[1fr_7rem_auto] items-center gap-3 px-3 py-2 md:grid-cols-[1fr_8rem_12rem_9.5rem]">
              <span className="flex min-w-0 flex-col">
                <label htmlFor={`spec-${rule.key}`} className="row-title" title={help || undefined}>
                  {rule.label}
                </label>
                <span className="text-muted-foreground truncate text-xs">{car ? (taken ? fill(me.fromCar, { car: carName(car.label) }) : t.fromCad) : messages.spec.categories[rule.category]}</span>
                {/* On a phone the limit sits under the name; the points and clause wait for the wider sheet. */}
                <span className="num text-muted-foreground text-xs md:hidden">{rangeText(rule) || t.noLimit}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <input
                  id={`spec-${rule.key}`}
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={typeof value === "number" ? value : ""}
                  onChange={(event) => change(rule.key, event.target.value === "" ? undefined : Number(event.target.value))}
                  className={cn("num focus-visible:border-brand border-border/60 h-8 w-20 rounded-lg border bg-transparent px-2 text-right text-sm outline-none", entry && !entry.pass && entry.measured !== null && !entry.unset && "border-danger/60", entry?.near && "border-warn/70")}
                />
                <span className="text-muted-foreground text-xs">{rule.unit}</span>
              </span>
              <span className="num text-muted-foreground hidden text-xs text-pretty md:block">{ruleTerms(rule)}</span>
              <span className="flex justify-end">{sheetPill(entry, ruleset)}</span>
            </div>
          );
        })}
      </Section>
      <Section label={t.booleans} count={booleans.length}>
        {booleans.map((rule) => {
          const entry = byKey.get(rule.key);
          const value = values[rule.key];
          const help = rl[rule.key as keyof typeof rl]?.help;
          return (
            <Row
              key={rule.key}
              wrap
              title={<span title={help || undefined}>{rule.label}</span>}
              meta={[messages.spec.categories[rule.category], ruleTerms(rule)].filter(Boolean).join(" · ")}
              trailing={
                <>
                  <span className="hidden sm:flex">{sheetPill(entry, ruleset)}</span>
                  <span role="group" aria-label={rule.label} className="border-border/60 flex overflow-hidden rounded-md border">
                    {([true, false] as const).map((option) => (
                      <button
                        key={String(option)}
                        type="button"
                        aria-pressed={value === option}
                        onClick={() => change(rule.key, value === option ? undefined : option)}
                        className={cn("h-7 px-2.5 text-xs outline-none focus-visible:underline", value === option ? (option ? "bg-ok-dim text-ok font-medium" : "bg-danger-dim text-danger font-medium") : "text-muted-foreground hover:bg-accent/60")}
                      >
                        {option ? t.yes : t.no}
                      </button>
                    ))}
                  </span>
                </>
              }
            />
          );
        })}
      </Section>
      <div className="flex items-center justify-end gap-3 px-1">
        {saved ? <span className="text-ok text-xs">{car ? fill(t.savedCar, { car: carName(car.label), version: version.name }) : fill(t.saved, { version: version.name })}</span> : null}
        <Button size="sm" onClick={save}>
          {t.save}
        </Button>
      </div>
      <MeasurementsSection version={version} ruleset={ruleset} />
      <Section label={t.checklist}>
        {t.items.map((item) => {
          const ticked = season.preEvent.includes(item.key);
          const kind = item.key === "drawings" ? "drawing" : item.key === "renders" ? "render" : null;
          const papers = kind ? season.deliverables.filter((entry) => entry.kind === kind) : [];
          return (
            <Row
              key={item.key}
              leading={<Checkbox id={`check-${item.key}`} checked={ticked} onCheckedChange={() => togglePreEvent(item.key)} className="size-4 rounded-[3px]" />}
              title={
                <label htmlFor={`check-${item.key}`} className={cn("cursor-pointer", ticked && "text-muted-foreground line-through")}>
                  {item.title}
                </label>
              }
              meta={papers.length > 0 ? fill(t.fromDeliverables, { final: papers.filter((entry) => entry.status === "final").length, total: papers.length }) : undefined}
            />
          );
        })}
      </Section>
      <DeliverablesSection version={version} />
    </Screen>
  );
}

/** The newest of each measurement on the cars built from this version, against CAD. */
function MeasurementsSection({ version, ruleset }: { version: Version; ruleset: Ruleset }) {
  const season = useSeason((state) => state.season);
  const addMeasurement = useSeason((state) => state.addMeasurement);
  const cars = season.cars.filter((car) => car.versionId === version.id);
  const rows = cars.flatMap((car) => [...latestMeasurements(season.measurements, car.id).values()].map((entry) => ({ car, entry })));
  const pickable = cars.length > 0 ? cars : season.cars;
  // What the rules measure, so a made car's figure lands on the sheet under the rule it answers.
  const measurable = ruleset.rules.filter((rule) => rule.kind === "numeric");
  return (
    <Section
      label={me.title}
      count={rows.length}
      action={
        pickable.length > 0 ? (
          <QuickDialog
            trigger={
              <Button size="xs" variant="ghost">
                <Plus />
                {me.log}
              </Button>
            }
            title={me.dialog.title}
            description={me.dialog.description}
            fields={[
              { key: "car", label: me.dialog.car, type: "select", options: pickable.map((car) => ({ value: car.id, label: carName(car.label) })) },
              { key: "what", label: me.dialog.what, type: "select", options: [...measurable.map((rule) => ({ value: rule.key, label: rule.label })), { value: "other", label: me.keys.other }] },
              { key: "label", label: me.dialog.label },
              { key: "nominal", label: me.dialog.nominal, type: "number" },
              { key: "measured", label: me.dialog.measured, type: "number", required: true },
              { key: "stage", label: me.dialog.stage, type: "select", options: STAGES.map((stage) => ({ value: stage, label: me.stages[stage] })) },
            ]}
            submit={me.dialog.submit}
            onSubmit={(values) => {
              const value = Number(values.measured?.replace(",", "."));
              if (!Number.isFinite(value) || value <= 0) return me.dialog.invalid;
              const key = values.what ?? "other";
              const rule = measurable.find((entry) => entry.key === key);
              const nominal = values.nominal?.trim() ? Number(values.nominal.replace(",", ".")) : null;
              const label = rule ? rule.label : values.label?.trim() || me.keys.other;
              addMeasurement({
                key: rule ? rule.key : `other:${label.toLowerCase()}`,
                label,
                nominal: nominal !== null && Number.isFinite(nominal) ? nominal : null,
                measured: value,
                unit: rule?.unit ?? "mm",
                carId: values.car || null,
                partId: null,
                stage: values.stage as Measurement["stage"],
              });
            }}
            success={(values) => fill(me.dialog.saved, { label: values.what === "other" || !values.what ? values.label?.trim() || me.keys.other : ruleLabel(values.what) })}
          />
        ) : undefined
      }
    >
      <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{me.note}</p>
      {cars.length === 0 ? <EmptyRow>{messages.car.cars.none}</EmptyRow> : null}
      {cars
        .filter((car) => !rows.some((row) => row.car.id === car.id))
        .map((car) => (
          <EmptyRow key={car.id}>{fill(me.none, { car: carName(car.label) })}</EmptyRow>
        ))}
      {rows.length > 0 ? (
        <div className="text-muted-foreground hidden grid-cols-[minmax(0,1fr)_5rem_5.5rem_5rem_7rem] gap-3 px-3 py-1.5 md:grid">
          <span className="col-head">{me.columns.what}</span>
          <span className="col-head text-right">{me.columns.cad}</span>
          <span className="col-head text-right">{me.columns.measured}</span>
          <span className="col-head text-right">{me.columns.off}</span>
          <span className="col-head text-right">{me.columns.stage}</span>
        </div>
      ) : null}
      {rows.map(({ car, entry }) => {
        const off = offNominal(entry);
        return (
          <div key={entry.id} className="row-item grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-3 py-2 md:grid-cols-[minmax(0,1fr)_5rem_5.5rem_5rem_7rem]">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="num text-brand-foreground text-xs">{car.label}</span>
              <span className="row-title truncate">{entry.label}</span>
            </span>
            <span className="num text-muted-foreground hidden text-right text-xs md:block">{entry.nominal !== null ? `${entry.nominal} ${entry.unit}` : "–"}</span>
            <span className="num text-right text-[0.8125rem] font-semibold">
              {entry.measured} {entry.unit}
            </span>
            <span className={cn("num text-right text-xs", off !== null && Math.abs(off) >= 0.5 ? "text-warn" : "text-muted-foreground")}>{off === null ? "–" : `${off > 0 ? "+" : off < 0 ? "−" : ""}${Math.abs(off).toFixed(2)}`}</span>
            <span className="text-muted-foreground hidden text-right text-xs md:block">{me.stages[entry.stage]}</span>
          </div>
        );
      })}
    </Section>
  );
}

/**
 * The drawings, renders and files the judges receive, each with an owner and a checker who is
 * someone else. Moving one on is a single press; checking your own work is refused.
 */
function DeliverablesSection({ version }: { version: Version }) {
  const season = useSeason((state) => state.season);
  const addDeliverable = useSeason((state) => state.addDeliverable);
  const setDeliverable = useSeason((state) => state.setDeliverable);
  const people = season.members.filter((member) => member.role !== "teacher");
  const name = (id: Id | null) => (id ? (memberById(season, id)?.name ?? "?") : "");

  function advance(item: Deliverable) {
    const status = NEXT[item.status];
    if (status === "checked" && item.ownerId === season.me) return void toast.error(d.sameChecker);
    setDeliverable(item.id, { status, checkedById: status === "checked" ? season.me : status === "final" ? item.checkedById : null });
  }

  return (
    <Section
      label={d.title}
      count={season.deliverables.length}
      action={
        <QuickDialog
          trigger={
            <Button size="xs" variant="ghost">
              <Plus />
              {d.add}
            </Button>
          }
          title={d.dialog.title}
          description={d.dialog.description}
          fields={[
            { key: "title", label: d.dialog.name, placeholder: d.dialog.namePlaceholder, required: true },
            { key: "kind", label: d.dialog.kind, type: "select", options: KINDS.map((kind) => ({ value: kind, label: d.kinds[kind] })) },
            { key: "version", label: d.dialog.version, type: "select", options: season.versions.map((entry) => ({ value: entry.id, label: `${entry.id} · ${entry.name}` })), initial: version.id },
            { key: "owner", label: d.dialog.owner, type: "select", options: [{ value: "", label: messages.build.nobody }, ...people.map((member) => ({ value: member.id, label: member.name }))] },
          ]}
          submit={d.dialog.submit}
          onSubmit={(values) => {
            addDeliverable({ title: values.title!.trim(), kind: values.kind as Deliverable["kind"], versionId: values.version || null, ownerId: values.owner || null });
          }}
          success={(values) => fill(d.dialog.saved, { title: values.title!.trim() })}
        />
      }
    >
      <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{d.note}</p>
      {season.deliverables.length === 0 ? <EmptyRow>{d.none}</EmptyRow> : null}
      {season.deliverables.map((item) => (
        <Row
          key={item.id}
          title={item.title}
          meta={[d.kinds[item.kind], item.versionId, item.checkedById ? fill(d.checkedBy, { name: name(item.checkedById) }) : ""].filter(Boolean).join(" · ")}
          trailing={
            <>
              {item.ownerId ? <Who name={name(item.ownerId)} className="hidden sm:flex" /> : null}
              <Pill tone={item.status === "final" ? "ok" : item.status === "checked" ? "brand" : "muted"}>{d.statuses[item.status]}</Pill>
              <Button size="xs" variant="ghost" onClick={() => advance(item)}>
                {d.next[item.status]}
              </Button>
            </>
          }
        />
      ))}
    </Section>
  );
}
