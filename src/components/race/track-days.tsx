"use client";

import { useMemo, useState } from "react";
import { FileUp, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { useNow } from "@/components/build/use-now";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QuickDialog } from "@/components/workspace/quick-dialog";
import { EmptyRow, Row, Section } from "@/components/workspace/row";
import { When } from "@/components/workspace/when";
import { fill, messages } from "@/lib/messages";
import { parseRunsCsv } from "@/lib/race/import";
import { CARTRIDGE_RANGE, parseSeconds, RACE_TIME_RANGE, REACTION_RANGE, secs, within } from "@/lib/race/format";
import { useSeason } from "@/lib/season/store";
import type { Season, TrackDay, TrackRun } from "@/lib/season/types";
import { daysAgoOf } from "@/lib/season/when";
import { carName } from "@/lib/car/names";

const t = messages.screens.race;
const selectClass = "border-border/60 bg-panel focus-visible:border-brand h-9 rounded-lg border px-2.5 text-sm outline-none";

/** The track day started today, when there is one: runs logged now go against it. */
export function useTodaysTrackDay(): TrackDay | undefined {
  const days = useSeason((state) => state.season.trackDays);
  const now = useNow();
  return now === null ? undefined : days.find((day) => daysAgoOf(day.at, now) === 0);
}

/** The version the team is running now: the newest with a time, or the newest of all. */
export function runningVersion(season: Season): string {
  return season.trackRuns[0]?.versionId ?? season.versions.find((version) => version.bestS > 0)?.id ?? season.versions[0]?.id ?? "";
}

/** Each day at the track with its conditions and what it produced, so a slow day reads as a cold one. */
export function TrackDaysSection() {
  const season = useSeason((state) => state.season);
  const addTrackDay = useSeason((state) => state.addTrackDay);
  const d = t.days;
  const last = season.trackDays[0];
  return (
    <Section
      label={d.title}
      count={season.trackDays.length}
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
            { key: "venue", label: d.dialog.venue, placeholder: d.dialog.venuePlaceholder, initial: last?.venue ?? "", required: true },
            { key: "temp", label: d.dialog.temp, type: "number" },
            { key: "cartridges", label: d.dialog.cartridges, initial: last?.cartridges ?? "" },
            { key: "note", label: d.dialog.note },
          ]}
          submit={d.dialog.submit}
          onSubmit={(values) => {
            const temp = values.temp?.trim() ? Number(values.temp.replace(",", ".")) : null;
            addTrackDay({ venue: values.venue!.trim(), tempC: temp !== null && Number.isFinite(temp) && temp > -30 && temp < 60 ? temp : null, cartridges: values.cartridges?.trim() ?? "", note: values.note?.trim() ?? "" });
          }}
          success={d.dialog.saved}
        />
      }
    >
      {season.trackDays.length === 0 ? <EmptyRow>{d.none}</EmptyRow> : null}
      {season.trackDays.slice(0, 6).map((day) => {
        const runs = season.trackRuns.filter((run) => run.sessionId === day.id);
        const best = runs.length > 0 ? Math.min(...runs.map((run) => run.timeS)) : null;
        const conditions = [day.tempC !== null ? fill(d.temp, { temp: day.tempC }) : "", day.cartridges ? fill(d.cartridgesLabel, { batch: day.cartridges }) : "", day.note].filter(Boolean).join(" · ");
        return (
          <Row
            key={day.id}
            title={day.venue}
            meta={
              <>
                <When at={day.at} />
                {conditions ? ` · ${conditions}` : ""}
              </>
            }
            trailing={<span className="num text-muted-foreground text-xs">{best === null ? d.noRuns : fill(d.summary, { runs: runs.length, best: secs(best) })}</span>}
          />
        );
      })}
    </Section>
  );
}

/**
 * Runs from the timing gear's file, or a column pasted from a spreadsheet: read as you paste, with
 * how many lines had no race time in them, then filed on one version, car and track day in one go.
 */
