"use client";
import {pavement} from "@/lib/city/relief";
import * as T from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CarVariant } from "./cars";
import type { NpcTraffic } from "../ai/NpcTraffic";

export const paints = [
  "#e53c28",
  "#ffb629",
  "#17a59c",
  "#396ddd",
  "#efe3cc",
  "#29283a",
  "#a74983",
];
// half-width, half-length, belt, roof, windshield foot & header, rear header & sill, tyre, paint
const profiles: Record<CarVariant, number[]> = {
  cm1: [2.06, 4.85, 1.64, 2.91, -2.55, -1.13, 1.02, 2.96, 0.85, 0],
  cm3: [2.09, 4.51, 1.37, 2.42, -2.93, -0.98, 0.76, 2.79, 0.79, 3],
  cm4: [1.94, 4.96, 1.74, 3.02, -2.46, -1.18, 1.57, 3.06, 0.78, 1],
  cm5: [1.83, 3.79, 1.65, 3.15, -2.58, -1.21, 2.6, 3.38, 0.74, 2],
  cm6: [2.11, 4.99, 2.04, 3.88, -2.82, -1.56, 3.83, 4.42, 0.96, 5],
  cm7: [2.01, 5.11, 1.74, 3.14, -2.12, -1.26, 1.49, 2.52, 0.88, 4],
};
export function paintOf(id: CarVariant) {
  try {
    return (
      paints.find((p) => localStorage.getItem("northstar.paint." + id) === p) ??
      paints[profiles[id][9]]
    );
  } catch {
    return paints[profiles[id][9]];
  }
}
const steel = "#b8c7cb",
  ink = "#161d2a",
  rubber = "#191821",
  glass = "#243c52",
  ivory = "#ffebbb";
