/**
 * Who is out on the street, and why. Nobody is scattered at random: a cart has a
 * vendor and customers, a bench has sitters, friends stop to talk, people look
 * into shops, and the rest walk along a lane that bends round whatever and whoever
 * stands on the pavement. Walkers keep their distance, so nobody walks through
 * anybody. Plain data only, so it can be tested without a browser.
 */
import { spot, streets, type Street } from "./junctions";
import { WORLD_DESTINATIONS } from "./landUse";
import { mohalla } from "./mohalla";
import { cityRoads } from "./sound";
import { urban } from "./relief";
import type { Prop, PropKind } from "./dressing";
import type { Hurdle } from "@/game/world/obstacles";

type Look = "kameez" | "sadri" | "elder" | "dupatta" | "braid" | "youth" | "office" | "worker" | "child";
/** Someone who stays in one place. `dry` people are under a roof and ignore the rain. */
export interface Soul { x: number; y: number; z: number; yaw: number; pose: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; seed: number; look?: Look; dry?: boolean; /** Pushed aside by a car. */ dx: number; dz: number }
export interface Walker {
  seed: number; lane: 0 | 1; s: number; way: 1 | -1; pace: number; v: number; phase: number; facing: number; dx: number; dz: number; pose: 0 | 3 | 5 | 6;
  /** Among those on the move. */
  going: boolean;
  /** Seconds left of standing still beside the lane. */
  pause: number;
  /** Out together: this person walks beside them. */
  friend?: Walker;
  /** 1 when the pavement is too narrow for two and the friend falls in behind. */
  tuck: number; blocked?: boolean;
  /** Where they are now: how far out from the kerb, the place itself, the way they look and how fast they move. */
  o: number; x: number; z: number; aim: number; speed: number;
  /** The part of the pavement they walk on. */
  run: Run;
}
/** A part of a pavement that can be walked from end to end. Those on the move go round it in one loop, each one behind the next. */
export interface Run { from: number; to: number; loop: Walker[] }
/** One stretch of pavement between two corners. */
export interface Beat { street: Street; side: 1 | -1; from: number; to: number; x: number; z: number; crowd: number; seed: number; market: boolean; /** In the old quarter, where people sit out rather than shop. */ home: boolean; ready?: { lanes: [Float32Array, Float32Array]; /** Where there is room for a second person beside the lane. */ room: [Uint8Array, Uint8Array]; walkers: Walker[]; souls: Soul[]; runs: Run[] } }

const { abs, atan2, cos, exp, floor, max, min, sin, PI } = Math;
const rnd = (n: number) => { const v = sin(n * 91.7 + 13.1) * 43758.5453; return v - floor(v); };
/** Distance between two samples of a walking lane. */
const STEP = 1.25;
/** Nobody comes closer than this to the one in front. */
export const ROOM = 1.45;

/** What the street props looked like when they were last laid out. */
export const stage = { props: [] as Prop[], version: 0 };
export function setStage(props: Prop[]) {
  stage.props = props;
  stage.version++;
}

