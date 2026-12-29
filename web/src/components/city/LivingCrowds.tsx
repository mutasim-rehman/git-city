"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { ground, type Point, type Space } from "@/game/airspace";
import { evade } from "@/game/world/obstacles";
import { HALF } from "@/lib/city/genesis/drive";
import { beside, walkSide } from "@/lib/city/genesis/roadside";
import { streets } from "@/lib/city/junctions";
import { WORLD_DESTINATIONS, type WorldDestination } from "@/lib/city/landUse";
import { placed, type Placed } from "@/lib/city/places";
import { citySchedule, isBusinessOpenFactor } from "@/lib/city/schedule";
import { gait, outfitFor, people, type Look, type Outfit, type Pose } from "./People";
import { rainfall } from "./Surfaces";

/** The people who belong to a place: cinema queues, builders, patients, villagers. */
type Habit = "walk" | "sit" | "chat" | "work" | "wait";
/** What their day depends on: where it is, when it is open and who comes. */
type Haunt = Pick<WorldDestination, "x" | "y" | "z" | "radius" | "sectorId" | "archetype" | "crowdRole" | "openHour" | "closeHour">;
interface Local { id: number; dest: Haunt; x: number; z: number; tx: number; tz: number; yaw: number; speed: number; habit: Habit; dwell: number; size: number; outfit: Outfit; phase: number; v: number; load: boolean; way?: Way; uphill?: boolean;
  /** Set once they stand clear of whatever is about. */
  placed?: boolean;
  /** Which way round they pass what is in front of them, how long they have been at it, and how long they have been clear of it. */
  round: number; hug: number; clear: number }
/** A path somebody walks up and down, a little to one side of its middle. */
interface Way { plot: Pick<Placed, "at">; path: [number, number][]; step: number; dir: 1 | -1; side: number }

