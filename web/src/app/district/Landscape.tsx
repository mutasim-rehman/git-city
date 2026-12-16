import { useEffect, useMemo } from "react";
import * as T from "three";
import { district, districtDepth } from "@/lib/district/district";

function noise(x: number, z: number) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function Ridge({ back }: { back: number }) {
  const geometry = useMemo(() => {
    const geo = new T.PlaneGeometry(1050, 165, 120, 36).rotateX(-Math.PI / 2);
    const vertices = geo.attributes.position,
      colors = [];
    const greens = ["#466756", "#517361", "#60806b", "#718a73", "#899982"];
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        z = vertices.getZ(i),
        ridge = Math.max(0, 1 - Math.abs(z / 83));
      const contour =
        27 +
        10 * Math.sin(x * 0.035 + back) +
        9 * Math.sin(x * 0.079 + z * 0.04) +
        6 * Math.cos(x * 0.15 + z * 0.095);
      const elevation = ridge * (contour * 0.64 + 7 * back + noise(x, z) * 0.9);
      vertices.setY(i, elevation - 0.5);
      const c = new T.Color(
        greens[
          Math.min(4, Math.floor(ridge * 2 + noise(Math.round(x / 4), z) * 2))
        ],
      );
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [back]);
  return (
    <mesh geometry={geometry} position={[0, 0, -123 - back * 34]} receiveShadow>
      <meshStandardMaterial vertexColors />
    </mesh>
  );
}
function scenery() {
  type Type = "stone" | "leaf" | "spire" | "shaft";
  const entries = new Map<Type, { matrix: T.Matrix4; color: T.Color }[]>();
  const obj = new T.Object3D();
  function put(
    type: Type,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    turn = 0,
  ) {
    obj.position.set(x, y + h / 2, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, turn, 0);
    obj.updateMatrix();
    const list = entries.get(type) ?? [];
    list.push({ matrix: obj.matrix.clone(), color: new T.Color(color) });
    entries.set(type, list);
  }
  const tree = (x: number, z: number, s: number) => {
    const h = (2.4 + noise(x, z) * 2.7) * s;
    put("shaft", x, 0, z, 0.24, h * 0.7, 0.24, "#726451");
    for (let j = 0; j < 3; j++) {
      const t = j * 2.1 + noise(x, z) * 4;
      put(
        "leaf",
        x + Math.cos(t) * h * 0.17,
        h * (0.35 + j * 0.1),
        z + Math.sin(t) * h * 0.17,
        h * 0.53,
        h * 0.55,
        h * 0.55,
        ["#345a46", "#56724b", "#78905c"][j],
      );
    }
  };
  const end = districtDepth + 20;
  put("stone", 0, -0.8, 160, 1500, 0.65, 700, "#80956c");
  put("stone", 0, -0.17, 0, 12, 0.16, end * 2, "#8a9d68");
  for (const side of [-1, 1]) {
    put("stone", side * 8, -0.12, 0, 3, 0.12, end * 2, "#61686c");
    for (let z = -64; z < end; z += 4) {
      tree(side * (4 + noise(z, side) * 2), z, 0.92);
      put("stone", side * 8, 0.002, z, 0.1, 0.02, 1.4, "#ece1b9");
    }
  }
  const rows = new Set<number>();
  for (const b of district) {
    put("stone", b.x, -0.17, b.z, 14.22, 0.18, 13.75, "#a8a696");
    if (!rows.has(b.row)) {
      rows.add(b.row);
      put("stone", 0, -0.055, b.z + 6.3, 171, 0.08, 2.4, "#63676b");
      for (let x = -82; x < 83; x += 4.5)
        put("stone", x, 0, b.z + 6.3, 1.65, 0.035, 0.075, "#d8cfb2");
    }
    if (b.col % 2 === 0)
      put("stone", b.x - 6.8, -0.055, b.z, 1.8, 0.07, 13.8, "#676b6c");
    tree(b.x + 5.7, b.z + 4.45, 0.68 + noise(b.x, b.z) * 0.23);
    if (b.col % 3 === 0) tree(b.x - 5.5, b.z - 4.7, 0.78);
  }
  for (let i = 0; i < 650; i++) {
    const x = (noise(i, 3) - 0.5) * 440,
      z = noise(i, 5) * 166 - 112;
    if (Math.abs(x) > 83 || z < -62) tree(x, z, 1 + noise(i, 7) * 0.9);
  }
  // A terraced public garden closes the avenue at its southern end.
  const garden = districtDepth + 9;
  put("stone", 0, -0.18, garden, 100, 0.21, 16, "#b3aa8d");
  put("stone", 0, -0.04, garden, 94, 0.1, 12, "#a1a879");
  for (const side of [-1, 1]) {
    const x = side * 25;
    put("stone", x, 0.06, garden, 35, 0.18, 6.2, "#d0c1a3");
    put("stone", x, 0.22, garden, 33.7, 0.08, 4.9, "#689594");
    for (let i = 0; i < 9; i++) {
      tree(side * (7 + i * 4.7), garden - 6, 0.68);
      put(
        "stone",
        side * (7 + i * 4.7),
        0.08,
        garden + 4.9,
        2.2,
        0.43,
        0.52,
        "#9b7456",
      );
    }
    for (let i = 0; i < 4; i++) {
      put(
        "stone",
        side * (9 + i * 9.6),
        0.25,
        garden,
        0.6,
        0.08,
        4.9,
        "#bbb496",
      );
    }
  }
  // A folded-roof civic pavilion marks the head of the central green axis.
  const z = -61;
  put("stone", 0, 0, z, 19, 1.1, 15, "#d9d2bd");
  put("stone", 0, 1.1, z, 13, 2.1, 10, "#f2ebe0");
  for (const x of [-8, 8])
    for (const dz of [-6, 6]) {
      put("shaft", x, 1, z + dz, 0.68, 14, 0.68, "#f5efe2");
      put("shaft", x, 12.8, z + dz, 1, 0.42, 1, "#bbb899");
      put("spire", x, 15, z + dz, 0.7, 2.4, 0.7, "#e2d7bc");
    }
  return entries;
}
function LandscapeInstances() {
  const meshes = useMemo(
    () =>
      Array.from(scenery(), ([type, items]) => {
        const geo =
          type === "stone"
            ? new T.BoxGeometry()
            : type === "leaf"
              ? new T.IcosahedronGeometry(0.5, 1)
              : type === "spire"
                ? new T.ConeGeometry(0.5, 1, 8)
                : new T.CylinderGeometry(0.45, 0.5, 1, 7);
        const m = new T.InstancedMesh(
          geo,
          new T.MeshStandardMaterial({ roughness: 0.94, flatShading: true }),
          items.length,
        );
        items.forEach(({ matrix, color }, i) => {
          m.setMatrixAt(i, matrix);
          m.setColorAt(i, color);
        });
        m.castShadow = true;
        m.receiveShadow = true;
        m.computeBoundingSphere();
        return m;
      }),
    [],
  );
  useEffect(
    () => () => {
      for (const m of meshes) {
        m.geometry.dispose();
        m.material.dispose();
        m.dispose();
      }
    },
    [meshes],
  );
  return (
    <>
      {meshes.map((m) => (
        <primitive key={m.uuid} object={m} />
      ))}
      <CivicRoof />
    </>
  );
}
function CivicRoof() {
  const geo = useMemo(() => {
    const pts: number[] = [];
    const ring = [
      [0, 4, -6.8],
      [7, 2, -5],
      [8, 4, 0],
      [7, 2, 5],
      [0, 4, 6.8],
      [-7, 2, 5],
      [-8, 4, 0],
      [-7, 2, -5],
    ];
    ring.forEach((p, i) => pts.push(...p, 0, 11, 0, ...ring[(i + 1) % 8]));
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0, -61]} castShadow>
      <meshStandardMaterial color="#faf4db" side={T.DoubleSide} flatShading />
    </mesh>
  );
}
export function Landscape() {
  return (
    <>
      <Ridge back={0} />
      <Ridge back={1} />
      <LandscapeInstances />
    </>
  );
}
