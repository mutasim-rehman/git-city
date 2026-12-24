import * as T from "three";

/**
 * Pen lines along the hard edges of a solid thing. Every corner of every triangle
 * learns how far it is from each side, but only from sides that are real creases
 * or open edges. The shader then draws a stroke of a true width along them, so
 * the lines sit on the metal and never flicker.
 *
 * Works on triangles that do not share vertices.
 */
export function creaseLines(geo: T.BufferGeometry, { angle = 27, least = 0.05 } = {}): T.BufferGeometry {
  const pos = geo.getAttribute("position"), count = pos.count, faces = Math.floor(count / 3), bend = Math.cos((angle * Math.PI) / 180);
  const p = pos.array as ArrayLike<number>, normal = new Float32Array(faces * 3), tall = new Float32Array(faces * 3);
  // Weld corners that meet, whatever part they belong to.
  const spots = new Map<string, number>(), at = new Int32Array(count), sides = new Map<number, number[]>();
  for (let i = 0; i < count; i++) {
    const key = `${Math.round(p[i * 3]! * 400)},${Math.round(p[i * 3 + 1]! * 400)},${Math.round(p[i * 3 + 2]! * 400)}`;
    let n = spots.get(key);
    if (n === undefined) spots.set(key, (n = spots.size));
    at[i] = n;
  }
  const many = spots.size, edge = (a: number, b: number) => (a < b ? a * many + b : b * many + a);
  for (let f = 0; f < faces; f++) {
    const a = f * 9, ux = p[a + 3]! - p[a]!, uy = p[a + 4]! - p[a + 1]!, uz = p[a + 5]! - p[a + 2]!, vx = p[a + 6]! - p[a]!, vy = p[a + 7]! - p[a + 1]!, vz = p[a + 8]! - p[a + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, area = Math.hypot(nx, ny, nz);
    if (area < 1e-9) continue;
    normal[f * 3] = nx / area; normal[f * 3 + 1] = ny / area; normal[f * 3 + 2] = nz / area;
    for (let k = 0; k < 3; k++) {
      // Side k lies opposite corner k.
      const i = f * 3 + ((k + 1) % 3), j = f * 3 + ((k + 2) % 3), long = Math.hypot(p[i * 3]! - p[j * 3]!, p[i * 3 + 1]! - p[j * 3 + 1]!, p[i * 3 + 2]! - p[j * 3 + 2]!);
      tall[f * 3 + k] = long > 1e-6 ? area / long : 0;
      const key = edge(at[i]!, at[j]!), list = sides.get(key);
      if (list) list.push(f); else sides.set(key, [f]);
    }
  }
  // Distances of 0 to 16 units, in 16 bits each.
  const rim = new Uint16Array(count * 3).fill(65535);
  for (let f = 0; f < faces; f++) {
    if (Math.max(tall[f * 3]!, tall[f * 3 + 1]!, tall[f * 3 + 2]!) < least) continue;
    for (let k = 0; k < 3; k++) {
      const list = sides.get(edge(at[f * 3 + ((k + 1) % 3)]!, at[f * 3 + ((k + 2) % 3)]!)) ?? [];
      const smooth = list.some((o) => o !== f && normal[f * 3]! * normal[o * 3]! + normal[f * 3 + 1]! * normal[o * 3 + 1]! + normal[f * 3 + 2]! * normal[o * 3 + 2]! > bend);
      if (smooth) continue;
      for (let c = 0; c < 3; c++) rim[(f * 3 + c) * 3 + k] = c === k ? Math.min(65535, Math.round(tall[f * 3 + k]! * 4095)) : 0;
    }
  }
  geo.setAttribute("rim", new T.BufferAttribute(rim, 3));
  return geo;
}
/** Multiply the attribute by this in the vertex shader to get units back. */
export const RIM = "0.0002442";

/** `inkCrease(vRim, width)` is 1 on the line. Far away it fades, it never shimmers. */
export const CREASE = /* glsl */ `
float inkCrease(vec3 rim,float wide){
  vec3 px=fwidth(rim)+1e-5;
  vec3 on=(1.-smoothstep(vec3(wide)-px*.5,vec3(wide)+px*.75,rim))*clamp(vec3(wide)*1.6/px,0.,1.);
  return max(on.x,max(on.y,on.z));
}
`;
