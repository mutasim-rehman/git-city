"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import type { CityId, PositionedBuilding } from "@/lib/types";
import type { Space } from "@/game/airspace";
import { CELL, build, cells, type Built, type Cell, type Order } from "@/ink/build/city";
import { landmarks } from "@/ink/build/landmarks";
import { solid } from "@/ink/build/masonry";
import { signMesh } from "@/ink/build/signs";
import { shine } from "@/ink/lamplight";
import { box as footprint } from "@/game/physics/Footprints";
import { placed } from "@/lib/city/places";
import { bendPoint, onAnchor } from "./bend";
import { BEHIND } from "./cull";
import { register } from "./People";

type Point = { x: number; z: number };
type Pose = Point & { speed?: number; yaw?: number; vx?: number; vz?: number };
type Detail = 0 | 1 | 2;
type Shown = { detail: Detail; group: T.Group; centre: T.Vector3; radius: number; leave: () => void };

/** How near a square must be for each level of detail, and how far before it is dropped again. */
const NEAR = 34, NEAR_OUT = 62, MID = 215, MID_OUT = 270;
const spot = new T.Vector3(), ball = new T.Sphere(), cone = new T.Frustum(), lens = new T.Matrix4();
/** Once a mesh is on the graphics card its copy in memory is not needed. */
function letGo(this: T.BufferAttribute) {
  this.array = new (this.array.constructor as new (n: number) => T.TypedArray)(0);
}

function raise(b: Built, key: string): Shown {
  const group = new T.Group();
  const add = (m: T.Mesh | null) => {
    if (!m) return;
    m.frustumCulled = false;
    m.raycast = () => {};
    for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) if (a instanceof T.BufferAttribute) a.onUpload(letGo);
    group.add(m);
  };
  const body = solid(b.solid, b.detail > 0), tall = b.high ? solid(b.high, false) : null;
  // One sphere round everything in the square, for hiding what is out of view.
  const box = new T.Box3();
  for (const m of [body, tall]) if (m) { m.updateMatrixWorld(true); box.union(new T.Box3().setFromBufferAttribute(m.geometry.getAttribute("position") as T.BufferAttribute).applyMatrix4(m.matrixWorld)); }
  const sphere = box.getBoundingSphere(new T.Sphere());
  add(body);
  add(tall);
  add(signMesh(b.extras.signs));
  group.matrixAutoUpdate = false;
  return { detail: b.detail, group, centre: sphere.center, radius: sphere.radius, leave: register(key, b.extras.people) };
}
function clear(s: Shown) {
  s.leave();
  s.group.removeFromParent();
  s.group.traverse((o) => { if (o instanceof T.Mesh) (o.geometry as T.BufferGeometry).dispose(); });
}

type Props = {
  city: CityId; buildings: PositionedBuilding[]; space: Space;
  detailAt: Pose | null; air: boolean; route: Point[]; target: Point | null;
  progress?: (percent: number) => void; arrive: () => void;
};
/**
 * Every building in the city. The whole skyline is always there in a simple form.
 * Squares near the player, on the route or ahead of the car are rebuilt with
 * more detail by a helper thread, then swapped in.
 */
export default function WorldBuildings({ buildings, space, detailAt, air, route, target, progress, arrive }: Props) {
  const root = useMemo(() => new T.Group(), []);
  const squares = useMemo(() => cells(buildings, space.pads), [buildings, space]);
  const work = useMemo(() => ({ live: new Map<string, Shown>(), ready: [] as Built[], asked: new Map<string, Detail>(), worker: null as Worker | null, busy: false, percent: -1, calm: 0, next: 0 }), [squares]);
  // The lamps of a square are the same at every level of detail, so they are hung once.
  const lit = useMemo(() => new Map<string, () => void>(), [squares]);
  useEffect(() => () => { lit.forEach((off) => off()); lit.clear(); }, [lit]);
  const gl = useThree((s) => s.gl);

  useLayoutEffect(() => {
    const off = landmarks().flatMap((l) => l.blocks.map(([x, z, w, d, h], i) => space.add(x, z, w, d, h, "building", l.name + " " + x + "," + z + "," + i)));
    for (const { dest, place, at } of placed())
      place.solids.forEach(([lx, lz, w, d, h, turn = 0, foot = 0], i) => {
        const [x, z] = at(lx, lz), yaw = dest.yaw + turn, top = dest.y + foot + h, quarter = Math.abs(yaw / (Math.PI / 2) - Math.round(yaw / (Math.PI / 2))) < 1e-3, across = quarter && Math.round(yaw / (Math.PI / 2)) % 2 !== 0;
        off.push(space.physical.add(footprint("building", dest.id + " " + i, x, z, w, d, h, dest.y + foot, yaw)));
        if (quarter) return void off.push(space.add(x, z, across ? d : w, across ? w : d, top));
        // A turned block becomes a row of columns for aircraft and for people on foot.
        const r = Math.min(w, d), long = Math.max(w, d) - r, n = Math.max(1, Math.ceil(long / Math.max(r, 0.8)) + 1), a = w > d ? yaw : yaw - Math.PI / 2;
        for (let k = 0; k < n; k++) { const s = n > 1 ? long * ((2 * k) / (n - 1) - 1) : 0; off.push(space.add(x + Math.cos(a) * s, z - Math.sin(a) * s, r, r, top)); }
      });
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
    const again = () => { s.live.forEach(clear); s.live.clear(); s.asked.clear(); };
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

  // Squares are drawn bent, so hide them by where they appear, not where they are.
  useEffect(
    () =>
      onAnchor((camera) => {
        cone.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        const { x, z } = camera.position;
        for (const s of work.live.values()) {
          const close = Math.hypot(s.centre.x - x, s.centre.z - z) < s.radius + BEHIND;
          ball.center.copy(bendPoint(spot.copy(s.centre)));
          ball.radius = s.radius + 14;
          s.group.visible = close || cone.intersectsSphere(ball);
        }
      }),
    [work],
  );

  useFrame(({ camera }) => {
    const s = work, now = performance.now(), waiting = !!target || s.percent < 100;
    // Put finished squares on stage: one a frame in play, a handful while the player waits.
    for (let i = 0; i < (waiting ? 8 : 1) && s.ready.length; i++) {
      const b = s.ready.shift()!, old = s.live.get(b.key), fresh = raise(b, b.key);
      root.add(fresh.group);
      if (!lit.has(b.key)) lit.set(b.key, shine("square " + b.key, b.solid.lamps));
      if (old) clear(old);
      s.live.set(b.key, fresh);
      if (s.asked.get(b.key) === b.detail) s.asked.delete(b.key);
    }
    if (!waiting && now < s.next) return;
    s.next = now + 80;
    const p: Pose = detailAt ?? { x: 0, z: -200 }, speed = p.speed ?? 0, yaw = p.yaw ?? 0, lead = air ? 5 : 3.4;
    const ahead = { x: p.x + (p.vx ?? -Math.sin(yaw) * speed) * lead, z: p.z + (p.vz ?? -Math.cos(yaw) * speed) * lead };
    const view = camera.getWorldDirection(new T.Vector3());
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
      const full = air ? 0.4 : 1;
      let want: Detail = soon < NEAR * full ? 2 : soon < MID || gps || look < 60 ? 1 : 0;
      // Keep what is there for a while, so nothing flickers between levels.
      if (have === 2 && soon < NEAR_OUT * full) want = 2;
      else if (have >= 1 && want === 0 && soon < MID_OUT) want = 1;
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
