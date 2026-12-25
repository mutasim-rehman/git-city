"use client";

/**
 * Street furniture, parked cars and power lines. Only what is near the camera is
 * drawn, and loose things fly when the car hits them.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { dressing, LOOSE, SOLID, type Dressing as Plan, type Prop } from "@/lib/city/dressing";
import { onGaragePlot } from "@/lib/city/garages";
import { stoops } from "@/lib/city/mohalla";
import { onPlace } from "@/lib/city/places";
import { setStage } from "@/lib/city/streetlife";
import { ground, type Space } from "@/game/airspace";
import { box } from "@/game/physics/Footprints";
import { bodyShadow, coachMaterial } from "@/game/content/coachInk";
import { parkedModels } from "@/game/content/Coachwork";
import { plough } from "@/game/world/plough";
import { pool } from "@/game/world/motorpool";
import { kerbRide, shapeOf } from "@/game/content/rides";
import { masonry } from "@/ink/build/masonry";
import type { Lamp } from "@/ink/build/press";
import { shine } from "@/ink/lamplight";
import { fillBox, type Garden } from "@/ink/nature/garden";
import { Grove } from "@/ink/nature/Grove";
import { casters } from "./cull";
import { hidden, outline, type Outline } from "./horizon";
import { cutShapes, model, shapes } from "./propModels";
import { Sheet } from "./roadwork";
import { inView, look, view, type View } from "./view";

const CELL = 64;
/** Most copies of one shape drawn at once. */
const LIMIT = 420;
const MAX_PARKED = 26;
const cellOf = (x: number, z: number) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);

/** One piece knocked loose: where it is now and how it is moving. */
interface Debris { prop: Prop; piece: number; home: T.Vector3; at: T.Vector3; spin: T.Quaternion; v: T.Vector3; axis: T.Vector3; rate: number; rest: boolean; floor: number }
interface Kit {
  plan: Plan;
  cells: Map<number, Prop[]>;
  lots: Map<number, Plan["cars"]>;
  /** The outline of each square with something in it, and the squares that houses hide at the moment. */
  edges: Map<number, Outline>;
  veiled: Set<number>;
  /** Where each drawn part of a prop sits in the instance buffers. */
  slots: Map<Prop, number[]>;
  debris: Map<Prop, Debris[]>;
}
/** Lamps on things in the street: how far to the front, how far the light reaches, how strong it is and its colour. */
const LIT: Partial<Record<Prop["kind"], [number, number, number, number]>> = { lamp: [0, 12.5, 1, 1], kiosk: [1.6, 7, 0.85, 0], cart: [0.6, 6, 0.7, 0], chai: [1.2, 7.5, 0.95, 2], shelter: [0.4, 7.5, 0.6, 5] };
const frame = new T.Object3D(),
  whole = new T.Matrix4(),
  one = new T.Matrix4(),
  shift = new T.Matrix4(),
  turn = new T.Quaternion();
const stand = (p: Prop) => {
  frame.position.set(p.x, p.y, p.z);
  frame.rotation.set(0, p.yaw, p.kind === "pole" ? ((p.seed % 100) / 100 - 0.5) * 0.05 : 0, "YXZ");
  frame.scale.setScalar(1);
  frame.updateMatrix();
  return frame.matrix;
};

