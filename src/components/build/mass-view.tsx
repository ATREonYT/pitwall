"use client";

import { Plus, Scale } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { massBudget, minMassG } from "@/lib/car/engineering";
import { teamRuleset } from "@/lib/spec/team";
import { fill, messages } from "@/lib/messages";
import { MASS_MARGIN_G } from "@/lib/race/model";
import { useSeason } from "@/lib/season/store";
import type { BuildPart, RaceCar } from "@/lib/season/types";
import { useUi } from "@/lib/season/ui-store";
import { cn } from "@/lib/utils";
import { carName } from "@/lib/car/names";

const m = messages.car.mass;
const c = messages.car.cars;
const b = messages.build;
const STATUSES: RaceCar["status"][] = ["building", "ready", "raced", "retired"];

/** Weighs a part on the team's scales: the mass to a hundredth of a gram, kept with every weighing before it. */
export function WeighButton({ part, variant = "ghost" }: { part: BuildPart; variant?: "ghost" | "outline" }) {
  const weighPart = useSeason((state) => state.weighPart);
  return (
    <QuickDialog
      trigger={
        <Button size="xs" variant={variant}>
          <Scale />
          {m.weigh}
        </Button>
      }
      title={fill(m.weighDialog.title, { part: part.name })}
      description={m.weighDialog.description}
      fields={[{ key: "grams", label: m.weighDialog.grams, type: "number", initial: part.massG !== null ? String(part.massG) : "", required: true }]}
      submit={m.weighDialog.submit}
      onSubmit={(values) => {
        const grams = Number(values.grams?.replace(",", ".").replace(/\s*g$/i, ""));
        if (!Number.isFinite(grams) || grams <= 0 || grams > 500) return m.weighDialog.invalid;
        weighPart(part.id, Math.round(grams * 100) / 100);
      }}
      success={(values) => fill(m.weighDialog.saved, { part: part.name, grams: Number(values.grams?.replace(",", ".")).toFixed(2) })}
    />
  );
}

/** The newest weighing of a part, in words, or that nobody has weighed it. */
export function weighingText(part: BuildPart): string {
  const latest = part.weighings?.[0];
  if (latest) return fill(m.history, { grams: latest.grams.toFixed(2), stage: b.stages[latest.stage].name });
  return part.massG !== null ? fill(m.entered, { grams: part.massG.toFixed(2) }) : m.notWeighed;
}

/**
 * The car's mass as it comes together, part by part. Until every part is weighed the total is a
 * floor and says so; once the last one is on the scales, the headroom over the minimum (with a
 * margin kept for scales that disagree) is what there is to lose, or the ballast to add.
 */
export function MassSection() {
  const season = useSeason((state) => state.season);
  const open = useUi((state) => state.open);
  const parts = season.build.parts;
  const min = minMassG(teamRuleset(season));
  const budget = useMemo(() => massBudget(parts, min ?? 0), [parts, min]);
  const target = season.race.massG;
  const sorted = [...parts].sort((x, y) => (y.massG ?? -1) - (x.massG ?? -1));
  const headline = budget.complete ? fill(m.complete, { grams: budget.weighedG.toFixed(2) }) : fill(m.partial, { grams: budget.weighedG.toFixed(2), count: budget.missing.length });
  const verdict = min === null
    ? m.noMinimum
    : !budget.complete
    ? m.partialNote
    : budget.headroomG >= 0
      ? fill(m.headroom, { grams: budget.headroomG.toFixed(1), limit: min, margin: MASS_MARGIN_G })
      : fill(m.under, { grams: Math.abs(budget.headroomG).toFixed(1), limit: min, margin: MASS_MARGIN_G });
  const offTarget = target && budget.complete ? budget.weighedG - target : null;

  return (
    <Section label={m.title} count={parts.length} action={target ? <span className="text-muted-foreground text-xs">{fill(messages.car.targets.massLine, { value: target })}</span> : undefined}>
      <div className="flex flex-col gap-1 px-2 pt-1 pb-2">
        <p className="text-sm font-medium">{headline}</p>
        <p className={cn("text-xs text-pretty", min !== null && budget.complete && budget.headroomG < 0 ? "text-danger" : "text-muted-foreground")}>{verdict}</p>
        {offTarget !== null ? <p className="text-muted-foreground text-xs">{Math.abs(offTarget) < 0.05 ? fill(m.onTarget, { target: target! }) : fill(offTarget > 0 ? m.overTarget : m.underTarget, { grams: Math.abs(offTarget).toFixed(1), target: target! })}</p> : null}
      </div>
      {sorted.map((part) => (
        <Row
          key={part.id}
          title={
            <button type="button" onClick={() => open({ kind: "part", id: part.id })} className="hover:text-muted-foreground max-w-full truncate text-left underline-offset-4 outline-none hover:underline focus-visible:underline">
              {part.name}
            </button>
          }
          meta={weighingText(part)}
          trailing={
            <>
              <span className={cn("num text-[0.8125rem]", part.massG === null ? "text-muted-foreground" : "font-semibold")}>{part.massG === null ? "–" : `${part.massG.toFixed(2)} g`}</span>
              <WeighButton part={part} />
            </>
          }
        />
      ))}
    </Section>
  );
}

/** The physical cars: which version each was built from and where it is, from the bench to the track. */
export function CarsSection() {
  const season = useSeason((state) => state.season);
  const addCar = useSeason((state) => state.addCar);
  const updateCar = useSeason((state) => state.updateCar);
  const versionName = (id: string) => season.versions.find((version) => version.id === id)?.name ?? id;
  return (
    <Section
      label={c.title}
      count={season.cars.length}
      action={
        <QuickDialog
          trigger={
            <Button size="xs" variant="ghost">
              <Plus />
              {c.add}
            </Button>
          }
          title={c.dialog.title}
          description={c.dialog.description}
          fields={[
            { key: "label", label: c.dialog.label, placeholder: c.dialog.labelPlaceholder, required: true },
            { key: "version", label: c.dialog.version, type: "select", options: season.versions.map((version) => ({ value: version.id, label: `${version.id} · ${version.name}` })), initial: season.build.versionId },
            { key: "note", label: c.dialog.note },
          ]}
          submit={c.dialog.submit}
          onSubmit={(values) => {
            const label = values.label!.trim().slice(0, 20);
            if (season.cars.some((car) => car.label.toLowerCase() === label.toLowerCase())) return fill(c.dialog.taken, { label });
            addCar({ label, versionId: values.version!, status: "building", note: values.note?.trim() ?? "" });
          }}
          success={(values) => fill(c.dialog.saved, { car: carName(values.label!.trim()) })}
        />
      }
    >
      <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{c.note}</p>
      {season.cars.length === 0 ? <EmptyRow>{c.none}</EmptyRow> : null}
      {season.cars.map((car) => (
        <Row
          key={car.id}
          title={carName(car.label)}
          meta={[fill(c.builtFrom, { version: versionName(car.versionId) }), car.note].filter(Boolean).join(" · ")}
          trailing={
            <select
              value={car.status}
              onChange={(event) => updateCar(car.id, { status: event.target.value as RaceCar["status"] })}
              aria-label={fill(c.statusOf, { car: carName(car.label) })}
              className="border-border/60 text-foreground focus-visible:border-brand h-7 rounded-md border bg-transparent px-1.5 text-xs outline-none"
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {c.statuses[status]}
                </option>
              ))}
            </select>
          }
        />
      ))}
    </Section>
  );
}
