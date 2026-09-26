import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as THREE from "three";
import { carLoader } from "@/lib/car/gltf";

/** A one-triangle model whose material's colour comes from a picture carried inside the file. */
function modelWithLivery(): ArrayBuffer {
  const picture = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
  const positions = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  const uvs = new Float32Array([0, 0, 1, 0, 0, 1]);
  const pad = (length: number) => Math.ceil(length / 4) * 4;
  const bin = new Uint8Array(pad(positions.byteLength + uvs.byteLength + picture.byteLength));
  bin.set(new Uint8Array(positions.buffer), 0);
  bin.set(new Uint8Array(uvs.buffer), positions.byteLength);
  bin.set(picture, positions.byteLength + uvs.byteLength);
  const json = {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: "Body" }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, material: 0 }] }],
    materials: [{ name: "Livery", pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }],
    textures: [{ source: 0 }],
    images: [{ bufferView: 2, mimeType: "image/png" }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] },
      { bufferView: 1, componentType: 5126, count: 3, type: "VEC2" },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: positions.byteLength },
      { buffer: 0, byteOffset: positions.byteLength, byteLength: uvs.byteLength },
      { buffer: 0, byteOffset: positions.byteLength + uvs.byteLength, byteLength: picture.byteLength },
    ],
    buffers: [{ byteLength: bin.byteLength }],
  };
  const text = new TextEncoder().encode(JSON.stringify(json));
  const head = new Uint8Array(pad(text.byteLength)).fill(0x20);
  head.set(text);
  const total = 12 + 8 + head.byteLength + 8 + bin.byteLength;
  const out = new ArrayBuffer(total);
  const view = new DataView(out);
  view.setUint32(0, 0x46546c67, true); // "glTF"
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, head.byteLength, true);
  view.setUint32(16, 0x4e4f534a, true); // JSON
  new Uint8Array(out, 20, head.byteLength).set(head);
  view.setUint32(20 + head.byteLength, bin.byteLength, true);
  view.setUint32(24 + head.byteLength, 0x004e4942, true); // BIN
  new Uint8Array(out, 28 + head.byteLength, bin.byteLength).set(bin);
  return out;
}

describe("opening a car", () => {
  const fetch = vi.fn(() => Promise.reject(new TypeError("Refused to connect")));
  const decode = vi.fn(async () => ({ width: 1, height: 1, close: () => {} }));
  const address = vi.fn(() => "blob:refused");

  beforeEach(() => {
    // A page whose policy refuses every fetch it has not been given, and a browser that decodes pictures.
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("createImageBitmap", decode);
    URL.createObjectURL = address;
    URL.revokeObjectURL = () => {};
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    fetch.mockClear();
    decode.mockClear();
    address.mockClear();
  });

  it("keeps its livery under a policy that refuses blob: fetches, by decoding the file's own bytes", async () => {
    const gltf = await carLoader().parseAsync(modelWithLivery(), "");
    const body = gltf.scene.getObjectByName("Body") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    expect(body.material.map).not.toBeNull();
    expect(body.material.map!.flipY).toBe(false);
    // The picture was decoded from the bytes, with the loader's own options, and never given an address.
    expect(decode).toHaveBeenCalledTimes(1);
    expect(decode.mock.calls[0]).toContainEqual(expect.objectContaining({ premultiplyAlpha: "none", colorSpaceConversion: "none" }));
    expect(address).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
});
