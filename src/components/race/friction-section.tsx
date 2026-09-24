"use client";

import { Plus, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/workspace/callout";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { Who } from "@/components/workspace/status";
import { draggingWheels, frictionFromRolldown } from "@/lib/car/engineering";
import { fill, messages } from "@/lib/messages";
import type { RaceSummary } from "@/lib/race/derive";
import { TYPICAL_FRICTION } from "@/lib/race/model";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { FrictionTest } from "@/lib/season/types";

const f = messages.car.friction;
const KINDS: FrictionTest["kind"][] = ["rolldown", "spin"];

/**
 * How freely the car rolls: the one number the race model otherwise has to assume. Roll-downs on
 * the running version replace the typical figure; spin tests find the wheel that drags.
 */
export function FrictionSection({ summary }: { summary: RaceSummary }) {
  const season = useSeason((state) => state.season);
  const logFrictionTest = useSeason((state) => state.logFrictionTest);
  const version = summary.current?.version;
  const wheels = draggingWheels(season.frictionTests, version?.id ?? null);
  const recent = season.frictionTests.slice(0, 5);
  const isSpin = (values: Record<string, string>) => values.kind === "spin";
  return (
    <Section
      label={f.title}
      count={season.frictionTests.length || undefined}
      action={
        <QuickDialog
          trigger={
            <Button size="xs" variant="ghost">
              <Plus />
              {f.log}
            </Button>
          }
          title={f.dialog.title}
          description={f.dialog.description}
          fields={[
            { key: "kind", label: f.dialog.kind, type: "select", options: KINDS.map((kind) => ({ value: kind, label: f.kinds[kind] })) },
            { key: "version", label: f.dialog.version, type: "select", options: season.versions.map((entry) => ({ value: entry.id, label: `${entry.id} · ${entry.name}` })), initial: version?.id },
            { key: "height", label: f.dialog.height, type: "number", when: (values) => !isSpin(values) },
            { key: "distance", label: f.dialog.distance, type: "number", when: (values) => !isSpin(values) },
            { key: "wheel", label: f.dialog.wheel, placeholder: f.dialog.wheelPlaceholder, when: isSpin },
            { key: "seconds", label: f.dialog.seconds, type: "number", when: isSpin },
            { key: "note", label: f.dialog.note },
          ]}
          submit={f.dialog.submit}
          onSubmit={(values) => {
            const read = (text: string | undefined) => (text?.trim() ? Number(text.replace(",", ".")) : null);
            if (isSpin(values)) {
              const seconds = read(values.seconds);
              if (!values.wheel?.trim() || seconds === null || !Number.isFinite(seconds) || seconds <= 0 || seconds > 600) return f.dialog.invalidSpin;
              logFrictionTest({ kind: "spin", versionId: values.version || null, heightMm: null, distanceMm: null, wheel: values.wheel.trim(), seconds, note: values.note?.trim() ?? "" });
              return;
            }
            const heightMm = read(values.height);
            const distanceMm = read(values.distance);
            if (heightMm === null || distanceMm === null || frictionFromRolldown({ heightMm, distanceMm }) === null) return f.dialog.invalidRolldown;
            logFrictionTest({ kind: "rolldown", versionId: values.version || null, heightMm, distanceMm, wheel: "", seconds: null, note: values.note?.trim() ?? "" });
          }}
          success={f.dialog.saved}
        />
      }
    >
      <div className="flex flex-col gap-2 px-2 py-2">
        <p className="text-sm text-pretty">{summary.friction ? fill(f.measured, { value: summary.friction.value.toFixed(3), count: summary.friction.count }) : fill(f.assumed, { version: version?.name ?? "", value: TYPICAL_FRICTION.toFixed(3) })}</p>
        <p className="text-muted-foreground text-xs text-pretty">{f.note}</p>
      </div>
      {wheels.map((wheel) => (
        <Callout key={wheel.wheel} tone="warn" icon={<TriangleAlert className="text-warn size-4" />}>
          {fill(f.dragging, { wheel: wheel.wheel.toLowerCase(), seconds: wheel.seconds.toFixed(1), best: wheel.best.toFixed(1) })}
        </Callout>
      ))}
      {recent.length === 0 ? <EmptyRow>{f.none}</EmptyRow> : null}
      {recent.map((test) => {
        const value = frictionFromRolldown(test);
        return (
          <Row
            key={test.id}
            title={test.kind === "rolldown" ? fill(f.rolldownTitle, { value: value === null ? "–" : value.toFixed(3) }) : fill(f.spinTitle, { wheel: test.wheel })}
            meta={test.kind === "rolldown" ? fill(f.rolldownMeta, { version: test.versionId ?? "–", height: test.heightMm ?? "–", distance: test.distanceMm ?? "–" }) : fill(f.spinMeta, { version: test.versionId ?? "–", seconds: test.seconds?.toFixed(1) ?? "–" })}
            trailing={<Who name={memberById(season, test.byId)?.name ?? "?"} />}
          />
        );
      })}
    </Section>
  );
}
