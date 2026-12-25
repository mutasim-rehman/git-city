import {box,GroundIndex,type Kind} from "./physics/Footprints";
import { drawnLand, onPier, nearestPass, urban, surface } from "../lib/city/relief";
import { deckAt } from "../lib/city/decks";
import { nearestNetworkRoad } from "../lib/city/roadNetwork";
import type { PositionedBuilding } from "../lib/types";
import type { Vector3 } from "three";
import type { InkSpaceOverride, InkVolumeDescriptor } from "../components/city/ink/Volumes";
import { GARAGES, garageFloor, garagePoint } from "../lib/city/garages";
import { topOf } from "../lib/city/garageWalls";
import { FINDS } from "../lib/city/park";
import { landing } from "../lib/city/genesis/homes";
export type Point = { x: number; z: number };
export type Pad = Point & { name: string; y: number; base: number; /** Lies in a garden, level with the grass. */ garden?: boolean };
const { hypot, abs, sin, cos, min, max, floor } = Math;
export const distance = (a: Point, b: Point) => hypot(a.x - b.x, a.z - b.z);
export const ridgeSites = [
  [-1070, -2925],
  [680, -2640],
  [-378, 2280],
];

let inkDeckHeightOverride: ((x: number, z: number) => number | null) | null = null;
/**
 * Register a shared local deck elevation override (used exclusively by Gate D INK-16 working quay
 * while InkStreet is mounted in slice mode so rendered deck triangles and ground() agree 1:1).
 */
export function registerInkDeckOverride(
  fn: ((x: number, z: number) => number | null) | null,
) {
  inkDeckHeightOverride = fn;
}