/** Clothes as flat outlines: width from the peg, and how far below the line. */
const WEAR: [number, number][][] = [
  [[-0.3, 0], [-0.86, -0.5], [-0.68, -0.86], [-0.42, -0.6], [-0.5, -1.9], [0.5, -1.9], [0.42, -0.6], [0.68, -0.86], [0.86, -0.5], [0.3, 0]],
  [[-0.95, 0], [-0.98, -1.7], [-0.3, -1.84], [0.35, -1.66], [0.96, -1.78], [0.95, 0]],
  [[-0.42, 0], [-0.46, -1.7], [-0.14, -1.72], [0, -0.55], [0.14, -1.72], [0.46, -1.7], [0.42, 0]],
  [[-0.34, 0], [-0.36, -2.3], [0.04, -2.12], [0.36, -2.34], [0.34, 0]],
];
const BIG = 1.28;
const DYES = ["#f2ead8", "#b8342f", "#f2ead8", "#2e7a78", "#e3a02f", "#e9dcc0", "#35558c", "#c2417a", "#93994a"];
/** Washing near both walls, where hands can reach. The middle of the line stays empty. */
function laundry(into: Sheet, from: [number, number, number], to: [number, number, number], at: (t: number) => [number, number, number]) {
  const L = Math.hypot(to[0] - from[0], to[2] - from[2]), dx = (to[0] - from[0]) / L, dz = (to[2] - from[2]) / L, r = (k: number) => { const v = Math.sin(from[0] * 3.7 + k * 78.2) * 43758.5; return v - Math.floor(v); };
  let k = 0;
  for (const [a, b] of [[1.6, L * (0.24 + 0.14 * r(91))], [L * (0.64 + 0.14 * r(92)), L - 1.6]] as const)
    for (let u = a; u < b; k++) {
      const shape = WEAR[Math.floor(r(k) * 4)]!, half = Math.max(...shape.map((q) => q[0])) * BIG, [x, y, z] = at((u + half) / L), blow = 0.06 + 0.16 * r(k + 40);
      const spot = ([p, h]: [number, number]): [number, number, number] => [x + dx * p * BIG - dz * h * -blow, y + h * BIG, z + dz * p * BIG + dx * h * -blow];
      for (let i = 1; i < shape.length - 1; i++) into.tri(spot(shape[0]!), spot(shape[i]!), spot(shape[i + 1]!), DYES[Math.floor(r(k + 7) * 9)]!, [3, 3, 3], false);
      u += half * 2 + 0.12 + 0.5 * r(k + 20);
    }
}

/** Cables as fine lines and flags as small triangles, grouped by neighbourhood. */
function cables(plan: Plan) {
  const lines = new Map<string, number[]>(),
    flags = new Sheet();
  const tints = ["#c93c3e", "#e9ae3c", "#2f8583", "#3b5488", "#c2417a", "#f0d8ae"];
  for (const { from, to, sag, flags: gay, wash } of plan.wires) {
    const key = Math.floor(from[0] / 620) + ":" + Math.floor(from[2] / 620);
    let list = lines.get(key);
    if (!list) lines.set(key, (list = []));
    const at = (t: number): [number, number, number] => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
    for (let i = 0; i < 9; i++) list.push(...at(i / 9), ...at((i + 1) / 9));
    if (gay)
      for (let i = 0; i < 15; i++) {
        const a = at((i + 0.18) / 15),
          b = at((i + 0.82) / 15),
          c = at((i + 0.5) / 15);
        c[1] -= 0.82;
        c[0] += 0.12 * Math.sin(i * 2.1 + from[0]);
        flags.tri(a, b, c, tints[i % 6], [3, 3, 3], false);
      }
    if (wash) laundry(flags, from, to, at);
  }
  return {
    lines: [...lines.values()].map((p) => new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(p, 3))),
    flags: flags.pos.length ? flags.split() : [],
  };
}

