"use client";
import * as T from "three";
import { useRef, useLayoutEffect, useMemo } from "react";
import { district } from "@/lib/district/district";
import type { Part, Shape } from "@/lib/district/architecture";
export interface Placement {
  owner: number;
  x: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
}
export interface Instance extends Placement {
  part: Part;
}
// Shade repeated window bays in one material pass. Small windows still use
// their actual geometry, while distant tower glass needs no extra instances.
const curtainWall: T.MeshStandardMaterial["onBeforeCompile"] = (shader) => {
  shader.vertexShader =
    "varying vec3 vFacadePoint; varying vec3 vFacadeNormal;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
    vFacadePoint=(instanceMatrix*vec4(position,1.)).xyz;
    vFacadeNormal=normalize(mat3(instanceMatrix)*normal);`,
    );
  shader.fragmentShader =
    "varying vec3 vFacadePoint; varying vec3 vFacadeNormal;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
    if(abs(vFacadeNormal.y)<0.72){
      vec2 wall=vec2(abs(vFacadeNormal.z)>.55?vFacadePoint.x:vFacadePoint.z,vFacadePoint.y);
      vec2 bay=wall/vec2(1.04,1.35);
      vec2 grid=abs(fract(bay)-.5);
      float line=smoothstep(.43,.49,max(grid.x,grid.y));
      float variation=fract(sin(dot(floor(bay),vec2(12.129,4.871)))*43758.5);
      float reflection=.5+.5*sin(wall.y*.36+wall.x*.17);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.39,.47),.23+.24*reflection);
      diffuseColor.rgb*=.80+.40*variation;
      if(variation>.88) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.52,.30),.44);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.41,.37),line*.72);
    }`,
    );
};
function primitive(shape: Shape) {
  if (shape === "arcade") {
    const a = new T.Shape();
    a.moveTo(-0.5, -0.5);
    a.lineTo(-0.5, 0.5);
    a.lineTo(0.5, 0.5);
    a.lineTo(0.5, -0.5);
    a.lineTo(0.35, -0.5);
    a.lineTo(0.35, -0.04);
    a.bezierCurveTo(0.35, 0.36, -0.35, 0.36, -0.35, -0.04);
    a.lineTo(-0.35, -0.5);
    a.closePath();
    return new T.ExtrudeGeometry(a, {
      depth: 1,
      bevelEnabled: false,
      curveSegments: 10,
    }).translate(0, 0, -0.5);
  }
  if (shape === "box") return new T.BoxGeometry();
  if (shape === "drum") return new T.CylinderGeometry(0.5, 0.5, 1, 24);
  if (shape === "spire") return new T.ConeGeometry(0.5, 1, 4);
  if (shape === "shed") {
    const profile = new T.Shape();
    profile.moveTo(-0.5, -0.5);
    profile.lineTo(0.5, -0.5);
    profile.lineTo(0.5, 0.5);
    profile.closePath();
    return new T.ExtrudeGeometry(profile, {
      depth: 1,
      bevelEnabled: false,
    }).translate(0, 0, -0.5);
  }
  return new T.SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    .scale(1, 2, 1)
    .translate(0, -0.5, 0);
}

export function Batch({
  entries,
  select,
}: {
  entries: Instance[];
  select?: (id: number) => void;
}) {
  const mesh = useRef<T.InstancedMesh>(null);
  const { shape, surface } = entries[0].part;
  const geometry = useMemo(() => primitive(shape), [shape]);
  useLayoutEffect(() => {
    const obj = new T.Object3D(),
      batch = mesh.current!;
    entries.forEach((entry, i) => {
      const { part } = entry;
      obj.position.fromArray(part.position);
      obj.position.x = entry.x + obj.position.x * entry.sx;
      obj.position.y *= entry.sy;
      obj.position.z = entry.z + obj.position.z * entry.sz;
      obj.rotation.y = part.turn;
      obj.scale.set(
        part.size[0] * entry.sx,
        part.size[1] * entry.sy,
        part.size[2] * entry.sz,
      );
      obj.updateMatrix();
      batch.setMatrixAt(i, obj.matrix);
      batch.setColorAt(i, new T.Color(part.color));
    });
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
  }, [entries]);
  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, undefined, entries.length]}
      castShadow
      receiveShadow
      onClick={(e) => {
        if (select && e.instanceId !== undefined && e.delta < 5) {
          e.stopPropagation();
          select(entries[e.instanceId].owner);
        }
      }}
    >
      <meshStandardMaterial
        {...(surface === "glass" ? { onBeforeCompile: curtainWall } : {})}
        roughness={surface === "glass" ? 0.28 : 0.82}
        metalness={surface === "metal" ? 0.5 : 0.08}
        emissive={surface === "light" ? "#ffce80" : "black"}
        emissiveIntensity={0.65}
      />
    </instancedMesh>
  );
}

export const atlasPlacements = district.map((b, owner) => ({
  owner,
  x: b.x,
  z: b.z,
  sx: 1,
  sy: 1,
  sz: 1,
}));
export function CommunityMeshes({
  placements,
  select,
}: {
  placements: Placement[];
  select?: (id: number) => void;
}) {
  const batches = useMemo(() => {
    const map = new Map<string, Instance[]>();
    for (const place of placements)
      for (const part of district[place.owner].parts) {
        const key = part.shape + "/" + part.surface;
        const list = map.get(key) ?? [];
        list.push({ ...place, part });
        map.set(key, list);
      }
    return Array.from(map);
  }, [placements]);
  return (
    <>
      {batches.map(([key, entries]) => (
        <Batch key={key} entries={entries} select={select} />
      ))}
    </>
  );
}
