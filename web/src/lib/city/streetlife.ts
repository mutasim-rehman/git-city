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
}
/** One stretch of pavement between two corners. */
export interface Beat { street: Street; side: 1 | -1; from: number; to: number; x: number; z: number; crowd: number; seed: number; market: boolean; /** In the old quarter, where people sit out rather than shop. */ home: boolean; ready?: { lanes: [Float32Array, Float32Array]; walkers: Walker[]; souls: Soul[]; /** Those on the move, each one behind the next. */ loop: Walker[] } }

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

const TRY = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2];
/** Work out where people can walk and stand on one stretch. Done once, when somebody first comes near. */
export function prepare(b: Beat, busy: (x: number, z: number, r: number) => boolean) {
  if (b.ready) return b.ready;
  const n = max(2, floor((b.to - b.from) / STEP) + 2), hw = b.street.hw, wide = hw > 9.5;
  const point = (s: number, o: number) => spot(b.street, s, b.side * (hw + o));

  const souls: Soul[] = [], add = (x: number, z: number, yaw: number, pose: Soul["pose"], seed: number, look?: Look, dry?: boolean) => souls.push({ x, y: 0.1, z, yaw, pose, seed, look, dry, dx: 0, dz: 0 });
  const taken = (x: number, z: number, r: number) => souls.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r);
  // Friends who have stopped to talk, near the kerb.
  for (let s = b.from + 6; s < b.to - 4; s += b.market ? 10 : b.home ? 17 : 25) {
    const seed = floor(s * 7) + b.seed, at = s + rnd(seed) * 6;
    if (rnd(seed + 1) > 0.55) continue;
    const [x, , z] = point(at, 1.4 + rnd(seed + 2) * 0.8);
    if (busy(x, z, 1.3)) continue;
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
    const [x, , z] = point(at, wall - 0.95), [wx, , wz] = point(at, wall);
    if (busy(x, z, 0.4) || taken(x, z, 0.9)) continue;
    add(x, z, atan2(wx - x, wz - z) + (rnd(seed + 2) - 0.5) * 0.5, ([0, 5, 4, 0, 3, 2] as const)[floor(rnd(seed + 3) * 6)]!, seed, undefined, true);
  }

  // Two lanes, round everything and everybody that stands. The one along the shops comes first, the one along the kerb keeps clear of it.
  const draw = (want: number, other?: Float32Array) => {
    const lane = new Float32Array(n);
    let last = want;
    for (let i = 0; i < n; i++) {
      const s = min(b.to, b.from + i * STEP);
      let best = NaN, cost = 9;
      for (const d of TRY) {
        if (abs(d) >= cost) break;
        const o = want + d;
        if (o < 0.8 || o > (wide ? 5.2 : 6.6) || abs(o - last) > 1.1) continue;
        const c = abs(d) + abs(o - last) * 0.4 + (other ? max(0, 1 - abs(o - other[i]!)) * 2.4 : 0);
        if (c >= cost) continue;
        const [x, , z] = point(s, o);
        if (!busy(x, z, 0.5) && !taken(x, z, 0.95)) { best = o; cost = c; }
      }
      // Nothing free here: keep to the last clear line.
      lane[i] = last = Number.isNaN(best) ? last : best;
    }
    // Take the corners off, so nobody walks a zigzag.
    for (let k = 0; k < 3; k++) for (let i = 1; i < n - 1; i++) lane[i] = (lane[i - 1]! + lane[i]! * 2 + lane[i + 1]!) / 4;
    return lane;
  };
  const shops = draw(wide ? 4.7 : 5.3), lanes: [Float32Array, Float32Array] = [draw(wide ? 3.6 : 3.9, shops), shops];

  // Everybody goes round in one loop: out along one lane and back along the other. A third are out with a friend.
  const length = b.to - b.from, walkers: Walker[] = [], count = max(1, Math.round((length * b.crowd) / 100)), pairs: boolean[] = [];
  for (let i = 0; i < count; ) { const two = rnd(b.seed * 31 + i * 17 + 7) < 0.34; pairs.push(two); i += two ? 2 : 1; }
  pairs.forEach((two, i) => {
    const seed = b.seed * 31 + i * 17, r = rnd(seed + 5), u = ((i + rnd(seed) * 0.55) / pairs.length) * 2 * length, back = u > length;
    const one = (seed: number, pose: Walker["pose"]): Walker => ({
      seed, pose, way: back ? -1 : 1, lane: (back ? -1 : 1) * b.side > 0 ? 0 : 1, s: back ? b.to - (u - length) : b.from + u, pace: 1.6 + rnd(seed + 2) * 0.65, v: 1.6, phase: rnd(seed + 3) * 9,
      facing: NaN, dx: 0, dz: 0, going: false, pause: 0, tuck: 0, o: NaN, x: 0, z: 0, aim: 0, speed: 0,
    });
    const w = one(seed, two ? 0 : r < 0.09 ? 6 : r < 0.2 ? 3 : r < 0.3 ? 5 : 0);
    if (two) w.friend = one(seed + 9, 0);
    walkers.push(w);
  });
  return (b.ready = { lanes, walkers, souls, loop: [] });
}