type Place = [x: number, z: number, yaw: number, pose: Soul["pose"], chance: number, look?: Look, dry?: boolean];
const TO_ROAD = 0, TO_WALL = PI, LEFT = -PI / 2, RIGHT = PI / 2;
/** Places round each kind of prop. The road is towards +z. */
const ROUND: Partial<Record<PropKind, Place[]>> = {
  cart: [[1.95, -0.3, LEFT, 7, 1, "kameez"], [-0.55, -1.75, TO_ROAD, 0, 0.75], [0.6, -1.8, TO_ROAD + 0.2, 4, 0.5], [-1.5, -1.6, 0.7, 3, 0.25]],
  chai: [[-0.45, -1.15, TO_ROAD, 7, 1, "kameez", true], [-0.8, 1.75, TO_WALL, 2, 0.8], [0.5, 1.8, TO_WALL + 0.35, 0, 0.75], [2.75, 0.5, LEFT, 4, 0.5], [3.1, -0.7, LEFT - 0.4, 2, 0.45, "elder"]],
  kiosk: [[0.55, 2.15, TO_WALL, 0, 0.6], [-0.75, 2.25, TO_WALL + 0.3, 2, 0.45]],
  shelter: [[-1.5, 0.1, TO_ROAD, 1, 0.7, undefined, true], [0.55, 0.1, TO_ROAD, 1, 0.6, undefined, true], [1.7, 0.75, TO_ROAD - 0.3, 3, 0.7, undefined, true], [-0.4, 1.15, TO_ROAD + 0.4, 5, 0.5]],
  bench: [[-0.72, 0.02, TO_ROAD, 1, 0.75], [0.62, 0.02, TO_ROAD, 1, 0.6]],
  charpai: [[-0.75, 0.2, TO_ROAD, 1, 0.9, "elder"], [0.5, 0.22, TO_ROAD + 0.2, 1, 0.7], [1.9, 0.9, LEFT - 0.7, 2, 0.45, "sadri"]],
  cloth: [[2.0, 0.2, LEFT + 0.4, 4, 1], [-0.5, -1.45, TO_ROAD, 0, 0.8, "dupatta"], [0.6, -1.5, TO_ROAD - 0.2, 2, 0.6, "braid"]],
  kites: [[1.9, -0.2, LEFT, 5, 1, "kameez"], [-0.4, -1.5, TO_ROAD, 8, 0.8, "child"], [0.5, -1.55, TO_ROAD, 0, 0.6, "child"]],
  matkas: [[-1.5, -0.3, RIGHT, 5, 0.6, "elder"]],
  crates: [[1.5, -0.4, LEFT, 7, 0.5, "kameez"]],
  tyres: [[1.5, -0.7, LEFT - 0.5, 7, 0.8, "worker"]],
  motorbike: [[1.25, -0.5, LEFT + 0.6, 3, 0.45, "youth"]],
  seat: [[0, 1.38, TO_ROAD, 1, 0.85, "elder"], [1.2, 0.7, 1.05, 1, 0.6, "sadri"], [-1.2, 0.7, -1.05, 1, 0.55], [0.7, 2.75, TO_WALL + 0.25, 2, 0.35], [1.36, -0.24, 1.75, 1, 0.3, "dupatta"]],
  ring: [[0, 2.36, TO_ROAD, 1, 0.9, "elder"], [0.95, 2.16, 0.42, 1, 0.8, "elder"], [-1.9, 1.4, -0.94, 1, 0.7], [2.2, 0.85, 1.2, 1, 0.6, "sadri"], [-2.36, -0.1, LEFT, 1, 0.45, "dupatta"], [0.6, 3.9, TO_WALL + 0.1, 2, 0.6, "youth"]],
  pump: [[0.1, 1.72, TO_WALL, 7, 0.9, "child"], [-0.12, -1.5, TO_ROAD, 7, 0.75, "youth"], [1.7, 0.9, LEFT, 0, 0.55, "braid"]],
  goats: [[2.6, 1.3, TO_WALL + 0.5, 7, 0.75, "child"], [-2.1, 0.3, RIGHT, 5, 0.6, "elder"]],
  wicket: [[1.0, 0.24, RIGHT, 7, 1, "child"], [8.9, 0, LEFT, 8, 1, "child"], [-1.15, 0.1, RIGHT, 7, 0.85, "child"], [5.6, 1.5, LEFT - 0.4, 4, 0.7, "child"], [3.4, -2.3, TO_ROAD, 5, 0.6, "elder"]],
  hopscotch: [[-0.5, 0, RIGHT, 8, 0.95, "child"], [2.7, 0.9, LEFT, 2, 0.75, "braid"], [2.9, -0.5, LEFT + 0.3, 4, 0.7, "child"]],
};
/** The people who belong to one prop. */
export function gather(p: Prop): Soul[] {
  const at = ROUND[p.kind];
  if (!at) return p.kind === "tables" ? atTable(p) : [];
  const c = cos(p.yaw), s = sin(p.yaw);
  return at.flatMap(([x, z, yaw, pose, chance, look, dry], i): Soul[] => {
    const seed = p.seed * 13 + i * 7 + floor(abs(p.x) * 3 + abs(p.z));
    if (rnd(seed) > chance) return [];
    return [{ x: p.x + x * c + z * s, y: p.y, z: p.z - x * s + z * c, yaw: p.yaw + yaw + (rnd(seed + 1) - 0.5) * 0.35, pose, seed, look: look && rnd(seed + 2) < 0.8 ? look : undefined, dry, dx: 0, dz: 0 }];
  });
}
function atTable(p: Prop): Soul[] {
  // The stools stand on a ring; the seed that turned them is the same one the prop uses.
  const v = p.seed % 12, c = cos(p.yaw), s = sin(p.yaw), out: Soul[] = [];
  for (let i = 0; i < 3; i++) {
    const seed = p.seed * 11 + i * 5 + floor(abs(p.x) + abs(p.z)), a = i * 2.1 + v, x = sin(a) * 1.2, z = cos(a) * 1.2;
    if (rnd(seed) < 0.72) out.push({ x: p.x + x * c + z * s, y: p.y, z: p.z - x * s + z * c, yaw: p.yaw + a + PI, pose: 1, seed, dx: 0, dz: 0 });
  }
  return out;
}

