import * as T from "three";
import { GROUND, STOREY, massing, towerTiers } from "@/lib/city/massing";
import type { PositionedBuilding } from "@/lib/types";
import { bendState, bentSpot } from "./bend";

/**
 * What the houses in front hide. Before each picture the houses near the reader are
 * turned into one roof line across the view. Anything that lies wholly below the roof
 * line in front of it cannot be seen, so it is not drawn. A street shows a few rows of
 * houses, not the whole city behind them.
 *
 * It stays on the safe side: a house counts a little smaller than it is, and a thing is
 * only left out when every column of the picture it touches is covered.
 */
const COLUMNS = 512, LEVELS = 26, REACH = 760, SIDES = 16, NEAR = 0.6;
/** Roof lines are kept for these distances. A thing is compared with the last one that lies in front of it. */
const FIRST = 12, GROW = 1.185, STEPS = 1 / Math.log(GROW);
const lines = new Float32Array(LEVELS * COLUMNS);
const first = new Int32Array(LEVELS), next = new Int32Array(1 << 15), part = new Float32Array((1 << 15) * 6);

/** Curtains from corner to corner through every house: x, z and roof at both ends, where they are drawn. */
let walls = new Float32Array(0);
/** The plot each group of curtains belongs to: x, z, reach, first curtain, last curtain. */
let plots = new Float32Array(0);
const spot = { x: 0, y: 0, z: 0 };
const eye = { x: 0, y: 0, z: 0, fx: 0, fz: -1, wide: 1, on: false };

/** The houses of the city. Call it again when they change. */
export function setHouses(buildings: Pick<PositionedBuilding, "x" | "z" | "width" | "depth" | "floors" | "sectorId" | "architecture">[]) {
  const w: number[] = [], p: number[] = [];
  /** Middle, half sizes and roof. Both diagonals of a box together show its full width from every side. */
  const add = (x: number, z: number, hw: number, hd: number, top: number) => {
    const a = hw - 0.35, b = hd - 0.35;
    if (a < 1 || b < 1) return;
    const n = Math.max(1, Math.ceil(Math.hypot(a, b) / 13));
    for (const e of [-1, 1])
      for (let i = 0; i < n; i++)
        for (const k of [i, i + 1]) { const t = (k / n) * 2 - 1, at = bentSpot(x + a * t, z + b * t * e, spot); w.push(at.x, at.z, top + at.y); }
  };
  for (const b of buildings) {
    const m = massing(b), from = w.length / 6, d = m.d / 2, h = m.houses;
    // Houses side by side act as one wall up to the lowest roof among them.
    h.forEach((low, i) => {
      let l = i, r = i;
      while (l > 0 && h[l - 1]!.storeys >= low.storeys) l--;
      while (r < h.length - 1 && h[r + 1]!.storeys >= low.storeys) r++;
      if (h.slice(l, i).some((o) => o.storeys === low.storeys)) return;
      const west = h[l]!.x - h[l]!.w / 2, east = h[r]!.x + h[r]!.w / 2;
      add(b.x + (west + east) / 2, b.z, (east - west) / 2, d, GROUND + low.storeys * STOREY - 0.6);
    });
    if (m.tower) {
      const t = m.tower;
      let up = GROUND + t.from * STOREY;
      for (const tier of towerTiers(t.storeys)) { up += tier.storeys * STOREY; add(b.x + t.x, b.z + t.z, (t.w / 2) * tier.scale, (t.d / 2) * tier.scale, up - 1); }
    }
    const at = bentSpot(b.x, b.z, spot);
    p.push(at.x, at.z, Math.hypot(m.w, m.d) / 2 + 3, from, w.length / 6);
  }
  walls = Float32Array.from(w);
  plots = Float32Array.from(p);
}

/** The edge of a thing on the ground, where it is drawn, and the height of its top. */
export type Outline = Float32Array;
export function outline({ min, max }: { min: { x: number; z: number }; max: { x: number; y: number; z: number } }): Outline {
  const o = new Float32Array(SIDES * 2 + 1), n = SIDES / 4;
  let lift = -1e9;
  for (let i = 0; i < SIDES; i++) {
    const side = Math.floor(i / n), t = (i % n) / n, x = [t, 1, 1 - t, 0][side]!, z = [0, t, 1, 1 - t][side]!;
    const at = bentSpot(min.x + (max.x - min.x) * x, min.z + (max.z - min.z) * z, spot);
    o[i * 2] = at.x;
    o[i * 2 + 1] = at.z;
    lift = Math.max(lift, at.y);
  }
  o[SIDES * 2] = max.y + lift + 0.5;
  return o;
}

/** Raises the roof line at one distance to the roof between two points. Only columns that are fully covered count. */
function curtain(line: number, ua: number, sa: number, ub: number, sb: number) {
  if (ua > ub) { [ua, ub] = [ub, ua]; [sa, sb] = [sb, sa]; }
  const w = COLUMNS / (2 * eye.wide), from = Math.max(0, Math.ceil((ua + eye.wide) * w)), to = Math.min(COLUMNS, Math.floor((ub + eye.wide) * w)), run = (sb - sa) / (ub - ua || 1), low = Math.min(0, run / w);
  for (let c = from; c < to; c++) {
    const s = sa + run * (c / w - eye.wide - ua) + low;
    if (s > lines[line + c]!) lines[line + c] = s;
  }
}

