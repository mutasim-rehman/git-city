"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as T from "three";
import { useFrame } from "@react-three/fiber";
import type { PositionedBuilding } from "@/lib/types";
import { hash } from "@/lib/district/architecture";

import { HighStreet } from "./HighStreet";
import { FabricCity } from "./Fabric";
type Module = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
};
function BuildingBatch({
  blocks,
  night,
  street,
}: {
  blocks: Module[];
  night: boolean;
  street: boolean;
}) {
  const palette = useRef<T.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = palette.current!,
      matrix = new T.Matrix4(),
      color = new T.Color();
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      matrix.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color.set(b.color));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [blocks]);
  useFrame(({ camera }) => {
    const mesh = palette.current;
    const center = mesh?.boundingSphere?.center;
    if (!mesh || !center) return;
    mesh.visible =
      !street ||
      Math.hypot(camera.position.x - center.x, camera.position.z - center.z) <
        1960;
  });
  return (
    <instancedMesh
      ref={palette}
      args={[undefined, undefined, blocks.length]}
      castShadow
      receiveShadow
    >
      <boxGeometry />
      <meshStandardMaterial key={String(night)} roughness={0.85} />
    </instancedMesh>
  );
}

function streetDetails(b: PositionedBuilding): Module[] {
  const seed = hash(b.id),
    w = b.width * 0.86,
    front = b.depth * 0.42;
  const stone =
    b.city === "lahore"
      ? "#ccad85"
      : b.city === "karachi"
        ? "#d1bb91"
        : "#c8c6b5";
  const metal = ["#354658", "#635b4e", "#324c46", "#594b56"][seed % 4];
  const parts: Module[] = [];
  const add = (
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    color: string,
  ) =>
    parts.push({
      x: b.x + x,
      y,
      z: b.z + z,
      w: width,
      h: height,
      d: depth,
      color,
    });
  // Recessed entry, projecting canopy, stone jambs and steps.
  add(0, 1.65, front + 0.025, 2.35, 3.3, 0.16, "#142b36");
  for (const x of [-1.45, 1.45])
    add(x, 1.9, front + 0.18, 0.42, 3.8, 0.48, stone);
  add(0, 3.7, front + 0.8, 4.3, 0.22, 1.85, metal);
  for (let i = 0; i < 3; i++)
    add(0, 0.12 + i * 0.16, front + 1.3 - i * 0.35, 3.4, 0.24, 0.6, stone);
  const bays = Math.max(2, Math.floor(w / 3.4));
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - 0.5) * w;
    add(x, 2, front + 0.16, 0.23, 4, 0.42, stone);
  }
  const floors = Math.min(b.floors, 9);
  for (let f = 1; f <= floors && [0, 2, 4, 6].includes(b.sectorId); f++) {
    const y = 5 + (f - 1) * 3.5;
    if (y > b.height - 1) break;
    const balcony = (f + (seed % 3)) % 3 === 0;
    const span = w * (balcony ? 0.83 : 0.94);
    add(0, y - 0.05, front + 0.24, span, 0.16, balcony ? 1.7 : 0.58, stone);
    if (balcony) {
      add(0, y + 1, front + 1.02, span, 0.11, 0.11, metal);
      for (let j = 0; j <= bays * 2; j++)
        add(
          (j / (bays * 2) - 0.5) * span,
          y + 0.48,
          front + 1.02,
          0.07,
          0.94,
          0.07,
          metal,
        );
      for (const x of [-span * 0.5, span * 0.5])
        add(x, y + 0.48, front + 0.56, 0.08, 0.94, 1.02, metal);
    } else if (b.city === "karachi" || (seed + f) % 3 === 0) {
      for (let j = 0; j < bays; j++)
        add(
          ((j + 0.5) / bays) * w - w / 2,
          y + 2.62,
          front + 0.34,
          (w / bays) * 0.72,
          0.12,
          0.9,
          stone,
        );
    }
  }
  for (const x of [-w * 0.35, w * 0.35]) {
    add(x, 0.52, front + 0.68, 1.2, 1.04, 1.05, metal);
    add(x, 1.2, front + 0.68, 1.05, 0.45, 0.91, "#486b43");
  }
  add(
    0,
    b.height + 0.45,
    -b.depth * 0.08,
    w * 0.45,
    0.14,
    b.depth * 0.38,
    metal,
  );
  return parts;
}

export default function WorldBuildings({
  buildings,
  night,
  street,
  detailAt,
  powered,
}: {
  powered: number;
  buildings: PositionedBuilding[];
  night: boolean;
  street: boolean;
  detailAt: { x: number; z: number; speed?:number; yaw?:number } | null;
}) {
  const lead = Math.max(-65,Math.min(65,(detailAt?.speed??0)*3));
  const detailX = detailAt ? Math.round((detailAt.x-Math.sin(detailAt.yaw??0)*lead) / 90) * 90 : null;
  const detailZ = detailAt ? Math.round((detailAt.z-Math.cos(detailAt.yaw??0)*lead) / 90) * 90 : null;
  const details = useMemo(() => {
    if (detailX === null || detailZ === null) return [];
    return buildings
      .filter((b) => Math.hypot(b.x - detailX, b.z - detailZ) < 230)
      .sort(
        (a, b) =>
          Math.hypot(a.x - detailX, a.z - detailZ) -
          Math.hypot(b.x - detailX, b.z - detailZ),
      )
      .slice(0, 100)
      .flatMap(streetDetails);
  }, [buildings, detailX, detailZ]);
  return (
    <>
      {detailX!==null&&detailZ!==null&&<HighStreet buildings={buildings} cx={detailX} cz={detailZ} night={night}/>}
      <FabricCity buildings={buildings} powered={powered} />
      {details.length > 0 && (
        <BuildingBatch
          key={detailX + "-" + detailZ}
          blocks={details}
          night={night}
          street={street}
        />
      )}
    </>
  );
}
