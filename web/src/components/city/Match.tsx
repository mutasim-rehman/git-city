"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { plough } from "@/game/world/plough";
import { BALL, ballAt, deedAt, drawBail, drawBall, drawCover, drawStroke, find, GATE, placeAt, sceneAt, type Track } from "@/ink/build/cricket";
import { masonry } from "@/ink/build/masonry";
import type { Press } from "@/ink/build/press";
import { model } from "@/ink/build/stamp";
import { OVAL } from "@/lib/city/park";
import { bystanders, gait, outfitFor, people, type Bystander, type Outfit, type Pose } from "./People";
import { rainfall } from "./Surfaces";

/**
 * The Sunday match on the ground of the cricket club. The script of every ball is written in
 * `ink/build/cricket.ts`; here the players act it out, the ball flies and the ground claps.
 */
const { PI, abs, atan2, cos, exp, floor, hypot, max, min, sin } = Math;
const SEEN = 300, TRAIL = 8, STUMPS = 13.5, GRASS = 0.09;
const chance = (n: number) => { const v = sin(n * 12.9898 + 4.1) * 43758.5453; return v - floor(v); };
/** The side in the field wears green, the two who bat wear crimson, whichever club they belong to. So one look from the road tells them apart. */
const TEAMS = ["#0f5b43", "#ab2338"], CREAM = "#f1e9d6";

/** Off-white for everybody. Caps and sleeveless jumpers are in the colour of the side. */
const kits = new Map<string, Outfit>();
function kit(side: number, id: number, look: Outfit["look"]): Outfit {
  const key = `${look}${side}:${id}`;
  let o = kits.get(key);
  if (!o) {
    if (kits.size > 400) kits.clear();
    const r = chance(id * 3.3 + side * 17), base = outfitFor(id * 7 + side * 91 + 5, "kameez");
    o = { ...base, look, top: CREAM, bottom: r > 0.5 ? "#efe4cb" : "#f3ecdc", accent: TEAMS[side]!, trim: TEAMS[side]!, print: 0, build: 0.94 + 0.12 * chance(id + 0.4) };
    kits.set(key, o);
  }
  return o;
}
const COATS: Outfit[] = [
  { look: "umpire", top: "#f4eedf", bottom: "#2a2b35", skin: "#a26c47", hair: "#c9c2b6", accent: "#26304f", face: 7, seed: 0.2, build: 1.06 },
  { look: "umpire", top: "#f4eedf", bottom: "#33323a", skin: "#c98f66", hair: "#2e2220", accent: "#5a2430", face: 3, seed: 0.7, build: 0.97 },
];
/** People who stopped on their way through the park, outside the rope: how far round, how far out, who, and what they do. */
const CROWD = ([[-2.72, 1.6, 11, 4], [-2.69, 1.7, 12, 2], [-2.66, 1.9, 13, 2], [-2.44, 1.5, 14, 5], [-2.41, 1.6, 15, 0], [2.5, 1.6, 21, 4], [2.53, 1.7, 22, 2], [2.56, 1.6, 23, 0], [2.75, 1.7, 24, 5], [2.29, 1.8, 25, 4], [2.27, 1.6, 26, 2], [-1.2, 2.2, 31, 5], [-1.16, 2.0, 32, 4], [1.24, 2.1, 33, 2], [1.28, 2.0, 34, 0]] as const).map(([a, out, seed, pose]) => {
  const x = OVAL.x + cos(a) * (OVAL.w + out), z = OVAL.z + sin(a) * (OVAL.d + out), o = outfitFor(seed * 5 + 2, seed % 5 === 0 ? "child" : undefined);
  return { x, z, yaw: atan2(OVAL.x - x, OVAL.z - z), seed, pose: pose as Pose, o, size: o.look === "child" ? 0.7 : 0.97 };
});

type Actor = { x: number; z: number; yaw: number; phase: number; stride: number; dx: number; dz: number; on: boolean };
const actor = (): Actor => ({ x: 0, z: 0, yaw: 0, phase: 0, stride: 0, dx: 0, dz: 0, on: false });
/** Test pictures can ask for one moment: ?match=four@7.2 */
const asked = () => { if (process.env.NEXT_PUBLIC_RENDER_TEST !== "1" || typeof window === "undefined") return null; const q = new URLSearchParams(window.location.search).get("match"); if (!q) return null; const [kind, t] = q.split("@"); return { n: find(kind!, 0), t: Number(t) || 0 }; };