/** Walkers for every 100 units of pavement. */
const BUSY: Record<string, number> = { commercial: 44, avenue: 20, arterial: 11, collector: 7, service: 9, residential: 5.5 };
/** Where everybody comes: beside the cinema, the markets and the food street, and all along the bazaar street between the avenue and the cinema. */
const DRAW = WORLD_DESTINATIONS.filter((d) => ["cinema", "markaz", "night_market", "bazaar"].includes(d.archetype));
const lively = (r: Street, x: number, z: number) => r.id === "1h-3" || DRAW.some((d) => Math.hypot(d.x - x, d.z - z) < d.radius + 45);
/** Every stretch of pavement in the city. */
export function beats(): Beat[] {
  const net = streets(), classes = new Map(cityRoads().map((r) => [r.id, r.roadClass])), out: Beat[] = [];
  for (const r of net.streets) {
    if (r.surface !== "city" || r.ring || r.id.startsWith("pier") || r.id.startsWith("span")) continue;
    const road = classes.get(r.id) ?? "residential", sector = Number.isNaN(Number(r.id[0])) ? 0 : Number(r.id[0]);
    for (const side of [-1, 1] as const)
      net.visible(r, side * (r.hw + 1.2), 1.5).forEach(([from, to], i) => {
        if (to - from < 12) return;
        const [x, , z] = spot(r, (from + to) / 2, side * (r.hw + 7)), home = mohalla(x, z), full = lively(r, x, z);
        if (urban(x, z) >= -4) return;
        out.push({ street: r, side, from: from + 1.5, to: to - 1.5, x, z, crowd: max(full ? 38 : 0, (BUSY[road] ?? 4) * (home ? 1.35 : sector === 2 ? 1.5 : sector === 1 ? 1.2 : 1)), seed: r.index * 97 + i * 13 + (side > 0 ? 5 : 0), market: full || road === "commercial" || (sector === 2 && !home), home });
      });
  }
  return out;
}

