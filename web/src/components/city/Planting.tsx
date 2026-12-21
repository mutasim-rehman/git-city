import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boughs, foliageMask } from "./Boughs";
import { rotorWash,grain, seconds,windStrength } from "./Surfaces";

export type Plant = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number?,
];
type Kind = "pine" | "crown" | "trunk" | "grass";
type Cell = {
  x: number;
  z: number;
  ceiling: number;
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  small: boolean;
  rows: Plant[];
};

function bendRadialNormals(lobe: T.BufferGeometry, blend = 0.78) {
  lobe.computeBoundingSphere();
  const centre = lobe.boundingSphere!.center;
  const { position, normal } = lobe.attributes;
  const radial = new T.Vector3();
  const n = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    radial.fromBufferAttribute(position, i).sub(centre).normalize();
    n.fromBufferAttribute(normal, i).lerp(radial, blend).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
}

// Organic multi-lobed broadleaf foliage crown (zero faceted diamond/octahedron silhouettes, lean GPU budget!)
function broadleafCluster(lobeCount: number, withBoughs: boolean) {
  const lobes: T.BufferGeometry[] = [
    new T.IcosahedronGeometry(0.37, 0).scale(1.06, 0.84, 1.02),
  ];
  for (let j = 0; j < lobeCount; j++) {
    const a = j * 2.39996 + 0.4;
    const r = 0.25 + 0.08 * Math.sin(j * 5.7);
    const yOff = -0.06 + 0.22 * Math.sin(j * 2.1 + 0.6);
    const rad = 0.21 + 0.045 * Math.cos(j * 4.3);
    const g = new T.IcosahedronGeometry(rad, 0)
      .scale(1.12, 0.76, 1.04)
      .translate(r * Math.cos(a), yOff, r * Math.sin(a));
    lobes.push(g);
  }
  for (const lobe of lobes) bendRadialNormals(lobe, 0.84);
  const geometry = mergeGeometries(lobes)!;
  lobes.forEach((l) => l.dispose());
  geometry.attributes.uv.array.fill(0);
  return withBoughs ? mergeGeometries([geometry, boughs(false)])! : geometry;
}

// Lean 20-tri organic rounded silhouette for far LOD (replaces 8-tri octahedron diamond at minimal cost)
function organicFarCrown() {
  const g = new T.IcosahedronGeometry(0.54, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const lump = 0.92 + 0.14 * Math.sin(x * 7 + z * 5) + 0.08 * Math.cos(y * 6);
    p.setXYZ(i, x * lump * 1.08, y * lump * 0.84, z * lump * 1.04);
  }
  g.computeVertexNormals();
  bendRadialNormals(g, 0.86);
  g.attributes.uv.array.fill(0);
  return g;
}

function broadleaf() {
  return broadleafCluster(5, true);
}

// Tiered Himalayan Deodar Cedar with drooping scalloped bough whorls (never a traffic cone!)
function cedar() {
  const heart = pine(4, 7).scale(0.55, 1, 0.55).toNonIndexed();
  heart.attributes.uv.array.fill(0);
  return mergeGeometries([heart, boughs(true)])!;
}

