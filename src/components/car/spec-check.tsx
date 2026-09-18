"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Callout } from "@/components/workspace/callout";
import { Row, Section } from "@/components/workspace/row";
import { Pill } from "@/components/workspace/status";
import { Stat, StatStrip } from "@/components/workspace/stat";
import { describeRule, evaluate, type Measurements } from "@/lib/spec/evaluate";
import { exampleRuleset } from "@/lib/spec/rulesets/example";
import { messages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const t = messages.screens.car.spec;

/** Spec check (SPEC §4.4, §7.3): type a measurement, see pass or fail and the points at stake, live. */
export function SpecCheck({ initial }: { initial: Measurements }) {
  const [values, setValues] = useState<Measurements>(initial);
  const [checklist, setChecklist] = useState<boolean[]>(() => t.items.map(() => false));
  const result = useMemo(() => evaluate(exampleRuleset, values), [values]);
  const numeric = exampleRuleset.rules.filter((rule) => rule.kind === "numeric");
  const booleans = exampleRuleset.rules.filter((rule) => rule.kind === "boolean");
  const byKey = new Map(result.results.map((entry) => [entry.key, entry]));

  return (
    <div className="flex flex-col">
      {exampleRuleset.unverified ? <Callout tone="warn">{t.ruleset}</Callout> : null}
      <StatStrip>
        <Stat label={t.status} value={`${result.passed} / ${result.results.length}`} tone={result.failed === 0 ? "ok" : "default"} />
        <Stat label={t.total} value={result.total > 0 ? `−${result.total}` : "0"} unit={t.points} tone={result.total > 0 ? "danger" : "ok"} />
      </StatStrip>
      <Section label={t.measured}>
        {numeric.map((rule) => {
          const entry = byKey.get(rule.key);
          const value = values[rule.key];
          return (
            <div key={rule.key} className="row-hairline grid grid-cols-[1fr_7rem_auto] items-center gap-3 px-4 py-2 md:grid-cols-[1fr_8rem_10rem_9rem] md:px-6">
              <span className="flex flex-col">
                <label htmlFor={`spec-${rule.key}`} className="text-[13.5px] font-medium">
                  {rule.label}
                </label>
                <span className="text-muted-foreground text-xs md:hidden">{describeRule(rule)}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <input
                  id={`spec-${rule.key}`}
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={typeof value === "number" ? value : ""}
                  onChange={(event) => setValues((current) => ({ ...current, [rule.key]: event.target.value === "" ? undefined : Number(event.target.value) }))}
                  className={cn("num focus-visible:border-brand h-8 w-20 rounded-lg border bg-transparent px-2 text-right text-sm outline-none", entry && !entry.pass && "border-danger/60")}
                />
                <span className="text-muted-foreground text-xs">{rule.unit}</span>
              </span>
              <span className="num text-muted-foreground hidden text-xs md:block">{describeRule(rule)}</span>
              <span className="flex justify-end">
                {entry?.pass ? <Pill tone="ok">{t.pass}</Pill> : <Pill tone="danger">{entry && entry.penalty > 0 ? `${t.fail} · −${entry.penalty} ${t.points}` : t.fail}</Pill>}
              </span>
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
              leading={<Checkbox id={`spec-${rule.key}`} checked={checked} onCheckedChange={(next) => setValues((current) => ({ ...current, [rule.key]: next === true }))} className="size-4 rounded-full" />}
              title={
                <label htmlFor={`spec-${rule.key}`} className="cursor-pointer">
                  {rule.label}
                </label>
              }
              meta={rule.sourceClause}
              trailing={entry?.pass ? <Pill tone="ok">{t.pass}</Pill> : <Pill tone="danger">−{rule.penalty} {t.points}</Pill>}
            />
          );
        })}
      </Section>
      <Section label={t.checklist}>
        {t.items.map((item, index) => (
          <Row
            key={item}
            leading={<Checkbox id={`check-${index}`} checked={checklist[index]} onCheckedChange={(next) => setChecklist((current) => current.map((value, i) => (i === index ? next === true : value)))} className="size-4 rounded-full" />}
            title={
              <label htmlFor={`check-${index}`} className={cn("cursor-pointer", checklist[index] && "text-muted-foreground line-through")}>
                {item}
              </label>
            }
          />
        ))}
      </Section>
      <div className="flex justify-end px-4 py-3 md:px-6">
        <Button size="sm" className="rounded-full">
          {t.save}
        </Button>
      </div>
    </div>
  );
}
