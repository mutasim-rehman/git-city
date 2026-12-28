"use client";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { dhow, ferry, fisher, skiff } from "@/ink/build/boats";
import type { Sign } from "@/ink/build/facade";
import { masonry } from "@/ink/build/masonry";
import { M, type Press } from "@/ink/build/press";
import { signMesh } from "@/ink/build/signs";
import { model } from "@/ink/build/stamp";
import { inkUniforms } from "@/ink/language";
import { seen } from "@/ink/palette";
import { BRIDGES, HOUSES, JETTIES, LIGHT, QUAY } from "@/lib/city/harbour";
import { sea } from "@/lib/city/relief";
import { piece, useCulling } from "./cull";
import { Parcel } from "./parcel";
import { gait, outfitFor, people, register, type Bystander, type Outfit } from "./People";
import { windStrength } from "./Surfaces";

/**
 * Everything at Saffron harbour that moves or lives: painted boats on their ropes,
 * gulls, the lamp of the lighthouse, shop signs, and the people of the village.
 * The stone and the houses are drawn with the land, in `ink/land/harbour.ts`.
 */
const { abs, cos, hypot, max, min, PI, sin } = Math;
export type Craft = "fisher" | "skiff" | "dhow" | "ferry";
const DRAW: Record<Craft, (p: Press, i: number) => void> = { fisher, skiff, dhow, ferry };
const COATS_OF: Record<Craft, number> = { fisher: 4, skiff: 4, dhow: 3, ferry: 2 };
const shapes = new Map<string, T.BufferGeometry>();
/** One boat, drawn once and shared by every place that shows it. */
export function boat(kind: Craft, coat: number) {
  const i = coat % COATS_OF[kind], key = kind + i;
  let g = shapes.get(key);
  if (!g) shapes.set(key, (g = model((p) => DRAW[kind](p, i))));
  return g;
}

type Berth = { kind: Craft; coat: number; x: number; z: number; yaw: number };
/** Fishing boats lie with their bows to the quay. The small ones tie up along the jetties. */
function berths(): Berth[] {
  const out: Berth[] = [], bow = 2.02;
  [-965, -957, -934.5, -926.5, -918.5, -891, -883, -872.5, -864.5, -824.5, -816.5, -806, -798, -789, -763.5, -755.5, -724, -715.5].forEach((z, i) => {
    const yaw = bow + 0.16 * sin(i * 2.3), reach = 9.2 + 0.8 * sin(i * 1.7);
    out.push({ kind: "fisher", coat: (i * 3 + (i >> 2)) % 4, x: QUAY.x0 - 1.2 - reach * sin(yaw), z: z - 2.4, yaw });
  });
  JETTIES.forEach(([z, l], i) => { for (const e of [-1, 1]) for (let k = 0; k < (l > 20 ? 2 : 1); k++) out.push({ kind: "skiff", coat: i + k * 2 + (e > 0 ? 1 : 0), x: QUAY.x0 - 7.4 - k * 9.2, z: z + e * 3.7, yaw: (e * PI) / 2 + 0.06 * sin(i + k) }); });
  // Others lie at anchor in the bay, inside the arc of the road.
  ([[1662, -742, 2.4, 0], [1694, -774, 1.9, 2], [1702, -886, 0.7, 1], [1668, -936, 1.2, 3], [1626, -1012, 2.8, 0], [1640, -688, 0.4, 1]] as const).forEach(([x, z, yaw, coat]) => out.push({ kind: "fisher", coat, x, z, yaw }));
  ([[1683, -826, 1], [1718, -800, 2.2], [1650, -868, 0.2], [1741, -958, 1.4], [1786, -838, 0.5], [1779, -866, 2.7]] as const).forEach(([x, z, yaw], i) => out.push({ kind: "skiff", coat: i, x, z, yaw }));
  out.push({ kind: "ferry", coat: 0, x: 1574.5, z: -868, yaw: 0.02 }, { kind: "dhow", coat: 0, x: 1776, z: -978, yaw: 2.5 }, { kind: "dhow", coat: 1, x: 1612, z: -924, yaw: 0.5 });
  return out;
}
const at = new T.Object3D();
const wingScratch = new T.Matrix4();
/** Sets a boat on the water: it rises, rolls and tugs at its rope. */
function float(kind: Craft, i: number, x: number, z: number, yaw: number, t: number, wind: number) {
  const big = kind === "ferry" || kind === "dhow" ? 0.5 : kind === "fisher" ? 0.8 : 1.25, a = t * (0.9 + 0.13 * (i % 5)) + i * 2.4, w = 0.55 + wind * 0.9;
  at.position.set(x, sea + 0.04 + 0.11 * big * w * sin(a), z);
  at.rotation.set(0.016 * big * w * sin(a * 0.8 + 1), yaw + 0.012 * sin(a * 0.31), 0.045 * big * w * sin(a * 0.66 + 2), "YXZ");
  at.updateMatrix();
  return at.matrix;
}
function useFleet() {
  return useMemo(() => {
    const lists = new Map<string, { kind: Craft; coat: number; list: Berth[] }>(), group = new T.Group();
    const all = berths(), parcel = new Parcel(16, all.length), box = new T.Box3(), boats = new T.Group();
    let first = 0;
    for (const b of all) { const k = b.kind + (b.coat % COATS_OF[b.kind]); (lists.get(k) ?? lists.set(k, { kind: b.kind, coat: b.coat, list: [] }).get(k)!).list.push(b); }
    const fleet = [...lists.values()].map(({ kind, coat, list }) => {
      const shape = boat(kind, coat), mesh = new T.InstancedMesh(shape, masonry(), list.length), start = first;
      first += list.length;
      mesh.instanceMatrix = parcel.places(start);
      shape.computeBoundingBox();
      const hull = shape.boundingBox!, reach = Math.hypot(Math.max(hull.max.x, -hull.min.x), Math.max(hull.max.z, -hull.min.z)) + 1;
      for (const b of list) box.expandByPoint(at.position.set(b.x - reach, sea - 2, b.z - reach)).expandByPoint(at.position.set(b.x + reach, sea + hull.max.y + 1, b.z + reach));
      mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.raycast = () => {};
      boats.add(mesh);
      return { kind, list, mesh, start };
    });
    group.add(boats);
    // Room for their shadows.
    const pier = piece(boats, box);
    pier.radius += 30;
    /** Every boat a little further on. */
    const sail = (t: number, wind: number) => {
      for (const { kind, list, start } of fleet) list.forEach((b, i) => float(kind, i + kind.length, b.x, b.z, b.yaw, t, wind).toArray(parcel.rows, (start + i) * 16));
      parcel.send(all.length);
    };
    sail(0, 0);
    return { group, boats, fleet, sail, piers: [pier] };
  }, []);
}

