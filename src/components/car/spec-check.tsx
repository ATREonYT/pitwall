"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Engineer } from "@/components/car/engineer";
import { Callout } from "@/components/workspace/callout";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Screen, Section } from "@/components/workspace/row";
import { Pill, Who } from "@/components/workspace/status";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { latestMeasurements, offNominal } from "@/lib/car/engineering";
import { RACE_CAR } from "@/lib/car/race-dims";
import { fill, messages } from "@/lib/messages";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { Deliverable, Id, Measurement, Version } from "@/lib/season/types";
import { describeRule, evaluate, type Measurements } from "@/lib/spec/evaluate";
import { exampleRuleset } from "@/lib/spec/rulesets/example";
import { cn } from "@/lib/utils";
import { carName } from "@/lib/car/names";

const t = messages.screens.car.spec;
const me = messages.car.measure;
const d = messages.car.deliverables;
const KEYS = Object.keys(me.keys) as (keyof typeof me.keys)[];
const STAGES: Measurement["stage"][] = ["made", "finished", "race"];
const KINDS: Deliverable["kind"][] = ["drawing", "render", "cad", "other"];
const NEXT: Record<Deliverable["status"], Deliverable["status"]> = { todo: "draft", draft: "checked", checked: "final", final: "draft" };

/** What CAD says the version measures: its own mass and box, and the drawing's axles, wheels and wing. */
function cadFigures(version: Version): Measurements {
  return { mass_g: version.massG, width_mm: version.bboxMm.width, height_mm: version.bboxMm.height, wheelbase_mm: RACE_CAR.rearAxleX - RACE_CAR.frontAxleX, wheel_mm: RACE_CAR.wheelRadius * 2, wing_mm: RACE_CAR.frontWingSpan, virtual_cargo: true, halo_unmodified: true, logo_decal: true, team_number: false };
}

/** The CAD figures with whatever the car measured laid over them. */
function withMeasured(cad: Measurements, measured: Map<string, Measurement>): Measurements {
  const out = { ...cad };
  for (const [key, entry] of measured) if (key in out) out[key] = entry.measured;
  return out;
}

/**
 * Spec check (SPEC §4.4, §7.3): the version's CAD figures, or a made car as the team measured it,
 * against the rules. It recalculates as you type and saves a record with who checked what, rule by
 * rule, so a failed practice scrutineering says what to fix. The pre-event list and the drawings
 * and renders the judges receive sit with it, kept with the team rather than in the page.
 */
