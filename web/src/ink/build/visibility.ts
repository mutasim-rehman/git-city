import type { Printed } from "./press";

// Scan indexed geometry once in the worker. Only full quads made of two adjacent
// triangles can cover the view. Never bridge holes in a wall or a stairwell.
export function opaqueFaces(p: Printed, minSide: number) {
  const { position: v, index: t, centre: c } = p,
    faces: number[] = [];
  const limit = minSide * 100;
  for (let i = 0; i + 5 < t.length; i += 3) {
    const a = t[i]! * 4,
      b = t[i + 1]! * 4,
      d = t[i + 5]! * 4;
    if (t[i] !== t[i + 3] || t[i + 2] !== t[i + 4]) continue;
    const k = t[i + 2]! * 4;
    i += 3;
    if (
      Math.max(Math.abs(v[a]! - v[b]!), Math.abs(v[a + 1]! - v[b + 1]!), Math.abs(v[a + 2]! - v[b + 2]!)) < limit ||
      Math.max(Math.abs(v[a]! - v[d]!), Math.abs(v[a + 1]! - v[d + 1]!), Math.abs(v[a + 2]! - v[d + 2]!)) < limit
    )
      continue;
    for (const j of [a, b, k, d]) faces.push(c[0] + v[j]! * 0.01, c[1] + v[j + 1]! * 0.01, c[2] + v[j + 2]! * 0.01);
  }
  return new Float32Array(faces);
}

// Actual mounted positions, including objects extending outside their room.
// Adjacent visible runs can still share a single draw with the original triangle order.
export function roomRanges(p: Printed) {
  const { position: v, index: t, centre: c } = p;
  const ranges = [];
  for (let start = 0; start < t.length;) {
    const cell = v[4 * t[start]! + 3];
    let end = start,
      a = Infinity,
      b = Infinity,
      d = Infinity,
      x = -Infinity,
      y = -Infinity,
      z = -Infinity;
    do {
      for (let j = 0; j < 3; j++) {
        const k = t[end++]! * 4;
        a = Math.min(a, v[k]!);
        b = Math.min(b, v[k + 1]!);
        d = Math.min(d, v[k + 2]!);
        x = Math.max(x, v[k]!);
        y = Math.max(y, v[k + 1]!);
        z = Math.max(z, v[k + 2]!);
      }
    } while (end < t.length && v[4 * t[end]! + 3] === cell);
    ranges.push({
      start,
      count: end - start,
      x: c[0] + (x + a) * 0.005,
      y: c[1] + (y + b) * 0.005,
      z: c[2] + (z + d) * 0.005,
      w: (x - a) * 0.005,
      h: (y - b) * 0.005,
      d: (z - d) * 0.005,
    });
    start = end;
  }
  return ranges;
}
export type Range = ReturnType<typeof roomRanges>[number];