/** Across a pavement people can walk on these lines: the first one's distance from the kerb, the step to the next, and how many. */
const EDGE = 0.8, LINE = 0.5, LINES = 16;
/** Closer than this to a parked car is not possible, and up to AIR people would rather not. */
const BODY = 0.32, AIR = 0.85;
/** How far along friends and window shoppers look for another place to stand, and what a step to the side costs a walker. */
const ASIDE = [0, 2.5, -2.5, 5], TURN = [0, 0.3, 1.3];
/** Work out where people can walk and stand on one stretch. Done once, when somebody first comes near. busy knows walls and trees, things is all the rest that stands about. */
export function prepare(b: Beat, busy: (x: number, z: number, r: number) => boolean, things: Hurdle[] = []) {
  if (b.ready) return b.ready;
  const n = max(2, floor((b.to - b.from) / STEP) + 2), hw = b.street.hw, wide = hw > 9.5;
  const point = (s: number, o: number) => spot(b.street, s, b.side * (hw + o));

  // The pavement as a chequered board: how much air there is round every spot. The kerb and the way across at each step come first.
  const air = new Float32Array(n * LINES).fill(9), rows = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const s = min(b.to, b.from + i * STEP), [x, , z] = point(s, 0), [ox, , oz] = point(s, 1);
    rows.set([x, z, ox - x, oz - z], i * 4);
    // Most of the pavement has no wall near it, so ask for four spots at once first.
    for (let j = 0; j < LINES; j += 4) {
      const m = EDGE + (j + 1.5) * LINE;
      if (busy(x + (ox - x) * m, z + (oz - z) * m, 0.45 + 1.5 * LINE)) for (let k = j; k < j + 4; k++) { const o = EDGE + k * LINE; if (busy(x + (ox - x) * o, z + (oz - z) * o, 0.45)) air[i * LINES + k] = -1; }
    }
    // The pavement ends at the first wall or railing. Behind it is somebody's garden, even where that is empty.
    for (let j = 7, shut = false; j < LINES; j++) if ((shut ||= air[i * LINES + j]! < 0)) air[i * LINES + j] = -1;
  }
  /** Goes over the board where something stands. Half a step longer than it is, so that nobody cuts its corner on the way from one row to the next. */
  const over = (h: Hurdle, first: number, last: number, each: (cell: number, gap: number) => void) => {
    const reach = h.w + h.d + h.r + 2;
    for (let i = max(0, first); i <= min(n - 1, last); i++) {
      const at = i * 4, dx = h.x - rows[at]!, dz = h.z - rows[at + 1]!;
      // Far from it, leap ahead by as many rows as it surely takes to get there.
      const off = max(abs(dx), abs(dz)) - reach - 9;
      if (off > 0) { i += floor(off / (STEP * 1.6)); continue; }
      const nx = rows[at + 2]!, nz = rows[at + 3]!, along = abs(dx * nz - dz * nx) - h.w * abs(h.c * nz + h.s * nx) - h.d * abs(h.s * nz - h.c * nx) - STEP / 2;
      if (along > h.r + AIR) continue;
      const mid = dx * nx + dz * nz, half = h.w * abs(h.c * nx - h.s * nz) + h.d * abs(h.s * nx + h.c * nz);
      for (let j = 0; j < LINES; j++) {
        const out = abs(EDGE + j * LINE - mid) - half, gap = (along > 0 && out > 0 ? Math.hypot(along, out) : max(along, out)) - h.r;
        if (gap < AIR) each(i * LINES + j, gap);
      }
    }
  };
  const stamp = (h: Hurdle, first = 0, last = n) => over(h, first, last, (k, gap) => { if (gap < air[k]!) air[k] = gap; });
  for (const h of things) stamp(h);

  /** Is there room to stand, and do two people still get past? Whoever stops to talk beside a parked car would close the pavement. */
  const shut = new Uint8Array(LINES);
  const fits = (x: number, z: number, s: number, r: number) => {
    const h: Hurdle = { x, z, w: 0, d: 0, c: 1, s: 0, r, y: 0, top: 2, car: false }, row = floor((s - b.from) / STEP), first = row - 2, last = row + 3;
    if (things.some((t) => { const dx = x - t.x, dz = z - t.z; return Math.hypot(max(0, abs(dx * t.c - dz * t.s) - t.w), max(0, abs(dx * t.s + dz * t.c) - t.d)) < t.r + r; })) return false;
    for (let i = max(0, first); i <= min(n - 1, last); i++) {
      shut.fill(0);
      over(h, i, i, (k, gap) => { if (gap < BODY) shut[k - i * LINES] = 1; });
      let was = 0, is = 0, a = 0, c = 0;
      for (let j = 0; j < LINES; j++) { const open = air[i * LINES + j]! >= BODY; a = open ? a + 1 : 0; c = open && !shut[j] ? c + 1 : 0; was = max(was, a); is = max(is, c); }
      if (is < min(was, 4)) return false;
    }
    return true;
  };
  const souls: Soul[] = [], add = (x: number, z: number, s: number, yaw: number, pose: Soul["pose"], seed: number, look?: Look, dry?: boolean) => {
    const row = floor((s - b.from) / STEP);
    souls.push({ x, y: 0.1, z, yaw, pose, seed, look, dry, dx: 0, dz: 0 });
    stamp({ x, z, w: 0, d: 0, c: 1, s: 0, r: 0.45, y: 0, top: 2, car: false }, row - 3, row + 4);
  };
  const taken = (x: number, z: number, r: number) => souls.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r);
  // Friends who have stopped to talk, near the kerb. If a car is parked there they stand a little further on.
  for (let s = b.from + 6; s < b.to - 4; s += b.market ? 10 : b.home ? 17 : 25) {
    const seed = floor(s * 7) + b.seed, at = s + rnd(seed) * 6;
    if (rnd(seed + 1) > 0.55) continue;
    for (const on of ASIDE) {
      const [x, , z] = point(at + on, 1.4 + rnd(seed + 2) * 0.8);
      if (at + on > b.to - 2 || at + on < b.from + 2 || busy(x, z, 1.3) || taken(x, z, 2.2) || !fits(x, z, at + on, 1.2)) continue;
      const people = rnd(seed + 3) < 0.45 ? 3 : 2, turn = rnd(seed + 4) * 6.28;
      for (let i = 0; i < people; i++) {
        const a = turn + (i / people) * 2 * PI + (rnd(seed + i) - 0.5) * 0.4;
        add(x + sin(a) * 0.86, z + cos(a) * 0.86, at + on, a + PI, ([2, 4, 5, 2] as const)[floor(rnd(seed + 9 + i) * 4)]!, seed * 3 + i);
      }
      break;
    }
  }
  // Window shoppers. Feel outwards for the shopfront and stop just short of it.
  for (let s = b.from + 3; s < b.to - 2; s += b.market ? 6.5 : 13) {
    const seed = floor(s * 11) + b.seed * 5;
    if (rnd(seed) > (b.market ? 0.78 : b.home ? 0.08 : 0.34)) continue;
    for (const on of ASIDE) {
      const at = s + rnd(seed + 1) * 3 + on;
      if (at > b.to - 1 || at < b.from + 1) continue;
      let wall = 0;
      for (let o = 4.6; o < 10; o += 0.4) { const [x, , z] = point(at, o); if (busy(x, z, 0.25)) { wall = o; break; } }
      if (!wall || wall < 5.4) continue;
      const [x, , z] = point(at, wall - 0.95), [wx, , wz] = point(at, wall);
      if (busy(x, z, 0.4) || taken(x, z, 0.9) || !fits(x, z, at, 0.4)) continue;
      add(x, z, at, atan2(wx - x, wz - z) + (rnd(seed + 2) - 0.5) * 0.5, ([0, 5, 4, 0, 3, 2] as const)[floor(rnd(seed + 3) * 6)]!, seed, undefined, true);
      break;
    }
  }

  // Two lanes, round everything and everybody that stands. Each one is the cheapest way along the whole board, so people begin
  // to go round a car well before they reach it. Where a whole row is shut the pavement ends, and a new part begins behind it.
  const open = (i: number, o: number) => { const j = (o - EDGE) / LINE, k = i * LINES + floor(j); return j >= 0 && j <= LINES - 1 && air[k]! >= BODY && (j % 1 === 0 || air[k + 1]! >= BODY); };
  /** Is something between two lines? At the ends people change from one lane to the other, so there both have to pass on the same side of it. */
  const parted = (i: number, o: number, p: number) => { for (let j = Math.ceil((min(o, p) - EDGE) / LINE); j <= min(LINES - 1, (max(o, p) - EDGE) / LINE); j++) if (air[i * LINES + j]! < BODY) return true; return false; };
  const from = new Int8Array(n * LINES);
  let sum = new Float32Array(LINES), next = new Float32Array(LINES);
  const near = wide ? 3.6 : 3.9, far = wide ? 4.7 : 5.3;
  const draw = (want: number, first: number, last: number, line: Float32Array, kerb?: Float32Array) => {
    const toll = (i: number, j: number) => {
      const k = i * LINES + j, a = air[k]!, o = EDGE + j * LINE;
      if (a < BODY) return Infinity;
      return ((i < first + 7 || i > last - 7) && parted(i, o, kerb ? kerb[i]! : far) ? 4 : 0) + abs(o - want) * 0.6 + max(0, AIR - a) * 3 + (kerb ? max(0, 1 - o + kerb[i]!) * 2.5 : j < LINES - 2 && air[k + 1]! >= BODY && air[k + 2]! >= BODY ? 0 : 1.8);
    };
    for (let j = 0; j < LINES; j++) sum[j] = toll(first, j);
    let end = first;
    for (let i = first + 1; i <= last; i++) {
      let any = false;
      for (let j = 0; j < LINES; j++) {
        let best = Infinity, way = 0;
        for (let q = max(0, j - 2); q <= min(LINES - 1, j + 2); q++) { const c = sum[q]! + TURN[abs(q - j)]!; if (c < best) { best = c; way = q; } }
        next[j] = best < Infinity ? best + toll(i, j) : best;
        from[i * LINES + j] = way;
        any ||= next[j]! < Infinity;
      }
      if (!any) break;
      [sum, next] = [next, sum];
      end = i;
    }
    let j = 0;
    for (let q = 1; q < LINES; q++) if (sum[q]! < sum[j]!) j = q;
    if (sum[j] === Infinity) return -1;
    for (let i = end; i >= first; i--) { line[i] = EDGE + j * LINE; j = from[i * LINES + j]!; }
    // Take the corners off, so nobody walks a zigzag, but not where that leads into something.
    for (let k = 0; k < 6; k++) for (let i = first + 1; i < end; i++) { const o = (line[i - 1]! + line[i]! * 2 + line[i + 1]!) / 4; if (open(i, o)) line[i] = o; }
    return end;
  };
  const lanes: [Float32Array, Float32Array] = [new Float32Array(n).fill(near), new Float32Array(n).fill(far)], runs: Run[] = [];
  for (let i = 0; i < n; i++) {
    const end = draw(near, i, n - 1, lanes[0]);
    if (end < 0) continue;
    draw(far, i, end, lanes[1], lanes[0]);
    // They turn round a step before the pavement is shut. A part too short for a walk stays empty.
    const run: Run = { from: b.from + (i ? i + 1 : 0) * STEP, to: end < n - 1 ? b.from + (end - 1) * STEP : b.to, loop: [] };
    if (run.to - run.from > 8) runs.push(run);
    i = end;
  }
  const room = lanes.map((line, l) => Uint8Array.from(line, (o, i) => (open(i, o + (l ? 0.8 : -0.8)) ? 1 : 0))) as [Uint8Array, Uint8Array];

  // Everybody goes round in one loop: out along one lane and back along the other. A third are out with a friend.
  const length = runs.reduce((all, r) => all + r.to - r.from, 0), walkers: Walker[] = [], count = length ? max(1, min(Math.round(((b.to - b.from) * b.crowd) / 100), floor(length / ROOM))) : 0, pairs: boolean[] = [];
  for (let i = 0; i < count; ) { const two = rnd(b.seed * 31 + i * 17 + 7) < 0.34; pairs.push(two); i += two ? 2 : 1; }
  pairs.forEach((two, i) => {
    const seed = b.seed * 31 + i * 17, r = rnd(seed + 5);
    let u = ((i + rnd(seed) * 0.55) / pairs.length) * 2 * length, at = 0;
    while (at < runs.length - 1 && u >= 2 * (runs[at]!.to - runs[at]!.from)) { u -= 2 * (runs[at]!.to - runs[at]!.from); at++; }
    const run = runs[at]!, back = u > run.to - run.from;
    const one = (seed: number, pose: Walker["pose"]): Walker => ({
      seed, pose, run, way: back ? -1 : 1, lane: (back ? -1 : 1) * b.side > 0 ? 0 : 1, s: back ? 2 * run.to - run.from - u : run.from + u, pace: 1.6 + rnd(seed + 2) * 0.65, v: 1.6, phase: rnd(seed + 3) * 9,
      facing: NaN, dx: 0, dz: 0, going: false, pause: 0, tuck: 0, o: NaN, x: 0, z: 0, aim: 0, speed: 0,
    });
    const w = one(seed, two ? 0 : r < 0.09 ? 6 : r < 0.2 ? 3 : r < 0.3 ? 5 : 0);
    if (two) w.friend = one(seed + 9, 0);
    walkers.push(w);
  });
  return (b.ready = { lanes, room, walkers, souls, runs });
}

