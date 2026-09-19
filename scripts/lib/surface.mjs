/**
 * A triangle surface that can be built smooth or flat. Smooth welds vertices at the same point and
 * averages the face normals into them, which is what makes a lofted body read as a curved shell
 * rather than a stack of facets; flat keeps every corner separate, which is what a wing endplate
 * or a machined face wants.
 */
export class Surface {
  constructor(smooth = true) {
    this.smooth = smooth;
    this.positions = [];
    this.normals = [];
    this.indices = [];
    this.lookup = new Map();
  }

  vertex(p) {
    if (!this.smooth) {
      const index = this.positions.length / 3;
      this.positions.push(p[0], p[1], p[2]);
      this.normals.push(0, 0, 0);
      return index;
    }
    const key = `${p[0].toFixed(4)}|${p[1].toFixed(4)}|${p[2].toFixed(4)}`;
    const found = this.lookup.get(key);
    if (found !== undefined) return found;
    const index = this.positions.length / 3;
    this.positions.push(p[0], p[1], p[2]);
    this.normals.push(0, 0, 0);
    this.lookup.set(key, index);
    return index;
  }

  point(index) {
    return [this.positions[index * 3], this.positions[index * 3 + 1], this.positions[index * 3 + 2]];
  }

  tri(a, b, c) {
    const pa = this.point(a);
    const pb = this.point(b);
    const pc = this.point(c);
    const u = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]];
    const v = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    // Weighting by the cross product's length weights by area, so a sliver never skews a normal.
    for (const index of [a, b, c]) {
      this.normals[index * 3] += n[0];
      this.normals[index * 3 + 1] += n[1];
      this.normals[index * 3 + 2] += n[2];
    }
    this.indices.push(a, b, c);
  }

  quad(a, b, c, d) {
    const ia = this.vertex(a);
    const ib = this.vertex(b);
    const ic = this.vertex(c);
    const id = this.vertex(d);
    this.tri(ia, ib, ic);
    this.tri(ia, ic, id);
  }

  triangle(a, b, c) {
    this.tri(this.vertex(a), this.vertex(b), this.vertex(c));
  }

  finish() {
    const normals = new Float32Array(this.normals.length);
    for (let i = 0; i < this.normals.length; i += 3) {
      const length = Math.hypot(this.normals[i], this.normals[i + 1], this.normals[i + 2]) || 1;
      normals[i] = this.normals[i] / length;
      normals[i + 1] = this.normals[i + 1] / length;
      normals[i + 2] = this.normals[i + 2] / length;
    }
    return { positions: new Float32Array(this.positions), normals, indices: new Uint32Array(this.indices) };
  }
}

/** Skins a run of equally-sized rings into a tube, with optional flat caps at each end. */
export function loft(surface, rings, { capStart = false, capEnd = false } = {}) {
  const count = rings[0].length;
  for (let i = 0; i < rings.length - 1; i += 1) {
    for (let j = 0; j < count; j += 1) {
      const k = (j + 1) % count;
      surface.quad(rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k]);
    }
  }
  if (capStart) fan(surface, rings[0], true);
  if (capEnd) fan(surface, rings[rings.length - 1], false);
}

/** Closes a ring with a triangle fan about its centre. */
export function fan(surface, ring, reverse) {
  const centre = ring.reduce((sum, p) => [sum[0] + p[0] / ring.length, sum[1] + p[1] / ring.length, sum[2] + p[2] / ring.length], [0, 0, 0]);
  for (let j = 0; j < ring.length; j += 1) {
    const k = (j + 1) % ring.length;
    if (reverse) surface.triangle(centre, ring[k], ring[j]);
    else surface.triangle(centre, ring[j], ring[k]);
  }
}

/** A NACA four-digit symmetric half-thickness at a fraction of the chord. */
export function naca(t, fraction) {
  const x = Math.min(Math.max(fraction, 0), 1);
  return 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
}

/** Rotates a point about the z axis, used to pitch a wing about its leading edge. */
export function pitch([x, y, z], angleDeg, originX, originY) {
  const a = (angleDeg * Math.PI) / 180;
  const dx = x - originX;
  const dy = y - originY;
  return [originX + dx * Math.cos(a) - dy * Math.sin(a), originY + dx * Math.sin(a) + dy * Math.cos(a), z];
}
