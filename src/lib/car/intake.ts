import type { ModelFormat, Sidecars } from "@/components/car/viewer/scene";
import type { ModelRecord } from "@/lib/car/models";
import { formatBytes } from "@/lib/car/units";
import { fill, messages } from "@/lib/messages";

const t = messages.screens.car.viewer;

export const MAX_MODEL_BYTES = 60_000_000;
const MAX_PICTURE_BYTES = 4_000_000;
export const MODEL_FORMATS: Record<string, ModelFormat> = { glb: "glb", gltf: "gltf", obj: "obj", stl: "stl" };
/** Which file in a dropped set is the model, when more than one could be. */
const ORDER: Record<string, number> = { glb: 0, gltf: 1, obj: 2, stl: 3 };
/** What a file picker offers for a model and what travels with one. */
export const MODEL_ACCEPT = ".glb,.gltf,.obj,.stl,.bin,.mtl,model/gltf-binary,model/gltf+json";

const extOf = (file: File) => file.name.split(".").pop()?.toLowerCase() ?? "";

export type Intake =
  | { kind: "none" }
  | { kind: "error"; message: string }
  | { kind: "picture"; file: File }
  | { kind: "model"; model: Omit<ModelRecord, "versionId"> };

/**
 * What a set of dropped or chosen files is: a model with whatever came with it (a .bin, a .mtl,
 * textures), a picture of a finished render, or something that cannot be read, and why. The model
 * is read in place in the browser; nothing is sent anywhere.
 */
export function readDropped(incoming: File[]): Intake {
  const files = incoming.filter(Boolean);
  if (files.length === 0) return { kind: "none" };

  // A picture of a finished render is a first-class thing to push, and arrives on its own.
  const picture = files.find((file) => file.type.startsWith("image/"));
  if (picture && files.length === 1) return picture.size > MAX_PICTURE_BYTES ? { kind: "error", message: fill(t.tooBig, { size: formatBytes(picture.size) }) } : { kind: "picture", file: picture };

  // glb and gltf first, then obj, then stl: the rest of the set is support for whichever wins.
  const main = [...files].sort((a, b) => (ORDER[extOf(a)] ?? 9) - (ORDER[extOf(b)] ?? 9))[0]!;
  const format = MODEL_FORMATS[extOf(main)];
  if (!format) return { kind: "error", message: fill(t.unsupported, { ext: `.${extOf(main)}` }) };
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (total > MAX_MODEL_BYTES) return { kind: "error", message: fill(t.tooBig, { size: formatBytes(total) }) };

  const sidecars: Sidecars = new Map();
  for (const file of files) {
    if (file === main) continue;
    const url = URL.createObjectURL(file);
    sidecars.set(file.name, url);
    sidecars.set(file.name.toLowerCase(), url);
  }
  return {
    kind: "model",
    model: { fileName: main.name, format, url: URL.createObjectURL(main), sizeBytes: total, unit: "mm", parts: [], triangles: 0, size: [0, 0, 0], when: messages.workspace.now, example: false, sidecars },
  };
}