/** How far round the loop somebody is. */
const along = (w: Walker) => (w.way > 0 ? w.s - w.run.from : 2 * w.run.to - w.run.from - w.s);
/** From one place on the loop on to another. */
const onward = (r: Run, from: number, to: number) => { const all = 2 * (r.to - r.from), d = (to - from) % all; return d < 0 ? d + all : d; };
/** Step in between two others, if there is room. */
function join(w: Walker) {
  const u = along(w), { run } = w, { loop } = run;
  let at = 0, front = Infinity;
  loop.forEach((p, i) => { const d = onward(run, u, along(p)); if (d < front) { front = d; at = i; } });
  if (loop.length && min(front, onward(run, along(loop[(at || loop.length) - 1]!), u)) < ROOM) return false;
  loop.splice(at, 0, w);
  return (w.going = true);
}
/** Is there room for a friend here and on the next few steps? They fall in behind before a parked car, not beside it. */
function roomy(b: Beat, room: Uint8Array, s: number, way: number) {
  const i = Math.round((s - b.from) / STEP);
  for (let k = -1; k < 3; k++) if (room[max(0, min(room.length - 1, i + k * way))] === 0) return false;
  return true;
}
/** Everybody drifts to their own place on the pavement, nobody jumps. `lead` is the one they follow, or they themselves. */
function settle(b: Beat, w: Walker, lead: Walker, dt: number) {
  const { lane, s, way } = lead, line = b.ready!.lanes[lane], aside = lane ? 0.8 : -0.8, at = (s: number, o: number) => spot(b.street, s, b.side * (b.street.hw + o));
  let here = s, shift = lead.going ? 0 : aside;
  if (w !== lead) {
    // Side by side where there is room for two, otherwise one behind the other. They also close up to turn at a corner.
    w.pause = max(0, w.pause - dt);
    w.blocked = w.pause > 0 || !roomy(b, b.ready!.room[lane], s, way);
    w.tuck += ((w.blocked ? 1 : 0) - w.tuck) * (1 - exp(-dt * 3));
    // They have a place of their own on the way, so they do not leap to the other side of the one who turns round.
    here = max(lead.run.from, min(lead.run.to, here - way * 1.05 * w.tuck));
    if (!Number.isNaN(w.o)) here = w.s + max(-(lead.v + 1.5) * dt, min((lead.v + 1.5) * dt, here - w.s));
    w.s = here;
    shift = aside * (1 - w.tuck);
  }
  // The bends of the lane they follow at once, anything else sideways takes its time.
  const to = laneAt(b, line, here) + shift, was = Number.isNaN(w.o) ? to : w.o, most = 1.7 * dt + abs(to - shift - laneAt(b, line, here - way * lead.v * dt));
  w.o = was + max(-most, min(most, to - was));
  [w.x, , w.z] = at(here, w.o);
  // They look where they go, or into the window, or up the street for a rickshaw.
  const [x, , z] = lead.going || lead.pause < 0.6 ? at(here + way * 0.9, w.o + max(-0.9, min(0.9, laneAt(b, line, here + way * 0.9) + shift - w.o))) : at(here, lane ? 9 : -9);
  w.aim = atan2(x - w.x, z - w.z);
  w.speed = max(lead.v, abs(w.o - was) / (dt || 1));
}
/**
 * One moment of walking for everybody on a stretch. They keep their order, and each
 * one minds the next: hurry a little when followed closely, slow down before the one
 * in front. Whoever stops steps out of the lane, and waits for a gap to go on.
 */