function seeded(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
/** Clothes that say what someone does here. */
function outfit(dest: WorldDestination, id: number, j: number): Outfit {
  const from = (...looks: Look[]) => outfitFor(id + 1, looks[j % looks.length]);
  switch (dest.crowdRole) {
    case "worker": return from("worker");
    case "medical": return j < 5 ? { ...from("office"), top: j % 2 ? "#eef0ea" : "#2f7d7a", bottom: "#33435f", accent: "#2f6b6f" } : outfitFor(id + 1);
    case "vendor": return from("kameez", "sadri", "elder", "dupatta");
    case "villager": return from("kameez", "dupatta", "elder", "sadri", "child");
    case "commuter": return from("office", "youth", "braid", "kameez");
    default: return outfitFor(id + 1);
  }
}
function habit(dest: WorldDestination, j: number, count: number): Habit {
  switch (dest.crowdRole) {
    case "worker": return j % 3 === 0 ? "work" : "walk";
    case "medical": return j % 4 === 0 ? "chat" : "walk";
    case "diner": return j < Math.floor(count * 0.5) ? "sit" : j % 3 === 0 ? "chat" : "walk";
    case "vendor": return j < 4 ? "work" : j % 3 === 0 ? "chat" : "walk";
    case "villager": return j % 4 === 0 ? "sit" : j % 3 === 0 ? "chat" : "walk";
    case "commuter": return j % 3 === 0 ? "wait" : "walk";
    case "stroller": return j % 3 === 0 ? "sit" : "walk";
    default: return j % 5 === 0 ? "chat" : "walk";
  }
}
const ring = (dest: Haunt, r: number) => (dest.archetype === "bazaar" ? 28 + r * 24 : 6 + r * Math.min(24, dest.radius * 0.55));

/** A corner of someone's path, in the world. */
function corner({ plot, path, side }: Way, i: number) {
  const a = path[Math.max(0, i - 1)]!, b = path[Math.min(path.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return plot.at(path[i]![0] - ((b[1] - a[1]) / l) * side, path[i]![1] + ((b[0] - a[0]) / l) * side);
}
/** On to the next corner. At the end of the path they turn round, and stay a while. */
function onward(a: Local, way: Way) {
  const next = way.step + way.dir, end = next < 0 || next >= way.path.length;
  if (end) way.dir = way.dir > 0 ? -1 : 1;
  way.step += way.dir;
  [a.tx, a.tz] = corner(way, way.step);
  return end;
}
function locals(): Local[] {
  const out: Local[] = [];
  let id = 0;
  for (const dest of WORLD_DESTINATIONS) {
    const kind = dest.archetype, plot = placed().find((p) => p.dest === dest);
    const count = kind === "bazaar" || kind === "night_market" || kind === "markaz" ? 22 : kind === "hospital" || kind === "cinema" || kind === "village" ? 14 : kind === "construction" || kind === "railway" || kind === "civic_precinct" ? 11 : 8;
    for (let j = 0; j < count; j++, id++) {
      const a = (j / count) * Math.PI * 2 + seeded(id * 13 + 1) * 0.8, r = ring(dest, seeded(id * 17 + 3)), b = a + 1.2 + seeded(id * 23 + 7) * 1.4;
      const x = dest.x + Math.cos(a) * r, z = dest.z + Math.sin(a) * r, tx = dest.x + Math.cos(b) * r, tz = dest.z + Math.sin(b) * r, o = outfit(dest, id, j);
      out.push({ id, dest, x, z, tx, tz, yaw: Math.atan2(tx - x, tz - z), speed: 1.4 + seeded(id * 29 + 11) * 0.8, habit: habit(dest, j, count), dwell: seeded(id * 13 + 1) * 4, round: 0, hug: 0, clear: 0, size: o.look === "child" ? 0.7 : 0.94 + seeded(id * 31) * 0.12, outfit: o, phase: seeded(id * 17 + 3) * 6.28, v: 0, load: dest.crowdRole === "villager" && o.look === "kameez" && j % 2 === 0 });
      if (!plot?.place.strolls.length) continue;
      const path = plot.place.strolls[j % plot.place.strolls.length]!, p = out[out.length - 1]!, way: Way = { plot, path, step: 0, dir: 1, side: (seeded(id * 41 + 5) - 0.5) * 2.4 };
      const s = seeded(id * 17 + 3) * (path.length - 1.001), i = Math.floor(s), [ax, az] = corner(way, i), [bx, bz] = corner(way, i + 1);
      way.step = seeded(id * 7 + 9) < 0.5 ? i : i + 1;
      way.dir = way.step === i ? -1 : 1;
      p.way = way;
      p.habit = j % 5 === 0 ? "chat" : "walk";
      p.x = ax + (bx - ax) * (s - i);
      p.z = az + (bz - az) * (s - i);
      [p.tx, p.tz] = corner(way, way.step);
      p.yaw = Math.atan2(p.tx - p.x, p.tz - p.z);
    }
  }
  return [...out, ...ramblers(id)];
}
/** People out for a walk on the footpath of Founder's Drive. Each keeps to a stretch of a hundred paces, so the whole hill has company. */
function ramblers(id: number): Local[] {
  const out: Local[] = [], road = streets().streets.find((r) => r.id === "founders"), looks: Look[] = ["kameez", "youth", "dupatta", "elder", "braid", "sadri", "office", "child"];
  if (!road) return out;
  const plot: Way["plot"] = { at: (x, z) => [x, z] };
  for (let a = 14; a < road.length - 60; a += 92) {
    const e = walkSide(a), path: [number, number][] = [];
    for (let s = a; s <= a + 84 && s < road.length - 8 && walkSide(s) === e; s += 6) { const [x, , z] = beside({ road, side: e, hw: HALF.road }, s, 1.35); path.push([x, z]); }
    if (path.length < 4) continue;
    const [mx, mz] = path[path.length >> 1]!, dest: Haunt = { x: mx, z: mz, y: ground(mx, mz), radius: 40, sectorId: -1, archetype: "park_pavilion", crowdRole: "stroller", openHour: 5, closeHour: 23 };
    for (let j = 0; j < 2; j++, id++) {
      const o = outfitFor(id + 1, looks[id % looks.length]), i = 1 + Math.floor(seeded(id * 17 + 3) * (path.length - 2)), way: Way = { plot, path, step: i, dir: j ? 1 : -1, side: (seeded(id * 41 + 5) - 0.5) * 1.3 }, [x, z] = corner(way, i);
      // Now and then somebody runs.
      const runs = o.look === "youth" && seeded(id * 3 + 1) < 0.7, p: Local = { id, dest, x, z, tx: x, tz: z, yaw: 0, speed: runs ? 3.9 : 1.4 + seeded(id * 29 + 11) * 0.8, habit: j && !runs ? "chat" : "walk", dwell: 0, round: 0, hug: 0, clear: 0, size: o.look === "child" ? 0.7 : 0.94 + seeded(id * 31) * 0.12, outfit: o, phase: seeded(id) * 6, v: 0, load: false, way, uphill: true };
      onward(p, way);
      p.yaw = Math.atan2(p.tx - p.x, p.tz - p.z);
      out.push(p);
    }
  }
  return out;
}

/** Room a walker keeps to parked cars, stalls and benches, measured from their middle. */
const BERTH = 0.7;
/** A goal that lies in a cart or under a car moves to the edge of it. */
function reachable(a: Local, space: Space, floor: number, t: number) {
  const o = evade(space, a.tx, a.tz, BERTH + 0.1, floor, t);
  a.tx += o.x; a.tz += o.z;
}
/** One step towards the goal, along the edge of whatever is in the way. Gives the way they really go. */
const go = { x: 0, z: 0 };
function sidle(a: Local, space: Space, ux: number, uz: number, step: number, floor: number, t: number, dt: number) {
  go.x = ux * step; go.z = uz * step;
  let o = evade(space, a.x + go.x, a.z + go.z, BERTH, floor, t), l = Math.hypot(o.x, o.z);
  if (l < 1e-4) {
    if ((a.clear += dt) > 0.6) a.round = a.hug = 0;
    return go;
  }
  a.clear = 0;
  a.hug += dt;
  const nx = o.x / l, nz = o.z / l;
  if (ux * nx + uz * nz < 0) {
    // They pick the shorter side once and keep to it, or they would dither in front of a long car.
    a.round ||= ux * -nz + uz * nx < 0 ? -1 : 1;
    go.x = -nz * a.round * step; go.z = nx * a.round * step;
    o = evade(space, a.x + go.x, a.z + go.z, BERTH, floor, t);
    l = Math.hypot(o.x, o.z);
  }
  // Whoever is in the middle of something comes out at a walk, not with a leap.
  const k = l > 1e-4 ? Math.min(1, (step * 1.2) / l) : 0;
  go.x += o.x * k; go.z += o.z * k;
  return go;
}

type PoseIn = Point | null | { current: Point };

export function LivingCrowds({ space, pose, hour, rain, snow, paused = false }: { space: Space; pose: PoseIn; hour: number; rain: number; snow: number; paused?: boolean }) {
  const everyone = useMemo(() => locals(), []), heading = useRef(new Map<number, number>());

  useFrame(({ clock }, raw) => {
    const p = pose && "current" in pose ? pose.current : pose;
    const dt = paused ? 0 : Math.min(raw, 0.08), t = clock.elapsedTime, px = p?.x ?? 0, pz = p?.z ?? 0;
    const wet = Math.max(rain, rainfall.value), day = citySchedule(hour, rain, snow), brolly = Math.min(1, Math.max(day.umbrellaChance, wet > 0.1 ? 0.78 : 0));
    for (const a of everyone) {
      const away = Math.hypot(a.dest.x - px, a.dest.z - pz);
      if (away > 340) continue;
      const open = isBusinessOpenFactor(hour, a.dest.openHour, a.dest.closeHour), role = a.dest.crowdRole;
      let share = day.pedestrianDensity * (0.3 + 0.7 * open);
      if (role === "worker" && a.dest.archetype === "construction") share = day.construction;
      else if (role === "diner") share = Math.max(0.15, (0.35 + 0.75 * day.dining + 0.45 * day.nightlife) * day.outdoorSeatingFactor);
      else if (role === "medical") share = Math.max(0.45, day.emergency);
      else if (role === "stroller") share = Math.max(0.1, day.parkLife);
      if (seeded(a.id * 7.3) > (away > 180 ? share * 0.6 : share)) continue;

      const seated = a.habit === "sit" && wet < 0.35;
      if (!a.placed) {
        // Nobody has seen them yet, so now they may leap out of the car they were put in. Those who sit stay on their seat.
        const floor = a.uphill ? ground(a.x, a.z) : a.dest.y, o = evade(space, a.x, a.z, BERTH, floor, t, a.habit === "sit");
        a.placed = true;
        if (space.block(a.x + o.x, a.z + o.z, 0.4, floor + 2.2) <= floor + 0.45) { a.x += o.x; a.z += o.z; }
      }
      let moving = false;
      if (!seated && a.habit !== "wait") {
        if (a.dwell > 0) a.dwell = Math.max(0, a.dwell - dt);
        else {
          const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
          // What is in the way may cover the corner itself: then near is near enough.
          const there = d < (a.hug > 1 ? 2.4 : 1.1);
          if (there && a.way) {
            if (onward(a, a.way) || seeded(a.id * 3 + Math.floor(t)) < 0.2) a.dwell = a.habit === "chat" ? 4 + seeded(a.id + t) * 5 : 1 + seeded(a.id * 3 + Math.floor(t)) * 3;
            reachable(a, space, a.uphill ? ground(a.tx, a.tz) : a.dest.y, t);
          } else if (there) {
            const b = seeded(a.id * 19 + Math.floor(t * 0.5)) * Math.PI * 2, r = ring(a.dest, seeded(a.id * 5 + Math.floor(t)));
            a.dwell = a.habit === "chat" ? 3.5 + seeded(a.id + t) * 4 : 1.2 + seeded(a.id * 3 + Math.floor(t)) * 2.5;
            a.tx = a.dest.x + Math.cos(b) * r;
            a.tz = a.dest.z + Math.sin(b) * r;
            reachable(a, space, a.dest.y, t);
          } else {
            const step = a.speed * (wet > 0.2 ? 1.22 : 1) * dt, floor = a.uphill ? ground(a.x, a.z) : a.dest.y, by = sidle(a, space, dx / d, dz / d, step, floor, t, dt), nx = a.x + by.x, nz = a.z + by.z;
            const car = Math.hypot(px - nx, pz - nz) < 5.6 || space.traffic.some((c) => Math.hypot(c.x - nx, c.z - nz) < 4.4);
            if (a.hug > 9 || space.block(nx, nz, 0.4, floor + 2.2) > floor + 0.45) {
              a.round = a.hug = 0;
              // Something in the way: turn round, or head back towards the middle.
              if (a.way) { a.way.dir = a.way.dir > 0 ? -1 : 1; onward(a, a.way); a.dwell = 0.6; continue; }
              a.tx = a.dest.x + (a.dest.x - nx) * 0.4;
              a.tz = a.dest.z + (a.dest.z - nz) * 0.4;
              a.dwell = 0.4;
            } else if (!car) {
              a.x = nx;
              a.z = nz;
              if (step > 0) a.yaw = Math.atan2(by.x, by.z);
              moving = true;
            }
          }
        }
      }
      a.v += ((moving ? a.speed : 0) - a.v) * (1 - Math.exp(-dt * 6));
      const g = gait(a.v, a.size), was = heading.current.get(a.id) ?? a.yaw, yaw = was + Math.atan2(Math.sin(a.yaw - was), Math.cos(a.yaw - was)) * (1 - Math.exp(-dt * 6));
      heading.current.set(a.id, yaw);
      a.phase += dt * (a.v > 0.12 ? g.turn : 1.15);
      if (Math.hypot(a.x - px, a.z - pz) > 190) continue;
      const still: Pose = a.habit === "work" ? 7 : a.habit === "chat" ? 2 : a.habit === "wait" ? ([3, 5, 4] as const)[a.id % 3]! : 0;
      people.put(a.x, a.dest.sectorId >= 0 ? 0 : ground(a.x, a.z), a.z, yaw, a.size, a.outfit, {
        phase: a.phase, stride: a.v > 0.12 ? g.stride : 0, pose: seated ? 1 : a.load ? 6 : moving ? 0 : still, umbrella: wet > 0.1 && !a.load && seeded(a.id * 11.7) < brolly,
      });
    }
  });
  return null;
}
