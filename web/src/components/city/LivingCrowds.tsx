"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Point, Space } from "@/game/airspace";
import { ground } from "@/game/airspace";
import { WORLD_DESTINATIONS, type WorldDestination } from "@/lib/city/landUse";
import { citySchedule, isBusinessOpenFactor } from "@/lib/city/schedule";
import { rainfall } from "./Surfaces";

type AgentBehavior = "walk" | "sit" | "chat" | "work" | "wait";

interface PedAgent {
  id: number;
  dest: WorldDestination;
  x: number;
  z: number;
  tx: number;
  tz: number;
  yaw: number;
  speed: number;
  behavior: AgentBehavior;
  dwell: number;
  heightScale: number;
  shoulderScale: number;
  topColor: string;
  bottomColor: string;
  skinColor: string;
  hairColor: string;
  accessory: "none" | "bag" | "hardhat" | "cap" | "scarf" | "coat";
  umbrellaColor: string;
  phase: number;
}

const SKIN_TONES = ["#e7b18a", "#c98b63", "#a86b49", "#f0c4a0"];
const HAIR_COLORS = ["#1b1d22", "#2e241d", "#4a382c", "#5e5c5a"];
const CASUAL_TOPS = [
  "#2e6b62",
  "#c4533a",
  "#38598b",
  "#d99a38",
  "#7b3f5e",
  "#4f774d",
  "#d6ccb8",
  "#3c4756",
];
const BOTTOMS = ["#1f2630", "#2f3a47", "#4a433b", "#26333d", "#e3dac8"];
const UMBRELLAS = ["#d64538", "#2c7a7b", "#e6a825", "#3b5998", "#7c3aed", "#1f2937"];

