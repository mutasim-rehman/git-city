import * as T from "three";
import { applyStylizedShader } from "@/lib/city/stylizedShader";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useMemo } from "react";
import type { Space } from "@/game/airspace";

const ink = "#1e2934",
  paint = "#a32e26",
  cream = "#e6dfd1",
  gold = "#d49b46",
  glass = "#1b364a";
type V = [number, number, number];
function batch() {
  const parts: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, color: string, p: V = [0, 0, 0]) {
    const mesh = g.index ? g.toNonIndexed() : g;
    mesh.deleteAttribute("uv");
    mesh.translate(...p);
    const colors = new Float32Array(mesh.attributes.position.count * 3),
      c = new T.Color(color);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    mesh.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(mesh);
  }
  function box(p: V, d: V, color: string, angle = 0) {
    add(new T.BoxGeometry(...d).rotateY(angle), color, p);
  }
  function tube(a: V, b: V, r: number, color: string, end = r) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const g = new T.CylinderGeometry(end, r, v.length(), 10);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        v.normalize(),
      ),
    );
    add(g, color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
  }
  function finish() {
    return mergeGeometries(parts);
  }
  return { box, tube, add, finish };
}
function fuselage() {
  const { box, tube, add, finish } = batch();
  // Transverse stations, from the plexiglass nose to the tail gearbox.
  const rings = [
    [-3.36, 1.71, 0.15, 0.19],
    [-3.13, 1.83, 0.8, 0.69],
    [-2.42, 1.97, 1.24, 1.16],
    [-1.37, 2, 1.48, 1.39],
    [0.62, 2, 1.48, 1.4],
    [1.68, 2.1, 1.24, 1.16],
    [2.64, 2.24, 0.68, 0.71],
    [3.58, 2.39, 0.43, 0.44],
    [6.65, 2.84, 0.23, 0.25],
    [6.95, 2.88, 0.21, 0.24],
    [7.28, 2.93, 0.2, 0.22],
    [8.2, 3.07, 0.16, 0.17],
  ];
  function at(i: number, j: number): V {
    const [z, y, w, h] = rings[i],
      a = (j * Math.PI) / 10;
    return [Math.sin(a) * w, y + Math.cos(a) * h, z];
  }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < 20; j++) {
      const a = at(i, j),
        b = at(i, j + 1),
        c = at(i + 1, j + 1),
        d = at(i + 1, j),
        n = Math.min(j, 19 - j);
      const panel = new T.BufferGeometry();
      panel.setAttribute(
        "position",
        new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3),
      );
      panel.computeVertexNormals();
      const window = i <= 4 && n <= 5 && n >= (i < 3 ? 0 : 2);
      add(
        panel,
        window
          ? n === 2
            ? "#46849d"
            : n < 2
              ? "#649aba"
              : n === 5
                ? "#142b45"
                : glass
          : i === 8 || i === 10
            ? cream
            : n === 6
              ? cream
              : n >= 8
                ? ink
                : paint,
      );
      if (window && (i === 2 || i === 3 || i === 4)) tube(d, c, 0.044, ink);
      if (window && n === 5) tube(j < 10 ? b : a, j < 10 ? c : d, 0.042, cream);
      if (j === 0 && i < 3) tube(a, d, 0.054, ink);
    }
  for (const s of [-1, 1]) {
    tube([s * 1.39, 0.11, -2.27], [s * 1.39, 0.11, 2.13], 0.105, ink);
    tube([s * 1.39, 0.11, -2.27], [s * 1.39, 0.4, -2.7], 0.103, ink, 0.075);
    for (const z of [-1.42, 1.1])
      tube([s * 0.77, 1.11, z], [s * 1.39, 0.15, z + 0.26], 0.09, cream);
    box([s * 1.48, 1.84, 0.24], [0.05, 0.065, 0.31], cream);
    tube([s * 0.55, 3, 0], [s * 0.55, 3.03, 1.98], 0.46, paint, 0.34);
    tube([s * 0.55, 3, 1.91], [s * 0.55, 3.03, 2.36], 0.29, ink, 0.26);
    for (let i = 0; i < 6; i++)
      box([s * 0.995, 3, 0.21 + i * 0.16], [0.055, 0.34, 0.078], ink);
    box([s * 1.08, 2.95, 6.65], [2.2, 0.105, 0.52], paint);
    box([s * 2.12, 3, 6.65], [0.12, 0.31, 0.53], cream);
  }
  tube([0, 2.51, 7.87], [0, 4.83, 8.48], 0.55, paint, 0.29);
  tube([0, 4.77, 8.46], [0, 5.05, 8.52], 0.3, cream, 0.26);
  tube([-0.48, 3.36, 8.1], [0.42, 3.36, 8.1], 0.16, ink);
  tube([0, 3.31, 0], [0, 4.13, 0], 0.125, ink);
  tube([0, 3.34, 0], [0, 3.61, 0], 0.5, cream, 0.33);
  add(new T.SphereGeometry(0.32, 12, 8), ink, [0, 1, -2.48]);
  tube([0, 1, -2.48], [0, 0.84, -2.77], 0.19, cream);
  return finish();
}
function rotor() {
  const { box, tube, finish } = batch();
  tube([0, -0.12, 0], [0, 0.16, 0], 0.41, ink, 0.32);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    for (const [r, l, color] of [
      [3.44, 6.48, ink],
      [6.85, 0.34, gold],
      [7.1, 0.16, cream],
    ] as const)
      box([Math.sin(a) * r, 0, Math.cos(a) * r], [0.26, 0.045, l], color, a);
  }
  return finish();
}
export function Airframe({ cockpit }: { cockpit: boolean }) {
  const hull = useMemo(() => fuselage(), []);
  return (
    <group visible={!cockpit}>
      <mesh geometry={hull} castShadow receiveShadow>
        <meshPhysicalMaterial
          vertexColors
          side={T.DoubleSide}
          roughness={0.36}
          metalness={0.14}
          clearcoat={0.52}
          clearcoatRoughness={0.2}
          customProgramCacheKey={() => "canvas-heli-hull"}
          onBeforeCompile={(shader) =>
            applyStylizedShader(shader, {
              rampStrength: 0.84,
              shadowTintStrength: 0.6,
              rimStrength: 0.32,
              brushStrength: 0.08,
              brushScale: 0.4,
              specStyle: 0.86,
            })
          }
        />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 2.2, 3, 6.65]}>
          <sphereGeometry args={[0.11, 8, 5]} />
          <meshBasicMaterial color={s > 0 ? "#5fffc8" : "#ff193d"} />
        </mesh>
      ))}
    </group>
  );
}
export function Blades() {
  const geometry = useMemo(() => rotor(), []);
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial vertexColors />
    </mesh>
  );
}
export function Ports({ space }: { space: Space }) {
  const geometry = useMemo(() => {
    const { box, tube, add, finish } = batch();
    for (const { x, y, z, base, name } of space.pads) {
      tube([x, y - 1.25, z], [x, y - 0.05, z], 14, ink);
      tube([x, y - 1.31, z], [x, y - 1, z], 14.08, gold);
      for (const dx of [-6, 6])
        for (const dz of [-6, 6])
          tube(
            [x + dx, base, z + dz],
            [x + dx, y - 1, z + dz],
            1.17,
            "#495768",
          );
      for (const dx of [-2, 2]) box([x + dx, y, z], [1.1, 0.07, 7], cream);
      box([x, y, z], [4, 0.07, 1.25], cream);
      add(new T.RingGeometry(7.8, 8.4, 48).rotateX(-Math.PI / 2), gold, [
        x,
        y,
        z,
      ]);
      if (name === "South Quay")
        box([x - 29, y - 1, z], [34, 1.8, 6], "#a18b79");
    }
    return finish();
  }, [space]);
  const lights = useMemo(() => {
    const { box, finish } = batch();
    for (const { x, y, z } of space.pads)
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        box(
          [x + 13 * Math.cos(a), y, z + 13 * Math.sin(a)],
          [0.56, 0.29, 0.56],
          i % 4 ? "#71ffe7" : "#ffc72a",
        );
      }
    return finish();
  }, [space]);
  return (
    <>
      <mesh geometry={geometry} receiveShadow castShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      <mesh geometry={lights}>
        <meshBasicMaterial vertexColors />
      </mesh>
    </>
  );
}
