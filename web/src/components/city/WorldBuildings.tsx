"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import type { CityId, PositionedBuilding } from "@/lib/types";
import type { Space } from "@/game/airspace";
import { CELL, build, cells, type Built, type Cell, type Order } from "@/ink/build/city";
import { landmarks } from "@/ink/build/landmarks";
import { solid } from "@/ink/build/masonry";
import { signMesh } from "@/ink/build/signs";
import { shine } from "@/ink/lamplight";
import { placeSolids } from "@/game/placeSolids";
import { boxOf, piece, settle, useCulling, type Piece } from "./cull";
import { setHouses } from "./horizon";
import { register } from "./People";

type Point = { x: number; z: number };
type Pose = Point & { speed?: number; yaw?: number; vx?: number; vz?: number };
type Detail = 0 | 1 | 2;
/** The houses of a square, its towers and its signs. Each part is hidden on its own. */
type Shown = { detail: Detail; pieces: Piece[]; leave: () => void };

/** How near a square must be for each level of detail, and how far before it is dropped again. */
const NEAR = 34, NEAR_OUT = 62, MID = 215, MID_OUT = 270;
const viewDir = new T.Vector3();

function raise(b: Built, key: string): Shown {
  const pieces: Piece[] = [];
  const add = (m: T.Mesh | null, shade = false) => { if (m) { pieces.push(piece(m, boxOf(m), shade ? m : undefined)); settle(m); } };
  add(solid(b.solid, false), b.detail > 0);
  pieces[0]!.faces = b.faces;
  add(b.high && solid(b.high, false));
  add(signMesh(b.extras.signs));
  return { detail: b.detail, pieces, leave: register(key, b.extras.people) };
}

function clear(shown: Set<Piece>, s: Shown) {
  s.leave();
  for (const p of s.pieces) { shown.delete(p); p.group.removeFromParent(); (p.group as T.Mesh).geometry.dispose(); }
}

type Props = {
  city: CityId; buildings: PositionedBuilding[]; space: Space;
  detailAt: Pose | null; air: boolean; route: Point[]; target: Point | null;
  progress?: (percent: number) => void; arrive: () => void;
  /** How many times further away fine detail is wanted. A film looks at things for longer than a driver does. */
  fine?: number;
};
/**
 * Every building in the city. The whole skyline is always there in a simple form.
 * Squares near the player, on the route or ahead of the car are rebuilt with
 * more detail by a helper thread, then swapped in.
 */