export function ImportRuns() {
  const season = useSeason((state) => state.season);
  const importRuns = useSeason((state) => state.importRuns);
  const today = useTodaysTrackDay();
  const i = t.import;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [version, setVersion] = useState(() => runningVersion(season));
  const [day, setDay] = useState<string | null>(null);
  const [car, setCar] = useState("");
  const [error, setError] = useState<string | null>(null);
  const parsed = useMemo(() => parseRunsCsv(text), [text]);
  const dayValue = day ?? today?.id ?? "";

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (parsed.runs.length === 0) return setError(i.invalid);
    const count = importRuns(parsed.runs.map((run) => ({ versionId: version, timeS: run.timeS, reactionS: run.reactionS, note: run.note, lane: run.lane, sessionId: dayValue || null, carId: car || null, ...(run.cartridgeG !== undefined ? { cartridgeG: run.cartridgeG } : {}) })));
    toast.success(fill(i.saved, { count }));
    setText("");
    setError(null);
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <DialogTrigger asChild>
        <Button size="xs" variant="ghost">
          <FileUp />
          {i.button}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{i.title}</DialogTitle>
            <DialogDescription>{i.description}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs">
              <span className="col-head">{i.paste}</span>
              <textarea
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setError(null);
                }}
                rows={6}
                spellCheck={false}
                placeholder={"time,reaction,lane\n1.203,0.171,1"}
                className="num border-border/60 focus-visible:border-brand placeholder:text-muted-foreground/80 min-h-32 rounded-lg border bg-transparent px-2.5 py-2 text-sm outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="col-head">{i.file}</span>
              <input
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/plain"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (file) setText(await file.text());
                }}
                className="text-muted-foreground file:border-border/60 file:text-foreground text-xs file:mr-3 file:h-8 file:rounded-md file:border file:bg-transparent file:px-2.5 file:text-xs"
              />
            </label>
            {text.trim() ? <p className="text-muted-foreground text-xs">{fill(i.preview, { count: parsed.runs.length, skipped: parsed.skipped })}</p> : null}
            <label className="flex flex-col gap-1 text-xs">
              <span className="col-head">{i.version}</span>
              <select value={version} onChange={(event) => setVersion(event.target.value)} className={selectClass}>
                {season.versions.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.id} · {entry.name}
                  </option>
                ))}
              </select>
            </label>
            {season.trackDays.length > 0 ? (
              <label className="flex flex-col gap-1 text-xs">
                <span className="col-head">{i.day}</span>
                <select value={dayValue} onChange={(event) => setDay(event.target.value)} className={selectClass}>
                  <option value="">{i.none}</option>
                  {season.trackDays.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.venue} · {new Date(entry.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {season.cars.length > 0 ? (
              <label className="flex flex-col gap-1 text-xs">
                <span className="col-head">{i.car}</span>
                <select value={car} onChange={(event) => setCar(event.target.value)} className={selectClass}>
                  <option value="">{i.none}</option>
                  {season.cars.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {carName(entry.label)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
          {error ? (
            <p role="alert" className="text-danger text-xs">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              {i.cancel}
            </Button>
            <Button type="submit" size="sm" disabled={parsed.runs.length === 0}>
              {i.submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Corrects one run, or deletes it; best times follow either way. */
export function EditRun({ run }: { run: TrackRun }) {
  const season = useSeason((state) => state.season);
  const editRun = useSeason((state) => state.editRun);
  const deleteRun = useSeason((state) => state.deleteRun);
  const l = t.log;
  return (
    <QuickDialog
      trigger={
        <button type="button" className="text-muted-foreground hover:text-foreground hover:bg-accent rounded-md p-1" aria-label={fill(t.runs.editRun, { time: secs(run.timeS) })}>
          <Pencil className="size-3.5" />
        </button>
      }
      title={t.editRun.title}
      description={t.editRun.description}
      fields={[
        { key: "version", label: l.version, type: "select", options: season.versions.map((version) => ({ value: version.id, label: `${version.id} · ${version.name}` })), initial: run.versionId },
        { key: "time", label: l.time, initial: String(run.timeS), required: true },
        { key: "reaction", label: l.reaction, initial: run.reactionS === null ? "" : String(run.reactionS) },
        { key: "lane", label: l.lane, initial: run.lane ?? "" },
        ...(season.cars.length > 0 ? [{ key: "car", label: l.car, type: "select" as const, options: [{ value: "", label: l.none }, ...season.cars.map((car) => ({ value: car.id, label: carName(car.label) }))], initial: run.carId ?? "" }] : []),
        ...(season.trackDays.length > 0 ? [{ key: "day", label: l.day, type: "select" as const, options: [{ value: "", label: l.none }, ...season.trackDays.map((day) => ({ value: day.id, label: `${day.venue} · ${new Date(day.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` }))], initial: run.sessionId ?? "" }] : []),
        { key: "cartridge", label: l.cartridge, placeholder: l.cartridgePlaceholder, initial: typeof run.cartridgeG === "number" ? String(run.cartridgeG) : "" },
        { key: "note", label: l.note, initial: run.note },
      ]}
      submit={messages.workspace.save}
      onSubmit={(values) => {
        const time = parseSeconds(values.time ?? "");
        if (!within(time, RACE_TIME_RANGE)) return l.badTime;
        const reaction = parseSeconds(values.reaction ?? "");
        if (reaction !== null && !within(reaction, REACTION_RANGE)) return l.badReaction;
        const cartridge = values.cartridge?.trim() ? Number(values.cartridge.trim().replace(",", ".")) : null;
        if (cartridge !== null && !within(cartridge, CARTRIDGE_RANGE)) return l.badCartridge;
        editRun(run.id, { versionId: values.version!, timeS: time, reactionS: reaction, lane: values.lane?.trim() ?? "", note: values.note?.trim() ?? "", cartridgeG: cartridge, ...(values.car !== undefined ? { carId: values.car || null } : {}), ...(values.day !== undefined ? { sessionId: values.day || null } : {}) });
      }}
      success={t.editRun.saved}
      secondary={{ label: t.editRun.delete, onClick: () => deleteRun(run.id), success: t.editRun.deleted }}
    />
  );
}