function seeded(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Generate purposeful role-tailored pedestrian cohorts around all 14 destinations */
function createLivingAgents(): PedAgent[] {
  const agents: PedAgent[] = [];
  let nextId = 0;

  for (let di = 0; di < WORLD_DESTINATIONS.length; di++) {
    const dest = WORLD_DESTINATIONS[di]!;
    const count =
      dest.archetype === "bazaar" || dest.archetype === "night_market" || dest.archetype === "markaz"
        ? 16
        : dest.archetype === "hospital" || dest.archetype === "cinema" || dest.archetype === "village"
          ? 12
          : dest.archetype === "construction" || dest.archetype === "railway" || dest.archetype === "civic_precinct"
            ? 10
            : 7;

    for (let j = 0; j < count; j++) {
      const id = nextId++;
      const r1 = seeded(id * 13 + 1);
      const r2 = seeded(id * 17 + 3);
      const r3 = seeded(id * 23 + 7);
      const r4 = seeded(id * 29 + 11);

      // Role-specific outfit, accessories, and primary behavior
      let topColor = CASUAL_TOPS[Math.floor(r1 * CASUAL_TOPS.length)]!;
      let bottomColor = BOTTOMS[Math.floor(r2 * BOTTOMS.length)]!;
      let accessory: PedAgent["accessory"] = r3 < 0.35 ? "bag" : r3 < 0.55 ? "scarf" : r3 < 0.7 ? "cap" : "none";
      let behavior: AgentBehavior = "walk";

      if (dest.crowdRole === "worker") {
        topColor = j % 3 === 0 ? "#e6a817" : "#d97706"; // Hi-vis construction/mechanic gear
        bottomColor = "#24303f";
        accessory = dest.archetype === "construction" ? "hardhat" : "cap";
        behavior = j % 3 === 0 ? "work" : "walk";
      } else if (dest.crowdRole === "medical") {
        const staff = j < 5;
        topColor = staff ? (j % 2 ? "#f1f5f9" : "#2c7a7b") : CASUAL_TOPS[j % CASUAL_TOPS.length]!;
        bottomColor = staff ? "#334155" : bottomColor;
        accessory = staff ? "coat" : "bag";
        behavior = j % 4 === 0 ? "chat" : "walk";
      } else if (dest.crowdRole === "diner") {
        behavior = j < Math.floor(count * 0.5) ? "sit" : j % 3 === 0 ? "chat" : "walk";
        accessory = r3 < 0.4 ? "scarf" : "none";
      } else if (dest.crowdRole === "vendor") {
        topColor = ["#c4533a", "#2a7b6f", "#d99a38", "#8f3c5c", "#e3d6be"][j % 5]!;
        accessory = j % 2 === 0 ? "scarf" : "cap";
        behavior = j < 4 ? "work" : j % 3 === 0 ? "chat" : "walk";
      } else if (dest.crowdRole === "villager") {
        topColor = ["#e2d6c1", "#5a7a64", "#9e5c3b", "#3a5a75", "#c9b394"][j % 5]!;
        bottomColor = "#e5dcc8"; // Traditional shalwar silhouette
        accessory = j % 2 === 0 ? "scarf" : "cap";
        behavior = j % 4 === 0 ? "sit" : j % 3 === 0 ? "chat" : "walk";
      } else if (dest.crowdRole === "commuter") {
        behavior = j % 3 === 0 ? "wait" : "walk";
        accessory = "bag";
      } else if (dest.crowdRole === "stroller") {
        behavior = j % 3 === 0 ? "sit" : "walk";
      }

      // Distribute agents cleanly around each destination's pedestrian walkways/courtyards
      const ang = (j / count) * Math.PI * 2 + r1 * 0.8;
      const rad =
        dest.archetype === "bazaar"
          ? 28 + r2 * 24 // Outside the 23m roundabout ring!
          : 6 + r2 * Math.min(24, dest.radius * 0.55);
      const x = dest.x + Math.cos(ang) * rad;
      const z = dest.z + Math.sin(ang) * rad;
      const ang2 = ang + 1.2 + r3 * 1.4;
      const tx = dest.x + Math.cos(ang2) * rad;
      const tz = dest.z + Math.sin(ang2) * rad;

      agents.push({
        id,
        dest,
        x,
        z,
        tx,
        tz,
        yaw: Math.atan2(tx - x, tz - z),
        speed: 1.05 + r4 * 0.65,
        behavior,
        dwell: r1 * 4,
        heightScale: 0.9 + r2 * 0.2,
        shoulderScale: 0.88 + r3 * 0.24,
        topColor,
        bottomColor,
        skinColor: SKIN_TONES[Math.floor(r4 * SKIN_TONES.length)]!,
        hairColor: HAIR_COLORS[Math.floor(r1 * HAIR_COLORS.length)]!,
        accessory,
        umbrellaColor: UMBRELLAS[id % UMBRELLAS.length]!,
        phase: r2 * Math.PI * 2,
      });
    }
  }
  return agents;
}

export function LivingCrowds({
  space,
  pose,
  hour,
  rain,
  snow,
  paused = false,
}: {
  space: Space;
  pose: Point | null;
  hour: number;
  rain: number;
  snow: number;
  paused?: boolean;
}) {
  const agents = useMemo(() => createLivingAgents(), []);
  const meshRef = useRef<T.InstancedMesh>(null);
  const obj = useMemo(() => new T.Object3D(), []);
  const col = useMemo(() => new T.Color(), []);

  useFrame(({ clock }, rawDt) => {
    const batch = meshRef.current;
    if (!batch) return;
    const dt = paused ? 0 : Math.min(rawDt, 0.08);
    const t = clock.elapsedTime;
    const px = pose?.x ?? 0;
    const pz = pose?.z ?? 0;

    const sched = citySchedule(hour, rain, snow);
    const rainNow = Math.max(rain, rainfall.value);
    const umbrellaProb = Math.min(1, Math.max(sched.umbrellaChance, rainNow > 0.1 ? 0.78 : 0));

    let count = 0;
    const MAX_INST = 2600;

    const put = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: string,
      ry = 0,
      rx = 0,
    ) => {
      if (count >= MAX_INST) return;
      obj.position.set(x, y, z);
      obj.rotation.set(rx, ry, 0, "YXZ");
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      batch.setMatrixAt(count, obj.matrix);
      batch.setColorAt(count++, col.set(c));
    };

    for (let i = 0; i < agents.length; i++) {
      const a = agents[i]!;
      // Hierarchical simulation LOD: cull distant destinations cleanly (> 340m)
      const distToDest = Math.hypot(a.dest.x - px, a.dest.z - pz);
      if (distToDest > 340) continue;

      // Schedule-based population scaling (gradual, deterministic per agent)
      const openFactor = isBusinessOpenFactor(hour, a.dest.openHour, a.dest.closeHour);
      let activeRatio = sched.pedestrianDensity * (0.3 + 0.7 * openFactor);
      if (a.dest.crowdRole === "worker" && a.dest.archetype === "construction") {
        activeRatio = sched.construction;
      } else if (a.dest.crowdRole === "diner") {
        activeRatio = Math.max(0.15, (0.35 + 0.75 * sched.dining + 0.45 * sched.nightlife) * sched.outdoorSeatingFactor);
      } else if (a.dest.crowdRole === "medical") {
        activeRatio = Math.max(0.45, sched.emergency);
      } else if (a.dest.crowdRole === "stroller") {
        activeRatio = Math.max(0.1, sched.parkLife);
      }
      // Medium-distance LOD halves crowd density smoothly to protect FPS
      if (distToDest > 180) activeRatio *= 0.5;
      if (seeded(a.id * 7.3) > activeRatio) continue;

      const isNear = distToDest < 165;
      const isSeated = a.behavior === "sit" && rainNow < 0.35;
      const carriesUmbrella = rainNow > 0.1 && seeded(a.id * 11.7) < umbrellaProb;

      // Update purposeful movement for walking/active agents
      let moving = false;
      if (!isSeated && a.behavior !== "wait") {
        if (a.dwell > 0) {
          a.dwell = Math.max(0, a.dwell - dt);
        } else {
          const dx = a.tx - a.x;
          const dz = a.tz - a.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.1) {
            // Reached shop/waypoint: dwell briefly, then pick next purposeful target inside zone
            a.dwell = a.behavior === "chat" ? 3.5 + seeded(a.id + t) * 4 : 1.2 + seeded(a.id * 3 + Math.floor(t)) * 2.5;
            const ang = seeded(a.id * 19 + Math.floor(t * 0.5)) * Math.PI * 2;
            const rad =
              a.dest.archetype === "bazaar"
                ? 28 + seeded(a.id * 5 + Math.floor(t)) * 24
                : 6 + seeded(a.id * 5 + Math.floor(t)) * Math.min(24, a.dest.radius * 0.55);
            a.tx = a.dest.x + Math.cos(ang) * rad;
            a.tz = a.dest.z + Math.sin(ang) * rad;
          } else {
            const stepDist = a.speed * (rainNow > 0.2 ? 1.22 : 1) * dt;
            const nx = a.x + (dx / d) * stepDist;
            const nz = a.z + (dz / d) * stepDist;
            // Avoid vehicles & solid buildings cleanly
            const carNear =
              (Math.hypot(px - nx, pz - nz) < 5.2) ||
              space.traffic.some((tp) => Math.hypot(tp.x - nx, tp.z - nz) < 4.4);
            const blocked = space.block(nx, nz, 0.55) > a.dest.y + 0.45;
            if (blocked) {
              // Redirect immediately around obstacle
              a.tx = a.dest.x + (a.dest.x - nx) * 0.4;
              a.tz = a.dest.z + (a.dest.z - nz) * 0.4;
              a.dwell = 0.4;
            } else if (!carNear) {
              a.x = nx;
              a.z = nz;
              a.yaw = Math.atan2(dx, dz);
              moving = true;
            }
          }
        }
      }

      const gy = a.dest.sectorId >= 0 ? 0 : ground(a.x, a.z);
      const hs = a.heightScale;
      const ws = a.shoulderScale;
      const cosY = Math.cos(a.yaw);
      const sinY = Math.sin(a.yaw);
      const stride = moving ? Math.sin(t * 6.4 + a.phase) * 0.46 : 0;
      const bob = moving ? Math.abs(Math.sin(t * 6.4 + a.phase)) * 0.06 : 0;
      const sitDrop = isSeated ? -0.34 : 0;

      // Torso (clothing/coat/vest)
      put(a.x, gy + (1.12 + sitDrop + bob) * hs, a.z, 0.52 * ws, 0.78 * hs, 0.34, a.topColor, a.yaw);
      // Head
      put(a.x, gy + (1.74 + sitDrop + bob) * hs, a.z, 0.41, 0.45 * hs, 0.41, a.skinColor, a.yaw);

      // Hair / Hardhat / Cap / Scarf
      if (a.accessory === "hardhat") {
        put(a.x, gy + (1.99 + sitDrop + bob) * hs, a.z, 0.5, 0.2, 0.5, "#facc15", a.yaw);
      } else if (a.accessory === "cap") {
        put(a.x, gy + (1.97 + sitDrop + bob) * hs, a.z, 0.46, 0.16, 0.52, "#1f2937", a.yaw);
      } else {
        put(a.x, gy + (1.95 + sitDrop + bob) * hs, a.z, 0.45, 0.17, 0.45, a.hairColor, a.yaw);
        if (a.accessory === "scarf" && isNear) {
          put(a.x, gy + (1.47 + sitDrop + bob) * hs, a.z, 0.56 * ws, 0.16, 0.38, a.umbrellaColor, a.yaw);
        }
      }

      // Backpack / Shopping bag (near LOD)
      if (isNear && a.accessory === "bag") {
        const bx = a.x - sinY * 0.24;
        const bz = a.z - cosY * 0.24;
        put(bx, gy + (1.16 + sitDrop + bob) * hs, bz, 0.34, 0.46 * hs, 0.18, "#523d30", a.yaw);
      }

      // Legs & Arms (animated in Near LOD; simplified single-block legs in Medium LOD)
      if (isNear) {
        for (const side of [-1, 1]) {
          const lx = a.x + cosY * (0.14 * side * ws);
          const lz = a.z - sinY * (0.14 * side * ws);
          const legSwing = isSeated ? -1.15 : stride * side;
          put(
            lx + sinY * (isSeated ? 0.2 : side * stride * 0.26),
            gy + (isSeated ? 0.34 : 0.42) * hs,
            lz + cosY * (isSeated ? 0.2 : side * stride * 0.26),
            0.2 * ws,
            0.82 * hs,
            0.22,
            a.bottomColor,
            a.yaw,
            legSwing,
          );
          const ax = a.x + cosY * (0.34 * side * ws);
          const az = a.z - sinY * (0.34 * side * ws);
          const armPitch =
            carriesUmbrella && side === 1
              ? -0.95
              : a.behavior === "chat" && side === 1
                ? -0.35 + Math.sin(t * 3.2 + a.phase) * 0.22
                : -stride * side;
          put(
            ax - sinY * (side * stride * 0.2),
            gy + (1.08 + sitDrop + bob) * hs,
            az - cosY * (side * stride * 0.2),
            0.14 * ws,
            0.64 * hs,
            0.17,
            a.topColor,
            a.yaw,
            armPitch,
          );
        }
      } else {
        // Medium-distance simplified lower body
        put(a.x, gy + (0.42 + sitDrop) * hs, a.z, 0.44 * ws, 0.82 * hs, 0.24, a.bottomColor, a.yaw);
      }

      // Weather-reactive open umbrella during rainfall!
      if (carriesUmbrella) {
        const ux = a.x + cosY * 0.22;
        const uz = a.z - sinY * 0.22;
        put(ux, gy + (1.92 + sitDrop + bob) * hs, uz, 0.05, 1.15, 0.05, "#262c34", a.yaw);
        put(ux, gy + (2.46 + sitDrop + bob) * hs, uz, 1.28, 0.22, 1.28, a.umbrellaColor, a.yaw + 0.4);
      }
    }

    batch.count = count;
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, 2600]}
      frustumCulled={false}
      castShadow
    >
      <boxGeometry />
      <meshStandardMaterial roughness={0.84} />
    </instancedMesh>
  );
}