function pine(tiers: number, sides: number) {
  const fans: T.BufferGeometry[] = [];
  for (let i = 0; i < tiers; i++) {
    const f = i / Math.max(1, tiers);
    const h = tiers <= 2 ? 0.58 - 0.16 * f : 0.48 - 0.16 * f;
    const radius = (0.52 - 0.34 * Math.pow(f, 0.85)) * (1 + 0.08 * Math.sin(i * 2.7));
    const g = new T.ConeGeometry(radius, h, sides, 1, true);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j);
      const y = p.getY(j);
      const z = p.getZ(j);
      const a = Math.atan2(x, z);
      const d = Math.hypot(x, z);
      // Irregular scalloped drooping cedar branches
      const scallop = 0.88 + 0.22 * Math.cos(5 * a + i * 1.9) + 0.09 * Math.sin(3 * a - i);
      const droop = -d * d * 0.42;
      p.setXYZ(
        j,
        x * scallop,
        y - 0.48 + h * 0.5 + f * 0.78 + droop + d * 0.09 * Math.sin(4 * a + i),
        z * scallop,
      );
    }
    g.rotateY(i * 1.37);
    g.computeVertexNormals();
    bendRadialNormals(g, 0.38);
    fans.push(g);
  }
  const merged = mergeGeometries(fans)!;
  fans.forEach((f) => f.dispose());
  return merged;
}
function branches() {
  const stems = [new T.CylinderGeometry(0.235, 0.5, 1, 8, 1, true)];
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    stems.push(
      new T.CylinderGeometry(0.078, 0.235, 2.3, 5, 1, true)
        .rotateZ(-1.01)
        .scale(1, 0.132, 1)
        .translate(0.93, 0.26 + i * 0.055, 0)
        .rotateY(a),
    );
  }
  return mergeGeometries(stems)!;
}
function tussock() {
  const pos = [];
  for (let j = 0; j < 24; j++) {
    const a = j * 2.4,
      x = (Math.cos(a) * j) / 44,
      z = (Math.sin(a) * j) / 44;
    pos.push(
      x - 0.042,
      0,
      z - 0.02,
      x + 0.042,
      0,
      z + 0.02,
      x * 1.33,
      0.33 + 0.4 * Math.cos(17 * a) ** 2,
      z * 1.31,
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
const trunk = new T.CylinderGeometry(0.28, 0.5, 1, 6, 1, true);
const grass = tussock();
// Organic multi-lobed medium crown + lean 20-tri rounded far crown (eliminates diamonds AND keeps GPU tris lean!)
const mediumCrown = broadleafCluster(3, false);
const farCrown = organicFarCrown();
const shapes: Record<Kind, T.BufferGeometry[]> = {
  trunk: [branches(), trunk, trunk],
  grass: [grass, grass, grass],
  crown: [broadleaf(), mediumCrown, farCrown],
  pine: [cedar(), pine(3, 6), pine(2, 5)],
};
function material(kind: Kind, cutout = false) {
  const m = new T.MeshStandardMaterial({
    roughness: 0.94,
    alphaMap: cutout ? foliageMask(kind === "pine") : null,
    alphaTest: cutout ? 0.385 : 0,
    side: cutout || kind === "grass" ? T.DoubleSide : T.FrontSide,
  });
  m.customProgramCacheKey = () => "plant-" + kind + Number(cutout);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { rotorWash,grain, seconds,windStrength });
    shader.vertexShader =
      "uniform vec3 rotorWash;uniform float seconds,windStrength; varying vec3 canopy; varying float topLight;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 origin=instanceMatrix[3].xyz;
        float shift=dot(origin.xz,vec2(.24,.17));
        topLight=clamp(position.y+.52,0.,1.);
        ${
          kind === "trunk"
            ? ""
            : `
          vec2 away=origin.xz-rotorWash.xy;
          transformed.xz+=away*rotorWash.z*.075*(1.-smoothstep(2.,16.,length(away)))*max(0.,position.y+.36);
          float sway=(1.+windStrength*1.3)*(sin(seconds*1.27+shift)+.36*sin(seconds*2.42+shift*.52));
          transformed.x+=${kind === "grass" ? ".125" : ".028"}*sway*max(0.,position.y+.36);
          transformed.y+=.035*sin(shift+position.z*15.)*cos(9.*position.x);
          transformed.xz*=1.+.057*sin(shift+position.y*18.+position.z*14.);
        `
        }
        ${
          cutout
            ? `
          float lod=smoothstep(87.,158.,distance(cameraPosition,origin));
          if(uv.y>.001) transformed.xz*=1.-.43*lod;
          else transformed.xz*=1.+${kind === "pine" ? ".81" : ".28"}*lod;`
            : ""
        }
        canopy=(instanceMatrix*vec4(transformed,1.)).xyz;
        ${kind === "grass" ? "transformed*=1.-smoothstep(90.,146.,distance(origin,cameraPosition));" : ""}
      `,
      );
    shader.fragmentShader =
      "uniform sampler2D grain;varying vec3 canopy; varying float topLight;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec2 p=canopy.xz+canopy.y*vec2(.58,-.72);
      vec4 n=texture2D(grain,p*.094)-.5;
      float facets=texture2D(grain,p*.46).a-.5;
      ${
        kind === "trunk"
          ? `
        diffuseColor.rgb*=.82+.43*texture2D(grain,vec2(canopy.x+canopy.z,canopy.y*.07)).a;
      `
          : `
        // Natural botanical crown shading: cool canopy interior shadow -> warm sunlit foliage crown
        diffuseColor.rgb *= mix(vec3(0.46, 0.53, 0.56), vec3(1.18, 1.12, 0.96), topLight);
        float leaves = texture2D(grain, p * 0.088).b;
        float dapples = smoothstep(0.46, 0.74, leaves + 0.28 * facets);
        diffuseColor.rgb *= 0.88 + 0.44 * n.a + 0.12 * n.b + 0.34 * facets + 0.22 * dapples;
        diffuseColor.rgb += vec3(0.032, 0.042, 0.012) * smoothstep(0.18, 0.42, facets) * topLight;
      `
      }`,
      );
  };
  return m;
}
const detailed = {
  pine: material("pine", true),
  crown: material("crown", true),
};
const finishes = {
  trunk: material("trunk"),
  crown: material("crown"),
  pine: material("pine"),
  grass: material("grass"),
};

