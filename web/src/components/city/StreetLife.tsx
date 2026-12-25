"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import type { Space } from "@/game/airspace";
import { plough, stroller } from "@/game/world/plough";
import { spot } from "@/lib/city/junctions";
import { citySchedule } from "@/lib/city/schedule";
import { beats, gather, laneAt, prepare, stage, type Beat, type Soul, type Walker } from "@/lib/city/streetlife";
import { bystanders, gait, outfitFor, people, type Outfit, type Pose } from "./People";
import { rainfall } from "./Surfaces";

/** Everyone on the pavements near the camera: at stalls, in doorways, talking, and walking past. */
const CELL = 64;
const cellOf = (x: number, z: number) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
const chance = (n: number) => { const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
const wardrobe = new Map<string, Outfit>();
function dressed(seed: number, look?: Soul["look"]) {
  const key = seed + (look ?? "");
  let o = wardrobe.get(key);
  if (!o) {
    if (wardrobe.size > 3000) wardrobe.clear();
    wardrobe.set(key, (o = outfitFor(seed, look)));
  }
  return o;
}
const height = (o: Outfit, seed: number) => (o.look === "child" ? 0.66 + chance(seed + 3) * 0.1 : o.look === "dupatta" || o.look === "braid" ? 0.92 + chance(seed + 3) * 0.08 : 0.96 + chance(seed + 3) * 0.1);

/** Step out of the way of the car, or aside for the player on foot. Returns how hard this person is moving. */
function dodge(p: { dx: number; dz: number }, x: number, z: number, dt: number, seated = false) {
  let wantX = 0, wantZ = 0, hurry = 1.3;
  if (plough.live) {
    const rx = x - plough.x, rz = z - plough.z;
    if (rx * rx + rz * rz < 500) {
      const s = Math.sin(plough.yaw), c = Math.cos(plough.yaw), side = rx * c - rz * s, ahead = -(rx * s + rz * c), speed = Math.hypot(plough.vx, plough.vz);
      const room = plough.halfW + 1.5;
      if (Math.abs(side) < room && ahead > -plough.halfL - 1.4 && ahead < plough.halfL + 1.6 + speed * 0.75) {
        const out = (side < 0 ? -1 : 1) * (room - Math.abs(side));
        wantX = out * c; wantZ = -out * s; hurry = 7;
      }
    }
  }
  if (stroller.live && !seated) {
    const rx = x - stroller.x, rz = z - stroller.z, d = rx * rx + rz * rz;
    if (d < (stroller.moving ? 7 : 1)) {
      const s = Math.sin(stroller.yaw), c = Math.cos(stroller.yaw), side = rx * c - rz * s, ahead = -(rx * s + rz * c), room = 1.25;
      if (Math.abs(side) < room && ahead > -1) {
        const out = (side < 0 ? -1 : 1) * (room - Math.abs(side));
        wantX = out * c; wantZ = -out * s; hurry = 4;
      }
    }
  }
  const k = 1 - Math.exp(-dt * hurry), mx = (wantX - p.dx) * k, mz = (wantZ - p.dz) * k;
  p.dx += mx; p.dz += mz;
  return dt > 0 ? Math.hypot(mx, mz) / dt : 0;
}

export function StreetLife({ space, hour, rain, snow, paused = false, reach = 130, most = 260 }: { space: Space; hour: number; rain: number; snow: number; paused?: boolean; /** How far people are drawn, and how many at once. */ reach?: number; most?: number }) {
  const streets = useMemo(() => {
    const cells = new Map<number, Beat[]>();
    for (const b of beats()) {
      const seen = new Set<number>();
      for (let s = b.from; s <= b.to; s += 20) { const [x, , z] = spot(b.street, s, b.side * b.street.hw); seen.add(cellOf(x, z)); }
      for (const k of seen) { const l = cells.get(k); if (l) l.push(b); else cells.set(k, [b]); }
    }
    return cells;
  }, []);
  const near = useRef({ key: "", version: -1, props: new Map<number, Soul[]>(), beats: [] as Beat[], souls: [] as Soul[], reach: 0, ahead: new Vector3() });

  useFrame(({ camera, clock }, raw) => {
    const n = near.current, dt = paused ? 0 : Math.min(raw, 0.08), t = clock.elapsedTime, e = people.eye;
    if (Math.abs(e.y) > 220) return;
    if (n.version !== stage.version) {
      n.version = stage.version;
      n.props.clear();
      // Parked cars and stalls have moved, so every pavement finds its way again.
      for (const list of streets.values()) for (const b of list) b.ready = undefined;
      n.key = "";
      for (const p of stage.props) for (const s of gather(p)) {
        if (space.block(s.x, s.z, 0.18, s.y + 2.2) > s.y + 0.9 && !s.dry && s.pose !== 1) continue;
        const k = cellOf(s.x, s.z), l = n.props.get(k);
        if (l) l.push(s); else n.props.set(k, [s]);
      }
    }
    const key = Math.floor(e.x / 24) + ":" + Math.floor(e.z / 24) + ":" + reach;
    if (key !== n.key) {
      n.key = key;
      const found = new Set<Beat>(), r = Math.ceil(reach / CELL), cx = Math.floor(e.x / CELL), cz = Math.floor(e.z / CELL);
      n.souls = [];
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        const k = (cx + i) * 4096 + cz + j;
        for (const b of streets.get(k) ?? []) found.add(b);
        n.souls.push(...(n.props.get(k) ?? []));
      }
      n.beats = [...found];
    }
    const wet = Math.max(rain, rainfall.value), day = citySchedule(hour, wet, snow), out = Math.min(1, 0.12 + day.pedestrianDensity * 0.95), covered = wet > 0.12;
    // A full street draws fewer people in the distance, never fewer beside you. Nobody behind the camera is drawn.
    n.reach = Math.min(reach, n.reach || reach);
    const far = n.reach * n.reach, look = camera.getWorldDirection(n.ahead), level = Math.hypot(look.x, look.z), lx = look.x / (level || 1), lz = look.z / (level || 1), steep = level < 0.55;
    const unseen = (ax: number, az: number) => { const d = ax * ax + az * az; return d > far || (!steep && d > 90 && ax * lx + az * lz < Math.sqrt(d) * 0.3); };
    let drawn = 0, fresh = 0;
    const stand = (s: Soul) => {
      if (unseen(s.x - e.x, s.z - e.z) || drawn >= most) return;
      const keen = chance(s.seed * 1.7);
      if (keen > (covered && !s.dry ? out * 0.45 : out)) return;
      const push = dodge(s, s.x, s.z, dt, s.pose === 1), o = dressed(s.seed, s.look), running = push > 0.8;
      drawn++;
      people.put(s.x + s.dx, s.y, s.z + s.dz, running ? Math.atan2(s.dx, s.dz) : s.yaw, height(o, s.seed), o, {
        phase: t * (running ? 11 : 1.15 + chance(s.seed) * 0.5) + s.seed, stride: running ? 1.1 : 0, pose: running ? 0 : s.pose, umbrella: covered && !s.dry && s.pose !== 7 && s.pose !== 1,
      });
    };
    for (const s of n.souls) stand(s);
    // Shopkeepers and café guests belong to their building.
    for (const list of bystanders().values())
      for (const p of list) {
        if (unseen((p.x - e.x) * 1.2, (p.z - e.z) * 1.2) || drawn >= most) continue;
        const id = p.seed * 977 + Math.round(p.x * 7 + p.z * 13), o = dressed(id, p.look ?? (id % 5 === 0 && !p.seated ? "sadri" : undefined));
        drawn++;
        people.put(p.x, p.y, p.z, p.yaw, height(o, id), o, { phase: t * 1.3 + id, stride: 0, pose: p.pose !== undefined ? (p.pose as Pose) : p.seated ? 1 : ([7, 2, 0, 4] as const)[id & 3] });
      }
    for (const b of n.beats) {
      // Working out a pavement takes a moment, so do a few of them a frame.
      if (!b.ready) {
        if (fresh >= 3) continue;
        fresh++;
        prepare(b, (x, z, r) => space.block(x, z, r, 2.2) > 0.45);
      }
      const { lanes, walkers, souls } = b.ready!;
      for (const s of souls) stand(s);
      for (const w of walkers) if (chance(w.seed * 2.3) < (covered ? out * 0.7 : out)) walk(b, lanes[w.lane], w);
    }
    if (drawn >= most) n.reach = Math.max(40, n.reach * 0.97);
    else if (drawn < most * 0.9) n.reach = Math.min(reach, n.reach * 1.01);
    function walk(b: Beat, lane: Float32Array, w: Walker) {
      if (w.beside && Math.random() < dt * 5) {
        const [bx, , bz] = spot(b.street, w.s + w.way * 0.6, b.side * (b.street.hw + laneAt(b, lane, w.s + w.way * 0.6) + w.beside * 1.5));
        w.blocked = space.block(bx, bz, 0.3, 2.2) > 0.45;
      }
      // Two people side by side fall into line where a parked car leaves room for one.
      w.tuck += ((w.blocked ? 1 : 0) - w.tuck) * (1 - Math.exp(-dt * 3));
      const wide = w.beside * (1 - w.tuck), at = w.s - (w.beside < 0 ? w.way * 1.1 * w.tuck : 0);
      const o = dressed(w.seed), size = height(o, w.seed), dir = b.side * (b.street.hw + laneAt(b, lane, at) + wide), [x, , z] = spot(b.street, at, dir);
      w.pause = Math.max(0, w.pause - dt);
      const want = w.pause ? 0 : w.pace * size * (covered ? 1.25 : 1);
      w.v += (want - w.v) * (1 - Math.exp(-dt * 5));
      w.s += w.way * w.v * dt;
      if (w.s > b.to || w.s < b.from) {
        w.s = Math.max(b.from, Math.min(b.to, w.s));
        w.way = w.way === 1 ? -1 : 1;
        w.lane = w.lane ? 0 : 1;
        w.pause = 0.4;
      } else if (!w.pause && !w.beside && Math.random() < dt * 0.022) w.pause = 2 + Math.random() * 4;
      if (unseen(x - e.x, z - e.z) || drawn >= most) return;
      const [nx, , nz] = spot(b.street, at + w.way * 0.8, b.side * (b.street.hw + laneAt(b, lane, at + w.way * 0.8) + wide));
      const [wx, , wz] = spot(b.street, w.s, b.side * (b.street.hw + 9));
      const aim = w.pause > 0.6 ? Math.atan2(wx - x, wz - z) : Math.atan2(nx - x, nz - z);
      w.facing += Math.atan2(Math.sin(aim - w.facing), Math.cos(aim - w.facing)) * (1 - Math.exp(-dt * 6));
      const push = dodge(w, x, z, dt), speed = Math.max(w.v, push), g = gait(speed, size);
      w.phase += dt * (speed > 0.12 ? g.turn : 1.2);
      drawn++;
      people.put(x + w.dx, 0.1, z + w.dz, push > 0.8 ? Math.atan2(w.dx, w.dz) : w.facing, size, o, { phase: w.phase, stride: speed > 0.12 ? g.stride : 0, pose: push > 0.8 ? 0 : w.pose === 6 && o.look !== "kameez" ? 0 : w.pose, umbrella: covered && w.pose !== 6 });
    }
  });
  return null;
}
