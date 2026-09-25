"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Screen, Section } from "@/components/workspace/row";
import { Meter, Stat, StatStrip } from "@/components/workspace/stat";
import { Pill, Who } from "@/components/workspace/status";
import { fill, messages } from "@/lib/messages";
import { standSummary } from "@/lib/pitch/model";
import { memberById } from "@/lib/season/derive";
import { useSeason } from "@/lib/season/store";
import type { StandItem } from "@/lib/season/types";
import { cn } from "@/lib/utils";

const st = messages.screens.pitch.stand;
const KINDS: StandItem["kind"][] = ["panel", "screen", "model", "interactive", "structure", "other"];
const NEXT: Record<StandItem["status"], StandItem["status"]> = { idea: "designing", designing: "making", making: "ready", ready: "designing" };
const TONES = { idea: "muted", designing: "brand", making: "warn", ready: "ok" } as const;

const money = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(2));

/**
 * The stand, run like a second build: the organiser's frame, what goes on it and who makes each
 * thing, what it costs against its budget line, and the list of everything carried in by hand.
 */
export function StandView() {
  const season = useSeason((state) => state.season);
  const updateStandItem = useSeason((state) => state.updateStandItem);
  const togglePacked = useSeason((state) => state.togglePacked);
  const addPackingTemplate = useSeason((state) => state.addPackingTemplate);
  const setPitch = useSeason((state) => state.setPitch);
  const summary = standSummary(season.standItems, season.budget);
  const packed = season.packing.filter((item) => item.packed).length;
  const name = (id: string | null) => (id ? (memberById(season, id)?.name ?? "") : "");

  return (
    <Screen>
      <StatStrip>
        <Stat label={st.readyLabel} value={`${summary.ready} / ${summary.total}`} tone={summary.total > 0 && summary.ready === summary.total ? "ok" : "default"}>
          <span className="text-muted-foreground text-xs">{fill(st.ready, { ready: summary.ready, total: summary.total })}</span>
        </Stat>
        <Stat label={st.cost} value={money(summary.plannedCost)} tone={summary.budget && summary.plannedCost > summary.budget.planned ? "danger" : "default"}>
          <span className="text-muted-foreground text-xs text-pretty">{summary.budget ? fill(st.budget, { planned: money(summary.plannedCost), budget: money(summary.budget.planned) }) : fill(st.noBudget, { planned: money(summary.plannedCost) })}</span>
        </Stat>
        <Stat label={st.packing} value={`${packed} / ${season.packing.length}`} tone={season.packing.length > 0 && packed === season.packing.length ? "ok" : "default"} />
      </StatStrip>

      <FrameSection />

      <Section label={st.items} count={season.standItems.length} action={<ItemDialog />}>
        <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{st.itemsNote}</p>
        {summary.total > 0 ? <Meter value={summary.ready} max={summary.total} tone={summary.ready === summary.total ? "ok" : "brand"} className="mx-2 mb-1 h-1.5 w-auto" /> : null}
        {season.standItems.length === 0 ? <EmptyRow>{st.none}</EmptyRow> : null}
        {season.standItems.map((item) => (
          <Row
            key={item.id}
            wrap
            title={item.title}
            meta={[st.kinds[item.kind], item.cost > 0 ? money(item.cost) : "", item.notes].filter(Boolean).join(" · ")}
            trailing={
              <>
                {item.ownerId ? <Who name={name(item.ownerId)} className="hidden sm:flex" /> : <Pill tone="warn">{messages.workspace.unassigned}</Pill>}
                <Pill tone={TONES[item.status]}>{st.statuses[item.status]}</Pill>
                <Button size="xs" variant="ghost" className="hidden sm:inline-flex" onClick={() => updateStandItem(item.id, { status: NEXT[item.status] })}>
                  {st.next[item.status]}
                </Button>
                <ItemDialog item={item} />
              </>
            }
          />
        ))}
      </Section>

      <Section
        label={st.packing}
        count={season.packing.length}
        action={
          <span className="flex items-center gap-1">
            {season.packing.length === 0 ? (
              <Button size="xs" variant="ghost" onClick={() => toast.success(fill(st.packingAdded, { count: addPackingTemplate() }))}>
                {st.packingTemplate}
              </Button>
            ) : null}
            <PackingDialog />
          </span>
        }
      >
        <p className="text-muted-foreground px-2 pt-1 pb-1 text-xs text-pretty">{st.packingNote}</p>
        {season.packing.length === 0 ? <EmptyRow>{st.packingNone}</EmptyRow> : <p className="text-muted-foreground px-2 text-xs">{fill(st.packed, { done: packed, total: season.packing.length })}</p>}
        {season.packing.map((item) => (
          <Row
            key={item.id}
            leading={<Checkbox id={`pack-${item.id}`} checked={item.packed} onCheckedChange={() => togglePacked(item.id)} className="size-4 rounded-[3px]" />}
            title={
              <label htmlFor={`pack-${item.id}`} className={cn("cursor-pointer", item.packed && "text-muted-foreground line-through")}>
                {item.label}
              </label>
            }
          />
        ))}
      </Section>

      <Section label={st.before}>
        <Row
          wrap
          leading={<Checkbox id="stand-risk" checked={season.pitch.riskAssessment} onCheckedChange={(next) => setPitch({ riskAssessment: next === true })} className="size-4 rounded-[3px]" />}
          title={
            <label htmlFor="stand-risk" className="cursor-pointer">
              {st.risk}
            </label>
          }
          meta={st.riskNote}
        />
      </Section>
    </Screen>
  );
}

