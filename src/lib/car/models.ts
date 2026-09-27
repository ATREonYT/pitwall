"use client";

import { create } from "zustand";
import type { DecalSpec, LoadedPart, ModelFormat, Sidecars } from "@/components/car/viewer/scene";
import { guessUnit, type Unit } from "@/lib/car/units";
import examples from "@/lib/car/examples.json";
import showcase from "@/lib/car/showcase.json";

/** Who made a model somebody else published, and under what terms. Shown wherever it is. */
export interface Credit {
  title: string;
  artist: string;
  owner: string;
  year: string;
  licence: string;
  licenceUrl: string;
  source: string;
  sourceUrl: string;
}

export interface ModelRecord {
  versionId: string;
  fileName: string;
  format: ModelFormat;
  /** An object URL for a dropped file, or a path under /demo for the two examples. */
  url: string;
  sizeBytes: number;
  unit: Unit;
  /** Filled in once the scene has read the file. */
  parts: LoadedPart[];
  triangles: number;
  /** Bounding size in model units. */
  size: [number, number, number];
  when: string;
  /** True for the examples that ship with the app, which survive a reload. */
  example: boolean;
  /** The .bin, .mtl or texture files dropped alongside it, by file name. */
  sidecars?: Sidecars;
  /** Set when the units are known rather than inferred, as they are for anything we ship. */
  declaredUnit?: Unit;
  /** Set when somebody else made it, in which case it travels with the model. */
  credit?: Credit;
  /** A still of the model as the viewer first frames it, shown while the file loads. */
  poster?: string;
}

/** Where a shipped model's still lives: beside the file, as WebP (`pnpm site:graphics` makes them). */
function posterOf(file: string): string {
  return file.replace(/\.[a-z0-9]+$/i, ".webp");
}

export const SHOWCASE_ID = "showcase";

interface Stored {
  notes: Record<string, string>;
  decals: Record<string, DecalSpec[]>;
  renders: Record<string, string>;
  units: Record<string, Unit>;
  /** Versions a new team gave the sample car to, and which one, so it is still there after a reload. */
  samples: Record<string, string>;
}

const KEY = "pitwall.car-models";
const EMPTY: Stored = { notes: {}, decals: {}, renders: {}, units: {}, samples: {} };
/** The example a new team starts from when it has no model of its own yet. */
export const SAMPLE_CAR = "v4";

/** The two example cars, so the viewer has something real in it before anyone uploads. */
// Written by scripts/make-demo-car.mjs alongside the files themselves.
const EXAMPLES = examples as Record<string, { file: string; name: string; format: ModelFormat; bytes: number }>;

function read(): Stored {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<Stored>;
    return {
      notes: parsed.notes ?? {},
      decals: parsed.decals ?? {},
      renders: parsed.renders ?? {},
      units: parsed.units ?? {},
      samples: parsed.samples ?? {},
    };
  } catch {
    return EMPTY;
  }
}

interface ModelState extends Stored {
  models: Record<string, ModelRecord>;
  /** Stills of dropped files, taken the first time each was drawn, for as long as the file is kept. */
  posters: Record<string, string>;
  ready: boolean;
  hydrate: () => void;
  /** The example model for a version, if it has one and nothing else is loaded. */
  modelFor: (versionId: string) => ModelRecord | null;
  setModel: (record: ModelRecord) => void;
  clearModel: (versionId: string) => void;
  setLoaded: (versionId: string, loaded: { parts: LoadedPart[]; triangles: number; size: [number, number, number] }) => void;
  setUnit: (versionId: string, unit: Unit) => void;
  showShowcase: (versionId: string) => void;
  /** Gives a version the sample car until the team has a model of its own. */
  pickSample: (versionId: string) => void;
  setNote: (versionId: string, node: string, note: string) => void;
  setRender: (versionId: string, dataUri: string | null) => void;
  setDecals: (versionId: string, decals: DecalSpec[]) => void;
  setPoster: (versionId: string, dataUri: string) => void;
  /** The still to show while a version's model loads, if there is one. */
  posterFor: (versionId: string) => string | undefined;
}

/**
 * Every model the team has looked at this session, plus the notes, decals and renders that are
 * small enough to keep in the browser. Dropped files live only as long as the tab does; the upload
 * to team storage is ticket T15, and the screen says so rather than pretending otherwise.
 */