export function Dressing({ space, reach }: { space: Space; reach: number }) {
  const kit = useRef<Kit | null>(null);
  const forms = useRef<(T.InstancedMesh | null)[]>([]);
  const cars = useRef<(T.InstancedMesh | null)[]>([]);
  const hung = useRef<T.Group>(null);
  const last = useRef({ key: "", reach: 0, view: view() });
  const [boxes, setBoxes] = useState<Garden | null>(null);
  const things = useMemo(() => cutShapes(), []);
  const models = useMemo(() => parkedModels(), []);
  useEffect(() => () => [...things, ...models].forEach((o) => o.dispose()), [things, models]);

  useLayoutEffect(() => {
    const busy = (x: number, z: number, r: number) => space.block(x, z, r) > 0.6 || onGaragePlot(x, z, r) || onPlace(x, z, r);
    const plan = dressing(busy, ground);
    const cells: Kit["cells"] = new Map(),
      lots: Kit["lots"] = new Map();
    const file = <V extends { x: number; z: number }>(into: Map<number, V[]>, v: V) => {
      const k = cellOf(v.x, v.z),
        list = into.get(k);
      if (list) list.push(v);
      else into.set(k, [v]);
    };
    plan.props.forEach((p) => file(cells, p));
    plan.cars.forEach((c, i) => { if (!pool.taken("kerb " + i)) file(lots, c); });
    const clear: (() => void)[] = [];
    plan.props.forEach((p, i) => {
      const s = SOLID[p.kind];
      if (s) clear.push(space.physical.add(box(s.kind, "street " + p.kind + i, p.x, p.z, s.w, s.d, s.h, p.y, p.yaw)));
    });
    plan.cars.forEach((c, i) => {
      const id = "kerb " + i, ride = kerbRide(c.model), [w, d, h] = shapeOf(ride, "cm1").size;
      if (pool.taken(id)) return;
      const solid = space.physical.add(box("npc", "parked street " + i, c.x, c.z, w, d, h, c.y ?? 0, c.yaw));
      // Somebody drives it away: it is gone from the street, from the picture and from the book.
      const book = pool.park(id, { x: c.x, z: c.z, yaw: c.yaw, y: c.y ?? ground(c.x, c.z), ride, take: () => {
        solid();
        const list = lots.get(cellOf(c.x, c.z)), at = list?.indexOf(c) ?? -1;
        if (at >= 0) list!.splice(at, 1);
        last.current.key = "";
      } });
      clear.push(solid, book);
    });
    stoops().forEach((o, i) => clear.push(space.physical.add(box("bench", "stoop " + i, o.x, o.z, o.w, o.d, o.h, 0.1))));
    const edges: Kit["edges"] = new Map();
    for (const id of new Set([...cells.keys(), ...lots.keys()])) {
      // How far things reach from their middle: a bus stop 4, a lorry 6, a game of cricket in a lane 9. A pole is 11 high.
      const things = [...(cells.get(id) ?? []).map((p) => ({ x: p.x, z: p.z, y: p.y, r: p.kind === "wicket" ? 9.5 : 4 })), ...(lots.get(id) ?? []).map((p) => ({ x: p.x, z: p.z, y: p.y ?? 0, r: 6.5 }))];
      const end = (key: "x" | "z", way: 1 | -1) => way * Math.max(...things.map((p) => way * p[key] + p.r));
      edges.set(id, outline({ min: { x: end("x", -1), z: end("z", -1) }, max: { x: end("x", 1), y: Math.max(...things.map((p) => p.y)) + 11, z: end("z", 1) } }));
    }
    kit.current = { plan, cells, lots, edges, veiled: new Set(), slots: new Map(), debris: new Map() };
    setStage(plan.props);
    const grown: Garden = {};
    for (const p of plan.props) if (p.kind === "planter") fillBox(grown, p.x, p.y, p.z, p.yaw);
    // The boxes are planted a moment later, once the street itself is up.
    let here = true;
    queueMicrotask(() => { if (here) setBoxes(grown); });
    clear.push(shine("street", plan.props.flatMap((p): Lamp[] => { const l = LIT[p.kind]; return l ? [[p.x + Math.sin(p.yaw) * l[0], p.y, p.z + Math.cos(p.yaw) * l[0], l[1], l[2], l[3]]] : []; })));
    last.current.key = "";

    const { lines, flags } = cables(plan),
      group = hung.current!;
    const wire = new T.LineBasicMaterial({ color: "#2a2d33" });
    wire.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <fog_fragment>", "#include <fog_fragment>\n gl_FragColor.a=0.;");
    };
    const cloth = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9 });
    group.add(...lines.map((g) => new T.LineSegments(g, wire)), ...flags.map((g) => new T.Mesh(g, cloth)));
    return () => {
      here = false;
      clear.forEach((fn) => fn());
      casters.clear();
      group.clear();
      [...lines, ...flags, wire, cloth].forEach((o) => o.dispose());
      kit.current = null;
    };
  }, [space]);

  useFrame(({ camera }, delta) => {
    const k = kit.current;
    if (!k) return;
    // Only what the reader can see, with room to spare so a turn of the head never outruns it.
    const v = look(camera, last.current.view, 0.42), turn = v.cos < -1 ? "all" : Math.round(Math.atan2(v.x, v.z) / 0.24) + ":" + Math.round(v.cos * 12);
    const key = Math.floor(v.eye.x / 30) + ":" + Math.floor(v.eye.z / 30) + ":" + turn;
    if (veil(k, v.eye, reach) || key !== last.current.key || last.current.reach !== reach) {
      last.current.key = key;
      last.current.reach = reach;
      fill(k, v, reach, forms.current, cars.current);
    }
    collide(k);
    if (k.debris.size) tumble(k, Math.min(delta, 0.05), forms.current);
  });

  return (
    <group>
      {things.map((g, i) => (
        <instancedMesh key={i} ref={(m) => void (forms.current[i] = m)} args={[g, masonry(), LIMIT]} count={0} visible={false} frustumCulled={false} castShadow={shapes[i]!.cast} receiveShadow />
      ))}
      {models.map((g, i) => (
        <instancedMesh key={"car" + i} ref={(m) => void (cars.current[i] = m)} args={[g, coachMaterial(), MAX_PARKED]} count={0} frustumCulled={false} customDepthMaterial={bodyShadow} castShadow receiveShadow />
      ))}
      <group ref={hung} />
      {boxes && <Grove garden={boxes} />}
    </group>
  );
}
/** Finds the squares that houses hide now. Close ones always count as seen, because their shadows may show. */
function veil(k: Kit, eye: T.Vector3, reach: number) {
  const n = Math.ceil((reach * 1.15) / CELL), cx = Math.floor(eye.x / CELL), cz = Math.floor(eye.z / CELL);
  let changed = false;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const id = (cx + i) * 4096 + cz + j, edge = k.edges.get(id);
    if (!edge) continue;
    const gone = Math.max(Math.abs(i), Math.abs(j)) > 1 && hidden(edge, false);
    if (gone === k.veiled.has(id)) continue;
    if (gone) k.veiled.add(id); else k.veiled.delete(id);
    changed = true;
  }
  return changed;
}
/** Put everything within reach of the camera into the instance buffers. */
function fill(k: Kit, v: View, reach: number, forms: (T.InstancedMesh | null)[], cars: (T.InstancedMesh | null)[]) {
  const eye = v.eye,
    used = forms.map(() => 0),
    parked = cars.map(() => 0),
    n = Math.ceil((reach * 1.15) / CELL),
    cx = Math.floor(eye.x / CELL),
    cz = Math.floor(eye.z / CELL);
  k.slots.clear();
  // Nearest cells first, ring by ring, so a full buffer only ever drops far things.
  const order: [number, number, number][] = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) order.push([i, j, Math.max(Math.abs(i), Math.abs(j)) * 1000 + i * i + j * j]);
  order.sort((a, b) => a[2] - b[2]);
  // Only the first rings lie inside the shadow map.
  let close: [number[], number[]] | null = null;
  for (const [i, j, ring] of order) {
    if (!close && ring >= 3000) close = [used.slice(), parked.slice()];
    const id = (cx + i) * 4096 + cz + j;
    if (k.veiled.has(id)) continue;
    for (const p of k.cells.get(id) ?? []) {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (d > reach || !inView(v, p.x, p.z, 75)) continue;
      const m = model(p.kind, p.seed);
      stand(p);
      const base = whole.copy(frame.matrix),
        place: number[] = [],
        loose = k.debris.get(p);
      for (const part of m.parts) {
        const mesh = forms[part.shape],
          at = used[part.shape]!;
        // Small things leave first.
        if (!mesh || at >= LIMIT || d > reach * shapes[part.shape]!.far) {
          place.push(-1);
          continue;
        }
        used[part.shape]!++;
        place.push(at);
        one.multiplyMatrices(base, part.matrix);
        if (loose) one.premultiply(moved(loose[part.piece]));
        mesh.setMatrixAt(at, one);
      }
      if (LOOSE[p.kind]) k.slots.set(p, place);
    }
    for (const c of k.lots.get(id) ?? []) {
      const at = c.model,
        mesh = cars[at];
      if (!mesh || parked[at] >= MAX_PARKED || Math.hypot(c.x - eye.x, c.z - eye.z) > reach || !inView(v, c.x, c.z, 75)) continue;
      frame.position.set(c.x, (c.y ?? 0) + 0.02, c.z);
      frame.rotation.set(0, c.yaw, 0);
      frame.scale.setScalar(1);
      frame.updateMatrix();
      mesh.setMatrixAt(parked[at]++, frame.matrix);
    }
  }
  forms.forEach((m, i) => {
    if (!m) return;
    if (shapes[i]!.cast) casters.set(m, (close?.[0] ?? used)[i]!);
    m.count = used[i]!;
    m.visible = m.count > 0;
    m.instanceMatrix.needsUpdate = true;
  });
  cars.forEach((m, i) => {
    if (!m) return;
    casters.set(m, (close?.[1] ?? parked)[i]!);
    m.count = parked[i]!;
    m.visible = m.count > 0;
    m.instanceMatrix.needsUpdate = true;
  });
  // Far away, the street has been tidied up again.
  for (const p of k.debris.keys()) if (Math.hypot(p.x - eye.x, p.z - eye.z) > reach * 1.6) k.debris.delete(p);
}
const moved = (d: Debris) => shift.compose(d.at, d.spin, frame.scale.setScalar(1)).multiply(new T.Matrix4().makeTranslation(-d.home.x, -d.home.y, -d.home.z));

