import * as T from "three";

// Rasterise branching silhouettes once. The lower-left texel is reserved for
// opaque heartwood and the inner canopy, including during the shadow pass.
export function foliageMask(needle: boolean) {
  const size = 256,
    pixels = new Uint8Array(size * size * 4);
  function dab(x: number, y: number, rx: number, ry: number) {
    for (
      let i = Math.max(0, Math.floor(x - rx));
      i <= Math.min(255, x + rx);
      i++
    )
      for (
        let j = Math.max(0, Math.floor(y - ry));
        j <= Math.min(255, y + ry);
        j++
      ) {
        if (((i - x) / rx) ** 2 + ((j - y) / ry) ** 2 < 1)
          pixels[4 * (j * size + i) + 1] = 255;
      }
  }
  function stem(x: number, y: number, u: number, v: number, r: number) {
    const steps = Math.ceil(Math.hypot(x - u, y - v));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        w = r * (1 - 0.65 * t);
      dab(x + t * (u - x), y + t * (v - y), w, w);
    }
  }
  dab(0, 0, 7, 7);
  if (!needle) {
    // A rounded spray of leaves: a full middle that breaks into single leaves.
    for (let i = 0; i < 210; i++) {
      const a = i * 2.39996,
        r = Math.sqrt((i + 0.5) / 210),
        reach = 96 * (0.86 + 0.14 * Math.sin(a * 5 + 0.7));
      const x = 128 + Math.cos(a) * r * reach,
        y = 128 + Math.sin(a) * r * reach * 0.86,
        size = 14 - 4 * r;
      dab(x, y, size * (0.8 + 0.3 * Math.sin(i * 3.1)), size * (0.8 + 0.3 * Math.cos(i * 2.3)));
    }
    for (let i = 0; i < 52; i++) {
      const a = (i / 52) * Math.PI * 2 + 0.2 * Math.sin(i * 4.4),
        r = 97 + 10 * Math.sin(i * 7.9);
      dab(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.86, 8 + 2 * Math.sin(i * 2.7), 7 + 2 * Math.cos(i * 1.9));
    }
  } else {
  stem(128, 0, 128, 244, 6);
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1,
      t = i / 22;
    const x =
      128 + s * (92 * (1 - t ** (needle ? 0.9 : 2)) + 9 * Math.sin(i * 7));
    const y = 7 + t * 213,
      rise = 30 + 18 * Math.cos(3 * i);
    stem(128, y, x, y + rise, 3.8);
    for (let j = 0; j < 18; j++) {
      const f = j / 18,
        a = 128 + (x - 128) * f,
        b = y + rise * f;
      const w = 3.5 + 3 * Math.cos(j * 4 + i);
      if (needle)
        stem(a, b, a + s * (6 + w), b + (j % 2 ? 1 : -1) * (18 + w), 2.2);
    }
  }
  }
  const tex = new T.DataTexture(pixels, size, size);
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Leaf sprays set around the crown at mixed angles. Their normals point outward,
// so light rolls over the whole tree instead of flickering card by card.
function sprays() {
  const p: number[] = [],
    uv: number[] = [],
    normals: number[] = [];
  const out = new T.Vector3(),
    face = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3(),
    q = new T.Vector3();
  const count = 38;
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 1.72,
      a = i * 2.39996,
      d = Math.sqrt(Math.max(0, 1 - y * y));
    out.set(Math.cos(a) * d, y, Math.sin(a) * d);
    face
      .set(Math.sin(i * 12.9), 0.35 * Math.sin(i * 4.7), Math.cos(i * 7.3))
      .multiplyScalar(0.85)
      .add(out)
      .normalize();
    side.set(face.z, 0, -face.x).normalize();
    up.crossVectors(face, side);
    const size = 0.185 + 0.04 * Math.sin(i * 5.1),
      reach = 0.345 + 0.05 * Math.sin(i * 3.3 + 1);
    for (const [s, f] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      q.copy(out)
        .multiplyScalar(reach)
        .multiply(new T.Vector3(1.05, 0.88, 1.05))
        .addScaledVector(side, s * size)
        .addScaledVector(up, f * size);
      p.push(q.x, q.y, q.z);
      uv.push(0.5 + s * 0.49, 0.5 + f * 0.49);
      q.normalize().lerp(out, 0.5);
      normals.push(q.x, q.y + 0.18, q.z);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  g.normalizeNormals();
  return g;
}

// Fixed in the tree's local frame. The sloping branches expose gaps between
// whorls, unlike billboards that turn with the player.
export function boughs(pine: boolean) {
  if (!pine) return sprays();
  const p: number[] = [],
    uv: number[] = [],
    normals: number[] = [];
  const count = 32;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count,
      a = i * 2.39996,
      x = Math.cos(a),
      z = Math.sin(a);
    const y = t * 1.91 - 0.91,
      d = Math.sqrt(1 - y * y);
    const radius = pine
      ? (0.53 - 0.42 * t) * (0.9 + 0.15 * Math.cos(4 * i))
      : 0.487 + 0.046 * Math.cos(3 * i);
    const spread = pine ? radius * 0.5 : 0.143;
    const tilt = Math.sin(i * 9) * spread * 0.65;
    for (const [s, f] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      const u = pine ? radius * f : (0.24 + (radius - 0.24) * f) * d;
      const h = pine
        ? -0.39 + 0.81 * t + f * (0.07 * t - 0.13 * (1 - t))
        : (0.24 + (radius - 0.24) * f) * y;
      p.push(x * u - s * spread * z, h + tilt * s, z * u + s * spread * x);
      uv.push(0.5 + s * 0.49, 0.01 + 0.98 * f);
      normals.push(x * 0.72, pine ? 0.8 : y * 0.54 + 0.43, z * 0.72);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  g.normalizeNormals();
  return g;
}