export function SpecCheck({ version }: { version: Version }) {
  const season = useSeason((state) => state.season);
  const saveSpecRecord = useSeason((state) => state.saveSpecRecord);
  const togglePreEvent = useSeason((state) => state.togglePreEvent);
  const cars = season.cars.filter((car) => car.versionId === version.id);
  const [source, setSource] = useState<Id | "">(() => cars.find((car) => season.measurements.some((entry) => entry.carId === car.id))?.id ?? "");
  const measured = useMemo(() => (source ? latestMeasurements(season.measurements, source) : new Map<string, Measurement>()), [season.measurements, source]);
  const [values, setValues] = useState<Measurements>(() => withMeasured(cadFigures(version), source ? latestMeasurements(season.measurements, source) : new Map()));
  const [saved, setSaved] = useState(false);
  const result = useMemo(() => evaluate(exampleRuleset, values), [values]);
  const numeric = exampleRuleset.rules.filter((rule) => rule.kind === "numeric");
  const booleans = exampleRuleset.rules.filter((rule) => rule.kind === "boolean");
  const byKey = new Map(result.results.map((entry) => [entry.key, entry]));
  const car = cars.find((entry) => entry.id === source);

  function pickSource(next: Id | "") {
    setSource(next);
    setSaved(false);
    setValues(withMeasured(cadFigures(version), next ? latestMeasurements(season.measurements, next) : new Map()));
  }

  function save() {
    saveSpecRecord(version.id, {
      passed: result.passed,
      total: result.results.length,
      penalty: result.total,
      carId: car?.id ?? null,
      rules: result.results.map((entry) => ({ key: entry.key, measured: entry.measured ?? null, pass: entry.pass, penalty: entry.penalty })),
    });
    setSaved(true);
  }

  return (
    <Screen>
      {exampleRuleset.unverified ? <Callout tone="warn">{t.ruleset}</Callout> : null}
      <StatStrip>
        <Stat label={fill(t.forVersion, { version: version.name })} value={`${result.passed} / ${result.results.length}`} tone={result.failed === 0 ? "ok" : "default"} />
        <Stat label={t.total} value={result.total > 0 ? `−${result.total}` : "0"} unit={t.points} tone={result.total > 0 ? "danger" : "ok"} />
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
      <Engineer ruleset={exampleRuleset} values={values} evaluation={result} versionName={version.name} />
      <Section label={t.measured}>
        {numeric.map((rule) => {
          const entry = byKey.get(rule.key);
          const value = values[rule.key];
          const taken = measured.get(rule.key);
          return (
            <div key={rule.key} className="row-item hover:bg-accent/40 grid grid-cols-[1fr_7rem_auto] items-center gap-3 px-3 py-2 md:grid-cols-[1fr_8rem_10rem_9rem]">
              <span className="flex min-w-0 flex-col">
                <label htmlFor={`spec-${rule.key}`} className="row-title">
                  {rule.label}
                </label>
                <span className="text-muted-foreground truncate text-xs">
                  {car ? (taken ? fill(me.fromCar, { car: carName(car.label) }) : t.fromCad) : null}
                  <span className="num md:hidden">
                    {car ? " · " : ""}
                    {describeRule(rule)}
                  </span>
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <input
                  id={`spec-${rule.key}`}
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={typeof value === "number" ? value : ""}
                  onChange={(event) => {
                    setSaved(false);
                    setValues((current) => ({ ...current, [rule.key]: event.target.value === "" ? undefined : Number(event.target.value) }));
                  }}
                  className={cn("num focus-visible:border-brand border-border/60 h-8 w-20 rounded-lg border bg-transparent px-2 text-right text-sm outline-none", entry && !entry.pass && "border-danger/60")}
                />
                <span className="text-muted-foreground text-xs">{rule.unit}</span>
              </span>
              <span className="num text-muted-foreground hidden text-xs md:block">
                {describeRule(rule)} · {rule.sourceClause}
              </span>
              <span className="flex justify-end">{entry?.pass ? <Pill tone="ok">{t.pass}</Pill> : <Pill tone="danger">{entry && entry.penalty > 0 ? `${t.fail} · −${entry.penalty} ${t.points}` : t.fail}</Pill>}</span>
            </div>
          );
        })}
      </Section>
      <Section label={t.booleans}>
        {booleans.map((rule) => {
          const entry = byKey.get(rule.key);
          const checked = values[rule.key] === true;
          return (
            <Row
              key={rule.key}
              leading={
                <Checkbox
                  id={`spec-${rule.key}`}
                  checked={checked}
                  onCheckedChange={(next) => {
                    setSaved(false);
                    setValues((current) => ({ ...current, [rule.key]: next === true }));
                  }}
                  className="size-4 rounded-[3px]"
                />
              }
              title={
                <label htmlFor={`spec-${rule.key}`} className="cursor-pointer">
                  {rule.label}
                </label>
              }
              meta={rule.sourceClause}
              trailing={
                entry?.pass ? (
                  <Pill tone="ok">{t.pass}</Pill>
                ) : (
                  <Pill tone="danger">
                    −{rule.penalty} {t.points}
                  </Pill>
                )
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
      <MeasurementsSection version={version} />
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
function MeasurementsSection({ version }: { version: Version }) {
  const season = useSeason((state) => state.season);
  const addMeasurement = useSeason((state) => state.addMeasurement);
  const cars = season.cars.filter((car) => car.versionId === version.id);
  const rows = cars.flatMap((car) => [...latestMeasurements(season.measurements, car.id).values()].map((entry) => ({ car, entry })));
  const pickable = cars.length > 0 ? cars : season.cars;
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
              { key: "what", label: me.dialog.what, type: "select", options: KEYS.map((key) => ({ value: key, label: me.keys[key] })) },
              { key: "label", label: me.dialog.label },
              { key: "nominal", label: me.dialog.nominal, type: "number" },
              { key: "measured", label: me.dialog.measured, type: "number", required: true },
              { key: "stage", label: me.dialog.stage, type: "select", options: STAGES.map((stage) => ({ value: stage, label: me.stages[stage] })) },
            ]}
            submit={me.dialog.submit}
            onSubmit={(values) => {
              const value = Number(values.measured?.replace(",", "."));
              if (!Number.isFinite(value) || value <= 0) return me.dialog.invalid;
              const key = values.what as keyof typeof me.keys;
              const nominal = values.nominal?.trim() ? Number(values.nominal.replace(",", ".")) : null;
              const label = key === "other" ? values.label?.trim() || me.keys.other : me.keys[key];
              addMeasurement({
                key: key === "other" ? `other:${label.toLowerCase()}` : key,
                label,
                nominal: nominal !== null && Number.isFinite(nominal) ? nominal : null,
                measured: value,
                unit: key === "mass_g" ? "g" : "mm",
                carId: values.car || null,
                partId: null,
                stage: values.stage as Measurement["stage"],
              });
            }}
            success={(values) => fill(me.dialog.saved, { label: values.what === "other" ? values.label?.trim() || me.keys.other : me.keys[values.what as keyof typeof me.keys] })}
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
