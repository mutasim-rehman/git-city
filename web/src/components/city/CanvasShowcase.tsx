"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Space } from "@/game/airspace";
import { land, pass, sea } from "@/lib/city/relief";
import { applyStylizedShader } from "@/lib/city/stylizedShader";
import { Planting, type Plant } from "./Planting";
import { daylight } from "./Surfaces";

/**
 * NORTHSTAR — Project Canvas
 * Five Connected Playable Prototype Environments
 *
 * Adds handcrafted, GPU-instanced animated-film storytelling geometry,
 * organic Ghibli foliage (via shared `Planting`), round glowing lanterns,
 * and warm architectural accents across five connected real-world zones.
 */

export interface ShowcaseStop {
  id: string;
  label: string;
  subtitle: string;
  x: number;
  z: number;
  yaw: number;
  hour: number;
  rain: number; // 0 = Clear, 1 = Cloud, 2 = Fog, 3 = Rain
}

export const CANVAS_SHOWCASE_STOPS: ShowcaseStop[] = [
  {
    id: "downtown",
    label: "1. Downtown Street",
    subtitle: "Meridian Commercial Avenue · Afternoon",
    x: 3,
    z: -712,
    yaw: 0,
    hour: 14.5,
    rain: 0,
  },
  {
    id: "residential",
    label: "2. Residential Quarter",
    subtitle: "Westbank Chinar Shops · Morning",
    x: -1153,
    z: 247,
    yaw: 0,
    hour: 8.8,
    rain: 0,
  },
  {
    id: "mountain",
    label: "3. Mountain Forest Road",
    subtitle: "Margalla Pine Pass · Sunset",
    x: -753,
    z: -2920,
    yaw: 1.12,
    hour: 17.5,
    rain: 0,
  },
  {
    id: "lakeside",
    label: "4. Lakeside & Harbor Village",
    subtitle: "Saffron Bay Docks & Cottages · Afternoon",
    x: 1586,
    z: -985,
    yaw: -2.92,
    hour: 15.2,
    rain: 0,
  },
  {
    id: "entertainment",
    label: "5. Rainy Night District",
    subtitle: "Kohsar Cinema & Lantern Street · Rainy Night",
    x: 360,
    z: -1155,
    yaw: 0,
    hour: 21.5,
    rain: 3,
  },
];

type Part = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number?,
  number?,
  number?,
];

