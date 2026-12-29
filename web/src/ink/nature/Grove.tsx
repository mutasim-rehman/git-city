import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { distantLeaf, foliage } from "./foliage";
import { STRIDE, type Garden } from "./garden";
import { GIANTS, LOW, plantShape, type Species } from "./trees";

/**
 * Draws everything that grows. Close plants are drawn leaf clump by leaf clump
 * and throw shadows, those further off are simpler, and the rest stand in one
 * list for each large square of land. The number of detailed plants is capped,
 * so a thick forest costs no more than a park.
 */
const { floor, hypot, max, min } = Math;
/** Side of a square used to find what is near, and of one used for distant plants. */
const CELL = 96, REGION = 1152;
const REACH = { near: 110, middle: 480 }, MOST = { near: 130, middle: 800, close: 260, low: 2400 };
/** A film has time to draw more plants with care: how many times further, and how many times as many. Set it before the plants are laid out. */
/** `shadows` is set from the view quality menu: leaf shadows only on high/ultra. */
export const lush = { reach: 1, most: 1, shadows: false };
const reachOf = (kind: Species) => (kind === "bush" ? 300 : kind === "fern" ? 120 : LOW.has(kind) ? 170 : REACH.middle) * lush.reach;
const key = (x: number, z: number) => floor(x / CELL) * 8192 + floor(z / CELL);

type Bed = { kind: Species; low: boolean; place: Float32Array; paint: Float32Array; cells: Map<number, number[]>; near: T.InstancedMesh; middle: T.InstancedMesh; from: T.Vector4; seen: T.Vector3; look: T.Vector3 };

function lay(kind: Species, rows: ArrayLike<number>, root: T.Group): Bed {
  const n = rows.length / STRIDE, low = LOW.has(kind), place = new Float32Array(n * 16), paint = new Float32Array(n * 3), cells = new Map<number, number[]>(), regions = new Map<string, number[]>();
  const o = new T.Object3D(), c = new T.Color();
  for (let i = 0; i < n; i++) {
    const k = i * STRIDE, x = rows[k]!, z = rows[k + 2]!;
    o.position.set(x, rows[k + 1]!, z);
    o.scale.set(rows[k + 3]!, rows[k + 4]!, rows[k + 5]!);
    o.rotation.y = rows[k + 6]!;
    o.updateMatrix();
    o.matrix.toArray(place, i * 16);
    c.setHex(rows[k + 7]!).toArray(paint, i * 3);
    const id = key(x, z);
    (cells.get(id) ?? cells.set(id, []).get(id)!).push(i);
    if (!low) { const r = floor(x / REGION) + "," + floor(z / REGION); (regions.get(r) ?? regions.set(r, []).get(r)!).push(i); }
  }
  const shape = plantShape(kind), kit = foliage(low, GIANTS.has(kind)), from = new T.Vector4(0, 0, 0, 0);
  const sheet = (g: T.BufferGeometry, m: T.Material, most: number) => {
    const mesh = new T.InstancedMesh(g, m, max(1, min(n, most * lush.most)));
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * 3), 3);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.count = 0;
    mesh.raycast = () => {};
    root.add(mesh);
    return mesh;
  };
  const near = sheet(shape[0]!, kit.leaf, low ? MOST.close : MOST.near), middle = sheet(shape[1]!, kit.leaf, low ? MOST.low : MOST.middle);
  near.castShadow = !low && lush.shadows;
  near.customDepthMaterial = kit.cast;
  const far = low ? null : distantLeaf(from);
  for (const list of regions.values()) {
    const m = new T.InstancedMesh(shape[2]!, far!, list.length);
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
    list.forEach((i, k) => {
      (m.instanceMatrix.array as Float32Array).set(place.subarray(i * 16, i * 16 + 16), k * 16);
      (m.instanceColor!.array as Float32Array).set(paint.subarray(i * 3, i * 3 + 3), k * 3);
    });
    m.computeBoundingSphere();
    m.raycast = () => {};
    root.add(m);
  }
  return { kind, low, place, paint, cells, near, middle, from, seen: new T.Vector3(Infinity, 0, 0), look: new T.Vector3() };
}

