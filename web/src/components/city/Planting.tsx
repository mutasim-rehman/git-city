import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boughs, foliageMask } from "./Boughs";
import { CLEAR_VIEW, daylight, eyeLine, grain, seconds, sunVector, windStrength } from "./Surfaces";
import { painterlyCompile } from "./painterly";
import { TREE_SHAPES, barkMaterial, leafMaterial } from "./AnimeTrees";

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
type Kind = "pine" | "crown" | "trunk" | "grass" | "tree";
type Part = Exclude<Kind, "tree"> | "leaves0" | "leaves1" | "bark0" | "bark1";
type Cell = {
  x: number;
  z: number;
  ceiling: number;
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
  if (!withBoughs) return geometry;
  // Close up, the solid core only fills gaps. It must stay inside the leaves.
  geometry.scale(0.8, 0.74, 0.8).translate(0, 0.045, 0);
  return mergeGeometries([geometry, boughs(false)])!;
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
  const heart = skirts().toNonIndexed();
  heart.attributes.uv.array.fill(0);
  return mergeGeometries([heart, boughs(true)])!;
}

// Close-up conifer body: overlapping skirts whose hems break into branch tips.
function skirts() {
  const tiers = 6,
    sides = 22,
    pos: number[] = [],
    nor: number[] = [];
  const n = new T.Vector3();
  for (let i = 0; i < tiers; i++) {
    const f = i / tiers,
      top = -0.18 + f * 0.7,
      drop = 0.3 - 0.13 * f,
      radius = 0.47 * Math.pow(1 - f, 0.85) + 0.045;
    const hem = (j: number) => {
      const k = j % sides,
        a = (k / sides) * Math.PI * 2 + i * 1.37,
        tip = k % 2 ? 0.7 : 1 + 0.13 * Math.sin(k * 4.1 + i * 2.3);
      return [Math.cos(a) * radius * tip, top - drop * (k % 2 ? 0.74 : 1.02), Math.sin(a) * radius * tip];
    };
    for (let j = 0; j < sides; j++) {
      const a = hem(j + 1),
        b = hem(j);
      for (const v of [[0, top, 0], a, b]) {
        pos.push(...v);
        n.set(v[0], 0, v[2]);
        if (!n.lengthSq()) n.set(a[0] + b[0], 0, a[2] + b[2]);
        n.normalize().setY(0.62).normalize();
        nor.push(n.x, n.y, n.z);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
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
  const pos: number[] = [],
    index: number[] = [];
  for (let j = 0; j < 17; j++) {
    const a = j * 2.4,
      r = Math.sqrt(j) * 0.1,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      tall = 0.42 + 0.42 * Math.cos(17 * a) ** 2,
      lean = 0.12 + 0.2 * r + 0.1 * Math.abs(Math.sin(j * 3)),
      c = Math.cos(a),
      s = Math.sin(a),
      k = pos.length / 3;
    for (const [h, w] of [[0, 0.032], [0.55, 0.024]])
      pos.push(x + c * lean * h * h - s * w, tall * h, z + s * lean * h * h + c * w, x + c * lean * h * h + s * w, tall * h, z + s * lean * h * h - c * w);
    pos.push(x + c * lean, tall, z + s * lean);
    index.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // Light grass like the ground it grows from, not blade by blade.
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.25, 1, n.getZ(i) * 0.25);
  g.normalizeNormals();
  return g;
}
const trunk = new T.CylinderGeometry(0.28, 0.5, 1, 6, 1, true);
const grass = tussock();
// Organic multi-lobed medium crown + lean 20-tri rounded far crown (eliminates diamonds AND keeps GPU tris lean!)
const mediumCrown = broadleafCluster(3, false);
const farCrown = organicFarCrown();
const shapes: Record<Part, T.BufferGeometry[]> = {
  leaves0: TREE_SHAPES[0].leaves,
  leaves1: TREE_SHAPES[1].leaves,
  bark0: TREE_SHAPES[0].bark,
  bark1: TREE_SHAPES[1].bark,
  trunk: [branches(), trunk, trunk],
  grass: [grass, grass, grass],
  crown: [broadleaf(), mediumCrown, farCrown],
  pine: [cedar(), pine(3, 6), pine(2, 5)],
};
function material(kind: Exclude<Kind, "tree">, cutout = false) {
  const m = new T.MeshStandardMaterial({
    roughness: 0.94,
    alphaMap: cutout ? foliageMask(kind === "pine") : null,
    alphaTest: cutout ? 0.385 : 0,
    side: cutout || kind === "grass" ? T.DoubleSide : T.FrontSide,
  });
  m.customProgramCacheKey = () => "plant-" + kind + Number(cutout);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { grain, seconds, windStrength, sunVector, daylight, eyeLine });
    shader.vertexShader =
      "uniform float seconds,windStrength; varying vec3 canopy; varying float topLight,mood;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 origin=instanceMatrix[3].xyz;
        float shift=dot(origin.xz,vec2(.24,.17));
        topLight=clamp(position.y${kind === "grass" ? "*1.3" : "+.52"},0.,1.);
        mood=fract(sin(dot(floor(origin.xz),vec2(12.9898,78.233)))*43758.5453);
        ${
          kind === "trunk"
            ? ""
            : `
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
      (kind === "grass" ? "" : CLEAR_VIEW) +
      "uniform sampler2D grain;uniform vec3 sunVector;uniform float daylight;varying vec3 canopy; varying float topLight,mood;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec2 p=canopy.xz+canopy.y*vec2(.58,-.72);
      vec4 n=texture2D(grain,p*.094)-.5;
      float facets=texture2D(grain,p*.46).a-.5;
      ${kind === "grass" ? "" : "clearView(vViewPosition,facets);"}
      ${
        kind === "trunk"
          ? `
        diffuseColor.rgb*=.82+.43*texture2D(grain,vec2(canopy.x+canopy.z,canopy.y*.07)).a;
      `
          : `
        // Painted canopy: cool green below, warm sunlit green on top.
        vec3 leaf=diffuseColor.rgb;
        // Each tree leans a little towards olive or blue-green.
        leaf*=mix(vec3(.86,1.,1.08),vec3(1.2,1.04,.74),mood);
        ${kind === "crown" ? `
        // A few jacaranda and amaltas trees, as on Islamabad's avenues.
        float bloom=smoothstep(.3,.72,topLight+.5*(texture2D(grain,p*.15).a-.5));
        bloom*=smoothstep(1.,1.3,diffuseColor.g/max(diffuseColor.r,.001));
        leaf=mix(leaf,vec3(.36,.24,.58),step(.955,mood)*bloom*.82);
        leaf=mix(leaf,vec3(.80,.56,.10),step(.915,mood)*step(mood,.955)*bloom*.8);` : ""}
        leaf*=mix(vec3(.42,.60,.74),${kind === "pine" ? "vec3(1.30,1.32,.98)" : "vec3(1.48,1.36,.80)"},smoothstep(.05,.95,topLight));
        float clump=smoothstep(.36,.62,texture2D(grain,p*.088).a+.18*facets);
        leaf*=.84+.3*clump+.16*n.a+.12*facets;
        diffuseColor.rgb=leaf;
      `
      }`,
      );
    if (kind !== "trunk")
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <normal_fragment_begin>",
          // Leaves have no back face: keep the crown's outward normal on both sides.
          "#include <normal_fragment_begin>\n normal=normalize(vNormal);",
        )
        .replace(
          "#include <opaque_fragment>",
          `{
        // Sun glowing through thin leaves when you look towards it.
        float through=pow(max(0.,dot(-normalize(vViewPosition),normalize(mat3(viewMatrix)*sunVector))),3.);
        outgoingLight+=diffuseColor.rgb*vec3(1.25,1.05,.42)*through*(.25+.75*topLight)*${kind === "pine" ? ".25" : ".5"}*daylight;
      }
      #include <opaque_fragment>`,
        );
    if (kind === "grass" || kind === "crown")
      shader.fragmentShader = shader.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>\n gl_FragColor.a=${kind === "grass" ? ".10" : ".45"};`);
    painterlyCompile(shader, kind === "trunk" ? 0.12 : 0.26);
  };
  return m;
}
const leavesNear = leafMaterial(true),
  leavesFar = leafMaterial(false),
  bark = barkMaterial();
const detailed: Partial<Record<Part, T.Material>> = {
  leaves0: leavesNear,
  leaves1: leavesNear,
  pine: material("pine", true),
  crown: material("crown", true),
};
const finishes: Record<Part, T.Material> = {
  leaves0: leavesFar,
  leaves1: leavesFar,
  bark0: bark,
  bark1: bark,
  trunk: material("trunk"),
  crown: material("crown"),
  pine: material("pine"),
  grass: material("grass"),
};

function Stand({ cell, kind }: { cell: Cell; kind: Part }) {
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
      Math.max(0, Math.abs(p.x - cell.x) - 256),
      Math.max(0, Math.abs(p.z - cell.z) - 256),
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
      (!cell.small && d < 165 && detailed[kind]) || finishes[kind];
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

function Bed({ rows, kind }: { rows: Plant[]; kind: Part }) {
  const cells = useMemo(() => {
    const groups = new Map<string, Cell>();
    for (const row of rows) {
      const x = Math.floor(row[0] / 512) * 512 + 256,
        z = Math.floor(row[2] / 512) * 512 + 256,
        small = kind === "crown" && row[4] < 2.2 && row[3] < 3.3,
        key = x + "," + z + "," + small;
      if (!groups.has(key))
        groups.set(key, { x, z, small, ceiling: -Infinity, rows: [] });
      const cell = groups.get(key)!;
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

/** Plants of one kind. A "tree" row is one whole tree, standing on its y. */
export function Planting({ rows, kind }: { rows: Plant[]; kind: Kind }) {
  // Two tree shapes, shared out evenly by position.
  const [round, old] = useMemo(() => {
    const sets: [Plant[], Plant[]] = [[], []];
    if (kind === "tree") for (const row of rows) sets[Math.abs(Math.floor(row[0] * 1.7 + row[2] * 3.1)) % 2].push(row);
    return sets;
  }, [rows, kind]);
  if (kind !== "tree") return <Bed rows={rows} kind={kind} />;
  return (
    <>
      <Bed rows={round} kind="leaves0" />
      <Bed rows={round} kind="bark0" />
      <Bed rows={old} kind="leaves1" />
      <Bed rows={old} kind="bark1" />
    </>
  );
}