export default function WorldBuildings({ buildings, space, detailAt, air, route, target, progress, arrive, fine = 1 }: Props) {
  const root = useMemo(() => new T.Group(), []);
  const squares = useMemo(() => cells(buildings, space.pads), [buildings, space]);
  const work = useMemo(() => ({ live: new Map<string, Shown>(), pieces: new Set<Piece>(), ready: [] as Built[], asked: new Map<string, Detail>(), worker: null as Worker | null, busy: false, percent: -1, calm: 0, next: 0 }), [squares]);
  // A closer drawing of a square may hang more lamps. Once they hang they stay, so no light goes out behind you.
  const lit = useMemo(() => new Map<string, { lamps: number; off: () => void }>(), [squares]);
  useEffect(() => () => { lit.forEach((l) => l.off()); lit.clear(); }, [lit]);
  const gl = useThree((s) => s.gl);

  useCulling(useCallback(() => work.pieces, [work]));
  useLayoutEffect(() => {
    setHouses(buildings);
    return () => setHouses([]);
  }, [buildings]);

  useLayoutEffect(() => {
    const off = landmarks().flatMap((l) => l.blocks.map(([x, z, w, d, h], i) => space.add(x, z, w, d, h, "building", l.name + " " + x + "," + z + "," + i)));
    off.push(...placeSolids(space));
    return () => off.forEach((f) => f());
  }, [space]);

  useEffect(() => {
    const s = work;
    try {
      const worker = new Worker(new URL("../../ink/build/city.worker.ts", import.meta.url));
      worker.onmessage = ({ data }: MessageEvent<Built | null>) => {
        if (data) s.ready.push(data);
        else s.busy = false;
      };
      worker.onerror = () => {
        worker.terminate();
        s.worker = null;
        s.busy = false;
        s.asked.clear();
      };
      s.worker = worker;
    } catch {
      s.worker = null;
    }
    // After a lost graphics context nothing is left in memory to send again, so build afresh.
    const again = () => { s.live.forEach((old) => clear(s.pieces, old)); s.live.clear(); s.asked.clear(); };
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextrestored", again);
    return () => {
      canvas.removeEventListener("webglcontextrestored", again);
      s.worker?.terminate();
      s.worker = null;
      s.busy = false;
      s.ready.length = 0;
      again();
    };
  }, [work, gl]);

  useFrame(({ camera }) => {
    const s = work, now = performance.now(), waiting = !!target || s.percent < 100;
    // Put finished squares on stage: one a frame in play, a handful while the player waits.
    for (let i = 0; i < (waiting ? 8 : 1) && s.ready.length; i++) {
      const b = s.ready.shift()!, old = s.live.get(b.key), fresh = raise(b, b.key);
      for (const p of fresh.pieces) { root.add(p.group); s.pieces.add(p); }
      const { lamps } = b.solid;
      if (lamps.length > (lit.get(b.key)?.lamps ?? -1)) lit.set(b.key, { lamps: lamps.length, off: shine("square " + b.key, lamps) });
      if (old) clear(s.pieces, old);
      s.live.set(b.key, fresh);
      if (s.asked.get(b.key) === b.detail) s.asked.delete(b.key);
    }
    if (!waiting && now < s.next) return;
    s.next = now + 80;
    const p: Pose = detailAt ?? { x: 0, z: -200 }, speed = p.speed ?? 0, yaw = p.yaw ?? 0, lead = air ? 5 : 3.4;
    const ahead = { x: p.x + (p.vx ?? -Math.sin(yaw) * speed) * lead, z: p.z + (p.vz ?? -Math.cos(yaw) * speed) * lead };
    const view = camera.getWorldDirection(viewDir);
    // A square is as near as its nearest edge, or the edge of a landmark that is wider than the square.
    const range = (c: Cell, a: Point) => {
      let d = Math.hypot(Math.max(0, Math.abs(c.x - a.x) - CELL / 2), Math.max(0, Math.abs(c.z - a.z) - CELL / 2));
      for (const [x, z, r] of c.spots) d = Math.min(d, Math.max(0, Math.hypot(x - a.x, z - a.z) - r));
      return d;
    };
    const focus = target ?? p, jobs: { cell: Cell; detail: Detail; order: number }[] = [];
    let done = 0;
    for (const c of squares) {
      const have = s.live.get(c.key)?.detail ?? -1, here = Math.min(range(c, focus), range(c, p)), soon = Math.min(here, range(c, ahead) + 6);
      const gps = here < 600 && route.some((r) => range(c, r) < 20), look = range(c, { x: p.x + view.x * 120, z: p.z + view.z * 120 });
      const full = (air ? 0.4 : 1) * fine;
      let want: Detail = soon < NEAR * full ? 2 : soon < MID * fine || gps || look < 60 ? 1 : 0;
      // Keep what is there for a while, so nothing flickers between levels.
      if (have === 2 && soon < NEAR_OUT * full) want = 2;
      else if (have >= 1 && want === 0 && soon < MID_OUT * fine) want = 1;
      if (have >= want && have >= 0) done++;
      if (have !== want && s.asked.get(c.key) !== want) jobs.push({ cell: c, detail: want, order: (have < 0 ? -2000 : want < have ? 3000 : 0) + soon - want * 60 });
    }
    if (!s.busy && jobs.length) {
      jobs.sort((a, b) => a.order - b.order);
      const first = jobs[0]!, batch = first.detail ? [first] : jobs.filter((j) => j.detail === 0).slice(0, 14);
      batch.forEach((j) => s.asked.set(j.cell.key, j.detail));
      const order: Order = { cells: batch.map((j) => j.cell), detail: first.detail };
      if (s.worker) {
        s.busy = true;
        s.worker.postMessage(order);
      } else batch.forEach((j) => s.ready.push(build(j.cell, j.detail)));
    }
    s.calm = done === squares.length ? s.calm + 1 : 0;
    const percent = s.calm >= 2 ? 100 : Math.min(99, Math.floor((100 * done) / Math.max(1, squares.length)));
    if (percent !== s.percent) {
      s.percent = percent;
      progress?.(percent);
    }
    if (target && s.calm >= 2) arrive();
  });
  return <primitive object={root} />;
}