function buildShowcaseGeometry() {
  const boxes: Part[] = [];
  const roofs: Part[] = [];
  const lamps: Part[] = []; // rectangular glowing windows & blade sign panels
  const orbs: Part[] = []; // rounded paper lanterns & warm street globes
  const pines: Plant[] = [];
  const crowns: Plant[] = [];
  const trunks: Plant[] = [];
  const grass: Plant[] = [];
  const colliders: Array<[number, number, number, number, number, string]> = [];

  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => boxes.push([x, y, z, w, h, d, col, rx, rz, ry]);

  const roof = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
    ry = 0,
  ) => roofs.push([x, y, z, w, h, d, col, 0, 0, ry]);

  const lamp = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
  ) => lamps.push([x, y, z, w, h, d, col, 0, 0, 0]);

  const lantern = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
  ) => orbs.push([x, y, z, w, h, d, col, 0, 0, 0]);

  const addTree = (
    x: number,
    y: number,
    z: number,
    scale: number,
    isPine: boolean,
    col: string,
  ) => {
    const trunkH = scale * (isPine ? 0.55 : 0.44);
    trunks.push([x, y + trunkH * 0.45, z, scale * 0.14, trunkH, scale * 0.14, "#5c4335"]);
    if (isPine) {
      pines.push([x, y + scale * 0.58, z, scale * 0.72, scale * 1.05, scale * 0.72, col]);
    } else {
      crowns.push([x, y + scale * 0.62, z, scale * 0.85, scale * 0.68, scale * 0.85, col]);
    }
  };

  const addShrub = (x: number, y: number, z: number, scale: number, col: string) => {
    crowns.push([x, y + scale * 0.42, z, scale, scale * 0.72, scale, col]);
  };

  // ── 1. DOWNTOWN COMMERCIAL STREET (Meridian Avenue, z = -748..-672) ───────
  const bannerCols = ["#d76a5e", "#e5a83b", "#347d65", "#4c86a8", "#e8d5a5", "#bf7051"];
  for (let i = 0; i < 5; i++) {
    const z = -742 + i * 15;
    const hWire = 12.2 + (i % 2) * 0.7;
    // Delicate catenary wire spanning avenue above streetlamps
    box(0, hWire, z, 28, 0.06, 0.06, "#283546");
    for (let k = -4; k <= 4; k++) {
      const sag = 0.75 * (1 - (k / 4.5) * (k / 4.5));
      box(
        k * 2.55,
        hWire - 0.34 - sag,
        z,
        0.54,
        0.38,
        0.05,
        bannerCols[(i * 3 + Math.abs(k)) % bannerCols.length],
        0,
        0,
        k * 0.03,
      );
      if (k % 2 === 0) {
        lantern(k * 2.55, hWire - 0.14 - sag, z, 0.26, 0.32, 0.26, "#f6dca3");
      }
    }
    // Projecting vertical animated-film shopfront blade signs on both sidewalks
    for (const side of [-1, 1]) {
      const sx = side * 14.3;
      const sy = 7.4 + ((i + (side > 0 ? 1 : 0)) % 3) * 1.4;
      const signCol = bannerCols[(i + (side > 0 ? 2 : 0)) % bannerCols.length];
      box(sx - side * 0.8, sy, z + 3, 1.8, 0.12, 0.12, "#2d3b4d");
      box(sx, sy, z + 3, 0.22, 3.2, 1.05, signCol);
      lamp(sx + side * 0.02, sy, z + 3, 0.26, 2.6, 0.72, "#f6dca3");
    }
  }
  // Terracotta curb planters with organic Ghibli botanical shrubs & flowering accents
  for (let i = 0; i < 5; i++) {
    const z = -736 + i * 14;
    for (const side of [-1, 1]) {
      const px = side * 12.2;
      box(px, 0.44, z, 1.25, 0.62, 1.25, "#bf7051");
      box(px, 0.78, z, 1.38, 0.12, 1.38, "#e6d8c0");
      addShrub(px, 0.78, z, 1.65, i % 2 ? "#83ad52" : "#497d69");
      grass.push([px, 0.82, z, 1.4, 0.8, 1.4, "#91b86c"]);
    }
  }

  // ── 2. RESIDENTIAL NEIGHBORHOOD WITH LOCAL SHOPS (Westbank, x = -1153, z = 247) ─
  for (let i = 0; i < 5; i++) {
    const z = 216 + i * 16;
    const poleX = -1165.4;
    box(poleX, 4.4, z, 0.32, 8.8, 0.32, "#6b4f3d");
    box(poleX + 0.55, 7.8, z, 1.8, 0.16, 0.16, "#4c3b30");
    if (i < 4) {
      box(poleX + 0.9, 7.65, z + 8, 0.05, 0.05, 16, "#273342");
      box(poleX + 0.2, 7.42, z + 8, 0.05, 0.05, 16, "#273342");
    }
    for (const side of [-1, 1]) {
      const wx = -1153 + side * 13.8;
      box(wx, 0.72, z + 4, 0.45, 1.25, 11.2, "#dfd2ba");
      box(wx, 1.42, z + 4, 0.62, 0.18, 11.4, "#bf7051");
      // Lush overhanging residential foliage & blossom accents via real Planting clusters
      addShrub(wx + side * 1.1, 1.6, z + 2, 3.1, i % 2 ? "#83ad52" : "#91b86c");
      addShrub(wx + side * 0.7, 1.6, z + 6.2, 1.8, "#d77c75");
    }
  }
  // Cozy corner local shopfront ("Chinar Chai & Bakery") on east sidewalk at z = 239
  const shopX = -1139.2;
  const shopZ = 239;
  box(shopX, 3.6, shopZ, 2.8, 0.22, 8.8, "#c95342", 0, 0, -0.26);
  box(shopX - 1.1, 1.55, shopZ, 0.85, 0.95, 5.2, "#7a533c");
  lamp(shopX + 0.1, 2.4, shopZ, 0.24, 1.55, 6.0, "#f6dca3");
  lantern(shopX - 1.2, 3.05, shopZ - 2.6, 0.38, 0.48, 0.38, "#e9ad65");
  lantern(shopX - 1.2, 3.05, shopZ + 2.6, 0.38, 0.48, 0.38, "#e9ad65");
  box(shopX - 1.4, 0.45, shopZ + 3.4, 0.78, 0.62, 0.78, "#c18c61");
  box(shopX - 1.4, 0.45, shopZ - 3.4, 0.78, 0.62, 0.78, "#c18c61");

  // ── 3. WINDING MOUNTAIN ROAD THROUGH DENSE FOREST (Margalla Pass around -753, -2920) ─
  const passMatches = pass
    .map((p, idx) => ({ ...p, idx }))
    .filter((p) => Math.hypot(p.x + 753, p.z + 2920) < 260);

  const forestPalette = ["#2f6b55", "#347d65", "#497d69", "#5c8c54", "#83ad52", "#c48445"];
  for (let i = 0; i < passMatches.length - 1; i++) {
    const a = passMatches[i];
    const b = passMatches[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const yaw = Math.atan2(dx, dz);

    for (const side of [-1, 1]) {
      const gx = a.x + nx * side * 9.8;
      const gz = a.z + nz * side * 9.8;
      const gy = a.y + 0.12;
      box(gx, gy + 0.45, gz, 0.24, 0.95, 0.24, "#664938");
      const mx = (a.x + b.x) * 0.5 + nx * side * 9.8;
      const mz = (a.z + b.z) * 0.5 + nz * side * 9.8;
      const my = (a.y + b.y) * 0.5 + 0.72;
      box(mx, my, mz, 0.18, 0.22, len * 0.96, "#8c6448", 0, yaw, 0);

      if (i % 4 === 0 && side === 1) {
        const kx = a.x + nx * 10.6;
        const kz = a.z + nz * 10.6;
        box(kx, gy + 0.48, kz, 0.46, 0.92, 0.34, "#efe4ce", 0, yaw);
        box(kx, gy + 0.88, kz, 0.48, 0.24, 0.36, "#c95342", 0, yaw);
      }

      // Layered foreground, middle-ground & slope forest trees (real organic Planting canopies!)
      for (const layer of [0, 1, 2]) {
        const dist = 14 + layer * 16 + ((i * 7 + layer * 5) % 9);
        const tx = a.x + nx * side * dist + Math.sin(i * 3.1 + layer) * 4;
        const tz = a.z + nz * side * dist + Math.cos(i * 2.7 - layer) * 4;
        const ty = land(tx, tz);
        const isPine = (i + layer + (side > 0 ? 1 : 0)) % 3 !== 0;
        const sc = 9 + ((i * 11 + layer * 13) % 8) + layer * 2.4;
        const col = forestPalette[(i * 3 + layer * 2 + (side > 0 ? 1 : 0)) % forestPalette.length];
        addTree(tx, ty - 0.5, tz, sc, isPine, col);
      }
      // Dense wildflower & fern grass patches along the mountain verge
      const vx = a.x + nx * side * 11.8;
      const vz = a.z + nz * side * 11.8;
      const vy = land(vx, vz);
      grass.push([vx, vy + 0.05, vz, 3.4, 1.35, 3.4, i % 2 ? "#83ad52" : "#91b86c"]);
    }
  }
  // Firewatch-style timber lookout tower overlooking the forest pass
  const lkX = -732;
  const lkZ = -2906;
  const lkY = land(lkX, lkZ);
  box(lkX, lkY + 0.4, lkZ, 6.2, 0.8, 6.2, "#7a5842");
  for (const sx of [-2.5, 2.5]) {
    for (const sz of [-2.5, 2.5]) {
      box(lkX + sx, lkY + 2.4, lkZ + sz, 0.34, 3.6, 0.34, "#593e2e");
    }
  }
  roof(lkX, lkY + 5.1, lkZ, 8.2, 2.4, 8.2, "#bf7051", Math.PI * 0.25);
  lantern(lkX, lkY + 3.6, lkZ, 0.65, 0.72, 0.65, "#f4b477");
  colliders.push([lkX, lkZ, 3.2, 3.2, 5.5, "Margalla Pass Lookout"]);

  // ── 4. LAKESIDE & HARBOR VILLAGE WITH DOCKS & WARM BUILDINGS (Saffron Bay) ─
  // Terraced pastel coastal cottages lining the stone quay directly visible alongside the docks & lighthouse
  const cottages: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    wall: string;
    roof: string;
    trim: string;
  }> = [
    { x: 1564, z: -968, w: 11.5, h: 8.2, d: 10.5, wall: "#efd8a8", roof: "#bf5e44", trim: "#3a5e78" },
    { x: 1566, z: -948, w: 10.5, h: 9.8, d: 11, wall: "#c2dce0", roof: "#3b6582", trim: "#f2e5c9" },
    { x: 1563, z: -926, w: 12, h: 7.4, d: 10.5, wall: "#e2a28c", roof: "#a84c3a", trim: "#f2e5c9" },
    { x: 1565, z: -904, w: 11, h: 9.0, d: 10.5, wall: "#c5d6b0", roof: "#c46847", trim: "#465d83" },
    // Upper terraced row rising behind the quay for Mediterranean/Ghibli hillside silhouette
    { x: 1546, z: -956, w: 12, h: 12.6, d: 12, wall: "#e8c488", roof: "#bf5e44", trim: "#2f6573" },
    { x: 1545, z: -932, w: 11, h: 14.0, d: 11, wall: "#dfd6c4", roof: "#436d8a", trim: "#bf7051" },
    { x: 1547, z: -910, w: 11.5, h: 11.8, d: 12, wall: "#d99282", roof: "#b85a42", trim: "#f2e5c9" },
    // South harbor terrace cottages
    { x: 1564, z: -764, w: 11, h: 8.2, d: 10.5, wall: "#e8c88e", roof: "#bf5e44", trim: "#346a78" },
    { x: 1566, z: -742, w: 10, h: 9.4, d: 10, wall: "#e8dfd0", roof: "#436d8a", trim: "#bf7051" },
    { x: 1563, z: -720, w: 11.5, h: 7.6, d: 11, wall: "#d49888", roof: "#b85a42", trim: "#f2e5c9" },
  ];
  for (const c of cottages) {
    box(c.x, 1.1, c.z, c.w + 1.4, 2.2, c.d + 1.4, "#948a7e");
    box(c.x, 2.2 + c.h * 0.5, c.z, c.w, c.h, c.d, c.wall);
    roof(c.x, 2.2 + c.h + 2.3, c.z, c.w * 1.48, 4.6, c.d * 1.48, c.roof, Math.PI * 0.25);
    box(c.x - c.w * 0.28, 2.2 + c.h + 3.4, c.z + c.d * 0.2, 1.15, 2.8, 1.15, "#a85a44");
    const wx = c.x + c.w * 0.5 + 0.08;
    for (const wy of [4.6, 2.2 + c.h - 2.0]) {
      for (const dz of [-c.d * 0.24, c.d * 0.24]) {
        box(wx, wy, c.z + dz, 0.22, 1.85, 2.15, c.trim);
        lamp(wx + 0.05, wy, c.z + dz, 0.18, 1.4, 1.3, "#e9ad65");
      }
    }
    box(wx + 0.9, 3.85, c.z, 2.1, 0.22, c.d * 0.72, c.trim, 0, 0, -0.28);
    addShrub(wx + 1.5, 1.8, c.z - c.d * 0.36, 2.2, "#83ad52");
    colliders.push([c.x, c.z, c.w * 0.52, c.d * 0.52, c.h + 5, "Harbor Village Cottage"]);
  }
  // Warm harbor lanterns & dockside timber crates along seawall
  for (let i = 0; i < 12; i++) {
    const lz = -975 + i * 24;
    box(1593.6, 2.8, lz, 0.24, 4.6, 0.24, "#3b4c5e");
    lantern(1593.6, 5.15, lz, 0.52, 0.62, 0.52, "#e9ad65");
    if (i % 3 === 0) {
      box(1591.2, 0.95, lz + 3.2, 1.2, 0.9, 1.2, "#b58052");
      box(1591.0, 1.72, lz + 3.4, 0.85, 0.7, 0.85, "#cfa068");
    }
  }
  // Timber boathouse shed firmly anchored on a wooden pier platform with pilings into the bay!
  const shedX = 1612;
  const shedZ = -936;
  const deckY = sea + 0.95;
  box(shedX, deckY - 0.15, shedZ, 10.5, 0.45, 9.2, "#8c6545"); // wooden dock deck
  box(shedX - 8.5, deckY + 1.8, shedZ, 10.5, 0.32, 3.2, "#8c6545", 0, 0, -0.34); // gangway to quay
  for (const px of [-4.6, 4.6]) {
    for (const pz of [-4.0, 4.0]) {
      box(shedX + px, sea - 1.2, shedZ + pz, 0.46, 5.2, 0.46, "#4e3e34");
    }
  }
  box(shedX + 0.5, deckY + 1.65, shedZ, 6.4, 3.3, 5.6, "#c95842");
  roof(shedX + 0.5, deckY + 4.4, shedZ, 9.2, 2.4, 8.0, "#3b6582", Math.PI * 0.25);
  lamp(shedX + 3.75, deckY + 1.8, shedZ, 0.18, 1.2, 1.8, "#e9ad65");
  lantern(shedX - 3.6, deckY + 2.8, shedZ + 3.6, 0.48, 0.56, 0.48, "#e9ad65");

  // ── 5. RAINY NIGHTTIME ENTERTAINMENT DISTRICT (Kohsar Cinema, x = 360, z = -1155) ─
  // Round glowing amber & vermilion paper lantern garlands strung cleanly ABOVE the marquee
  for (let row = 0; row < 3; row++) {
    const z = -1160 + row * 12;
    const h = 9.4 + (row % 2) * 0.6;
    box(337, h * 0.5, z, 0.24, h, 0.24, "#28364a");
    box(383, h * 0.5, z, 0.24, h, 0.24, "#28364a");
    box(360, h, z, 46, 0.06, 0.06, "#1f2b3b");
    for (let k = -6; k <= 6; k++) {
      const lx = 360 + k * 3.2;
      const sag = 0.85 * (1 - (k / 6.5) * (k / 6.5));
      const lanternCol = Math.abs(k) % 3 === 0 ? "#e8784e" : Math.abs(k) % 2 === 0 ? "#e9ad65" : "#f5dca3";
      lantern(lx, h - 0.36 - sag, z, 0.42, 0.58, 0.42, lanternCol);
      box(lx, h - 0.04 - sag, z, 0.22, 0.08, 0.22, "#242c38");
      box(lx, h - 0.66 - sag, z, 0.22, 0.08, 0.22, "#242c38");
    }
  }
  // Cozy glowing rainy-night street food & chai stalls flanking Kohsar Cinema plaza
  const stalls: Array<[number, number, string, string]> = [
    [339.5, -1166, "#8c3b38", "#e9ad65"],
    [339.5, -1149, "#2e5e66", "#f2cf88"],
    [380.5, -1166, "#7a3b58", "#e9ad65"],
    [380.5, -1149, "#3b5678", "#f5dca3"],
  ];
  for (const [sx, sz, wallCol, glowCol] of stalls) {
    const faceDir = sx < 360 ? 1 : -1;
    box(sx, 1.65, sz, 4.2, 3.3, 6.8, wallCol);
    box(sx + faceDir * 0.6, 3.55, sz, 5.8, 0.26, 7.6, "#2c3d4f", 0, 0, faceDir * -0.18);
    lamp(sx + faceDir * 2.12, 1.95, sz, 0.16, 1.65, 5.2, glowCol);
    box(sx + faceDir * 2.45, 1.02, sz, 0.75, 0.18, 5.6, "#9e6b44");
    for (const dz of [-2.4, 0, 2.4]) {
      lantern(sx + faceDir * 2.8, 2.95, sz + dz, 0.36, 0.48, 0.36, dz === 0 ? "#e8784e" : "#e9ad65");
    }
    box(sx + faceDir * 2.2, 5.3, sz + 2.8, 0.22, 3.2, 1.05, "#1e2e42");
    lamp(sx + faceDir * 2.22, 5.3, sz + 2.8, 0.26, 2.7, 0.76, glowCol);
    colliders.push([sx, sz, 2.3, 3.5, 3.8, "Lantern Alley Stall"]);
  }

  return { boxes, roofs, lamps, orbs, pines, crowns, trunks, grass, colliders };
}