/** The organiser's frame, typed in from the event's rules, which everything on the stand must fit. */
function FrameSection() {
  const frame = useSeason((state) => state.season.pitch.frameMm);
  const setPitch = useSeason((state) => state.setPitch);
  const [draft, setDraft] = useState(() => ({ width: frame.width ? String(frame.width) : "", depth: frame.depth ? String(frame.depth) : "", height: frame.height ? String(frame.height) : "" }));
  const read = (value: string) => {
    const number = Number(value.trim().replace(",", "."));
    return value.trim() && Number.isFinite(number) && number > 0 ? Math.round(number) : null;
  };
  const set = frame.width || frame.depth || frame.height;
  return (
    <Section label={st.frame} action={set ? <span className="num text-muted-foreground text-[0.6875rem]">{fill(st.frameLine, { width: frame.width ?? "–", depth: frame.depth ?? "–", height: frame.height ?? "–" })}</span> : undefined}>
      <form
        className="flex flex-col gap-3 px-2 pt-1 pb-2"
        onSubmit={(event) => {
          event.preventDefault();
          setPitch({ frameMm: { width: read(draft.width), depth: read(draft.depth), height: read(draft.height) } });
          toast.success(st.frameSaved);
        }}
      >
        <p className="text-muted-foreground text-xs text-pretty">{st.frameNote}</p>
        <div className="grid grid-cols-3 gap-2 sm:max-w-md">
          {(["width", "depth", "height"] as const).map((key) => (
            <label key={key} className="flex min-w-0 flex-col gap-1 text-xs">
              <span className="text-muted-foreground">{st[key]}</span>
              <input value={draft[key]} inputMode="numeric" onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))} placeholder={st.frameUnset} className="num border-border/60 focus-visible:border-brand h-8 min-w-0 rounded-md border bg-transparent px-2 text-right text-sm outline-none" />
            </label>
          ))}
        </div>
        <Button type="submit" size="xs" variant="outline" className="self-start">
          {st.setFrame}
        </Button>
      </form>
    </Section>
  );
}

function ItemDialog({ item }: { item?: StandItem }) {
  const season = useSeason((state) => state.season);
  const addStandItem = useSeason((state) => state.addStandItem);
  const updateStandItem = useSeason((state) => state.updateStandItem);
  const removeStandItem = useSeason((state) => state.removeStandItem);
  const d = st.dialog;
  const people = season.members.filter((member) => member.role !== "teacher");
  return (
    <QuickDialog
      trigger={
        item ? (
          <Button size="icon" variant="ghost" className="size-7" aria-label={`${d.editTitle}: ${item.title}`}>
            <Pencil className="size-3.5" />
          </Button>
        ) : (
          <Button size="xs" variant="ghost">
            <Plus />
            {st.add}
          </Button>
        )
      }
      title={item ? d.editTitle : d.title}
      fields={[
        { key: "title", label: d.name, placeholder: d.namePlaceholder, required: true, initial: item?.title },
        { key: "kind", label: d.kind, type: "select", options: KINDS.map((kind) => ({ value: kind, label: st.kinds[kind] })), initial: item?.kind },
        { key: "owner", label: d.owner, type: "select", options: [{ value: "", label: messages.workspace.unassigned }, ...people.map((member) => ({ value: member.id, label: member.name }))], initial: item?.ownerId ?? "" },
        ...(item ? [{ key: "status", label: d.status, type: "select" as const, options: (Object.keys(st.statuses) as StandItem["status"][]).map((status) => ({ value: status, label: st.statuses[status] })), initial: item.status }] : []),
        { key: "cost", label: d.cost, initial: item && item.cost > 0 ? String(item.cost) : "" },
        { key: "notes", label: d.notes, initial: item?.notes },
      ]}
      submit={item ? d.save : d.submit}
      onSubmit={(values) => {
        const raw = values.cost?.trim().replace(",", ".") ?? "";
        const cost = raw ? Number(raw) : 0;
        if (!Number.isFinite(cost) || cost < 0) return d.invalid;
        const input = { title: values.title!.trim(), kind: values.kind as StandItem["kind"], ownerId: values.owner || null, cost, notes: values.notes?.trim() ?? "" };
        if (item) updateStandItem(item.id, { ...input, status: (values.status as StandItem["status"]) ?? item.status });
        else addStandItem({ ...input, status: "idea" });
      }}
      success={(values) => fill(item ? d.saved : d.added, { item: values.title!.trim() })}
      secondary={item ? { label: d.remove, onClick: () => removeStandItem(item.id), success: fill(d.removed, { item: item.title }) } : undefined}
    />
  );
}

function PackingDialog() {
  const addPackingItem = useSeason((state) => state.addPackingItem);
  const d = st.packingDialog;
  return (
    <QuickDialog
      trigger={
        <Button size="xs" variant="ghost">
          <Plus />
          {st.addPacking}
        </Button>
      }
      title={d.title}
      fields={[{ key: "label", label: d.label, required: true }]}
      submit={d.submit}
      onSubmit={(values) => {
        addPackingItem(values.label!.trim());
      }}
      success={(values) => fill(d.added, { label: values.label!.trim() })}
    />
  );
}
