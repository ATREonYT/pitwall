/** Packs named parts into a GLB. Each part is one node, and may carry several materials. */
export function buildGlb(parts, materials, generator = "Pit Wall example car") {
  const chunks = [];
  let offset = 0;
  const accessors = [];
  const bufferViews = [];
  const meshes = [];
  const nodes = [];

  const pushView = (data, target) => {
    while (offset % 4 !== 0) {
      chunks.push(Buffer.alloc(1));
      offset += 1;
    }
    const buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buffer.length, target });
    chunks.push(buffer);
    offset += buffer.length;
    return bufferViews.length - 1;
  };

  for (const part of parts) {
    const primitives = [];
    for (const { surface, material } of part.primitives) {
      const { positions, normals, indices } = surface.finish();
      if (indices.length === 0) continue;
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < positions.length; i += 3) {
        for (let k = 0; k < 3; k += 1) {
          min[k] = Math.min(min[k], positions[i + k]);
          max[k] = Math.max(max[k], positions[i + k]);
        }
      }
      const positionView = pushView(positions, 34962);
      const normalView = pushView(normals, 34962);
      const indexView = pushView(indices, 34963);
      accessors.push({ bufferView: positionView, componentType: 5126, count: positions.length / 3, type: "VEC3", min, max });
      const positionAccessor = accessors.length - 1;
      accessors.push({ bufferView: normalView, componentType: 5126, count: normals.length / 3, type: "VEC3" });
      const normalAccessor = accessors.length - 1;
      accessors.push({ bufferView: indexView, componentType: 5125, count: indices.length, type: "SCALAR" });
      const indexAccessor = accessors.length - 1;
      primitives.push({ attributes: { POSITION: positionAccessor, NORMAL: normalAccessor }, indices: indexAccessor, material });
    }
    if (primitives.length === 0) continue;
    meshes.push({ name: part.name, primitives });
    nodes.push({ name: part.name, mesh: meshes.length - 1 });
  }

  const bin = Buffer.concat(chunks);
  const json = {
    asset: { version: "2.0", generator },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, index) => index) }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: bin.length }],
  };

  const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8");
  const jsonPadded = Buffer.concat([jsonBuffer, Buffer.alloc((4 - (jsonBuffer.length % 4)) % 4, 0x20)]);
  const binPadded = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4, 0)]);

  const header = Buffer.alloc(12);
  header.write("glTF", 0, "ascii");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonPadded.length + 8 + binPadded.length, 8);
  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonPadded.length, 0);
  jsonHeader.write("JSON", 4, "ascii");
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binPadded.length, 0);
  binHeader.write("BIN\0", 4, "ascii");
  return Buffer.concat([header, jsonHeader, jsonPadded, binHeader, binPadded]);
}