function InstancedParts({
  items,
  shape,
}: {
  items: Part[];
  shape: "box" | "roof" | "lamp" | "orb";
}) {
  const meshRef = useRef<T.InstancedMesh>(null);
  const lampMatRef = useRef<T.MeshBasicMaterial>(null);

  useLayoutEffect(() => {
    const m = meshRef.current;
    if (!m || !items.length) return;
    const o = new T.Object3D();
    const c = new T.Color();
    items.forEach(([x, y, z, w, h, d, col, rx = 0, rz = 0, ry = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz, "YXZ");
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(col));
    });
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);

  useFrame(() => {
    if ((shape === "lamp" || shape === "orb") && lampMatRef.current) {
      const boost = 1.15 + (1 - daylight.value) * 1.15;
      lampMatRef.current.color.setScalar(boost);
    }
  });

  if (!items.length) return null;

  const isEmissive = shape === "lamp" || shape === "orb";

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, items.length]}
      castShadow={!isEmissive}
      receiveShadow={!isEmissive}
      frustumCulled={false}
    >
      {shape === "box" || shape === "lamp" ? (
        <boxGeometry />
      ) : shape === "roof" ? (
        <coneGeometry args={[0.5, 1, 4]} />
      ) : (
        <sphereGeometry args={[0.5, 10, 8]} />
      )}
      {isEmissive ? (
        <meshBasicMaterial ref={lampMatRef} toneMapped={false} />
      ) : (
        <meshStandardMaterial
          roughness={0.86}
          metalness={0.02}
          customProgramCacheKey={() => "canvas-showcase-" + shape}
          onBeforeCompile={(shader) =>
            applyStylizedShader(shader, {
              rampStrength: 0.86,
              shadowTintStrength: 0.64,
              rimStrength: 0.24,
              brushStrength: 0.16,
              brushScale: 0.22,
              specStyle: 0.8,
            })
          }
        />
      )}
    </instancedMesh>
  );
}

export function CanvasShowcase({ space }: { space: Space }) {
  const data = useMemo(() => buildShowcaseGeometry(), []);

  useEffect(() => {
    const clean = data.colliders.map(([x, z, hw, hd, h, label]) =>
      space.add(x, z, hw, hd, h, "building", label),
    );
    return () => clean.forEach((fn) => fn());
  }, [space, data]);

  return (
    <group>
      <InstancedParts items={data.boxes} shape="box" />
      <InstancedParts items={data.roofs} shape="roof" />
      <InstancedParts items={data.lamps} shape="lamp" />
      <InstancedParts items={data.orbs} shape="orb" />
      {data.pines.length > 0 && <Planting rows={data.pines} kind="pine" />}
      {data.crowns.length > 0 && <Planting rows={data.crowns} kind="crown" />}
      {data.trunks.length > 0 && <Planting rows={data.trunks} kind="trunk" />}
      {data.grass.length > 0 && <Planting rows={data.grass} kind="grass" />}
    </group>
  );
}
