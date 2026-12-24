/**
 * Who is out on the street, and why. Nobody is scattered at random: a cart has a
 * vendor and customers, a bench has sitters, friends stop to talk, people look
 * into shops, and the rest walk along a lane that bends round whatever stands on
 * the pavement. Plain data only, so it can be tested without a browser.
 */
import { spot, streets, type Street } from "./junctions";
import { mohalla } from "./mohalla";
import { cityRoads } from "./sound";
import { urban } from "./relief";
import type { Prop, PropKind } from "./dressing";

type Look = "kameez" | "sadri" | "elder" | "dupatta" | "braid" | "youth" | "office" | "worker" | "child";
/** Someone who stays in one place. `dry` people are under a roof and ignore the rain. */
export interface Soul { x: number; y: number; z: number; yaw: number; pose: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; seed: number; look?: Look; dry?: boolean; /** Pushed aside by a car. */ dx: number; dz: number }
export interface Walker { seed: number; lane: 0 | 1; s: number; way: 1 | -1; pace: number; v: number; phase: number; pause: number; facing: number; dx: number; dz: number; pose: 0 | 3 | 5 | 6; /** Walks beside someone, this far to the side. */ beside: number; /** 1 when something is in the way and they fall in behind. */ tuck: number; blocked?: boolean }
/** One stretch of pavement between two corners. */
export interface Beat { street: Street; side: 1 | -1; from: number; to: number; x: number; z: number; crowd: number; seed: number; market: boolean; /** In the old quarter, where people sit out rather than shop. */ home: boolean; ready?: { lanes: [Float32Array, Float32Array]; walkers: Walker[]; souls: Soul[] } }

const { abs, atan2, cos, floor, max, min, sin, PI } = Math;
const rnd = (n: number) => { const v = sin(n * 91.7 + 13.1) * 43758.5453; return v - floor(v); };
/** Distance between two samples of a walking lane. */
export const STEP = 2.5;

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
const BUSY: Record<string, number> = { commercial: 50, avenue: 15, arterial: 11, collector: 7, service: 9, residential: 5.5 };
/** Every stretch of pavement in the city. */
export function beats(): Beat[] {
  const net = streets(), classes = new Map(cityRoads().map((r) => [r.id, r.roadClass])), out: Beat[] = [];
  for (const r of net.streets) {
    if (r.surface !== "city" || r.ring || r.id.startsWith("pier") || r.id.startsWith("span")) continue;
    const road = classes.get(r.id) ?? "residential", sector = Number.isNaN(Number(r.id[0])) ? 0 : Number(r.id[0]);
    for (const side of [-1, 1] as const)
      net.visible(r, side * (r.hw + 1.2), 1.5).forEach(([from, to], i) => {
        if (to - from < 12) return;
        const [x, , z] = spot(r, (from + to) / 2, side * (r.hw + 7)), home = mohalla(x, z);
        if (urban(x, z) >= -4) return;
        out.push({ street: r, side, from: from + 1.5, to: to - 1.5, x, z, crowd: (BUSY[road] ?? 4) * (home ? 1.35 : sector === 2 ? 1.5 : sector === 1 ? 1.2 : 1), seed: r.index * 97 + i * 13 + (side > 0 ? 5 : 0), market: road === "commercial" || (sector === 2 && !home), home });
      });
  }
  return out;
}