/** Boards over the shops of the front row. */
const boards = (): Sign[] => HOUSES.filter((h) => h.cell !== undefined).map((h) => ({ x: QUAY.front + h.back - 0.215, y: QUAY.y + h.low + 0.57, z: h.z, yaw: -PI / 2, w: min(2 * h.W - 1.4, 6), h: 0.9, cell: h.cell! }));

/** People who stay in one place: at tables, over nets, in doorways and at the edge of the water. */
function folk(): Bystander[] {
  const out: Bystander[] = [], y: number = QUAY.y, put = (x: number, z: number, yaw: number, seated = false, h = y) => out.push({ x, y: h, z, yaw, seed: out.length * 7 + 5, seated });
  for (const h of HOUSES) {
    const X = QUAY.front + h.back, e = h.seed % 2 ? 1 : -1;
    // West is out of the door. The local x axis of a house runs south.
    if (h.trade === "tea") {
      for (const k of [-1, 0, 1]) { const x = X - 2.3, z = h.z + k * h.W * 0.62; put(x - 1.15, z + 0.5, PI / 2 + 0.4, true); if (k) put(x + 0.4, z - 1.25, 0.2, true); }
      put(X - 5.7, h.z - e * h.W * 0.45 + 0.4, -PI / 2, true); put(X - 1.1, h.z + e * 1.2, -PI / 2);
    } else if (h.trade === "store") { put(X - 4.6, h.z + e * h.W * 0.62, PI / 2 - 0.5, true); put(X - 3.2, h.z + e * h.W * 0.1, PI - 0.6 * e, true); put(X - 5.4, h.z - e * h.W * 0.3, PI / 2); }
    else if (h.trade === "shop") { put(X - 2, h.z + e * h.W * 0.35, PI / 2 + 0.2); put(X + 1.6, h.z + e * h.W * 0.3, -PI / 2); if (h.seed % 3) put(X - 2.6, h.z + e * h.W * 0.55, PI / 2 - 0.7); }
    else { put(X - 1.1, h.z - e * h.W * 0.5, -PI / 2 + 0.2, true); }
  }
  // Round the old tree, and looking out to sea.
  for (const a of [0.3, 1.5, 2.4, 4.3, 5.2]) put(1829.2 + 2.5 * sin(a), -851 + 2.5 * cos(a), a, true, y + 0.2);
  for (const z of [-953, -897, -860, -829, -796, -752, -719]) { put(QUAY.x0 + 2.5, z, -PI / 2 + 0.3 * sin(z)); if (z % 2) put(QUAY.x0 + 2.7, z + 1.2, -PI / 2 - 0.5); }
  JETTIES.forEach(([z, l]) => put(QUAY.x0 - l + 2.6, z + 0.2, -PI / 2, false));
  put(LIGHT.x + 1.2, LIGHT.z + 10.2, 0.2, false, LIGHT.y); put(LIGHT.x - 3, LIGHT.z + 9.4, 0.1, true, LIGHT.y);
  return out;
}
/** A clock that stops while somebody frames a photograph. */
function useBeat(still: boolean) {
  const beat = useRef({ t: 0, dt: 0 });
  useFrame((_, dt) => { const b = beat.current; b.dt = still ? 0 : min(dt, 0.08); b.t += b.dt; });
  return beat;
}