function collide(k: Kit) {
  if (!plough.live) return;
  const speed = Math.hypot(plough.vx, plough.vz);
  if (speed < 0.6) return;
  const sin = Math.sin(plough.yaw),
    cos = Math.cos(plough.yaw);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (const p of k.cells.get(cellOf(plough.x + i * 8, plough.z + j * 8)) ?? []) {
        const r = LOOSE[p.kind];
        if (!r || k.debris.has(p)) continue;
        const dx = p.x - plough.x,
          dz = p.z - plough.z;
        if (Math.abs(dx * cos - dz * sin) > plough.halfW + r * 0.7 || Math.abs(dx * sin + dz * cos) > plough.halfL + r * 0.7) continue;
        const m = model(p.kind, p.seed);
        const heavy = p.kind === "cart" || p.kind === "barrels" || p.kind === "bollards" ? 0.6 : 1;
        plough.struck += p.kind === "cart" ? 2.4 : p.kind === "cones" || p.kind === "pots" ? 0.5 : 1;
        k.debris.set(
          p,
          m.pieces.map((c, n): Debris => {
            const home = c.clone().applyMatrix4(stand(p)),
              kick = (0.75 + 0.5 * Math.random()) * heavy;
            // Pieces fly forward, a little outward and up.
            const side = Math.sign(dx * cos - dz * sin) || 1;
            return {
              prop: p,
              piece: n,
              home,
              at: home.clone(),
              spin: new T.Quaternion(),
              v: new T.Vector3(plough.vx * kick + side * cos * speed * 0.22 + Math.random() - 0.5, 1.4 + speed * 0.16 * kick, plough.vz * kick - side * sin * speed * 0.22 + Math.random() - 0.5),
              axis: new T.Vector3(plough.vz / speed, 0.3 * (Math.random() - 0.5), -plough.vx / speed).normalize(),
              rate: speed * (0.35 + 0.3 * Math.random()),
              rest: false,
              floor: p.y + Math.min(0.42, c.y * 0.7),
            };
          }),
        );
      }
}
function tumble(k: Kit, dt: number, forms: (T.InstancedMesh | null)[]) {
  const touched = new Set<number>();
  for (const [p, pieces] of k.debris) {
    if (pieces.every((d) => d.rest)) continue;
    for (const d of pieces) {
      if (d.rest) continue;
      d.v.y -= 19.6 * dt;
      d.at.addScaledVector(d.v, dt);
      if (d.at.y < d.floor) {
        d.at.y = d.floor;
        d.v.y = d.v.y < -2 ? -d.v.y * 0.34 : 0;
        const grip = Math.exp(-dt * 3.4);
        d.v.x *= grip;
        d.v.z *= grip;
        d.rate *= Math.exp(-dt * 3.8);
        if (Math.hypot(d.v.x, d.v.z) < 0.25 && !d.v.y) d.rest = true;
      }
      d.spin.premultiply(turn.setFromAxisAngle(d.axis, -d.rate * dt));
    }
    const place = k.slots.get(p);
    if (!place) continue;
    const base = whole.copy(stand(p));
    model(p.kind, p.seed).parts.forEach((part, i) => {
      if (place[i] < 0) return;
      one.multiplyMatrices(base, part.matrix).premultiply(moved(pieces[part.piece]));
      forms[part.shape]?.setMatrixAt(place[i]!, one);
      touched.add(part.shape);
    });
  }
  for (const i of touched) if (forms[i]) forms[i]!.instanceMatrix.needsUpdate = true;
}