const TRY = [0, 0.7, -0.7, 1.4, -1.4, 2.1];
/** Work out where people can walk and stand on one stretch. Done once, when somebody first comes near. */
export function prepare(b: Beat, busy: (x: number, z: number, r: number) => boolean) {
  if (b.ready) return b.ready;
  const n = max(2, floor((b.to - b.from) / STEP) + 2), hw = b.street.hw, wide = hw > 9.5;
  const point = (s: number, o: number) => spot(b.street, s, b.side * (hw + o));
  const lanes = [wide ? 3.7 : 4.0, wide ? 4.6 : 5.3].map((want) => {
    const lane = new Float32Array(n);
    let last = want;
    for (let i = 0; i < n; i++) {
      const s = min(b.to, b.from + i * STEP);
      let best = NaN, cost = 9;
      for (const d of TRY) {
        const o = want + d, [x, , z] = point(s, o);
        if (o < 0.8 || o > (wide ? 5.2 : 6.6) || abs(o - last) > 1.9) continue;
        const c = abs(d) + abs(o - last) * 0.4;
        if (c < cost && !busy(x, z, 0.5)) { best = o; cost = c; }
      }
      // Nothing free here: keep to the last clear line.
      lane[i] = last = Number.isNaN(best) ? last : best;
    }
    // Take the corners off, so nobody walks a zigzag.
    for (let k = 0; k < 2; k++) for (let i = 1; i < n - 1; i++) lane[i] = (lane[i - 1]! + lane[i]! * 2 + lane[i + 1]!) / 4;
    return lane;
  }) as [Float32Array, Float32Array];

  const length = b.to - b.from, walkers: Walker[] = [], count = max(1, Math.round((length * b.crowd) / 100));
  for (let i = 0; i < count; i++) {
    const seed = b.seed * 31 + i * 17, way = rnd(seed + 1) < 0.5 ? 1 : -1, r = rnd(seed + 5);
    walkers.push({ seed, lane: way * b.side > 0 ? 0 : 1, s: b.from + ((i + rnd(seed)) / count) * length, way, pace: 1.45 + rnd(seed + 2) * 0.95, v: 0, phase: rnd(seed + 3) * 9, pause: 0, facing: 0, dx: 0, dz: 0, pose: r < 0.09 ? 6 : r < 0.2 ? 3 : r < 0.3 ? 5 : 0, beside: 0, tuck: 0 });
    // Some people are out together: the same pace, side by side.
    if (rnd(seed + 7) < 0.34) {
      const first = walkers[walkers.length - 1]!;
      first.pose = 0; first.beside = 0.36;
      walkers.push({ ...first, seed: seed + 9, phase: first.phase + 0.35, beside: -0.4 });
      i++;
    }
  }

  const souls: Soul[] = [], add = (x: number, z: number, yaw: number, pose: Soul["pose"], seed: number, look?: Look, dry?: boolean) => souls.push({ x, y: 0.1, z, yaw, pose, seed, look, dry, dx: 0, dz: 0 });
  // Friends who have stopped to talk.
  for (let s = b.from + 6; s < b.to - 4; s += b.market ? 10 : b.home ? 17 : 25) {
    const seed = floor(s * 7) + b.seed, at = s + rnd(seed) * 6;
    if (rnd(seed + 1) > 0.55) continue;
    const [x, , z] = point(at, 1.6 + rnd(seed + 2) * 1.1);
    if (busy(x, z, 1.4)) continue;
    const people = rnd(seed + 3) < 0.45 ? 3 : 2, turn = rnd(seed + 4) * 6.28;
    for (let i = 0; i < people; i++) {
      const a = turn + (i / people) * 2 * PI + (rnd(seed + i) - 0.5) * 0.4;
      add(x + sin(a) * 0.86, z + cos(a) * 0.86, a + PI, ([2, 4, 5, 2] as const)[floor(rnd(seed + 9 + i) * 4)]!, seed * 3 + i);
    }
  }
  // Window shoppers. Feel outwards for the shopfront and stop just short of it.
  for (let s = b.from + 3; s < b.to - 2; s += b.market ? 6.5 : 13) {
    const seed = floor(s * 11) + b.seed * 5;
    if (rnd(seed) > (b.market ? 0.78 : b.home ? 0.08 : 0.34)) continue;
    const at = s + rnd(seed + 1) * 3;
    let wall = 0;
    for (let o = 4.6; o < 10; o += 0.4) { const [x, , z] = point(at, o); if (busy(x, z, 0.25)) { wall = o; break; } }
    if (!wall || wall < 5.4) continue;
    const [x, , z] = point(at, wall - 1.25), [wx, , wz] = point(at, wall);
    if (busy(x, z, 0.4)) continue;
    add(x, z, atan2(wx - x, wz - z) + (rnd(seed + 2) - 0.5) * 0.5, ([0, 5, 4, 0, 3, 2] as const)[floor(rnd(seed + 3) * 6)]!, seed, undefined, true);
  }
  return (b.ready = { lanes, walkers, souls });
}
/** Sideways place of a lane at a distance along the street. */
export function laneAt(b: Beat, lane: Float32Array, s: number) {
  const t = max(0, min(lane.length - 1.001, (s - b.from) / STEP)), i = floor(t);
  return lane[i]! + (lane[i + 1]! - lane[i]!) * (t - i);
}