type Stroller = { z: number; lane: number; way: number; pace: number; o: Outfit; seed: number; push: number };
const LANES = [1818.4, 1820.6, 1822.8, 1825];
/** People walking the length of the quay. They step aside for whoever comes by. */
function Strollers({ who, still }: { who?: { current: { x: number; z: number } }; still: boolean }) {
  const beat = useBeat(still);
  const list = useMemo<Stroller[]>(() => Array.from({ length: 22 }, (_, i) => ({ z: -968 + ((i * 61.7) % 258), lane: (i * 7) % 4, way: i % 2 ? 1 : -1, pace: 1.25 + 0.5 * ((i * 0.37) % 1), o: outfitFor(i * 13 + 41, i % 6 === 0 ? "kameez" : undefined), seed: i * 3.1, push: 0 })), []);
  useFrame(({ camera }) => {
    if (hypot(camera.position.x - 1822, camera.position.z + 840) > 330) return;
    const { t, dt } = beat.current, wet = inkUniforms.inkAir.value.y > 0.35;
    for (const w of list) {
      w.z += w.way * w.pace * dt;
      if (w.z > -712) w.way = -1; else if (w.z < -968) w.way = 1;
      const me = who?.current, d = me ? hypot(me.x - LANES[w.lane]!, me.z - w.z) : 99, want = d < 5 ? (me!.x > LANES[w.lane]! ? -1 : 1) * (5 - d) * 0.7 : 0;
      w.push += (want - w.push) * (1 - Math.exp(-dt * 6));
      const x = max(1816.8, min(1826.4, LANES[w.lane]! + 0.7 * sin(w.z * 0.09 + w.seed) + w.push)), step = gait(w.pace);
      people.put(x, QUAY.y, w.z, w.way > 0 ? 0 : PI, 0.96 + 0.08 * ((w.seed * 0.71) % 1), w.o, { phase: t * step.turn + w.seed, stride: step.stride, umbrella: wet });
    }
  });
  return null;
}

