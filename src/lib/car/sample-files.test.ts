// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import examples from "@/lib/car/examples.json";
import { exampleSeason } from "@/lib/season/example";

interface Gltf {
  nodes: { name: string; mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[] }[];
  meshes: { primitives: { attributes: { POSITION: number } }[] }[];
  accessors: { min?: number[]; max?: number[]; normalized?: boolean; componentType: number }[];
  extensionsUsed?: string[];
}

/** What a normalized integer's largest value stands for (1), by glTF component type. */
const FULL_SCALE: Record<number, number> = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

/** The JSON chunk of a binary glTF in public/, and the file's size. */
function read(file: string): { bytes: number; json: Gltf } {
  const bytes = readFileSync(path.join(process.cwd(), "public", file));
  const length = bytes.readUInt32LE(12);
  return { bytes: bytes.length, json: JSON.parse(bytes.subarray(20, 20 + length).toString("utf8")) as Gltf };
}

/**
 * The two sample files the viewer opens, checked as files rather than as code: v4 is the model
 * Claude Design made, taken in as exported (scripts/adopt-car.mjs) and packed (scripts/compress-cars.mjs),
 * so nothing else would notice if it drifted from the version record that describes it, or from
 * the size the viewer quotes.
 */
describe("the sample car's files", () => {
  const versions = exampleSeason().versions;
  for (const id of ["v4", "v3"] as const) {
    it(`${id} is the file its version record and the viewer describe`, () => {
      const entry = examples[id];
      const record = versions.find((version) => version.id === id)!;
      const { bytes, json } = read(entry.file);
      expect(bytes).toBe(entry.bytes);

      const parts = json.nodes.filter((node) => node.mesh !== undefined);
      expect(parts).toHaveLength(record.parts);
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (const node of parts) {
        // A packed file stores each part's points as whole numbers, which its node moves and
        // scales back into place, the same on every axis; no part is turned by its node.
        expect(node.rotation ?? [0, 0, 0, 1]).toEqual([0, 0, 0, 1]);
        expect(node.matrix).toBeUndefined();
        const [sx, sy, sz] = node.scale ?? [1, 1, 1];
        expect(sx).toBe(sy);
        expect(sy).toBe(sz);
        const at = node.translation ?? [0, 0, 0];
        for (const primitive of json.meshes[node.mesh!]!.primitives) {
          const accessor = json.accessors[primitive.attributes.POSITION]!;
          const unit = (accessor.normalized ? 1 / FULL_SCALE[accessor.componentType]! : 1) * sx!;
          for (let axis = 0; axis < 3; axis += 1) {
            min[axis] = Math.min(min[axis]!, at[axis]! + accessor.min![axis]! * unit);
            max[axis] = Math.max(max[axis]!, at[axis]! + accessor.max![axis]! * unit);
          }
        }
      }
      expect(max[0]! - min[0]!).toBeCloseTo(record.bboxMm.length, 0);
      expect(max[1]! - min[1]!).toBeCloseTo(record.bboxMm.height, 0);
      expect(max[2]! - min[2]!).toBeCloseTo(record.bboxMm.width, 0);
      expect(min[1]!).toBeCloseTo(0, 1);
    });
  }

  it("ships packed, so a school's Wi-Fi fetches a third of the car", () => {
    for (const id of ["v4", "v3"] as const) expect(read(examples[id].file).json.extensionsUsed).toContain("EXT_meshopt_compression");
  });

  it("names the same parts in both versions, the cartridge aside", () => {
    const names = (id: "v4" | "v3") =>
      read(examples[id].file)
        .json.nodes.filter((node) => node.mesh !== undefined)
        .map((node) => node.name)
        .sort();
    expect(names("v4").filter((name) => name !== "Canister")).toEqual(names("v3"));
  });
});