function Stand({ cell, kind }: { cell: Cell; kind: Kind }) {
  const mesh = useRef<T.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current!,
      o = new T.Object3D(),
      color = new T.Color();
    cell.rows.forEach(([x, y, z, w, h, d, col, a], i) => {
      o.position.set(x, y, z);
      o.rotation.y = a ?? x + z;
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, color.set(col));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    if (m.boundingSphere) m.boundingSphere.radius += 12;
  }, [cell]);
  useFrame(({ camera, scene }) => {
    const m = mesh.current!,
      p = camera.position;
    const d = Math.hypot(
      Math.max(0,cell.minX-p.x,p.x-cell.maxX),
      Math.max(0,cell.minZ-p.z,p.z-cell.maxZ),
      Math.max(0, p.y - cell.ceiling),
    );
    const far = scene.fog instanceof T.Fog ? scene.fog.far : 6500;
    m.visible =
      d <
      (kind === "grass"
        ? 150
        : cell.small
          ? Math.min(410, far + 100)
          : far + 100);
    m.castShadow = d < 122 && kind !== "grass";
    m.material =
      !cell.small && d < 165 && (kind === "pine" || kind === "crown")
        ? detailed[kind]
        : finishes[kind];
    m.geometry =
      shapes[kind][
        cell.small ? (d < 95 ? 1 : 2) : d < 165 ? 0 : d < 540 ? 1 : 2
      ];
  });
  return (
    <instancedMesh
      ref={mesh}
      args={[shapes[kind][0], finishes[kind], cell.rows.length]}
      receiveShadow
    />
  );
}

export function Planting({ rows, kind }: { rows: Plant[]; kind: Kind }) {
  const cells = useMemo(() => {
    const groups = new Map<string, Cell>();
    for (const row of rows) {
      const x = Math.floor(row[0] / 512) * 512 + 256,
        z = Math.floor(row[2] / 512) * 512 + 256,
        small = kind === "crown" && row[4] < 2.2 && row[3] < 3.3,
        key = x + "," + z + "," + small;
      if (!groups.has(key))
        groups.set(key, { x, z, small, ceiling: -Infinity, minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity, rows: [] });
      const cell = groups.get(key)!;
      // Use the planted footprint for LOD. A venue garden may occupy just
      // one corner of its 512 m bin.
      const r=Math.max(row[3],row[5]);
      cell.minX=Math.min(cell.minX,row[0]-r);
      cell.maxX=Math.max(cell.maxX,row[0]+r);
      cell.minZ=Math.min(cell.minZ,row[2]-r);
      cell.maxZ=Math.max(cell.maxZ,row[2]+r);
      cell.ceiling = Math.max(cell.ceiling, row[1] + row[4]);
      cell.rows.push(row);
    }
    return [...groups.values()];
  }, [rows, kind]);
  return (
    <>
      {cells.map((cell) => (
        <Stand
          key={cell.x + "," + cell.z + "," + cell.small}
          kind={kind}
          cell={cell}
        />
      ))}
    </>
  );
}
