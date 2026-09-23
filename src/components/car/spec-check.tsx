"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Engineer } from "@/components/car/engineer";
import { Callout } from "@/components/workspace/callout";
import { Row, Screen, Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { RACE_CAR } from "@/lib/car/race-dims";
import { fill, messages } from "@/lib/messages";
import { useSeason } from "@/lib/season/store";
import type { Version } from "@/lib/season/types";
import { describeRule, evaluate, type Measurements } from "@/lib/spec/evaluate";
import { exampleRuleset } from "@/lib/spec/rulesets/example";
import { cn } from "@/lib/utils";

const t = messages.screens.car.spec;

/** Spec check (SPEC §4.4, §7.3): starts from the version's own numbers, recalculates as you type, saves a dated record. */
export function SpecCheck({ version }: { version: Version }) {
  const saveSpecRecord = useSeason((state) => state.saveSpecRecord);
  const [values, setValues] = useState<Measurements>({ mass_g: version.massG, width_mm: version.bboxMm.width, height_mm: version.bboxMm.height, wheelbase_mm: RACE_CAR.rearAxleX - RACE_CAR.frontAxleX, wheel_mm: RACE_CAR.wheelRadius * 2, wing_mm: RACE_CAR.frontWingSpan, virtual_cargo: true, halo_unmodified: true, logo_decal: true, team_number: false });
  const [checklist, setChecklist] = useState<boolean[]>(() => t.items.map(() => false));
  const [saved, setSaved] = useState(false);
  const result = useMemo(() => evaluate(exampleRuleset, values), [values]);
  const numeric = exampleRuleset.rules.filter((rule) => rule.kind === "numeric");
  const booleans = exampleRuleset.rules.filter((rule) => rule.kind === "boolean");
  const byKey = new Map(result.results.map((entry) => [entry.key, entry]));

  return (
    <Screen>
      {exampleRuleset.unverified ? <Callout tone="warn">{t.ruleset}</Callout> : null}
      <StatStrip>
        <Stat label={fill(t.forVersion, { version: version.name })} value={`${result.passed} / ${result.results.length}`} tone={result.failed === 0 ? "ok" : "default"} />
        <Stat label={t.total} value={result.total > 0 ? `−${result.total}` : "0"} unit={t.points} tone={result.total > 0 ? "danger" : "ok"} />
      </StatStrip>
      <Engineer ruleset={exampleRuleset} values={values} evaluation={result} versionName={version.name} />
      <Section label={t.measured}>
        {numeric.map((rule) => {
          const entry = byKey.get(rule.key);
          const value = values[rule.key];
          return (
            <div key={rule.key} className="row-item hover:bg-accent/40 grid grid-cols-[1fr_7rem_auto] items-center gap-3 px-3 py-2 md:grid-cols-[1fr_8rem_10rem_9rem]">
              <span className="flex flex-col">
                <label htmlFor={`spec-${rule.key}`} className="row-title">{rule.label}</label>
                <span className="num text-muted-foreground text-xs md:hidden">{describeRule(rule)}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <input id={`spec-${rule.key}`} type="number" step="0.1" inputMode="decimal" value={typeof value === "number" ? value : ""} onChange={(event) => { setSaved(false); setValues((current) => ({ ...current, [rule.key]: event.target.value === "" ? undefined : Number(event.target.value) })); }} className={cn("num focus-visible:border-brand h-8 w-20 border-border/60 rounded-lg border bg-transparent px-2 text-right text-sm outline-none", entry && !entry.pass && "border-danger/60")} />
                <span className="text-muted-foreground text-xs">{rule.unit}</span>
              </span>
              <span className="num text-muted-foreground hidden text-xs md:block">{describeRule(rule)} · {rule.sourceClause}</span>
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
            <Row key={rule.key} leading={<Checkbox id={`spec-${rule.key}`} checked={checked} onCheckedChange={(next) => { setSaved(false); setValues((current) => ({ ...current, [rule.key]: next === true })); }} className="size-4 rounded-[3px]" />} title={<label htmlFor={`spec-${rule.key}`} className="cursor-pointer">{rule.label}</label>} meta={rule.sourceClause} trailing={entry?.pass ? <Pill tone="ok">{t.pass}</Pill> : <Pill tone="danger">−{rule.penalty} {t.points}</Pill>} />
          );
        })}
      </Section>
      <Section label={t.checklist}>
        {t.items.map((item, index) => (
          <Row key={item} leading={<Checkbox id={`check-${index}`} checked={checklist[index]} onCheckedChange={(next) => setChecklist((current) => current.map((value, i) => (i === index ? next === true : value)))} className="size-4 rounded-[3px]" />} title={<label htmlFor={`check-${index}`} className={cn("cursor-pointer", checklist[index] && "text-muted-foreground line-through")}>{item}</label>} />
        ))}
      </Section>
      <div className="flex items-center justify-end gap-3 px-1">
        {saved ? <span className="text-ok text-xs">{fill(t.saved, { version: version.name })}</span> : null}
        <Button size="sm" onClick={() => { saveSpecRecord(version.id, { passed: result.passed, total: result.results.length, penalty: result.total }); setSaved(true); }}>
          {t.save}
        </Button>
      </div>
    </Screen>
  );
}
