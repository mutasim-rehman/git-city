/**
 * What people on foot walk round: parked cars, kiosks, benches, carts and pots.
 * `space.block` only knows houses and trees, and the boxes that stop a car lie in
 * `space.physical`. Loose things stop nobody's car, so they are in neither.
 */
import type { Space } from "@/game/airspace";
import type { Box } from "@/game/physics/Footprints";
import { LOOSE, type Prop } from "@/lib/city/dressing";
import { spot } from "@/lib/city/junctions";
import { stage, type Beat, type Soul } from "@/lib/city/streetlife";

/** Something in the way: a turned box of half size `w` by `d` with round edges of radius `r`. A round thing is all edge. */
export interface Hurdle { x: number; z: number; w: number; d: number; /** Cosine and sine of the turn. */ c: number; s: number; r: number; /** Foot and top. */ y: number; top: number; /** A parked car or a cart: nobody sits in it. */ car: boolean }

const { abs, cos, floor, hypot, max, min, sin } = Math;
/** Squares are small, so a person looks at a handful of things. */
const CELL = 16, MARGIN = 2, cellOf = (x: number, z: number) => floor(x / CELL) * 4096 + floor(z / CELL);
/** Seconds until a square looks again at what stands on it: parts of the city arrive late, and lamps get knocked down. */
const FRESH = 4;

const boxed = new WeakMap<Box, Hurdle>();
function ofBox(b: Box) {
  let h = boxed.get(b);
  if (!h) boxed.set(b, (h = { x: b.x, z: b.z, w: b.w, d: b.d, c: cos(b.yaw), s: sin(b.yaw), r: 0, y: b.y, top: b.y + b.h, car: b.kind === "npc" }));
  return h;
}
export const round = (x: number, z: number, r: number, y = 0.1): Hurdle => ({ x, z, w: 0, d: 0, c: 1, s: 0, r, y, top: y + 2, car: false });
const flat = (b: Box) => b.kind === "terrain" || b.kind === "road" || b.kind === "trigger" || b.kind === "player";
/** A kerb is stepped over, and an arch is passed under. */
const inWay = (h: Hurdle, level: number) => h.y < level + 2 && h.top > level + 0.35;

let loose = new Map<number, Hurdle[]>(), known = -1;
/** The loose things of the street by square. Filed again when the street is laid out again. */
function scattered() {
  if (known === stage.version) return loose;
  known = stage.version;
  loose = new Map();
  for (const p of stage.props) {
    const r = LOOSE[p.kind];
    if (!r) continue;
    const h = round(p.x, p.z, r, p.y), e = r + MARGIN;
    h.car = p.kind === "cart";
    for (let i = floor((p.x - e) / CELL); i <= floor((p.x + e) / CELL); i++) for (let j = floor((p.z - e) / CELL); j <= floor((p.z + e) / CELL); j++) {
      const k = i * 4096 + j, l = loose.get(k);
      if (l) l.push(h); else loose.set(k, [h]);
    }
  }
  return loose;
}

/** How far a spot is from the edge of something. Below 0 it lies inside. */
export function gapTo(h: Hurdle, x: number, z: number) {
  const dx = x - h.x, dz = z - h.z, u = abs(dx * h.c - dz * h.s) - h.w, v = abs(dx * h.s + dz * h.c) - h.d;
  return (u > 0 || v > 0 ? hypot(max(0, u), max(0, v)) : max(u, v)) - h.r;
}

interface Square { list: Hurdle[]; until: number; version: number }
const squares = new WeakMap<Space, Map<number, Square>>();
/** Everything near a spot. The list is kept for a few seconds, so asking costs nothing. */
function around(space: Space, x: number, z: number, now: number) {
  let all = squares.get(space);
  if (!all) squares.set(space, (all = new Map()));
  const k = cellOf(x, z), old = all.get(k);
  if (old && old.version === stage.version && now < old.until && now > old.until - FRESH - 1) return old.list;
  const list = [...(scattered().get(k) ?? [])], mx = (floor(x / CELL) + 0.5) * CELL, mz = (floor(z / CELL) + 0.5) * CELL;
  for (const b of space.physical.at(x, z) ?? []) if (!flat(b) && gapTo(ofBox(b), mx, mz) < CELL * 0.71 + MARGIN) list.push(ofBox(b));
  if (all.size > 600) all.clear();
  all.set(k, { list, until: now + FRESH, version: stage.version });
  return list;
}