// Verge between a raised road and the land beside it, in metres.
const VERGE = 5;
/** The pass is level from its middle to the far edge of the gravel. */
const SHOULDER = 13;
/** Slope the road edge down to open country. Bridges and cuttings keep their drop. */
function verge(road: number, past: number, country: number) {
  if (past >= VERGE || abs(road - country) > 1.5) return country;
  const t = max(0, past) / VERGE;
  return road + (country - road) * t * t * (3 - 2 * t);
}
export function ground(x: number, z: number) {
  if (inkDeckHeightOverride) {
    const h = inkDeckHeightOverride(x, z);
    if (h !== null) return h;
  }
  if (urban(x, z) < 0||onPier(x,z)) return 0;
  const deck = deckAt(x, z);
  if (deck !== null) return deck;
  const road = nearestPass(x, z);
  if (road.distance < SHOULDER) return road.y;
  const net = nearestNetworkRoad(x, z);
  if (net.distance < net.edge) return net.y;
  if (abs(x) < 800 && min(abs(z), abs(abs(z) - 840)) < 12) return 0;
  const garage = garageFloor(x, z);
  if (garage !== null) return garage;
  const country = openLand(x, z);
  if (road.distance < SHOULDER + VERGE) return verge(road.y, road.distance - SHOULDER, country);
  const lip = net.edge;
  return net.distance < lip + VERGE ? verge(net.y, net.distance - lip, country) : country;
}
/** The terrain mesh itself, exactly as drawn. */
export const openLand = drawnLand;
export function airspace(buildings: PositionedBuilding[], siteOverride?: InkSpaceOverride) {
  const pads: Pad[] = [];
  const site = (name: string, x: number, z: number, y: number, base: number) =>
    pads.push({ name, x, z, y, base });
  site("South Quay", 494, 410, 2, -10);
  site("Azure Float", -749, -2190, 60, 54);
  ridgeSites.forEach(([x, z], i) => {
    let y = ground(x, z);
    for (let a = 0; a < 16; a++)
      y = max(y, ground(x + sin(a) * 15, z + cos(a) * 15));
    site(
      ["Snowcap Lodge", "East Summit", "Beacon Island"][i],
      x,
      z,
      y + 1.2,
      y - 52,
    );
  });
  for (const [name, x, z] of [
    ["Meridian Roof", 260, -480],
    ["Harbor Exchange", -1150, 660],
    ["Prospect Tower", 1060, -610],
  ] as const) {
    const b = buildings
      .filter(
        (b) => b.height > 35 && b.height < 132 && min(b.width, b.depth) >= 19,
      )
      .sort((a, b) => distance(a, { x, z }) - distance(b, { x, z }))[0];
    if (b && !pads.some((p) => distance(p, b) < 1))
      site(name, b.x, b.z, b.height + 15, b.height - 2);
  }
  // Last in the list, so the other pads keep their numbers.
  const lawn = landing();
  if (lawn) pads.push({ ...lawn, y: max(lawn.y, ground(lawn.x, lawn.z)) + 0.14, base: lawn.y - 2, garden: true });
  /** `c` and `s` are there for a block that stands at an angle: the cosine and sine of its turn. */
  type Solid = { x: number; z: number; w: number; d: number; y0: number; y: number; c?: number; s?: number; ownerId?: string };
  const meets = (b: Solid, x: number, z: number, r: number) => {
    const u = x - b.x, v = z - b.z;
    return b.c === undefined ? abs(u) < b.w + r && abs(v) < b.d + r : abs(u * b.c - v * b.s!) < b.w + r && abs(u * b.s! + v * b.c) < b.d + r;
  };
  const physical=new GroundIndex();
  const bins = new Map<number, Solid[]>();
  const ownerCleanups = new Map<string, Array<() => void>>();

  const trackOwner = (ownerId: string | undefined, cleanup: () => void) => {
    if (!ownerId) return;
    let list = ownerCleanups.get(ownerId);
    if (!list) {
      list = [];
      ownerCleanups.set(ownerId, list);
    }
    list.push(cleanup);
  };

  const addInterval = (desc: InkVolumeDescriptor) => {
    const unregister = desc.registerGround
      ? physical.add(box(desc.kind, desc.id, desc.x, desc.z, desc.w, desc.d, desc.y1 - desc.y0, desc.y0, desc.yaw))
      : undefined;
    const s: Solid = { x: desc.x, z: desc.z, w: desc.w, d: desc.d, y0: desc.y0, y: desc.y1, ownerId: desc.ownerId };
    const lists: Solid[][] = [];
    for (let i = floor((desc.x - desc.w - 7) / 64); i <= floor((desc.x + desc.w + 7) / 64); i++)
      for (let j = floor((desc.z - desc.d - 7) / 64); j <= floor((desc.z + desc.d + 7) / 64); j++) {
        const k = i * 10000 + j;
        if (!bins.has(k)) bins.set(k, []);
        const list = bins.get(k)!;
        list.push(s);
        lists.push(list);
      }
    const cleanup = () => {
      unregister?.();
      for (const list of lists) {
        const idx = list.indexOf(s);
        if (idx >= 0) list.splice(idx, 1);
      }
    };
    trackOwner(desc.ownerId, cleanup);
    return cleanup;
  };

  const releaseOwner = (ownerId: string) => {
    const list = ownerCleanups.get(ownerId);
    if (!list) return;
    for (const fn of list) fn();
    ownerCleanups.delete(ownerId);
  };

  /** `foot` is the height a solid begins at, for anything you can pass under. `turn` is for a block that stands at an angle. */
  const add = (x: number, z: number, w: number, d: number, y: number,kind?:Kind,id=kind+':'+x+','+z,foot=0,turn=0) => {
    const unregister=kind?physical.add(box(kind,id,x,z,w,d,y,0,turn)):undefined;
    const c = cos(turn), t = sin(turn), s: Solid = turn ? { x, z, w, d, y0: foot, y, c, s: t } : { x, z, w, d, y0: foot, y };
    const W = turn ? abs(c) * w + abs(t) * d : w, D = turn ? abs(t) * w + abs(c) * d : d;
    const lists:Solid[][]=[];
    for (let i = floor((x - W - 7) / 64); i <= floor((x + W + 7) / 64); i++)
      for (let j = floor((z - D - 7) / 64); j <= floor((z + D + 7) / 64); j++) {
        const k = i * 10000 + j;
        if (!bins.has(k)) bins.set(k, []);
        const list=bins.get(k)!;
        list.push(s);lists.push(list);
      }
    return ()=>{unregister?.();for(const list of lists){const i=list.indexOf(s);if(i>=0)list.splice(i,1)}};
  };
  const skipIds = siteOverride?.skipBuildingIds;
  for (const b of buildings) {
    if (skipIds?.has(String(b.id))) continue;
    physical.add(box("building",String(b.id),b.x,b.z,b.width/2,b.depth*.425,5));
    add(b.x, b.z, b.width / 2 + 0.6, b.depth / 2 + 0.6, b.height + 3);
    add(b.x, b.z, b.width * 0.29, b.depth * 0.29, b.height + 13);
    if (b.height > 135) add(b.x, b.z, 2, 2, b.height + 43);
  }
  if (siteOverride) {
    for (const v of siteOverride.volumes) addInterval(v);
  }
  for (const { air: [x, z, w, d, y] } of FINDS) add(x, z, w, d, y);

  for (const p of pads) add(p.x, p.z, 10, 10, p.y);
  for (const g of GARAGES)
    for (let u = -8; u <= 8; u += 3.2)
      for (const v of [-6.4, -3.2, 0]) {
        const p = garagePoint(g, u, v);
        add(p.x, p.z, 1.7, 1.7, (g.y ?? 0) + topOf(g.id));
      }
  /** The top of whatever stands here. With `below`, solids that begin above that height do not count: you pass under them. */
  function block(x: number, z: number, r = 0, below = Infinity) {
    let h = -Infinity;
    const list = bins.get(floor(x / 64) * 10000 + floor(z / 64));
    if (list)
      for (const s of list)
        if (s.y0 < below && s.y > h && meets(s, x, z, r)) h = s.y;
    return h;
  }
  /** Interval-aware overlap query: true if any registered volume overlaps (x,z,r) AND [minY, maxY]. */
  function hitsInterval(x: number, z: number, r: number, minY: number, maxY: number) {
    const list = bins.get(floor(x / 64) * 10000 + floor(z / 64));
    if (!list) return false;
    for (const s of list) {
      if (
        s.y > minY &&
        s.y0 < maxY &&
        meets(s, x, z, r)
      ) {
        return true;
      }
    }
    return false;
  }
  /** Keep the lens out of walls and cars. `onFoot`: a car you stand next to does not count, the lens looks over its roof. */
  function clip(eye: Vector3, focus: Vector3, cars: Point[] = [], onFoot = false) {
    const beside = onFoot ? cars.filter((c) => hypot(c.x - focus.x, c.z - focus.z) < 4.7) : [],
      others = beside.length ? cars.filter((c) => !beside.includes(c)) : cars,
      roof = onFoot ? 2.6 : 3;
    const stepM = siteOverride ? 0.4 : 0.8;
    const n = Math.ceil(eye.distanceTo(focus) / stepM);
    // Under a roof already: look out from there instead of closing in on the car.
    let under = !siteOverride && focus.y < block(focus.x, focus.z, 0.6, focus.y + 0.35) + 0.55;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        x = focus.x + (eye.x - focus.x) * t,
        z = focus.z + (eye.z - focus.z) * t,
        y = focus.y + (eye.y - focus.y) * t;
      const g = ground(x, z);
      const blockedBySolid = siteOverride
        ? hitsInterval(x, z, 0.55, y - 0.35, y + 0.35)
        : y < block(x, z, 0.6, y + 0.35) + 0.55;
      if (!blockedBySolid) under = false;
      if (
        y < max(g, surface(x, z)) + 0.55 ||
        (blockedBySolid && !under) ||
        (y < g + roof && others.some((c) => hypot(c.x - x, c.z - z) < 3.6))
      ) {
        eye.lerp(focus, 1 - max(0, i - 1) / n);
        break;
      }
    }
    for (const c of beside) {
      const dx = eye.x - focus.x, dz = eye.z - focus.z, long = dx * dx + dz * dz;
      if (long < 1) break;
      const t = max(0, min(1, ((c.x - focus.x) * dx + (c.z - focus.z) * dz) / long));
      if (hypot(focus.x + dx * t - c.x, focus.z + dz * t - c.z) < 2.6) eye.y = max(eye.y, ground(eye.x, eye.z) + 3);
    }
  }
  /** The same inside a house, where walls are thin and ceilings low: the lens stops a hand's width before anything. */
  function clipIndoors(eye: Vector3, focus: Vector3) {
    const n = Math.max(1, Math.ceil(eye.distanceTo(focus) / 0.12));
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = focus.x + (eye.x - focus.x) * t, z = focus.z + (eye.z - focus.z) * t, y = focus.y + (eye.y - focus.y) * t;
      if (!hitsInterval(x, z, 0.2, y - 0.2, y + 0.2)) continue;
      eye.lerp(focus, 1 - max(0, i - 1) / n);
      return;
    }
  }
  const traffic: Point[] = [];
  const poles=new Map<string,{x:number;z:number;fall:()=>void}>();
  return { pads, block, hitsInterval, clip, clipIndoors, traffic, add, addInterval, releaseOwner, poles, physical };
}
function padsAt(space: Space, p: Point) {
  return space.pads.some((b) => distance(b, p) < 11);
}
export type Space = ReturnType<typeof airspace>;
/** Is (x, z) on the body of the car that stands at `car`? `room` is kept free round it. */
export function onCar(car: Point & { yaw?: number; /** Half width and half length. */ size?: readonly number[] }, x: number, z: number, room = 0.35) {
  const dx = x - car.x, dz = z - car.z, s = sin(car.yaw ?? 0), c = cos(car.yaw ?? 0);
  return abs(dx * c - dz * s) < (car.size?.[0] ?? 1.9) + room && abs(dx * s + dz * c) < (car.size?.[1] ?? 4.5) + room;
}
export function craft(p: Point & { yaw: number }) {
  return {
    x: p.x,
    z: p.z,
    y: ground(p.x, p.z) + 0.08,
    yaw: p.yaw,
    vx: 0,
    vz: 0,
    vy: 0,
    spin: 0,
    pitch: 0,
    roll: 0,
    rpm: 0,
    speed: 0,
    agl: 0,
    landed: true,
    status: "Ready",
    assist: false,
  };
}
export type Ship = ReturnType<typeof craft>;
export function tick(
  s: Ship,
  k: Set<string>,
  space: Space,
  dt: number,
  goal: Pad | null,
) {
  const key = (a: string) => Number(k.has(a));
  const damp = (a: number, b: number, r: number) =>
    a + (b - a) * (1 - Math.exp(-dt * r));
  const limit = (v: number, m: number) => max(-m, min(m, v));
  const turn = key("KeyA") - key("KeyD"),
    lift = key("KeyW") - key("KeyS");
  const f = max(key("Numpad8"),key("ArrowUp")) - max(key("Numpad5"),key("ArrowDown")),
    r = max(key("Numpad6"),key("ArrowRight")) - max(key("Numpad4"),key("ArrowLeft"));
  const brake = key("KeyX");
  if (f || r || lift || turn || brake || !goal) s.assist = false;
  s.rpm = damp(s.rpm, s.landed && lift <= 0 ? 0.42 : 1, 2.8);
  s.status = s.landed ? "Parked" : "Hover";
  if (s.landed && lift <= 0) return;
  if (s.rpm < 0.73) {
    s.status = "Starting";
    return;
  }
  s.landed = false;
  s.spin = damp(s.spin, turn * 1.18, 5);
  s.yaw += s.spin * dt;
  const sn = sin(s.yaw),
    cs = cos(s.yaw);
  let vx = brake ? 0 : -sn * f * 65 + cs * r * 31,
    vz = brake ? 0 : -cs * f * 65 - sn * r * 31,
    vy = lift * (lift > 0 ? 28 : min(20, 3 + s.agl * 0.55));
  let response = brake ? 4 : f || r ? 0.68 : 1.22;
  s.status = brake
    ? "Braking"
    : s.speed > 2
      ? "Cruise"
      : lift > 0
        ? "Climb"
        : lift < 0
          ? "Descent"
          : "Hover";
  if (goal && s.assist) {
    const d = distance(goal, s),
      alt = goal.y + (d > 3 ? max(9, d * 0.4) : 0);
    vx = limit(goal.x - s.x, 14);
    vz = limit(goal.z - s.z, 14);
    vy = limit(alt - s.y - 0.3, 10);
    // Hold off on lateral capture until the rotor clears the deck.
    if (s.y < goal.y + 2 && d > 14) {
      vx = 0;
      vz = 0;
    }
    response = 3;
    s.status = "Approach";
  }
  s.roll = damp(
    s.roll,
    limit(
      -((vx - s.vx) * cs - (vz - s.vz) * sn) * 0.012 + s.spin * s.speed * 0.004,
      0.45,
    ),
    4,
  );
  s.pitch = damp(
    s.pitch,
    limit(((vx - s.vx) * sn + (vz - s.vz) * cs) * 0.007 - 0.12 * f, 0.38),
    4,
  );
  s.vx = damp(s.vx, vx, response);
  s.vz = damp(s.vz, vz, response);
  s.vy = damp(s.vy, vy, 3.8);
  const x = s.x + s.vx * dt,
    z = s.z + s.vz * dt;
  let y = min(1400, s.y + s.vy * dt);
  // Whatever begins higher than the rotor does not stop it: a helicopter can fly through an arch.
  const h = space.block(x, z, 4, s.y + 4.5);
  if (h > s.y + 0.15 || abs(x) > 4260 || abs(z) > 4260) {
    s.vx = s.vz = 0;
    s.status = h > s.y ? "Climb clear" : "Turn inland";
    s.assist = false;
  } else {
    s.x = x;
    s.z = z;
  }
  const g = ground(s.x, s.z),
    roof = space.block(s.x, s.z, 4, s.y + 4.5),
    water = surface(s.x, s.z);
  const base = max(g, roof),
    sea = base < water,
    steep =
      roof < g &&
      abs(ground(s.x + 2, s.z) - ground(s.x - 2, s.z)) +
        abs(ground(s.x, s.z + 2) - ground(s.x, s.z - 2)) >
        2;
  // A roof overhead stops the climb.
  if (y > s.y && space.block(s.x, s.z, 4, y + 4.5) > max(roof, s.y + 0.15)) { y = s.y; s.vy = 0; }
  s.speed = hypot(s.vx, s.vz);
  const deck = padsAt(space, s);
  const obstacle = roof > g && !deck;
  const safe = !obstacle && !sea && !steep && s.speed < 3 && abs(s.spin) < 0.4;
  const floorY = sea ? water + 2 : base + (obstacle || steep ? 1.5 : 0.08);
  if (y <= floorY + 0.01) {
    if (safe && (lift < 0 || s.assist)) {
      s.landed = true;
      s.assist = false;
      s.vx = s.vz = s.vy = s.speed = s.spin = s.pitch = s.roll = 0;
      s.status = "Parked";
    } else if (lift <= 0)
      s.status = obstacle
        ? "Find a marked pad"
        : sea
          ? "Over water"
          : steep
            ? "Steep slope"
            : "Slow to land";
    s.vy = max(0, s.vy);
  }
  s.y = max(floorY, y);
  s.agl = s.y - max(base, water);
}
