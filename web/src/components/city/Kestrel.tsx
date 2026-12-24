import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useEffect, useMemo } from "react";
import { openLand, ridgeSites, type Space } from "@/game/airspace";
import { solid } from "@/ink/build/masonry";
import { drawPad } from "@/ink/build/pads";
import { M, Press, type Lamp } from "@/ink/build/press";
import { shine } from "@/ink/lamplight";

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
          roughness={0.28}
          metalness={0.22}
          clearcoat={0.75}
          clearcoatRoughness={0.14}
        />
      </mesh>
      <mesh position={[0, 2.02, 0.4]} castShadow>
        <boxGeometry args={[2.92, 0.16, 4.6]} />
        <meshLambertMaterial color="#e6dfd1" />
      </mesh>
      <mesh position={[0, 1.78, 0.4]}>
        <boxGeometry args={[2.96, 0.08, 4.6]} />
        <meshLambertMaterial color="#d49b46" />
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
/** Every place to land, with lanterns that light the deck after dark. */
export function Ports({ space }: { space: Space }) {
  const root = useMemo(() => {
    const root = new T.Group(), lamps: Lamp[] = [];
    for (const { x, y, z, base, name, garden } of space.pads) {
      // The palace draws its own.
      if (garden) continue;
      const water = name === "South Quay" || name === "Azure Float", roof = base === y - 17 || (!water && !ridgeSites.some(([a, b]) => a === x && b === z));
      let low = base;
      if (!water && !roof) for (let i = 0; i < 16; i++) low = Math.min(low === base ? Infinity : low, openLand(x + 12 * Math.sin((i * Math.PI) / 8), z + 12 * Math.cos((i * Math.PI) / 8)) - 1);
      const p = new Press();
      p.at(x, y, z, 0.35, () => drawPad(p, water ? "water" : roof ? "roof" : "hill", y - low));
      // A gangway joins the float to the city quay.
      if (name === "South Quay") p.ink("#8d6242", M.plank).box(x - 46, x - 10, y - 0.35, y - 0.02, z - 2.6, z + 2.6, "").ink("#5b4034", M.plank).box(x - 46, x - 10, y - 1.5, y - 0.4, z - 2.2, z - 1.7, "").box(x - 46, x - 10, y - 1.5, y - 0.4, z + 1.7, z + 2.2, "");
      const made = p.done();
      root.add(solid(made));
      lamps.push(...made.lamps);
    }
    return { root, lamps };
  }, [space]);
  useEffect(() => {
    const dark = shine("landing", root.lamps);
    return () => { dark(); root.root.children.forEach((m) => (m as T.Mesh).geometry.dispose()); };
  }, [root]);
  return <primitive object={root.root} />;
}
