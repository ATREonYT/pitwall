"use client";

import { Box, Camera, ChevronDown, Eye, EyeOff, FlipHorizontal2, Focus, Layers, Loader2, RotateCw, Sparkles, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "@/lib/workspace-navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/workspace/status";
import { CarScene, inspectModel, type DecalSpec, type Layer, type LoadedPart, type ModelFormat, type SceneMode, type Sidecars, type SponsorSpot, type ViewPreset } from "@/components/car/viewer/scene";
import { fill, messages } from "@/lib/messages";
import { describePart, GROUP_ORDER, type PartGroup } from "@/lib/car/parts";
import { PART_STATES, useModels, type Credit, type PartState, type PartStatus } from "@/lib/car/models";
import { Who } from "@/components/workspace/status";
import { useDeleteKey } from "@/lib/use-delete-key";
import { formatBytes, formatCount, formatMm, toMm, UNITS, type Unit } from "@/lib/car/units";
import { useSeason } from "@/lib/season/store";
import type { Version } from "@/lib/season/types";
import { Drawing } from "@/components/car/drawing";
import { cn } from "@/lib/utils";

const t = messages.screens.car.viewer;
const MAX_BYTES = 60_000_000;
const FORMATS: Record<string, ModelFormat> = { glb: "glb", gltf: "gltf", obj: "obj", stl: "stl" };
/** Which file in a dropped set is the model, when more than one could be. */
const ORDER: Record<string, number> = { glb: 0, gltf: 1, obj: 2, stl: 3 };
/** The categorical four, spelled out: a canvas texture cannot resolve a CSS variable. */
const SPONSOR_COLOURS = ["#5B8DEF", "#D65C9B", "#1F9AB8", "#8E7CF3"];
/** The panels a sponsor actually goes on, in the order somebody would reach for them. */
const SPOTS: SponsorSpot[] = ["nose", "sidepodLeft", "sidepodRight", "engineCover", "rearWing", "frontWing"];

/**
 * The car in three dimensions: drop in what came out of CAD, spin it, click a part to find out
 * what it is for, see what moved since the last version, and try a sponsor on the bodywork. It is
 * the one screen that works when the car itself is at school and you are not.
 */
export function CarViewer({ version, previous }: { version: Version; previous?: Version }) {
  const season = useSeason((state) => state.season);
  const hydrate = useModels((state) => state.hydrate);
  const ready = useModels((state) => state.ready);
  const models = useModels((state) => state.models);
  const notes = useModels((state) => state.notes);
  const decalsByVersion = useModels((state) => state.decals);
  const renders = useModels((state) => state.renders);
  const units = useModels((state) => state.units);
  const setModel = useModels((state) => state.setModel);
  const clearModel = useModels((state) => state.clearModel);
  const setLoaded = useModels((state) => state.setLoaded);
  const setUnit = useModels((state) => state.setUnit);
  const setNote = useModels((state) => state.setNote);
  const setRender = useModels((state) => state.setRender);
  const setDecals = useModels((state) => state.setDecals);
  const statuses = useModels((state) => state.status);
  const setPartStatus = useModels((state) => state.setPartStatus);
  const showShowcase = useModels((state) => state.showShowcase);
  const modelFor = useModels((state) => state.modelFor);

  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<CarScene | null>(null);
  const [parts, setParts] = useState<LoadedPart[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  // "Compare" on the Car header lands here with ?mode=changes; anything else starts solid.
  const params = useSearchParams();
  const [mode, setMode] = useState<SceneMode>(() => {
    const wanted = params.get("mode");
    return wanted && (["solid", "changes", "explode", "sponsors", "wireframe"] as const).some((entry) => entry === wanted) ? (wanted as SceneMode) : "solid";
  });
  // Outside first: the car as a car, before anybody is shown what is under the skin.
  const [layer, setLayer] = useState<Layer>("outside");
  const [explode, setExplode] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [sponsorId, setSponsorId] = useState<string | null>(null);
  const [decalId, setDecalId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    try {
      const probe = document.createElement("canvas");
      setWebgl(Boolean(probe.getContext("webgl2") || probe.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const record = ready ? (models[version.id] ?? modelFor(version.id)) : null;
  const decals = useMemo(() => decalsByVersion[version.id] ?? [], [decalsByVersion, version.id]);
  const unit = units[version.id] ?? record?.unit ?? "mm";
  const previousParts = useMemo(() => (previous ? (models[previous.id]?.parts ?? []) : []), [models, previous]);
  const previousNodes = useMemo(() => new Set(previousParts.map((part) => part.node)), [previousParts]);

  // A part is new when the previous version had no node by that name, and reshaped when it had one
  // of a noticeably different size. Without a previous model loaded we say so rather than guess.
  const changed = useMemo(() => {
    if (previousParts.length === 0) return { added: [] as string[], changed: [] as string[], removed: [] as string[], by: {} as Record<string, number> };
    const byNode = new Map(previousParts.map((part) => [part.node, part]));
    const added: string[] = [];
    const reshaped: string[] = [];
    const by: Record<string, number> = {};
    for (const part of parts) {
      const before = byNode.get(part.node);
      if (!before) {
        added.push(part.node);
        continue;
      }
      // The axis that moved most, kept signed, so the panel can say which way it went.
      let biggest = 0;
      for (const [index, value] of part.size.entries()) {
        const was = Math.max(before.size[index]!, 1e-6);
        const delta = (value - before.size[index]!) / was;
        if (Math.abs(delta) > Math.abs(biggest)) biggest = delta;
      }
      if (Math.abs(biggest) > 0.02) {
        reshaped.push(part.node);
        by[part.node] = biggest;
      }
    }
    const here = new Set(parts.map((part) => part.node));
    const removed = previousParts.filter((part) => !here.has(part.node)).map((part) => part.node);
    return { added, changed: reshaped, removed, by };
  }, [parts, previousParts]);

  // ---------------------------------------------------------------- scene

  useEffect(() => {
    if (!host.current || !record || !webgl) return;
    let live = true;
    const instance = new CarScene(host.current);
    scene.current = instance;
    instance.onPick = (node) => live && setSelected(node);
    instance.onPickDecal = (id) => live && setDecalId(id);
    instance.onPlace = (point, normal) => {
      if (!live) return;
      placeRef.current?.(point, normal);
    };

    setStatus("loading");
    setError(null);
    instance
      .load(record.url, record.format, record.sidecars)
      .then((result) => {
        if (!live) return;
        setParts(result.parts);
        setLoaded(version.id, result);
        setStatus("ready");
      })
      .catch(() => {
        if (!live) return;
        setStatus("failed");
        // A glTF wants its .bin and an OBJ its .mtl. Handed only the one file, the loader fails on
        // the companion it cannot fetch, so say that rather than leaving them to guess.
        const alone = (record.sidecars?.size ?? 0) === 0;
        const companion = record.format === "gltf" || record.format === "obj";
        setError(alone && companion ? fill(t.failedCompanion, { ext: `.${record.format}` }) : t.failedHint);
      });

    return () => {
      live = false;
      scene.current = null;
      instance.dispose();
    };
    // The scene is rebuilt only when the file behind it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record?.url, record?.format, version.id, webgl]);

  useEffect(() => {
    if (!ready || !previous) return;
    const already = useModels.getState().models[previous.id];
    if (already && already.parts.length > 0) return;
    const record_ = useModels.getState().modelFor(previous.id);
    if (!record_) return;
    let live = true;
    inspectModel(record_.url, record_.format)
      .then((result) => {
        if (!live) return;
        useModels.getState().setModel({ ...record_, ...result });
        useModels.getState().setLoaded(previous.id, result);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [ready, previous]);

  const sponsorRef = useRef<string | null>(null);
  useEffect(() => {
    sponsorRef.current = sponsorId;
  }, [sponsorId]);

  // Building a decal is the same job whether it came from a click on the bodywork or from a named
  // panel, so it lives in one place and both routes go through it.
  const place = useCallback(
    (point: [number, number, number], normal: [number, number, number], where?: string) => {
      const sponsor = season.sponsors.find((entry) => entry.id === sponsorRef.current);
      if (!sponsor) return;
      const index = season.sponsors.indexOf(sponsor);
      const next: DecalSpec = {
        id: `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        label: sponsor.name,
        colour: SPONSOR_COLOURS[index % SPONSOR_COLOURS.length]!,
        point,
        normal,
        width: 0.34,
        rotation: 0,
        where,
      };
      setDecals(version.id, [...(useModels.getState().decals[version.id] ?? []), next]);
      setDecalId(next.id);
    },
    [season.sponsors, setDecals, version.id],
  );
  const placeRef = useRef(place);
  useEffect(() => {
    placeRef.current = place;
  }, [place]);

  const placeOn = useCallback(
    (spot: SponsorSpot) => {
      const found = scene.current?.placeAt(spot);
      if (!found) return toast.warning(t.sponsors.spotMissed);
      place(found.point, found.normal, t.sponsors.spots[spot]);
    },
    [place],
  );

  /** The other side of the car, which is where the matching sponsor almost always goes. */
  const mirror = useCallback(
    (decal: DecalSpec) => {
      const flipped: DecalSpec = {
        ...decal,
        id: `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        point: [decal.point[0], decal.point[1], -decal.point[2]],
        normal: [decal.normal[0], decal.normal[1], -decal.normal[2]],
        rotation: -decal.rotation,
        where: decal.where ? fill(t.sponsors.mirrorOf, { where: decal.where }) : undefined,
      };
      setDecals(version.id, [...decals, flipped]);
      setDecalId(flipped.id);
      toast.success(t.sponsors.mirrored);
    },
    [decals, setDecals, version.id],
  );

  const removeDecal = useCallback(
    (decal: DecalSpec) => {
      const before = useModels.getState().decals[version.id] ?? [];
      setDecals(version.id, before.filter((entry) => entry.id !== decal.id));
      setDecalId(null);
      toast(fill(t.deleted, { what: decal.label }), {
        action: { label: t.undo, onClick: () => setDecals(version.id, before) },
      });
    },
    [setDecals, version.id],
  );

  const selectedDecal = decals.find((entry) => entry.id === decalId) ?? null;
  useDeleteKey(mode === "sponsors" && selectedDecal !== null, () => {
    if (selectedDecal) removeDecal(selectedDecal);
  });

  const saveImage = useCallback(() => {
    const data = scene.current?.snapshot();
    if (!data) return;
    const link = document.createElement("a");
    link.href = data;
    link.download = `${version.name.replace(/\s+/g, "-").toLowerCase()}.png`;
    link.click();
    toast.success(t.savedImage);
  }, [version.name]);

  useEffect(() => scene.current?.setMode(mode), [mode]);
  useEffect(() => scene.current?.setLayer(layer), [layer]);
  useEffect(() => scene.current?.setInternal(parts.filter((part) => describePart(part.node).internal).map((part) => part.node)), [parts]);
  useEffect(() => scene.current?.setSelectedDecal(decalId), [decalId, decals]);
  useEffect(() => scene.current?.select(selected), [selected]);
  useEffect(() => scene.current?.setHidden(hidden), [hidden]);
  useEffect(() => scene.current?.setSpin(spinning), [spinning]);
  useEffect(() => scene.current?.setExplode(mode === "explode" ? explode : 0), [explode, mode]);
  useEffect(() => scene.current?.setChanged([...changed.added, ...changed.changed]), [changed]);
  useEffect(() => {
    if (status === "ready") scene.current?.setDecals(decals);
  }, [decals, status]);
  useEffect(() => {
    setNoteDraft(selected ? (notes[`${version.id}:${selected}`] ?? "") : "");
  }, [selected, notes, version.id]);

  // ---------------------------------------------------------------- files

  const accept = useCallback(
    (incoming: File[]) => {
      setError(null);
      const files = incoming.filter(Boolean);
      if (files.length === 0) return;

      // A picture of a finished render is a first-class thing to push, and arrives on its own.
      const picture = files.find((file) => file.type.startsWith("image/"));
      if (picture && files.length === 1) {
        if (picture.size > 4_000_000) return setError(fill(t.tooBig, { size: formatBytes(picture.size) }));
        const reader = new FileReader();
        reader.onload = () => setRender(version.id, String(reader.result));
        reader.readAsDataURL(picture);
        return;
      }

      const extOf = (file: File) => file.name.split(".").pop()?.toLowerCase() ?? "";
      // glb and gltf first, then obj, then stl: the rest of the set is support for whichever wins.
      const main = [...files].sort((a, b) => (ORDER[extOf(a)] ?? 9) - (ORDER[extOf(b)] ?? 9))[0]!;
      const format = FORMATS[extOf(main)];
      if (!format) return setError(fill(t.unsupported, { ext: `.${extOf(main)}` }));
      const total = files.reduce((sum, file) => sum + file.size, 0);
      if (total > MAX_BYTES) return setError(fill(t.tooBig, { size: formatBytes(total) }));

      const sidecars: Sidecars = new Map();
      for (const file of files) {
        if (file === main) continue;
        const url = URL.createObjectURL(file);
        sidecars.set(file.name, url);
        sidecars.set(file.name.toLowerCase(), url);
      }

      setSelected(null);
      setParts([]);
      setModel({
        versionId: version.id,
        fileName: main.name,
        format,
        url: URL.createObjectURL(main),
        sizeBytes: total,
        unit: "mm",
        parts: [],
        triangles: 0,
        size: [0, 0, 0],
        when: messages.workspace.now,
        example: false,
        sidecars,
      });
    },
    [setError, setModel, setRender, version.id],
  );

  const onDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragging(false);
    accept([...(event.dataTransfer.files ?? [])]);
  };

  // ---------------------------------------------------------------- render

  const grouped = useMemo(() => {
    const map = new Map<PartGroup, { part: LoadedPart; info: ReturnType<typeof describePart> }[]>();
    for (const part of parts) {
      const info = describePart(part.node);
      const list = map.get(info.group) ?? [];
      list.push({ part, info });
      map.set(info.group, list);
    }
    return GROUP_ORDER.filter((group) => map.has(group)).map((group) => ({ group, items: map.get(group)! }));
  }, [parts]);

  const selectedPart = parts.find((part) => part.node === selected);
  const selectedInfo = selected ? describePart(selected) : null;
  const render = renders[version.id];

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(19rem,21rem)] [&>*]:min-w-0">
      <div
        className={cn("bg-panel border-border/50 relative flex min-h-[24rem] flex-col overflow-hidden rounded-2xl border xl:sticky xl:top-4 xl:h-[min(72vh,46rem)] xl:self-start", dragging && "border-brand/70")}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <Toolbar
          mode={mode}
          onMode={setMode}
          spinning={spinning}
          onSpin={() => setSpinning((current) => !current)}
          onView={(preset) => scene.current?.setView(preset)}
          onReset={() => {
            setExplode(0);
            setSelected(null);
            setHidden([]);
            scene.current?.reset();
          }}
          onSave={saveImage}
          layer={layer}
          onLayer={setLayer}
          disabled={status !== "ready" || !webgl}
          versionId={version.id}
        />

        <div className="relative flex-1">
          {webgl ? <div ref={host} className="absolute inset-0" /> : null}
          {!webgl ? (
            <div className="absolute inset-0 flex flex-col">
              <p className="text-muted-foreground px-3 py-2 text-xs">{t.noWebgl}</p>
              <Drawing version={version} />
            </div>
          ) : null}
          {!record ? <DropZone dragging={dragging} onFile={accept} /> : null}
          {status === "loading" && record ? (
            <div className="text-muted-foreground absolute inset-0 flex items-center justify-center gap-2 text-sm">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {fill(t.loading, { name: record.fileName })}
            </div>
          ) : null}
          {status === "failed" ? <div className="text-danger absolute inset-0 flex items-center justify-center text-sm">{error ?? t.failed}</div> : null}
          {dragging && record ? (
            <div className="bg-background/80 border-brand/60 pointer-events-none absolute inset-3 flex items-center justify-center rounded-xl border border-dashed text-sm">
              {t.dropping}
            </div>
          ) : null}
        </div>

        {mode === "explode" && status === "ready" ? (
          <div className="flex items-center gap-3 px-3 py-2">
            <span className="col-head shrink-0">{t.modes.explode}</span>
            <input
              type="range"
              min={0}
              max={0.6}
              step={0.01}
              value={explode}
              onChange={(event) => setExplode(Number(event.target.value))}
              aria-label={t.modes.explode}
              className="accent-brand h-1 flex-1"
            />
          </div>
        ) : null}

        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-[0.6875rem]">
          <span>{t.hint}</span>
          {status === "ready" && record ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="num">{fill(t.parts.triangles, { count: formatCount(record.triangles) })}</span>
              <span aria-hidden="true">·</span>
              <span className="num">
                {record.size.map((value) => formatMm(toMm(value, unit)).replace(" mm", "")).join(" × ")} mm
              </span>
            </>
          ) : null}
          {error && status !== "failed" ? <span className="text-danger ml-auto">{error}</span> : null}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {record ? (
          <ModelCard
            fileName={record.fileName}
            format={record.format}
            bytes={record.sizeBytes}
            example={record.example}
            credit={record.credit}
            unit={unit}
            onUnit={(next) => setUnit(version.id, next)}
            onFile={accept}
            onShowcase={() => {
              setParts([]);
              setSelected(null);
              setDecalId(null);
              showShowcase(version.id);
            }}
            onClear={() => {
              clearModel(version.id);
              setParts([]);
              setSelected(null);
              setDecalId(null);
            }}
          />
        ) : null}

        {status === "ready" && mode === "solid" ? (
          <TodoPanel
            parts={parts}
            statuses={statuses}
            versionId={version.id}
            members={season.members}
            selected={selected}
            onSelect={setSelected}
          />
        ) : null}

        {mode === "changes" ? (
          <ChangesPanel previous={previous?.id} summary={changed} parts={parts} onSelect={setSelected} hasPrevious={previousParts.length > 0} />
        ) : mode === "sponsors" ? (
          <SponsorPanel
            sponsors={season.sponsors.map((sponsor, index) => ({ id: sponsor.id, name: sponsor.name, colour: SPONSOR_COLOURS[index % SPONSOR_COLOURS.length]! }))}
            picked={sponsorId}
            onPick={setSponsorId}
            decals={decals}
            selected={selectedDecal}
            onSelect={setDecalId}
            onSpot={placeOn}
            onMirror={mirror}
            onRemove={removeDecal}
            onUpdate={(next) => setDecals(version.id, next)}
          />
        ) : (
          <PartsPanel
            grouped={grouped}
            selected={selected}
            hidden={hidden}
            onSelect={setSelected}
            onFocus={(node) => scene.current?.focus(node)}
            onToggle={(node) => setHidden((current) => (current.includes(node) ? current.filter((entry) => entry !== node) : [...current, node]))}
            onShowAll={() => setHidden([])}
          />
        )}

        {selectedPart && selectedInfo && mode !== "sponsors" ? (
          <PartDetail
            info={selectedInfo}
            part={selectedPart}
            unit={unit}
            note={noteDraft}
            onNote={setNoteDraft}
            onSaveNote={() => setNote(version.id, selectedPart.node, noteDraft)}
            state={changed.added.includes(selectedPart.node) ? "new" : changed.changed.includes(selectedPart.node) ? "changed" : previousNodes.size > 0 ? "same" : null}
            status={statuses[`${version.id}:${selectedPart.node}`] ?? { state: "designed", ownerId: null, next: "" }}
            members={season.members.filter((member) => member.role !== "teacher")}
            onStatus={(next) => setPartStatus(version.id, selectedPart.node, next)}
          />
        ) : null}

        <RenderCard render={render} onFile={accept} onClear={() => setRender(version.id, null)} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pieces

function Toolbar({
  mode,
  onMode,
  layer,
  onLayer,
  spinning,
  onSpin,
  onView,
  onReset,
  onSave,
  disabled,
  versionId,
}: {
  mode: SceneMode;
  onMode: (mode: SceneMode) => void;
  layer: Layer;
  onLayer: (layer: Layer) => void;
  spinning: boolean;
  onSpin: () => void;
  onView: (preset: ViewPreset) => void;
  onReset: () => void;
  onSave: () => void;
  disabled: boolean;
  versionId: string;
}) {
  const views: ViewPreset[] = ["iso", "side", "front", "top"];
  const modes: SceneMode[] = ["solid", "changes", "explode", "sponsors", "wireframe"];
  const layers: Layer[] = ["outside", "inside", "all"];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
      <div className="flex items-center gap-0.5" role="group" aria-label={t.views.label}>
        {views.map((preset) => (
          <button key={preset} type="button" disabled={disabled} onClick={() => onView(preset)} className="text-muted-foreground hover:text-foreground hover:bg-accent/60 h-7 rounded-full px-2.5 text-xs transition-colors disabled:opacity-40">
            {t.views[preset]}
          </button>
        ))}
        <button type="button" disabled={disabled} onClick={onReset} className="text-muted-foreground hover:text-foreground hover:bg-accent/60 h-7 rounded-full px-2.5 text-xs transition-colors disabled:opacity-40">
          {t.views.reset}
        </button>
        <button type="button" disabled={disabled} onClick={onSpin} aria-pressed={spinning} className={cn("ml-1 flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs transition-colors disabled:opacity-40", spinning ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/60")}>
          <RotateCw className="size-3.5" aria-hidden="true" />
          {spinning ? t.views.stop : t.views.spin}
        </button>
      </div>

      <div className="flex items-center gap-0.5" role="group" aria-label={t.layers.label}>
        {layers.map((entry) => (
          <button
            key={entry}
            type="button"
            disabled={disabled}
            onClick={() => onLayer(entry)}
            aria-pressed={layer === entry}
            title={t.layers[`${entry}Note`]}
            className={cn("h-7 rounded-full px-2.5 text-xs transition-colors disabled:opacity-40", layer === entry ? "bg-brand/15 text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/60")}
          >
            {t.layers[entry]}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-0.5" role="group" aria-label={t.modes.label}>
        {modes.map((entry) => (
          <button
            key={entry}
            type="button"
            disabled={disabled}
            onClick={() => onMode(entry)}
            aria-pressed={mode === entry}
            className={cn("h-7 rounded-full px-2.5 text-xs transition-colors disabled:opacity-40", mode === entry ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/60")}
          >
            {t.modes[entry]}
          </button>
        ))}
      </div>

      <button type="button" disabled={disabled} onClick={onSave} className="text-muted-foreground hover:text-foreground hover:bg-accent/60 ml-auto flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs transition-colors disabled:opacity-40">
        <Camera className="size-3.5" aria-hidden="true" />
        <span className="hidden lg:inline">{t.saveImage}</span>
      </button>
      <span className="label-mono text-muted-foreground/70 hidden sm:inline">{versionId}</span>
    </div>
  );
}

function DropZone({ dragging, onFile }: { dragging: boolean; onFile: (files: File[]) => void }) {
  return (
    <div className={cn("absolute inset-4 flex flex-col items-center justify-center gap-3 overflow-y-auto rounded-xl border border-dashed py-4 text-center transition-colors", dragging ? "border-brand/70 bg-brand/5" : "border-border/60")}>
      <Box className="text-muted-foreground/60 size-7" aria-hidden="true" />
      <div className="flex flex-col gap-1 px-6">
        <span className="row-title">{dragging ? t.dropping : t.drop}</span>
        <p className="text-muted-foreground max-w-sm text-xs leading-relaxed">{t.emptyNote}</p>
      </div>
      <label className="border-border/60 hover:border-border hover:bg-accent/50 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs transition-colors">
        <Upload className="size-3.5" aria-hidden="true" />
        {t.browse}
        <input
          type="file"
          multiple
          accept=".glb,.gltf,.obj,.stl,.bin,.mtl,model/gltf-binary,model/gltf+json"
          className="sr-only"
          onChange={(event) => onFile([...(event.target.files ?? [])])}
        />
      </label>
      <span className="label-mono text-muted-foreground/60">{t.formats}</span>
      <ExportHelp />
    </div>
  );
}

/** How to get a file out of the tool the team actually uses, without leaving the page to find out. */
function ExportHelp() {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full max-w-md px-6">
      <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} className="text-brand-foreground mx-auto flex items-center gap-1 text-xs hover:underline">
        {t.howTo.title}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open ? (
        <div className="border-hairline mt-2 flex flex-col gap-2 border-t pt-2.5 text-left">
          <p className="text-muted-foreground text-xs leading-relaxed">{t.howTo.naming}</p>
          <ul className="flex flex-col gap-1.5">
            {t.howTo.tools.map((entry) => (
              <li key={entry.tool} className="text-xs leading-relaxed">
                <span className="row-title">{entry.tool}</span>{" "}
                <span className="text-muted-foreground">{entry.steps}</span>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground/70 text-xs leading-relaxed">{t.howTo.step}</p>
        </div>
      ) : null}
    </div>
  );
}

function ModelCard({
  fileName,
  format,
  bytes,
  example,
  credit,
  unit,
  onUnit,
  onFile,
  onClear,
  onShowcase,
}: {
  fileName: string;
  format: ModelFormat;
  bytes: number;
  example: boolean;
  credit?: Credit;
  unit: Unit;
  onUnit: (unit: Unit) => void;
  onFile: (files: File[]) => void;
  onClear: () => void;
  onShowcase: () => void;
}) {
  return (
    <div className="bg-panel border-border/50 flex flex-col gap-3 rounded-2xl border px-3.5 py-3">
      <div className="flex items-start gap-2">
        <Layers className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="row-title truncate">{fileName}</div>
          <div className="row-meta num">
            {format.toUpperCase()} · {formatBytes(bytes)}
          </div>
        </div>
        {credit ? <Pill tone="brand">{t.showcase.badge}</Pill> : example ? <Pill>{messages.workspace.example}</Pill> : null}
      </div>

      {/* Somebody else made this one, so the credit travels with it wherever it is shown. */}
      {credit ? (
        <div className="border-hairline text-muted-foreground flex flex-col gap-0.5 border-t pt-2.5 text-[0.6875rem] leading-relaxed">
          <span>{fill(t.showcase.credit, { title: credit.title, artist: credit.artist, owner: credit.owner, year: credit.year })}</span>
          <span>
            <a href={credit.licenceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-foreground underline underline-offset-2">
              {credit.licence}
            </a>
            {" · "}
            <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-foreground underline underline-offset-2">
              {credit.source}
            </a>
          </span>
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <span className="col-head shrink-0">{t.units.label}</span>
        <div className="flex flex-wrap gap-1">
          {UNITS.map((option) => (
            <button key={option} type="button" onClick={() => onUnit(option)} aria-pressed={unit === option} className={cn("num h-6 rounded-full border px-2 text-[0.6875rem] transition-colors", unit === option ? "border-brand/70 bg-brand/10 text-foreground" : "text-muted-foreground hover:text-foreground hover:border-border")}>
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <label className="border-border/60 hover:border-border hover:bg-accent/50 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors">
          <Upload className="size-3.5" aria-hidden="true" />
          {t.replace}
          <input
            type="file"
            multiple
            accept=".glb,.gltf,.obj,.stl,.bin,.mtl"
            className="sr-only"
            onChange={(event) => onFile([...(event.target.files ?? [])])}
          />
        </label>
        {!example || credit ? (
          <Button variant="ghost" size="xs" onClick={onClear}>
            <Trash2 />
            {credit ? t.showcase.close : messages.workspace.close}
          </Button>
        ) : null}
      </div>

      {!credit ? (
        <div className="border-hairline flex flex-col gap-1.5 border-t pt-2.5">
          <Button variant="ghost" size="xs" className="self-start" onClick={onShowcase}>
            <Sparkles />
            {t.showcase.open}
          </Button>
          <p className="text-muted-foreground/70 text-[0.6875rem] leading-relaxed">{t.showcase.note}</p>
        </div>
      ) : null}
    </div>
  );
}

function PartsPanel({
  grouped,
  selected,
  hidden,
  onSelect,
  onFocus,
  onToggle,
  onShowAll,
}: {
  grouped: { group: PartGroup; items: { part: LoadedPart; info: ReturnType<typeof describePart> }[] }[];
  selected: string | null;
  hidden: string[];
  onSelect: (node: string | null) => void;
  onFocus: (node: string) => void;
  onToggle: (node: string) => void;
  onShowAll: () => void;
}) {
  const count = grouped.reduce((total, entry) => total + entry.items.length, 0);
  return (
    <div className="bg-panel border-border/50 flex flex-col rounded-2xl border">
      <div className="flex h-9 items-center gap-2 px-3.5">
        <h3 className="section-title">{t.parts.title}</h3>
        <span className="num bg-accent/70 text-muted-foreground rounded-full px-1.5 py-0.5 text-[0.6875rem] font-medium">{count}</span>
        {hidden.length > 0 ? (
          <Button variant="ghost" size="xs" className="text-brand-foreground ml-auto" onClick={onShowAll}>
            {t.parts.showAll}
          </Button>
        ) : null}
      </div>
      {count === 0 ? <p className="text-muted-foreground px-3.5 pb-3 text-xs leading-relaxed">{t.parts.none}</p> : null}
      <div className="max-h-72 overflow-y-auto px-1 pb-1">
        {grouped.map(({ group, items }) => (
          <div key={group} className="flex flex-col">
            <div className="col-head px-2.5 pt-2 pb-1">{t.parts.groups[group]}</div>
            {items.map(({ part, info }) => (
              <div key={part.node} className={cn("row-item group flex items-center gap-2 px-2.5 py-1", selected === part.node ? "bg-accent/70" : "hover:bg-accent/40")}>
                <button type="button" onClick={() => onSelect(selected === part.node ? null : part.node)} className="min-w-0 flex-1 text-left">
                  <span className={cn("block truncate text-[0.8125rem]", hidden.includes(part.node) && "text-muted-foreground/60 line-through")}>{info.name}</span>
                </button>
                <button type="button" onClick={() => onFocus(part.node)} aria-label={t.parts.focus} title={t.parts.focus} className="text-muted-foreground/0 group-hover:text-muted-foreground hover:!text-foreground shrink-0 transition-colors">
                  <Focus className="size-3.5" />
                </button>
                <button type="button" onClick={() => onToggle(part.node)} aria-label={hidden.includes(part.node) ? t.parts.show : t.parts.hide} className="text-muted-foreground/0 group-hover:text-muted-foreground hover:!text-foreground shrink-0 transition-colors">
                  {hidden.includes(part.node) ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function PartDetail({
  info,
  part,
  unit,
  note,
  onNote,
  onSaveNote,
  state,
  status,
  members,
  onStatus,
}: {
  info: ReturnType<typeof describePart>;
  part: LoadedPart;
  unit: Unit;
  note: string;
  onNote: (value: string) => void;
  onSaveNote: () => void;
  state: "new" | "changed" | "same" | null;
  status: PartStatus;
  members: { id: string; name: string }[];
  onStatus: (status: PartStatus) => void;
}) {
  return (
    <div className="bg-panel border-border/50 flex flex-col gap-3 rounded-2xl border px-3.5 py-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="metric-sm truncate">{info.name}</div>
          <div className="row-meta">{t.parts.groups[info.group]}</div>
        </div>
        {state === "new" ? <Pill tone="ok">{t.changes.new}</Pill> : state === "changed" ? <Pill tone="brand">{t.changes.changed}</Pill> : state === "same" ? <Pill>{t.changes.same}</Pill> : null}
      </div>

      {/* Where this part is on its way to a car that runs, and who has it. This is what somebody
          without the CAD opens the viewer to find out, so it lives on the part, not in a list. */}
      <div className="border-hairline flex flex-col gap-2 border-t pt-2.5">
        <div className="flex items-center gap-1" role="group" aria-label={t.todo.state}>
          {PART_STATES.map((stage, index) => {
            const reached = PART_STATES.indexOf(status.state) >= index;
            return (
              <button
                key={stage}
                type="button"
                onClick={() => onStatus({ ...status, state: stage })}
                aria-pressed={status.state === stage}
                className={cn("h-6 flex-1 rounded-full border text-[0.6875rem] transition-colors", status.state === stage ? "border-brand bg-brand/15 text-foreground" : reached ? "border-brand/40 text-foreground/80" : "border-border/60 text-muted-foreground hover:text-foreground")}
              >
                {t.todo.states[stage]}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2 text-[0.6875rem]">
          <span className="col-head w-10 shrink-0">{t.todo.owner}</span>
          <select value={status.ownerId ?? ""} onChange={(event) => onStatus({ ...status, ownerId: event.target.value || null })} className="border-border/60 bg-panel h-7 flex-1 rounded-lg border px-2 text-xs outline-none focus-visible:border-brand">
            <option value="">{t.todo.nobody}</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[0.6875rem]">
          <span className="col-head w-10 shrink-0">{t.todo.next}</span>
          <input value={status.next} onChange={(event) => onStatus({ ...status, next: event.target.value })} placeholder={t.todo.nextPlaceholder} className="border-border/60 h-7 flex-1 rounded-lg border bg-transparent px-2 text-xs outline-none placeholder:text-muted-foreground/60 focus-visible:border-brand" />
        </label>
      </div>

      <p className="text-muted-foreground text-xs leading-relaxed">{info.role}</p>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <span className="col-head">{t.parts.size}</span>
          <span className="num text-[0.8125rem]">{part.size.map((value) => Math.round(toMm(value, unit))).join(" × ")} mm</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="col-head">{t.parts.shareLabel}</span>
          <span className="num text-[0.8125rem]">{fill(t.parts.share, { percent: (part.share * 100).toFixed(1) })}</span>
        </div>
      </div>
      <span className="num text-muted-foreground text-[0.6875rem]">{fill(t.parts.triangles, { count: formatCount(part.triangles) })}</span>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`note-${part.node}`} className="col-head">
          {t.parts.note}
        </label>
        <textarea
          id={`note-${part.node}`}
          value={note}
          onChange={(event) => onNote(event.target.value)}
          rows={3}
          placeholder={t.parts.notePlaceholder}
          className="placeholder:text-muted-foreground/70 focus-visible:border-brand w-full resize-none rounded-lg border bg-transparent px-2.5 py-2 text-[0.8125rem] leading-relaxed outline-none"
        />
        <Button size="xs" className="self-end" onClick={onSaveNote}>
          {t.parts.saveNote}
        </Button>
      </div>
    </div>
  );
}

function ChangesPanel({
  previous,
  summary,
  parts,
  onSelect,
  hasPrevious,
}: {
  previous?: string;
  summary: { added: string[]; changed: string[]; removed: string[]; by: Record<string, number> };
  parts: LoadedPart[];
  onSelect: (node: string) => void;
  hasPrevious: boolean;
}) {
  const rows = [
    { key: "new" as const, tone: "ok" as const, nodes: summary.added },
    { key: "changed" as const, tone: "brand" as const, nodes: summary.changed },
    { key: "removed" as const, tone: "danger" as const, nodes: summary.removed },
  ].filter((row) => row.nodes.length > 0);

  return (
    <div className="bg-panel border-border/50 flex flex-col rounded-2xl border">
      <div className="flex h-9 items-center gap-2 px-3.5">
        <h3 className="section-title">{t.changes.title}</h3>
        {previous ? <span className="num text-muted-foreground text-[0.6875rem]">{fill(t.changes.against, { version: previous })}</span> : null}
      </div>
      {!hasPrevious ? (
        <p className="text-muted-foreground px-3.5 pb-3 text-xs leading-relaxed">{t.changes.noPrevious}</p>
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground px-3.5 pb-3 text-xs">{t.changes.none}</p>
      ) : (
        <>
          <p className="text-muted-foreground px-3.5 pb-2 text-xs">{fill(t.changes.summary, { added: summary.added.length, changed: summary.changed.length, removed: summary.removed.length })}</p>
          <div className="px-1 pb-1">
            {rows.map((row) => (
              <div key={row.key} className="flex flex-col">
                <div className="col-head px-2.5 pt-2 pb-1">{t.changes[row.key]}</div>
                {row.nodes.map((node) => (
                  <button key={node} type="button" onClick={() => onSelect(node)} disabled={!parts.some((part) => part.node === node)} className="row-item hover:bg-accent/40 flex w-full items-center gap-2 px-2.5 py-1 text-left disabled:opacity-50">
                    <span className={cn("size-1.5 shrink-0 rounded-full", row.tone === "ok" ? "bg-ok" : row.tone === "brand" ? "bg-brand" : "bg-danger")} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-[0.8125rem]">{describePart(node).name}</span>
                    {summary.by[node] ? (
                      <span className="num text-muted-foreground shrink-0 text-[0.6875rem]">{fill(t.changes.by, { percent: `${summary.by[node]! > 0 ? "+" : ""}${Math.round(summary.by[node]! * 100)}` })}</span>
                    ) : null}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function SponsorPanel({
  sponsors,
  picked,
  onPick,
  decals,
  selected,
  onSelect,
  onSpot,
  onMirror,
  onRemove,
  onUpdate,
}: {
  sponsors: { id: string; name: string; colour: string }[];
  picked: string | null;
  onPick: (id: string | null) => void;
  decals: DecalSpec[];
  selected: DecalSpec | null;
  onSelect: (id: string | null) => void;
  onSpot: (spot: SponsorSpot) => void;
  onMirror: (decal: DecalSpec) => void;
  onRemove: (decal: DecalSpec) => void;
  onUpdate: (decals: DecalSpec[]) => void;
}) {
  const edit = (id: string, patch: Partial<DecalSpec>) => onUpdate(decals.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
  return (
    <div className="bg-panel border-border/50 flex flex-col gap-3 rounded-2xl border px-3.5 py-3">
      <div className="flex items-center gap-2">
        <h3 className="section-title">{t.sponsors.title}</h3>
        <span className="num text-muted-foreground ml-auto text-[0.6875rem]">{fill(t.sponsors.placed, { count: decals.length })}</span>
      </div>
      <p className="text-muted-foreground text-xs">{t.sponsors.pick}</p>
      <div className="flex flex-wrap gap-1.5">
        {sponsors.map((sponsor) => (
          <button
            key={sponsor.id}
            type="button"
            onClick={() => onPick(picked === sponsor.id ? null : sponsor.id)}
            aria-pressed={picked === sponsor.id}
            className={cn("flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors", picked === sponsor.id ? "border-brand/70 bg-brand/10 text-foreground" : "text-muted-foreground hover:text-foreground hover:border-border")}
          >
            <span className="size-2.5 rounded-full" style={{ background: sponsor.colour }} aria-hidden="true" />
            <span className="max-w-28 truncate">{sponsor.name}</span>
          </button>
        ))}
      </div>

      {/* Naming the panel beats hunting for the spot with the mouse, which is most of the work. */}
      <div className="border-hairline flex flex-col gap-1.5 border-t pt-2.5">
        <span className="col-head">{t.sponsors.spotsTitle}</span>
        <div className="grid grid-cols-2 gap-1.5">
          {SPOTS.map((spot) => (
            <button
              key={spot}
              type="button"
              disabled={!picked}
              onClick={() => onSpot(spot)}
              className="border-border/60 hover:border-border hover:bg-accent/50 h-7 rounded-lg border px-2 text-[0.6875rem] transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t.sponsors.spots[spot]}
            </button>
          ))}
        </div>
      </div>

      {decals.length === 0 ? (
        <p className="text-muted-foreground/70 text-xs">{t.sponsors.none}</p>
      ) : (
        <ul className="border-hairline flex flex-col border-t pt-1">
          {decals.map((decal) => {
            const on = selected?.id === decal.id;
            return (
              <li key={decal.id} className="flex flex-col">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(on ? null : decal.id)}
                  onKeyDown={(event) => (event.key === "Enter" || event.key === " " ? (event.preventDefault(), onSelect(on ? null : decal.id)) : undefined)}
                  className={cn("flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60", on ? "bg-brand/10" : "hover:bg-accent/40")}
                >
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: decal.colour }} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-[0.8125rem]">
                    {decal.label}
                    {decal.where ? <span className="text-muted-foreground"> · {decal.where}</span> : null}
                  </span>
                  {on ? <span className="col-head text-brand shrink-0">{t.sponsors.selected}</span> : null}
                </div>
                {on ? (
                  <div className="flex flex-col gap-1.5 px-1.5 pb-2.5">
                    <label className="flex items-center gap-2 text-[0.6875rem]">
                      <span className="col-head w-10 shrink-0">{t.sponsors.size}</span>
                      <input type="range" min={0.12} max={0.8} step={0.01} value={decal.width} onChange={(event) => edit(decal.id, { width: Number(event.target.value) })} className="accent-brand h-1 flex-1" />
                    </label>
                    <label className="flex items-center gap-2 text-[0.6875rem]">
                      <span className="col-head w-10 shrink-0">{t.sponsors.angle}</span>
                      <input type="range" min={-180} max={180} step={1} value={decal.rotation} onChange={(event) => edit(decal.id, { rotation: Number(event.target.value) })} className="accent-brand h-1 flex-1" />
                    </label>
                    <div className="flex items-center gap-1.5">
                      <Button variant="ghost" size="xs" onClick={() => onMirror(decal)}>
                        <FlipHorizontal2 />
                        {t.sponsors.mirror}
                      </Button>
                      <Button variant="ghost" size="xs" className="text-danger ml-auto" aria-label={t.sponsors.remove} onClick={() => onRemove(decal)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-muted-foreground/70 text-xs leading-relaxed">{decals.length > 0 ? t.sponsors.selectHint : t.sponsors.hint}</p>
    </div>
  );
}

function RenderCard({ render, onFile, onClear }: { render?: string; onFile: (files: File[]) => void; onClear: () => void }) {
  return (
    <div className="bg-panel border-border/50 flex flex-col gap-2.5 rounded-2xl border px-3.5 py-3">
      <div className="flex items-center gap-2">
        <h3 className="section-title">{t.render}</h3>
        {render ? (
          <Button variant="ghost" size="xs" className="ml-auto" onClick={onClear}>
            <Trash2 />
          </Button>
        ) : null}
      </div>
      {render ? (
        // A picture the team rendered in their own tool; next/image would only add a proxy hop.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={render} alt={t.render} className="border-border/40 w-full rounded-xl border object-cover" />
      ) : (
        <p className="text-muted-foreground text-xs leading-relaxed">{t.renderNote}</p>
      )}
      <label className="border-border/60 hover:border-border hover:bg-accent/50 inline-flex h-7 w-fit cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors">
        <Sparkles className="size-3.5" aria-hidden="true" />
        {t.addRender}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => onFile([...(event.target.files ?? [])])}
        />
      </label>
    </div>
  );
}

/**
 * The state of the car for somebody who cannot open the CAD: every part, what stage it has reached,
 * who has it and what happens next. Click a row and the part lights up in the viewer.
 */
function TodoPanel({
  parts,
  statuses,
  versionId,
  members,
  selected,
  onSelect,
}: {
  parts: LoadedPart[];
  statuses: Record<string, PartStatus>;
  versionId: string;
  members: { id: string; name: string }[];
  selected: string | null;
  onSelect: (node: string) => void;
}) {
  const [filter, setFilter] = useState<"open" | "all">("open");
  const rows = parts.map((part) => ({ part, status: statuses[`${versionId}:${part.node}`] ?? { state: "designed" as PartState, ownerId: null, next: "" } }));
  const tested = rows.filter((row) => row.status.state === "tested").length;
  const shown = (filter === "open" ? rows.filter((row) => row.status.state !== "tested") : rows).sort((a, b) => PART_STATES.indexOf(a.status.state) - PART_STATES.indexOf(b.status.state));
  const nameOf = (id: string | null) => members.find((member) => member.id === id)?.name ?? "";
  return (
    <div className="bg-panel border-border/50 flex flex-col gap-2.5 rounded-2xl border px-3.5 py-3">
      <div className="flex items-center gap-2">
        <h3 className="section-title">{t.todo.title}</h3>
        <span className="num text-muted-foreground ml-auto text-[0.6875rem]">{fill(t.todo.progress, { done: tested, total: rows.length })}</span>
      </div>
      <div className="bg-accent/40 h-1 overflow-hidden rounded-full" aria-hidden="true">
        <div className="bg-ok h-full rounded-full transition-[width]" style={{ width: `${rows.length ? (tested / rows.length) * 100 : 0}%` }} />
      </div>
      <div className="flex items-center gap-1">
        {(["open", "all"] as const).map((key) => (
          <button key={key} type="button" onClick={() => setFilter(key)} aria-pressed={filter === key} className={cn("h-6 rounded-full px-2.5 text-[0.6875rem] transition-colors", filter === key ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {t.todo.filter[key]}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="text-ok text-xs">{t.todo.nothingOpen}</p>
      ) : (
        <ul className="flex max-h-72 flex-col overflow-y-auto">
          {shown.map(({ part, status }) => (
            <li key={part.node}>
              <button type="button" onClick={() => onSelect(part.node)} aria-pressed={selected === part.node} className={cn("row-item flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors", selected === part.node ? "bg-brand/10" : "hover:bg-accent/40")}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem]">{describePart(part.node).name}</span>
                  {status.next ? <span className="text-muted-foreground block truncate text-[0.6875rem]">{status.next}</span> : null}
                </span>
                <Pill tone={status.state === "tested" ? "ok" : status.state === "designed" ? "muted" : "brand"}>{t.todo.states[status.state]}</Pill>
                {status.ownerId ? <Who name={nameOf(status.ownerId)} /> : null}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-muted-foreground/70 text-xs leading-relaxed">{t.todo.note}</p>
    </div>
  );
}