type Ring = [number, number, number, number, number];
// Horizontal chamfered sections, independently raked front and back.
function loft(rows: Ring[]) {
  const v: number[] = [],
    idx: number[] = [];
  rows.forEach(([y, w, f, b, r], i) => {
    const k = i * 8;
    for (const [x, z] of [
      [-w + r, f],
      [w - r, f],
      [w, f + r],
      [w, b - r],
      [w - r, b],
      [-w + r, b],
      [-w, b - r],
      [-w, f + r],
    ])
      v.push(x, y, z);
    if (i)
      for (let j = 0; j < 8; j++) {
        const a = k + j,
          b = k + ((j + 1) % 8);
        idx.push(a - 8, a, b - 8, b - 8, a, b);
      }
  });
  const k = (rows.length - 1) * 8;
  for (let j = 1; j < 7; j++) idx.push(k, k + j + 1, k + j);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  return g.toNonIndexed();
}
function coach(id: CarVariant, paint: string, lod = 0) {
  const [w, l, h, H, f, a, b, r, R] = profiles[id],
    classic = id === "cm7",
    sport = id === "cm3",
    utility = id === "cm6",
    taxi = id === "cm4",
    parts: T.BufferGeometry[] = [];
  function add(
    shape: T.BufferGeometry,
    color: string,
    x = 0,
    y = 0,
    z = 0,
    rz = 0,
    rx = 0,
  ) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.deleteAttribute("uv");
    g.rotateZ(rz);
    g.rotateX(rx);
    g.translate(x, y, z);
    g.computeVertexNormals();
    const c = new T.Color(color),
      rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    parts.push(g);
  }
  const box = (
    x: number,
    y: number,
    z: number,
    W: number,
    D: number,
    L: number,
    c: string,
    rz = 0,
    rx = 0,
  ) => add(new T.BoxGeometry(W, D, L), c, x, y, z, rz, rx);
  const tyre = (
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    c: string,
  ) =>
    add(
      new T.CylinderGeometry(r, r, d, lod ? 10 : 24),
      c,
      x,
      y,
      z,
      Math.PI / 2,
    );
  const W = w * (classic ? 0.72 : 0.79),
    trim = classic ? steel : ink;
  add(
    loft([
      [0.36, w - 0.28, -l + 0.24, l - 0.24, 0.38],
      [0.62, w, -l, l, 0.4],
      [h - 0.21, w, -l, l, 0.34],
      [h, w - 0.16, -l + 0.29, l - 0.21, 0.28],
    ]),
    paint,
  );
  if (lod)
    add(
      loft([
        [h, w - 0.2, f, r, 0.24],
        [H - 0.16, W, a, b, 0.21],
      ]),
      glass,
    );
  add(
    loft([
      [H - 0.17, W + 0.06, a - 0.09, b + 0.09, 0.22],
      [H, W - 0.13, a + 0.13, b - 0.12, 0.28],
    ]),
    classic ? ivory : paint,
  );
  box(0, 0.52, 0, w * 1.94, 0.28, l * 1.89, ink);
  box(0, 0.95, -l - 0.03, w * 1.05, 0.48, 0.12, ink);
  box(0, h * 0.69, l + 0.025, w * 1.61, 0.39, 0.08, trim);
  for (const s of [-1, 1]) {
    for (const z of [-l * 0.625, l * 0.615]) {
      // Flared wheel housing follows the tyre and folds into the shoulder.
      if (lod !== 2) {
        const arch = new T.TorusGeometry(
          R + 0.09,
          0.135,
          5,
          lod ? 7 : 16,
          Math.PI,
        );
        arch.rotateY(Math.PI / 2);
        add(arch, utility ? ink : paint, s * (w + 0.09), R, z);
        const cap = new T.CylinderGeometry(
          R + 0.1,
          R + 0.1,
          0.65,
          16,
          1,
          true,
          0,
          Math.PI,
        );
        add(cap, paint, s * (w - 0.22), R, z, Math.PI / 2);
      }
      tyre(s * (w - 0.13), R, z, R, 0.58, rubber);
      if (lod === 2) continue;
      tyre(s * (w + 0.17), R, z, R * 0.69, 0.06, classic ? ivory : steel);
      tyre(s * (w + 0.21), R, z, R * 0.53, 0.055, ink);
      if (!lod)
        for (let j = 0; j < 6; j++)
          box(
            s * (w + 0.25),
            R,
            z,
            0.07,
            R * 0.99,
            0.085,
            steel,
            0,
            (j * Math.PI) / 6,
          );
      tyre(s * (w + 0.26), R, z, 0.185, 0.1, classic ? steel : paint);
    }
    box(s * w * 0.635, h - 0.47, -l - 0.04, w * 0.35, 0.25, 0.12, ivory);
    box(s * w * 0.59, h * 0.69, l + 0.085, w * 0.41, 0.235, 0.08, "#fa1e28");
    if (lod === 2) continue;
    box(s * (w - 0.22), h + 0.015, (r + f) / 2, 0.085, 0.09, r - f, steel);
    for (const [lower, upper] of [
      [f, a],
      [r, b],
      [(a + b) / 2, (a + b) / 2],
    ]) {
      const dz = upper - lower,
        dy = H - h - 0.1;
      const start = new T.Vector3(s * (w - 0.25), h, lower),
        end = new T.Vector3(s * W, H - 0.1, upper);
      const g = new T.BoxGeometry(0.14, 0.17, Math.hypot(dy, dz, w - 0.25 - W));
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 0, 1),
          end.clone().sub(start).normalize(),
        ),
      );
      add(
        g,
        lower === f || lower === r ? paint : trim,
        ...start.lerp(end, 0.5).toArray(),
      );
    }
    if (lod) continue;
    box(s * (w + 0.035), h + 0.21, f + 0.63, 0.43, 0.24, 0.37, paint);
    box(s * (w + 0.035), h + 0.22, f + 0.83, 0.33, 0.155, 0.035, steel);
    box(s * (w + 0.025), 0.93, 0.67, 0.025, 0.91, 0.033, ink);
    box(s * (w + 0.025), 0.93, f + 0.31, 0.025, 0.96, 0.036, ink);
    box(s * w, h - 0.33, 0.3, 0.08, 0.095, 0.56, steel);
    box(s * w, 0.56, 0, 0.12, 0.18, l * 1.08, trim);
    tyre(s * (w + 0.02), R, l * 0.615, R * 0.18, 0.03, steel);
    for (let i = 0; i < 3; i++)
      box(s * (0.32 + i * 0.21), h * 0.69, l + 0.087, 0.088, 0.28, 0.06, ink);
    for(const off of (sport||id==="cm1"?[-.19,.19]:[0])){
      const x=s*(1.25+off)
      for(const [size,z,mat] of [[.178,.12,steel],[.129,.16,ink]] as const)
        add(new T.CylinderGeometry(size,size,.28,12).rotateX(Math.PI/2),mat,x,.44,l+z)
    }
    box(s*1.12,.69,l+.115,.54,.072,.08,"#ed4d32")
    for(let j=1;j<4;j++)box(s*j*.23,.39,l+.08,.05,.31,.47,trim)
    if (classic)
      for (const z of [-l * 0.625, l * 0.615])
        add(
          loft([
            [0.61, 0.44, -1.47, 1.47, 0.22],
            [1.74, 0.39, -0.95, 0.95, 0.29],
            [1.87, 0.24, -0.71, 0.71, 0.13],
          ]),
          paint,
          s * (w - 0.28),
          0,
          z,
        );
    if (sport || id === "cm1")
      box(
        s * 0.36,
        h + 0.022,
        (f - l + 0.35) / 2,
        0.41,
        0.045,
        l + f - 0.35,
        ink,
      );
    if (utility)
      box(s * 1.15, H + 0.09, (b + a) / 2, 0.125, 0.2, b - a - 0.44, steel);
  }
  if (taxi) {
    box(0, H + 0.24, 0, 1.55, 0.46, 0.68, ivory);
    for (let i = -3; i <= 3; i += 2)
      box(i * 0.2, H + 0.24, 0.35, 0.16, 0.22, 0.04, ink);
  }
  if (!lod) {
    box(0, 0.81, l + 0.11, 1.01, 0.41, 0.07, ivory);
    box(0, 0.82, l + 0.16, 0.66, 0.13, 0.035, ink);
    for (const s of [-1, 1]) box(0, 0.65, s * l, w * 1.76, 0.16, 0.19, trim);
    if (id === "cm1" || classic) {
      box(0, h + 0.08, l - 0.45, w * 1.75, 0.15, 0.51, classic ? steel : ink);
      for (const side of [-1, 1])
        box(
          side * 0.36,
          h + 0.024,
          (l + r - 0.3) / 2,
          0.41,
          0.058,
          l - r - 0.29,
          classic ? paint : ink,
        );
    }
    if (sport || id === "cm5") {
      for (const s of [-1, 1])
        box(s * 1.15, h + 0.25, l - 0.46, 0.12, 0.59, 0.22, ink);
      box(0, h + 0.58, l - 0.46, 3.93, 0.135, 0.54, paint);
    }
    if (classic)
      for (let j = -6; j <= 6; j++)
        box(j * 0.13, 1, -l - 0.12, 0.054, 0.68, 0.08, steel);
  }
  return mergeGeometries(parts)!;
}
const finish = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.34,
  metalness: 0.23,
});
export function Motor({
  id,
  color,
  brake, damage=0,
}: {
  damage?:number;
  id: CarVariant;
  color?: string;
  brake?: React.RefObject<boolean>;
}) {
  const paint = color ?? paintOf(id),
    body = useMemo(() => {
      const geometry=coach(id,paint);
      if(damage>0){
        const vertices=geometry.getAttribute("position"),length=profiles[id][1];
        for(let i=0;i<vertices.count;i++){
          const z=vertices.getZ(i);
          if(z < -length*.74) vertices.setZ(i,z+(-z-length*.74)*damage*.004);
        }
        geometry.computeVertexNormals();
      }
      return geometry;
    }, [id,paint,damage]);
  const [w, l, h, H, f, a, b, r] = profiles[id],
    tail = useRef<T.MeshBasicMaterial>(null);
  useFrame(() => {
    if (tail.current)
      tail.current.color.set(brake?.current ? "#ffb090" : "#ef1722");
  });
  const windows = useMemo(() => {
    const W = w * (id === "cm7" ? 0.72 : 0.79);
    const g = loft([
      [h, w - 0.2, f, r, 0.24],
      [H - 0.16, W, a, b, 0.21],
    ]);
    g.computeVertexNormals();
    return g;
  }, [id, w, h, H, f, a, b, r]);
  return (
    <group>
      <mesh geometry={windows}>
        <meshStandardMaterial
          color="#28475b"
          transparent
          depthWrite={false} opacity={0.68}
          roughness={0.19}
        />
      </mesh>
      <mesh geometry={body} material={finish} castShadow receiveShadow />
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.168, 0]}
        scale={[w * 1.26, l * 1.05, 1]}
      >
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial
          color="#190f23"
          transparent
          opacity={0.48}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, h * 0.69, l + 0.14]}>
        <boxGeometry args={[w * 1.45, 0.1, 0.05]} />
        <meshBasicMaterial ref={tail} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * w * 0.635, h - 0.47, -l - 0.12]}>
            <boxGeometry args={[w * 0.32, 0.19, 0.07]} />
            <meshBasicMaterial color={damage>65?"#524546":"#fff5cc"} toneMapped={false} />
          </mesh>
          <mesh position={[s * 0.77, h + (H - h) * 0.27, (a + b) / 2]}>
            <boxGeometry args={[0.83, (H - h) * 0.64, 0.36]} />
            <meshStandardMaterial color="#905139" />
          </mesh>
          <mesh position={[s * 0.77, h + (H - h) * 0.68, (a + b) / 2]}>
            <boxGeometry args={[0.61, 0.29, 0.33]} />
            <meshStandardMaterial color="#bc7043" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, h + 0.13, (f + a) / 2]}>
        <boxGeometry args={[w * 1.45, 0.25, 0.7]} />
        <meshStandardMaterial color={ink} />
      </mesh>
    </group>
  );
}
const fleet: CarVariant[] = ["cm4", "cm5", "cm6", "cm7", "cm3", "cm1"];
export function Fleet({
  traffic,
  radius,
}: {
  traffic: NpcTraffic;
  radius: number;
}) {
  const batches = useRef<(T.InstancedMesh | null)[]>([]);
  const models = useMemo(
    () =>
      [...fleet, ...fleet].map((id, i) =>
        coach(id, paints[profiles[id][9]], i < fleet.length ? 1 : 2),
      ),
    [],
  );
  const o = useMemo(() => new T.Object3D(), []);
  useFrame(({ camera }) => {
    const all = batches.current;
    for (const m of all) if (m) m.count = 0;
    for (const { vehicle: v, id } of traffic.getCars()) {
      const d = v.position.distanceToSquared(camera.position);
      if (d > radius * radius) continue;
      const m = all[(id % fleet.length) + (d > 115 ** 2 ? fleet.length : 0)];
      if (!m) continue;
      o.position.set(
        v.position.x + Math.cos(v.yaw) * 3.4,
        .1+pavement(v.position.x,v.position.z),
        v.position.z - Math.sin(v.yaw) * 3.4,
      );
      o.rotation.set(0, v.yaw, 0);
      o.updateMatrix();
      m.setMatrixAt(m.count++, o.matrix);
    }
    for (const m of all) if (m && m.count) m.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      {models.map((g, i) => (
        <instancedMesh
          key={i}
          ref={(m) => {
            batches.current[i] = m;
          }}
          args={[g, finish, Math.max(1, traffic.getCars().length)]}
          frustumCulled={false}
          castShadow
        />
      ))}
    </>
  );
}