export function stroll(b: Beat, dt: number, hurry: number, out: (w: Walker) => boolean) {
  const { walkers, runs, room } = b.ready!;
  for (const w of walkers) {
    const here = out(w);
    if (w.going) {
      const stop = here && !w.friend && Math.random() < dt * 0.022 && room[w.lane][Math.round((w.s - b.from) / STEP)] === 1;
      if (here && !stop) continue;
      w.run.loop.splice(w.run.loop.indexOf(w), 1);
      w.going = false;
      w.pause = stop ? 2.5 + Math.random() * 4 : 0;
    } else {
      w.v *= exp(-dt * 6);
      w.pause = max(0, w.pause - dt);
      if (!here) w.pause = 0;
      else if (!w.pause && !join(w)) w.pause = 0.3;
    }
  }
  for (const run of runs) {
    const { loop, from, to } = run, n = loop.length;
    for (let i = 0; i < n; i++) {
      const w = loop[i]!, u = along(w);
      let want = w.pace * hurry;
      if (n > 1) {
        const front = onward(run, u, along(loop[(i + 1) % n]!)), f = min(front, 7), r = min(onward(run, along(loop[(i || n) - 1]!), u), 7);
        want *= (1 + (0.45 * (f - r)) / (f + r || 1)) * max(0, min(1, (front - ROOM * 0.7) / 0.6));
      }
      w.v += (want - w.v) * (1 - exp(-dt * 5));
      w.s += w.way * w.v * dt;
      if (w.s <= to && w.s >= from) continue;
      // At the corner they turn round and take the other lane. So they do where a parked car leaves no way past.
      w.s = max(from, min(to, 2 * (w.s > to ? to : from) - w.s));
      w.way = w.way === 1 ? -1 : 1;
      w.lane = w.lane ? 0 : 1;
      if (w.friend) w.friend.pause = 1.2;
    }
  }
  for (const w of walkers) if (w.going || w.pause) { settle(b, w, w, dt); if (w.friend) settle(b, w.friend, w, dt); }
}
/** Sideways place of a lane at a distance along the street. */
export function laneAt(b: Beat, lane: Float32Array, s: number) {
  const t = max(0, min(lane.length - 1.001, (s - b.from) / STEP)), i = floor(t);
  return lane[i]! + (lane[i + 1]! - lane[i]!) * (t - i);
}