const WING = seen("#f3ecdc"), TIP = seen("#5c6670");
/** One wing of a gull, hinged at the body. The other is its mirror image. */
const wing = (e: 1 | -1) => model((p) => {
  for (const [a, b, c, d, f, paint] of [[0, 0.24, 0.62, 0.2, 0.1, WING], [0.62, 0.2, 1.15, 0.04, 0, TIP]] as const) {
    p.ink(paint, M.paint, { line: 1 });
    for (const up of [1, -1]) {
      const q = [[e * a, f, b], [e * c, f * 0.4, d], [e * c, f * 0.4, d - 0.26], [e * a, f, -b * 0.6]] as [number, number, number][];
      if (up * e > 0) p.quad(...q[0]!, ...q[1]!, ...q[2]!, ...q[3]!); else p.quad(...q[3]!, ...q[2]!, ...q[1]!, ...q[0]!);
    }
  }
});
const body = () => model((p) => p.ink(WING).rod(0, 0, -0.5, 0, 0.02, 0.5, 0.11).ink(seen("#e2a63a")).rod(0, 0, 0.5, 0, -0.03, 0.72, 0.04));
function Gulls({ x, y, z, still, count = 9 }: { x: number; y: number; z: number; still: boolean; count?: number }) {
  const beat = useBeat(still);
  const kit = useMemo(() => {
    const group = new T.Group(), parts = [body(), wing(1), wing(-1)].map((g) => { const m = new T.InstancedMesh(g, masonry(), count); m.frustumCulled = false; m.raycast = () => {}; group.add(m); return m; });
    return { group, parts };
  }, [count]);
  useEffect(() => () => kit.parts.forEach((m) => { m.dispose(); m.geometry.dispose(); }), [kit]);
  useFrame(({ camera }) => {
    const [night, wet] = [inkUniforms.inkAir.value.x, inkUniforms.inkAir.value.y];
    kit.group.visible = night < 0.6 && wet < 0.5 && hypot(camera.position.x - x, camera.position.z - z) < 420;
    if (!kit.group.visible) return;
    const { t } = beat.current;
    for (let i = 0; i < count; i++) {
      const a = t * (0.16 + 0.012 * i) + i * 2.2, r = 17 + 6.5 * i, flap = max(0, sin(t * 0.7 + i * 1.9)) * 0.75 * sin(t * 9 + i * 2) + 0.16;
      at.position.set(x + r * sin(a), y + 5 * sin(a * 1.7 + i) + i * 1.6, z + r * 0.8 * cos(a));
      at.rotation.set(0, a + PI / 2, -0.3, "YXZ"); at.scale.setScalar(1.35); at.updateMatrix();
      kit.parts[0]!.setMatrixAt(i, at.matrix);
      wingScratch.copy(at.matrix);
      for (const e of [1, -1]) { at.position.set(0, 0.04, 0.05); at.rotation.set(0, 0, e * flap); at.scale.setScalar(1); at.updateMatrix(); kit.parts[e > 0 ? 1 : 2]!.setMatrixAt(i, at.matrix.premultiply(wingScratch)); }
    }
    for (const m of kit.parts) m.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={kit.group} />;
}
/** The lamp of the lighthouse. It burns amber, or teal once the radio story has mended it. */
function Lamp({ mended }: { mended: boolean }) {
  const ref = useRef<T.Mesh>(null), g = useMemo(() => [seen("#ffc95e"), seen("#8ff0d6")].map((c) => model((p) => p.ink(c, M.lamp, { glow: 1 }).lathe([[1.5, 0], [2.05, 0.8], [2.2, 1.8], [2.05, 2.8], [1.5, 3.6]], 0, 0, 0, 12, true))), []);
  useEffect(() => () => g.forEach((s) => s.dispose()), [g]);
  return <mesh ref={ref} geometry={g[+mended]} material={masonry()} position={[LIGHT.x - 2.5, LIGHT.y + 32.3, LIGHT.z - 2]} />;
}

export function Harbour({ mended = false, still = false, who }: { mended?: boolean; /** People and gulls hold their pose. */ still?: boolean; who?: { current: { x: number; z: number } } }) {
  const { group, boats, fleet, sail, piers } = useFleet(), signs = useMemo(() => signMesh(boards()), []);
  useEffect(() => register("harbour", folk()), []);
  useEffect(() => () => { fleet.forEach((f) => f.mesh.dispose()); signs?.geometry.dispose(); }, [fleet, signs]);
  useCulling(useCallback(() => piers, [piers]));
  useFrame(({ camera, clock }) => {
    const d = hypot(camera.position.x - 1780, camera.position.z + 840);
    group.visible = d < 1500;
    if (signs) signs.visible = d < 420;
    // From far off nobody sees them rock.
    if (!boats.visible || d > 700) return;
    for (const { mesh } of fleet) mesh.castShadow = d < 300;
    sail(clock.elapsedTime, windStrength.value);
  });
  return (
    <>
      <primitive object={group} />
      {signs && <primitive object={signs} />}
      <Lamp mended={mended} />
      <Gulls x={1792} y={15} z={-890} still={still} />
      <Strollers who={who} still={still} />
    </>
  );
}
/** Boats under way along the outside of the city, one for each quarter you have visited. */
export function Traffic({ mask, quarters }: { mask: number; quarters: number }) {
  const root = useMemo(() => {
    const g = new T.Group(), kinds: Craft[] = ["dhow", "ferry", "fisher", "dhow", "fisher", "ferry", "dhow"];
    for (let i = 0; i < quarters; i++) { const kind = kinds[i % 7]!, m = new T.Mesh(boat(kind, i), masonry()); m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.raycast = () => {}; m.userData.kind = kind; g.add(m); }
    return g;
  }, [quarters]);
  const time = useRef(0);
  useFrame((_, dt) => {
    time.current += min(dt, 0.1);
    root.children.forEach((m, i) => {
      m.visible = !!(mask & (1 << i));
      if (!m.visible) return;
      const t = time.current * (0.012 + 0.0016 * i) + i * 1.93, side = i % 2 ? -1 : 1;
      m.matrix.copy(float(m.userData.kind as Craft, i, side * (518 + 12 * i), sin(t) * 1240, cos(t) > 0 ? 0 : PI, time.current, windStrength.value));
      m.matrixWorldNeedsUpdate = true;
    });
  });
  return <primitive object={root} />;
}
/** Berths keep clear of the bridges. Used by the checks. */
export const clearOfBridges = () => berths().every((b) => b.x < 1768 || BRIDGES.every((z) => abs(b.z - z) > 8));