const pick = new Uint32Array(1 << 15), away = new Float32Array(1 << 15), bins = new Uint16Array(64);
/** Chooses which plants are drawn with care from here. */
function tend(b: Bed, eye: T.Vector3, look: T.Vector3) {
  const reach = reachOf(b.kind), first = (b.low ? 40 : REACH.near) * lush.reach, level = hypot(look.x, look.z), fx = look.x / (level || 1), fz = look.z / (level || 1), ahead = level > 0.72;
  let n = 0;
  bins.fill(0);
  for (let i = floor((eye.x - reach) / CELL); i <= floor((eye.x + reach) / CELL); i++)
    for (let j = floor((eye.z - reach) / CELL); j <= floor((eye.z + reach) / CELL); j++) {
      const cell = b.cells.get(i * 8192 + j);
      if (!cell) continue;
      for (const k of cell) {
        const dx = b.place[k * 16 + 12]! - eye.x, dy = b.place[k * 16 + 13]! - eye.y, dz = b.place[k * 16 + 14]! - eye.z, d = hypot(dx, dy, dz);
        // Behind the reader only the plants whose shadow may reach into view are kept.
        if (d > reach || n >= pick.length || (ahead && d > (b.low ? 12 : first) && dx * fx + dz * fz < -30)) continue;
        pick[n] = k; away[n] = d; n++;
        bins[floor((d / reach) * 63)]!++;
      }
    }
  // Too many at once: keep the closest ones and leave the rest to the simpler drawing.
  const room = b.near.instanceMatrix.count, more = b.middle.instanceMatrix.count;
  let r0 = first, r1 = reach;
  for (let k = 0, sum = 0; k < 64; k++) {
    sum += bins[k]!;
    const r = (k / 63) * reach;
    if (sum > room && r0 > r) r0 = r;
    if (sum > room + more) { r1 = r; break; }
  }
  let a = 0, c = 0;
  for (let i = 0; i < n; i++) {
    const d = away[i]!, close = d < r0 && a < room, m = close ? b.near : b.middle;
    if (!close && (d >= r1 || c >= more)) continue;
    const to = (close ? a++ : c++), k = pick[i]!, M = m.instanceMatrix.array as Float32Array, C = m.instanceColor!.array as Float32Array;
    for (let q = 0; q < 16; q++) M[to * 16 + q] = b.place[k * 16 + q]!;
    for (let q = 0; q < 3; q++) C[to * 3 + q] = b.paint[k * 3 + q]!;
  }
  for (const [m, count] of [[b.near, a], [b.middle, c]] as const) {
    m.count = count;
    m.visible = count > 0;
    if (!count) continue;
    for (const [at, size] of [[m.instanceMatrix, 16], [m.instanceColor!, 3]] as const) {
      at.clearUpdateRanges();
      at.addUpdateRange(0, count * size);
      at.needsUpdate = true;
    }
  }
  b.from.set(eye.x, eye.y, eye.z, r1);
  b.seen.copy(eye);
  b.look.copy(look);
}

export function Grove({ garden }: { garden: Garden }) {
  const { root, beds } = useMemo(() => {
    const root = new T.Group(), beds = (Object.keys(garden) as Species[]).filter((k) => garden[k]!.length).map((k) => lay(k, garden[k]!, root));
    return { root, beds };
  }, [garden]);
  useEffect(() => () => root.children.forEach((m) => (m as T.InstancedMesh).dispose()), [root]);
  const turn = useMemo(() => ({ next: 0, look: new T.Vector3() }), []);
  useFrame(({ camera }) => {
    camera.getWorldDirection(turn.look);
    // Keep cast flags in sync if the player changes quality without remounting the grove.
    for (const b of beds) if (!b.low) b.near.castShadow = lush.shadows;
    // A few kinds each frame, so no single frame carries all the work.
    for (let i = 0, done = 0; i < beds.length && done < 5; i++) {
      const b = beds[turn.next++ % beds.length]!;
      if (b.seen.distanceToSquared(camera.position) < (b.low ? 36 : 81) && b.look.dot(turn.look) > 0.93) continue;
      tend(b, camera.position, turn.look);
      done++;
    }
  });
  return <primitive object={root} />;
}