export function Match({ hour, rain, snow, paused = false }: { hour: number; rain: number; snow: number; paused?: boolean }) {
  const parts = useMemo(() => {
    const group = new T.Group(), one = (draw: (p: Press) => void, n: number) => { const m = new T.InstancedMesh(model(draw), masonry(), n); m.frustumCulled = false; m.raycast = () => {}; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; group.add(m); return m; };
    const ball = one(drawBall, 1), trail = one(drawStroke, TRAIL), bails = one(drawBail, 4), cover = new T.Mesh(model(drawCover), masonry());
    ball.castShadow = true;
    cover.position.set(OVAL.x, GRASS, OVAL.z); cover.castShadow = cover.receiveShadow = true; cover.visible = false; cover.raycast = () => {};
    group.add(cover); group.visible = false;
    return { group, ball, trail, bails, cover };
  }, []);
  useEffect(() => () => { for (const m of [parts.ball, parts.trail, parts.bails, parts.cover]) m.geometry.dispose(); for (const m of [parts.ball, parts.trail, parts.bails]) m.dispose(); }, [parts]);
  const live = useRef({ now: 0, off: -1, looked: -9, near: false, still: asked(), crowd: [] as { p: Bystander; pose: number | undefined }[], field: Array.from({ length: 11 }, actor), bats: Array.from({ length: 3 }, actor), umps: Array.from({ length: 2 }, actor) });
  const tools = useMemo(() => ({ o: new T.Object3D(), a: { x: 0, y: 0, z: 0 }, b: { x: 0, y: 0, z: 0 }, at: { x: 0, z: 0 } }), []);
  /** Hand the guests of the club back the way they were. */
  const rest = (l: { crowd: { p: Bystander; pose: number | undefined }[] }) => { for (const c of l.crowd) c.p.pose = c.pose; };
  useEffect(() => { const l = live.current; return () => rest(l); }, []);

  useFrame(({ clock }, raw) => {
    const l = live.current, { group, ball, trail, bails, cover } = parts, { o, a, b, at } = tools, eye = people.eye;
    if (hypot(eye.x - OVAL.x, eye.z - OVAL.z, eye.y) > SEEN) { if (l.near) { l.near = false; group.visible = false; rest(l); l.crowd = []; for (const q of [...l.field, ...l.bats, ...l.umps]) q.on = false; } return; }
    const fresh = !l.near, dt = paused ? 0 : min(raw, 0.08), t = clock.elapsedTime;
    l.near = group.visible = true;
    // One clock for the whole world.
    if (!paused || fresh) l.now = Date.now() / 1000;
    const n = l.still ? l.still.n : floor(l.now / BALL), u = l.still ? l.still.t : l.now - n * BALL, s = sceneAt(n), { plan } = s, end = plan.end;
    const wet = max(rain, rainfall.value, snow) > 0.12, play = !wet && hour >= 8 && hour < 18.2;
    // When play stops everybody makes for the club, and comes out of it again later.
    if (l.off < 0 || l.still) l.off = play ? 0 : 20;
    l.off = min(20, max(0, l.off + (play ? -dt : dt)));
    const away = !play || l.off > 0;
    cover.visible = wet && l.off > 9;
    const flying = play && ballAt(s, u, a);

    /** Move one player towards where the script wants them, and draw them. */
    const act = (q: Actor, track: Track | null, id: number, o_: Outfit, size: number, idle: Pose) => {
      if (!track || (track.from !== undefined && u < track.from) || (track.to !== undefined && u > track.to)) { if (play) { q.on = false; return; } }
      if (play && track) placeAt(track, u, at); else { if (!q.on) return; at.x = GATE[0] + 3; at.z = GATE[1] + (id % 5) * 0.9 - 2; }
      const was = q.on;
      if (!q.on) { q.on = true; q.yaw = atan2(OVAL.x - at.x, OVAL.z - at.z); q.phase = id; if (play && l.off > 0 && !fresh) { q.x = GATE[0]; q.z = GATE[1] + (id % 5) * 0.9 - 2; } else { q.x = at.x; q.z = at.z; } }
      const ex = at.x - q.x, ez = at.z - q.z, e = hypot(ex, ez), step = away ? 7.5 * dt : e < 0.7 ? e : max(9 * dt, 0);
      if (e > 90) { q.x = at.x; q.z = at.z; } else if (e > 1e-5) { const k = min(1, step / e); q.x += ex * k; q.z += ez * k; }
      let lastX = ex, lastZ = ez;
      const moved = was && dt > 0 ? min(e, step) / dt : 0;
      if (!play && e < 0.5) { q.on = false; return; }
      // Out of the way of a car on the grass.
      let wx = 0, wz = 0;
      if (plough.live) {
        const rx = q.x - plough.x, rz = q.z - plough.z;
        if (rx * rx + rz * rz < 400) {
          const S = sin(plough.yaw), C = cos(plough.yaw), over = rx * C - rz * S, ahead = -(rx * S + rz * C), room = plough.halfW + 1.8, v = hypot(plough.vx, plough.vz);
          if (abs(over) < room && ahead > -plough.halfL - 1.4 && ahead < plough.halfL + 1.8 + v * 0.8) { const by = (over < 0 ? -1 : 1) * (room - abs(over)); wx = by * C; wz = -by * S; }
        }
      }
      const g = 1 - exp(-dt * (wx || wz ? 7 : 1.4)), mx = (wx - q.dx) * g, mz = (wz - q.dz) * g;
      q.dx += mx; q.dz += mz;
      // A frozen test moment still knows how fast they were going.
      if (l.still && play && track) { const { x, z } = at; placeAt(track, u - 0.05, at); lastX = x - at.x; lastZ = z - at.z; }
      const speed = max(l.still ? hypot(lastX, lastZ) / 0.05 : moved, dt > 0 ? hypot(mx, mz) / dt : 0), d = play && track ? deedAt(track, u) : null;
      const free = d && d.pose > 10 && d.pose !== 12 && d.pose !== 22 && !(d.pose === 14 && speed > 0.9), look = free ? d.face : undefined, X = q.x + q.dx, Z = q.z + q.dz, going = speed > 0.9 && !free;
      const mark = flying ? a : { x: OVAL.x, z: OVAL.z + end * 11 };
      const want = look ?? (going ? (moved > 0.9 || l.still ? atan2(lastX, lastZ) : atan2(mx, mz)) : hypot(mark.x - X, mark.z - Z) < 1.2 ? q.yaw : atan2(mark.x - X, mark.z - Z));
      if (dt > 0 || !was) q.yaw += atan2(sin(want - q.yaw), cos(want - q.yaw)) * (was && !l.still ? 1 - exp(-dt * 9) : 1);
      let part: number | undefined, pose: Pose = idle;
      if (d) { const k = min(1, max(0, (u - d.from) / (d.to - d.from))); part = d.a + (d.b - d.a) * k; pose = d.pose as Pose; }
      if (dt > 0) {
        const f = gait(speed, size);
        q.stride = speed > 0.15 ? f.stride : q.stride * exp(-dt * 12);
        q.phase += dt * (speed > 0.15 ? f.turn : 1.2);
      }
      let stride = q.stride, phase = q.phase;
      if (going && pose < 11) pose = 0;
      // The last bound: the front foot comes down as the arm comes over.
      if (pose === 12 && part! > 0.02) { stride = 1.25 - 0.5 * max(0, part! - 0.5); phase = PI / 2 + (part! - 0.5) * 5; q.phase = phase; }
      else if (pose === 11 || (pose >= 13 && pose !== 22 && speed < 2)) stride = 0;
      else if (pose >= 13 && pose !== 22 && pose !== 19 && pose !== 18) { pose = 0; part = undefined; }
      people.put(X, GRASS, Z, q.yaw, size, o_, { phase, stride, pose, part: pose > 10 ? part ?? 0 : undefined });
    };
    for (let k = 0; k < 11; k++) act(l.field[k]!, s.players[k]!, k, kit(0, k + 1 + (((s.hour % 7) + 7) % 7) * 11, "cricketer"), 0.97 + 0.07 * chance(k + 0.7), ([0, 0, 5, 0, 4, 0, 5, 0, 4, 0, 5] as const)[k]!);
    for (let k = 0; k < 3; k++) act(l.bats[k]!, s.bats[k] ?? null, 20 + k, kit(1, plan.ids[k]! + 40, "batter"), 0.99 + 0.04 * chance(plan.ids[k]!), 22);
    for (let k = 0; k < 2; k++) act(l.umps[k]!, s.umpires[k]!, 30 + k, COATS[k]!, 1, 5);

    /* The ball, and the ink it leaves behind. */
    const show = flying && l.off === 0;
    ball.count = show ? 1 : 0;
    let strokes = 0;
    if (show) {
      const big = 0.15 * min(2.4, max(1, hypot(eye.x - a.x, eye.y - a.y, eye.z - a.z) / 34));
      o.position.set(a.x, a.y + GRASS, a.z); o.rotation.set(u * 9, u * 4, 0); o.scale.setScalar(big); o.updateMatrix(); ball.setMatrixAt(0, o.matrix); ball.instanceMatrix.needsUpdate = true;
      b.x = a.x; b.y = a.y; b.z = a.z;
      let px = a.x, py = a.y, pz = a.z;
      for (let i = 1; i <= TRAIL; i++) {
        if (!ballAt(s, u - i * 0.03, b)) break;
        const len = hypot(px - b.x, py - b.y, pz - b.z);
        // Only a ball that really moves draws a line.
        if (len < 0.2) break;
        const w = big * 0.5 * (1 - i / (TRAIL + 1)) ** 1.3;
        o.position.set(b.x, b.y + GRASS, b.z); o.lookAt(px, py + GRASS, pz); o.scale.set(w, w, len); o.updateMatrix(); if (i % 3) trail.setMatrixAt(strokes++, o.matrix);
        px = b.x; py = b.y; pz = b.z;
      }
    }
    trail.count = strokes; trail.instanceMatrix.needsUpdate = true;
    let k = 0;
    if (!wet) for (const e of [-1, 1]) for (const h of [-1, 1]) {
      const f = e === end && s.bails > 0 && u > s.bails ? u - s.bails : 0, fall = min(f, 0.75 + h * 0.06);
      o.position.set(OVAL.x + h * 0.13 + h * 2.2 * fall, max(0.14, 1.5 + 5.2 * fall - 9.4 * fall * fall), OVAL.z + e * (STUMPS + 3.4 * fall)); o.rotation.set(0, h * 7 * fall, h * 13 * fall); o.scale.setScalar(1); o.updateMatrix(); bails.setMatrixAt(k++, o.matrix);
    }
    bails.count = k; bails.instanceMatrix.needsUpdate = true;

    /* Everybody round the rope. */
    const clapping = (seed: number) => play && l.off === 0 && !!s.clap && u > s.clap[0] + chance(seed) * 0.8 && u < s.clap[1] - chance(seed + 5) * 1.6;
    if (play) for (const c of CROWD) if (hypot(c.x - eye.x, c.z - eye.z) < 170) { const f = clapping(c.seed); people.put(c.x, 0.06, c.z, c.yaw + 0.12 * sin(t * 0.3 + c.seed), c.size, c.o, { phase: t * (f ? 1.3 : 1.1) + c.seed, stride: 0, pose: f ? 14 : c.pose }); }
    // The guests of the club are there already. They only need a reason to clap.
    if (t - l.looked > 3 || t < l.looked) {
      l.looked = t;
      const known = new Map(l.crowd.map((c) => [c.p, c]));
      l.crowd = [];
      for (const list of bystanders().values()) for (const p of list) if (p.x > 92 && p.x < 116 && p.z > 160 && p.z < 256 && p.pose !== 3) l.crowd.push(known.get(p) ?? { p, pose: p.pose });
    }
    for (const c of l.crowd) c.p.pose = c.pose !== 7 && clapping(c.p.seed) ? (c.pose === 1 || (c.pose === undefined && c.p.seated) ? 15 : 14) : c.pose;
  });
  return <primitive object={parts.group} />;
}
