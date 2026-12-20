import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boughs, foliageMask } from "./Boughs";
import { grain, seconds,windStrength } from "./Surfaces";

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
  small: boolean;
  rows: Plant[];
};

// Leaf clusters have a common centre of mass but offset lobes, so the
// outline, not just the shading, breaks up against the sky.
function broadleaf() {
  const lobes: T.BufferGeometry[] = [new T.IcosahedronGeometry(0.416, 0)];
  for (let j = 0; j < 4; j++) {
    const a = 2.4 * j,
      r = 0.27 + 0.068 * Math.sin(j * 9);
    lobes.push(
      new T.IcosahedronGeometry(0.186 + 0.04 * Math.cos(j * 6.7), 0)
        .scale(1, 0.74, 0.99)
        .translate(r * Math.cos(a), 0.21 * Math.sin(a * 1.35), r * Math.sin(a)),
    );
  }
  // Bend normals toward each cluster's radial direction for a softer rim.
  for (const lobe of lobes) {
    lobe.computeBoundingSphere();
    const centre = lobe.boundingSphere!.center;
    const { position, normal } = lobe.attributes;
    for (let i = 0; i < position.count; i++) {
      const radial = new T.Vector3()
        .fromBufferAttribute(position, i)
        .sub(centre)
        .normalize();
      const n = new T.Vector3()
        .fromBufferAttribute(normal, i)
        .lerp(radial, 0.7)
        .normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    }
  }
  const geometry = mergeGeometries(lobes)!;
  geometry.attributes.uv.array.fill(0);
  return mergeGeometries([geometry, boughs(false)])!;
}
function cedar() {
  const heart = pine(3, 7).scale(0.49, 1, 0.49).toNonIndexed();
  heart.attributes.uv.array.fill(0);
  return mergeGeometries([heart, boughs(true)])!;
}
function pine(tiers: number, sides: number) {
  const fans = [];
  for (let i = 0; i < tiers; i++) {
    const f = i / tiers,
      h = tiers === 1 ? 0.975 : 0.54 - 0.19 * f;
    const g = new T.ConeGeometry(0.49 * (1 - f * 0.85), h, sides, 1, true);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        z = p.getZ(j),
        a = Math.atan2(x, z),
        d = Math.hypot(x, z);
      const s = 0.91 + 0.17 * Math.cos(5 * a + i);
      p.setXYZ(
        j,
        x * s,
        p.getY(j) - 0.5 + h / 2 + f * 0.804 + d * 0.103 * Math.sin(4 * a + i),
        z * s,
      );
    }
    g.rotateY(i * 1.77);
    g.computeVertexNormals();
    fans.push(g);
  }
  return mergeGeometries(fans)!;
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
const trunk = new T.CylinderGeometry(0.28, 0.5, 1, 5, 1, true);
const grass = tussock();
const mediumCrown = new T.IcosahedronGeometry(0.52, 0);
const farCrown = new T.OctahedronGeometry(0.56);
for (const g of [mediumCrown, farCrown]) g.attributes.uv.array.fill(0);
const shapes: Record<Kind, T.BufferGeometry[]> = {
  trunk: [branches(), trunk, trunk],
  grass: [grass, grass, grass],
  crown: [broadleaf(), mediumCrown, farCrown],
  pine: [cedar(), pine(2, 7), pine(1, 5)],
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
    Object.assign(shader.uniforms, { grain, seconds,windStrength });
    shader.vertexShader =
      "uniform float seconds,windStrength; varying vec3 canopy; varying float topLight;\n" +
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
        diffuseColor.rgb*=mix(vec3(.38,.54,.53),vec3(1.62,1.42,.89),topLight);
        float leaves=texture2D(grain,p*.091).b;
        float dapples=smoothstep(.49,.72,leaves+.3*facets);
        diffuseColor.rgb*=.94+.86*n.a+.14*n.b+.58*facets+.33*dapples;
        diffuseColor.rgb+=vec3(.058,.071,.011)*smoothstep(.14,.32,facets)*topLight;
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