const way = new T.Vector3();
/** Draws the roof line for this camera. Call it once before each picture, when the bend is set. */
export function raiseHorizon(camera: T.Camera) {
  eye.on = false;
  const bend = bendState.value, lens = camera as T.PerspectiveCamera;
  if (bend[7]! < 1 || !walls.length || !lens.isPerspectiveCamera) return;
  // Test builds can ask for everything, to prove that nothing visible is missing.
  if (process.env.NEXT_PUBLIC_RENDER_TEST === "1" && typeof window !== "undefined" && (window as Window & { __all?: boolean }).__all) return;
  const e = camera.matrixWorld.elements;
  way.set(-e[8]!, -e[9]!, -e[10]!);
  const flat = Math.hypot(way.x, way.z);
  if (flat < 0.35) return;
  const fx = way.x / flat, fz = way.z / flat;
  // The widest direction in the picture, to either side of the way we look.
  const v = Math.tan((lens.fov * Math.PI) / 360) / (lens.zoom || 1), h = v * lens.aspect;
  let wide = 0;
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const x = way.x + i * h * e[0]! + j * v * e[4]!, z = way.z + i * h * e[2]! + j * v * e[6]!, ahead = x * fx + z * fz;
    if (ahead < 0.2) return;
    wide = Math.max(wide, Math.abs(z * fx - x * fz) / ahead);
  }
  const at = bentSpot(e[12]!, e[14]!, spot), cos = bend[4]!, sin = bend[5]!;
  eye.x = at.x; eye.z = at.z; eye.y = e[13]! + at.y;
  // The bent world is turned to face the way we look. Here the view is turned back instead.
  eye.fx = fx * cos - fz * sin; eye.fz = fz * cos + fx * sin;
  eye.wide = wide * 1.01;
  eye.on = true;

  // Sort the curtains by how far from us they reach.
  first.fill(-1);
  const gx = eye.fx, gz = eye.fz;
  let n = 0;
  for (let i = 0; i < plots.length; i += 5) {
    const x = plots[i]! - eye.x, z = plots[i + 1]! - eye.z, r = plots[i + 2]!, d = x * gx + z * gz;
    // A house we stand in is no guide to what is outside.
    if (d < -r || d > REACH || Math.abs(z * gx - x * gz) > (d + r) * eye.wide + r * 1.6 || x * x + z * z < 36) continue;
    for (let k = plots[i + 3]! * 6, end = plots[i + 4]! * 6; k < end && n < next.length; k += 6) {
      const ax = walls[k]! - eye.x, az = walls[k + 1]! - eye.z, bx = walls[k + 3]! - eye.x, bz = walls[k + 4]! - eye.z;
      let da = ax * gx + az * gz, db = bx * gx + bz * gz, pa = az * gx - ax * gz, pb = bz * gx - bx * gz, ha = walls[k + 2]! - eye.y, hb = walls[k + 5]! - eye.y;
      if (da < NEAR && db < NEAR) continue;
      if (da < NEAR) { const t = (NEAR - da) / (db - da); pa += (pb - pa) * t; ha += (hb - ha) * t; da = NEAR; }
      else if (db < NEAR) { const t = (NEAR - db) / (da - db); pb += (pa - pb) * t; hb += (ha - hb) * t; db = NEAR; }
      const level = Math.max(0, Math.ceil(Math.log(Math.max(da, db) / FIRST) * STEPS));
      if (level >= LEVELS) continue;
      const q = n * 6;
      part[q] = pa / da; part[q + 1] = ha / da; part[q + 2] = pb / db; part[q + 3] = hb / db;
      next[n] = first[level]!;
      first[level] = n++;
    }
  }
  for (let l = 0; l < LEVELS; l++) {
    const line = l * COLUMNS;
    if (l) lines.copyWithin(line, line - COLUMNS, line);
    else lines.fill(-1e9, 0, COLUMNS);
    for (let k = first[l]!; k >= 0; k = next[k]!) curtain(line, part[k * 6]!, part[k * 6 + 1]!, part[k * 6 + 2]!, part[k * 6 + 3]!);
  }
}

/** Is this thing wholly behind the houses in front of it? `beside` is the answer for things to the left or right of the picture. */
export function hidden(o: Outline, beside = true) {
  if (!eye.on) return false;
  let near = 1e9, far = 0, u0 = 1e9, u1 = -1e9;
  for (let i = 0; i < SIDES * 2; i += 2) {
    const x = o[i]! - eye.x, z = o[i + 1]! - eye.z, d = x * eye.fx + z * eye.fz;
    if (d < FIRST + 1) return false;
    const u = (z * eye.fx - x * eye.fz) / d;
    if (d < near) near = d;
    if (d > far) far = d;
    if (u < u0) u0 = u;
    if (u > u1) u1 = u;
  }
  // Between the points an edge swells a little in the bent world.
  near -= 1; far += 1;
  const swell = 1.2 / near, up = o[SIDES * 2]! - eye.y, s = up / (up > 0 ? near : far) + 0.002, w = COLUMNS / (2 * eye.wide);
  const line = Math.min(LEVELS - 1, Math.floor(Math.log(near / FIRST) * STEPS)) * COLUMNS;
  const from = Math.max(0, Math.floor((u0 - swell + eye.wide) * w)), to = Math.min(COLUMNS - 1, Math.floor((u1 + swell + eye.wide) * w));
  if (from > to) return beside;
  for (let c = from; c <= to; c++) if (lines[line + c]! < s) return false;
  return true;
}