/** How far round the loop somebody is. */
const along = (b: Beat, w: Walker) => (w.way > 0 ? w.s - b.from : 2 * b.to - b.from - w.s);
/** From one place on the loop on to another. */
const onward = (b: Beat, from: number, to: number) => { const all = 2 * (b.to - b.from), d = (to - from) % all; return d < 0 ? d + all : d; };
/** Step in between two others, if there is room. */
function join(b: Beat, loop: Walker[], w: Walker) {
  const u = along(b, w);
  let at = 0, front = Infinity;
  loop.forEach((p, i) => { const d = onward(b, u, along(b, p)); if (d < front) { front = d; at = i; } });
  if (loop.length && min(front, onward(b, along(b, loop[(at || loop.length) - 1]!), u)) < ROOM) return false;
  loop.splice(at, 0, w);
  return (w.going = true);
}
/** Everybody drifts to their own place on the pavement, nobody jumps. `lead` is the one they follow, or they themselves. */
function settle(b: Beat, w: Walker, lead: Walker, dt: number, free: (x: number, z: number) => boolean) {
  const { lane, s, way } = lead, line = b.ready!.lanes[lane], aside = lane ? 0.8 : -0.8, at = (s: number, o: number) => spot(b.street, s, b.side * (b.street.hw + o));
  let here = s, shift = lead.going ? 0 : aside;
  if (w !== lead) {
    // Side by side where there is room for two, otherwise one behind the other. They also close up to turn at a corner.
    if (w.pause) { w.pause = max(0, w.pause - dt); w.blocked = true; }
    else if (Math.random() < dt * 5) { const [x, , z] = at(s + way * 0.6, laneAt(b, line, s + way * 0.6) + aside * 1.2); w.blocked = !free(x, z); }
    w.tuck += ((w.blocked ? 1 : 0) - w.tuck) * (1 - exp(-dt * 3));
    here -= way * 1.05 * w.tuck;
    shift = aside * (1 - w.tuck);
  }
  const to = laneAt(b, line, here) + shift, was = Number.isNaN(w.o) ? to : w.o, most = 1.7 * dt;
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
export function stroll(b: Beat, dt: number, hurry: number, out: (w: Walker) => boolean, free: (x: number, z: number) => boolean) {
  const { walkers, loop, lanes } = b.ready!;
  for (const w of walkers) {
    const here = out(w);
    if (w.going) {
      let stop = here && !w.friend && Math.random() < dt * 0.022;
      if (stop) { const [x, , z] = spot(b.street, w.s, b.side * (b.street.hw + laneAt(b, lanes[w.lane], w.s) + (w.lane ? 0.8 : -0.8))); stop = free(x, z); }
      if (here && !stop) continue;
      loop.splice(loop.indexOf(w), 1);
      w.going = false;
      w.pause = stop ? 2.5 + Math.random() * 4 : 0;
    } else {
      w.v *= exp(-dt * 6);
      w.pause = max(0, w.pause - dt);
      if (!here) w.pause = 0;
      else if (!w.pause && !join(b, loop, w)) w.pause = 0.3;
    }
  }
  const n = loop.length;
  for (let i = 0; i < n; i++) {
    const w = loop[i]!, u = along(b, w);
    let want = w.pace * hurry;
    if (n > 1) {
      const front = onward(b, u, along(b, loop[(i + 1) % n]!)), f = min(front, 7), r = min(onward(b, along(b, loop[(i || n) - 1]!), u), 7);
      want *= (1 + (0.45 * (f - r)) / (f + r || 1)) * max(0, min(1, (front - ROOM * 0.7) / 0.6));
    }
    w.v += (want - w.v) * (1 - exp(-dt * 5));
    w.s += w.way * w.v * dt;
    if (w.s <= b.to && w.s >= b.from) continue;
    // At the corner they turn round and take the other lane.
    w.s = max(b.from, min(b.to, 2 * (w.s > b.to ? b.to : b.from) - w.s));
    w.way = w.way === 1 ? -1 : 1;
    w.lane = w.lane ? 0 : 1;
    if (w.friend) w.friend.pause = 1.2;
  }
  for (const w of walkers) if (w.going || w.pause) { settle(b, w, w, dt, free); if (w.friend) settle(b, w.friend, w, dt, free); }
}
/** Sideways place of a lane at a distance along the street. */
export function laneAt(b: Beat, lane: Float32Array, s: number) {
  const t = max(0, min(lane.length - 1.001, (s - b.from) / STEP)), i = floor(t);
  return lane[i]! + (lane[i + 1]! - lane[i]!) * (t - i);
}