/** The way out of everything that a person with radius `r` touches at a spot. All zero when nothing does. Used again by the next call. */
const out = { x: 0, z: 0 };
export function wayOut(list: Hurdle[], x: number, z: number, r: number, level: number, own?: { x: number; z: number }, cars = false) {
  let px = x, pz = z;
  // Leaving one thing can lead into the next.
  for (let k = 0; k < 3; k++) {
    let free = true;
    for (const h of list) {
      if (!inWay(h, level) || (cars && !h.car) || (own && h.x === own.x && h.z === own.z)) continue;
      const dx = px - h.x, dz = pz - h.z, a = dx * h.c - dz * h.s, b = dx * h.s + dz * h.c, sa = a < 0 ? -1 : 1, sb = b < 0 ? -1 : 1, u = abs(a) - h.w, v = abs(b) - h.d, R = h.r + r;
      if (u >= R || v >= R) continue;
      let ma = 0, mb = 0;
      if (h.w === 0 || (u > 0 && v > 0)) {
        // Round things, and the corners of a box.
        const l = hypot(u, v);
        if (l >= R) continue;
        ma = l > 1e-3 ? (sa * u * (R - l)) / l : R; mb = l > 1e-3 ? (sb * v * (R - l)) / l : 0;
      } else if (u > v) ma = sa * (R - u);
      else mb = sb * (R - v);
      px += ma * h.c + mb * h.s; pz += mb * h.c - ma * h.s;
      free = false;
    }
    if (free) break;
  }
  out.x = px - x; out.z = pz - z;
  return out;
}
/** The same for somebody who walks about: finds what is near by itself. `now` is a clock in seconds, and with `cars` only cars and carts count. */
export const evade = (space: Space, x: number, z: number, r: number, level: number, now: number, cars = false) => wayOut(around(space, x, z, now), x, z, r, level, undefined, cars);

/**
 * The people who belong to the things in the street, in squares of `size`. Whoever
 * would stand in a parked car steps out of it. Sellers and those who sit stay where
 * they are, and customers may touch the cart they came for.
 */
export function company(space: Space, props: Prop[], gather: (p: Prop) => Soul[], size = 64) {
  const squares = new Map<number, Soul[]>();
  for (const p of props) for (const s of gather(p)) {
    if (s.pose !== 1 && s.pose !== 7) {
      const o = wayOut(around(space, s.x, s.z, 0), s.x, s.z, 0.3, s.y, p);
      // Too far from the cart to belong to it any more: better nobody than somebody lost.
      if (hypot(o.x, o.z) > 1.8) continue;
      s.x += o.x; s.z += o.z;
    }
    if (space.block(s.x, s.z, 0.18, s.y + 2.2) > s.y + 0.9 && !s.dry && s.pose !== 1) continue;
    const k = floor(s.x / size) * 4096 + floor(s.z / size), l = squares.get(k);
    if (l) l.push(s); else squares.set(k, [s]);
  }
  return squares;
}

/** Everything and everybody in the way on one stretch of pavement, collected once. `people` comes from `company`. */
export function beside(space: Space, b: Beat, people: Map<number, Soul[]>, size = 64): Hurdle[] {
  const found = new Set<Hurdle>(), boxes = new Set<ReturnType<Space["physical"]["at"]>>(), crowds = new Set<Soul[]>(), scatter = scattered();
  for (let s = b.from; ; s = min(b.to, s + 8)) {
    for (const o of [0.8, 8.5]) {
      const [x, , z] = spot(b.street, s, b.side * (b.street.hw + o));
      for (const h of scatter.get(cellOf(x, z)) ?? []) found.add(h);
      boxes.add(space.physical.at(x, z));
      const l = people.get(floor(x / size) * 4096 + floor(z / size));
      if (l) crowds.add(l);
    }
    if (s >= b.to) break;
  }
  // Only what can reach the band of the pavement counts.
  const [ax, , az] = spot(b.street, b.from, b.side * b.street.hw), [bx, , bz] = spot(b.street, b.to, b.side * b.street.hw), e = 14, x0 = min(ax, bx, b.x) - e, x1 = max(ax, bx, b.x) + e, z0 = min(az, bz, b.z) - e, z1 = max(az, bz, b.z) + e;
  for (const set of boxes) for (const q of set ?? []) if (!flat(q) && q.x + q.w + q.d > x0 && q.x - q.w - q.d < x1 && q.z + q.w + q.d > z0 && q.z - q.w - q.d < z1) found.add(ofBox(q));
  const all = [...found].filter((h) => inWay(h, 0.1));
  for (const l of crowds) for (const p of l) if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) all.push(round(p.x, p.z, SHOULDER));
  return all;
}
/** How many solid things there are about a pavement. It grows while the city loads. */
export function solids(space: Space, b: Beat) {
  let n = 0;
  for (let k = 0; k < 5; k++) { const [x, , z] = spot(b.street, b.from + ((b.to - b.from) * k) / 4, b.side * (b.street.hw + 3)); n += space.physical.at(x, z)?.size ?? 0; }
  return n;
}
/** How much room somebody takes who stands still. */
export const SHOULDER = 0.45;