export const useModels = create<ModelState>((set, get) => {
  const persist = () => {
    const { notes, decals, renders, units, samples } = get();
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ notes, decals, renders, units, samples }));
    } catch {
      // Out of room is not worth losing the model over.
    }
  };

  return {
    ...EMPTY,
    models: {},
    posters: {},
    ready: false,

    hydrate: () => set({ ...read(), ready: true }),

    modelFor: (versionId) => {
      const loaded = get().models[versionId];
      if (loaded) return loaded;
      const example = EXAMPLES[versionId] ?? EXAMPLES[get().samples[versionId] ?? ""];
      if (!example) return null;
      return {
        versionId,
        fileName: example.name,
        format: example.format,
        url: example.file,
        sizeBytes: example.bytes,
        unit: get().units[versionId] ?? "mm",
        parts: [],
        triangles: 0,
        size: [0, 0, 0],
        when: "",
        example: true,
        poster: posterOf(example.file),
      };
    },

    setModel: (record) =>
      set((state) => {
        // A new file gets a fresh reading of its units. Keeping the last one is how a model in
        // metres ends up measured in millimetres, which is wrong by a factor of a thousand.
        const units = { ...state.units };
        delete units[record.versionId];
        // The last file's still is not a picture of this one.
        const posters = { ...state.posters };
        delete posters[record.versionId];
        return { models: { ...state.models, [record.versionId]: record }, units, posters };
      }),

    clearModel: (versionId) => {
      set((state) => {
        const models = { ...state.models };
        const existing = models[versionId];
        if (existing && !existing.example && existing.url.startsWith("blob:")) URL.revokeObjectURL(existing.url);
        delete models[versionId];
        const posters = { ...state.posters };
        delete posters[versionId];
        const samples = { ...state.samples };
        delete samples[versionId];
        return { models, posters, samples };
      });
      persist();
    },

    setLoaded: (versionId, loaded) =>
      set((state) => {
        const existing = state.models[versionId] ?? get().modelFor(versionId);
        if (!existing) return state;
        // A model we ship states its own units. Only a file somebody drops has to be guessed at.
        const unit = existing.declaredUnit ?? state.units[versionId] ?? guessUnit(Math.max(...loaded.size));
        return {
          models: { ...state.models, [versionId]: { ...existing, ...loaded, unit } },
          units: { ...state.units, [versionId]: unit },
        };
      }),

    // A finished model somebody else published, so a team can see what a real render looks like
    // long before their own car is done. It replaces what is on screen until they close it.
    pickSample: (versionId) => {
      set((state) => {
        const models = { ...state.models };
        delete models[versionId];
        return { models, samples: { ...state.samples, [versionId]: SAMPLE_CAR } };
      });
      persist();
    },

    showShowcase: (versionId) =>
      set((state) => {
        const units = { ...state.units };
        delete units[versionId];
        const record: ModelRecord = {
          versionId,
          fileName: showcase.name,
          format: showcase.format as ModelFormat,
          url: showcase.file,
          sizeBytes: showcase.bytes,
          unit: showcase.unit as Unit,
          declaredUnit: showcase.unit as Unit,
          parts: [],
          triangles: 0,
          size: [0, 0, 0],
          when: "",
          example: true,
          poster: posterOf(showcase.file),
          credit: {
            title: showcase.title,
            artist: showcase.artist,
            owner: showcase.owner,
            year: showcase.year,
            licence: showcase.licence,
            licenceUrl: showcase.licenceUrl,
            source: showcase.source,
            sourceUrl: showcase.sourceUrl,
          },
        };
        return { models: { ...state.models, [versionId]: record }, units };
      }),

    setUnit: (versionId, unit) => {
      set((state) => ({
        units: { ...state.units, [versionId]: unit },
        models: state.models[versionId] ? { ...state.models, [versionId]: { ...state.models[versionId]!, unit } } : state.models,
      }));
      persist();
    },

    setNote: (versionId, node, note) => {
      set((state) => ({ notes: { ...state.notes, [`${versionId}:${node}`]: note } }));
      persist();
    },

    setRender: (versionId, dataUri) => {
      set((state) => {
        const renders = { ...state.renders };
        if (dataUri) renders[versionId] = dataUri;
        else delete renders[versionId];
        return { renders };
      });
      persist();
    },

    setDecals: (versionId, decals) => {
      set((state) => ({ decals: { ...state.decals, [versionId]: decals } }));
      persist();
    },

    setPoster: (versionId, dataUri) => set((state) => ({ posters: { ...state.posters, [versionId]: dataUri } })),

    posterFor: (versionId) => {
      const record = get().modelFor(versionId);
      return record?.poster ?? get().posters[versionId];
    },
  };
});
