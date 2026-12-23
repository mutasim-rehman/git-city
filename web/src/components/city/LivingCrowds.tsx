"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Point, Space } from "@/game/airspace";
import { ground } from "@/game/airspace";
import { WORLD_DESTINATIONS, type WorldDestination } from "@/lib/city/landUse";
import { citySchedule, isBusinessOpenFactor } from "@/lib/city/schedule";
import { rainfall } from "./Surfaces";
import type { InkStreetManifest } from "./ink/Sites";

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
  /** Optional bounded sidewalk corridor for Gate C commercial street walkers (stays strictly off roadway!). */
  sidewalkBand?: {
    minX: number;
    maxX: number;
    laneZ: number;
    isGateDMarket?: boolean;
  };
  /** Count of completed waypoint turns (2 turns = 1 complete return loop). */
  turnCount?: number;
}

const SKIN_TONES = ["#e7b18a", "#c98b63", "#a86b49", "#f0c4a0"];
const HAIR_COLORS = ["#1b1d22", "#2e241d", "#4a382c", "#5e5c5a"];
const CASUAL_TOPS = [
  "#347D65",
  "#BF7051",
  "#465D83",
  "#E9AD65",
  "#89658F",
  "#83AD52",
  "#E8D5A5",
  "#263E59",
];
const BOTTOMS = ["#14243D", "#263E59", "#344C5C", "#497D69", "#E8D5A5"];
const UMBRELLAS = ["#D77C75", "#346A78", "#E9AD65", "#465D83", "#89658F", "#273C58"];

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

/**
 * Bounded Gate C commercial sidewalk pedestrians using the existing LivingCrowds
 * character rig (preserves all 14 WORLD_DESTINATIONS cohorts including the 12-agent Kohsar Cinema cohort!).
 * Walkers stay strictly inside the 9.0–11.6 m salmon sidewalks (never stepping into active road lanes)
 * and shop/tea patrons stand/sit beside the 12.6–13.8 m shop aprons.
 */
function createInkStreetAgents(manifest: InkStreetManifest, startId: number): PedAgent[] {
  const agents: PedAgent[] = [];
  const axisZ = manifest.streetAxisZ; // -1155
  const streetDest: WorldDestination = {
    id: "ink-meridian-bazaar",
    name: "Meridian Commercial Street",
    shortName: "Commercial Street",
    district: "Meridian",
    sectorId: 1,
    family: "retail",
    archetype: "markaz",
    x: 144,
    y: 0,
    z: axisZ,
    yaw: 0,
    radius: 150,
    openHour: 7,
    closeHour: 23,
    interaction: "visit",
    promptLabel: "Browse commercial street",
    story: "Commercial bazaar arcade corridor.",
    soundZone: "commercial",
    crowdRole: "shopper",
    trafficRoles: ["taxi", "private", "scooter"],
  };

  // Warm Kite Press kurta/shalwar & scarf palette matching P1 approved visual reference
  const BAZAAR_TOPS = [
    "#F0E4CC", // cream kurta
    "#2A5C88", // cobalt kameez
    "#C8464F", // crimson shawl/kurta
    "#206F73", // teal tunic
    "#D99536", // saffron kurta
    "#5E4A78", // plum shawl
    "#4B7752", // olive kameez
    "#E5CFAA", // sand shalwar
  ];
  const BAZAAR_BOTTOMS = ["#EDE2CC", "#1E2D44", "#2E4057", "#D9CBB2", "#3A4E5E"];

  // Walkers distributed along Gate C (west/mid blocks) + Gate D market extension block on both sidewalks
  const blockRanges: Array<[number, number, number]> = [
    [18, 128, 6],
    [160, 270, 6],
  ];
  if (manifest.scope === "gate-d") {
    // 07-VERTICAL-SLICE: keep cinema cohort of 12 untouched; add max 4 walkers on opposite market extension frontage!
    // Split into two purposeful shop-front patrols (café terrace 312..346 and east market 352..416) so
    // each walker completes full shop-to-shop return loops cleanly within ~38-75 s.
    blockRanges.push([312, 346, 1]);
    blockRanges.push([352, 416, 1]);
  }
  let nextId = startId;
  for (let bi = 0; bi < blockRanges.length; bi++) {
    const [minX, maxX, perSide] = blockRanges[bi]!;
    const isGateDMarket = minX >= 300;
    const span = maxX - minX;
    const endPad = Math.min(12, span * 0.14);
    for (const side of [-1, 1] as const) {
      for (let k = 0; k < perSide; k++) {
        const id = nextId++;
        const r1 = seeded(id * 19 + 5);
        const r2 = seeded(id * 23 + 11);
        const r3 = seeded(id * 29 + 17);
        const r4 = seeded(id * 31 + 23);
        const laneZ = axisZ + side * (9.55 + r1 * 1.65); // strictly inside 9.0..11.6 m walk strip!
        const x = minX + ((k + 0.25 + r2 * 0.5) / perSide) * span;
        const goEast = (k + (side > 0 ? 1 : 0)) % 2 === 0;
        const tx = goEast ? maxX - 2 - r3 * endPad : minX + 2 + r3 * endPad;
        const tz = laneZ;
        agents.push({
          id,
          dest: streetDest,
          x,
          z: laneZ,
          tx,
          tz,
          yaw: Math.atan2(tx - x, tz - laneZ),
          speed: isGateDMarket ? 1.45 + r4 * 0.2 : 1.05 + r4 * 0.55,
          behavior: k === 2 ? "chat" : "walk",
          dwell: k === 2 ? 2.5 : isGateDMarket ? 0.35 : r1 * 1.4,
          heightScale: 0.92 + r2 * 0.16,
          shoulderScale: 0.9 + r3 * 0.2,
          topColor: BAZAAR_TOPS[id % BAZAAR_TOPS.length]!,
          bottomColor: BAZAAR_BOTTOMS[(id + 2) % BAZAAR_BOTTOMS.length]!,
          skinColor: SKIN_TONES[Math.floor(r4 * SKIN_TONES.length)]!,
          hairColor: HAIR_COLORS[Math.floor(r1 * HAIR_COLORS.length)]!,
          accessory: k % 3 === 0 ? "bag" : k % 3 === 1 ? "scarf" : "none",
          umbrellaColor: UMBRELLAS[id % UMBRELLAS.length]!,
          phase: r2 * Math.PI * 2,
          sidewalkBand: { minX, maxX, laneZ, isGateDMarket },
          turnCount: 0,
        });
      }

      // 2 shop/tea patrons per block side standing/chatting beside the shop apron (12.6..13.5 m from axis)
      for (let p = 0; p < 2; p++) {
        const id = nextId++;
        const r1 = seeded(id * 37 + 3);
        const r2 = seeded(id * 41 + 9);
        const px = minX + (p === 0 ? 0.28 : 0.72) * (maxX - minX);
        const pz = axisZ + side * (12.6 + r1 * 0.85);
        agents.push({
          id,
          dest: streetDest,
          x: px,
          z: pz,
          tx: px,
          tz: pz,
          yaw: side > 0 ? Math.PI : 0, // facing out toward the street / shop counter
          speed: 0,
          behavior: p === 0 ? "chat" : "wait",
          dwell: 99,
          heightScale: 0.94 + r2 * 0.12,
          shoulderScale: 0.95,
          topColor: BAZAAR_TOPS[(id + 3) % BAZAAR_TOPS.length]!,
          bottomColor: BAZAAR_BOTTOMS[id % BAZAAR_BOTTOMS.length]!,
          skinColor: SKIN_TONES[id % SKIN_TONES.length]!,
          hairColor: HAIR_COLORS[id % HAIR_COLORS.length]!,
          accessory: p === 0 ? "scarf" : "cap",
          umbrellaColor: UMBRELLAS[id % UMBRELLAS.length]!,
          phase: r1 * Math.PI * 2,
          sidewalkBand: { minX, maxX, laneZ: pz },
        });
      }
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
  inkManifest = null,
}: {
  space: Space;
  pose: Point | null;
  hour: number;
  rain: number;
  snow: number;
  paused?: boolean;
  inkManifest?: InkStreetManifest | null;
}) {
  const baseAgents = useMemo(() => createLivingAgents(), []);
  const agents = useMemo(() => {
    if (!inkManifest) return baseAgents;
    return [...baseAgents, ...createInkStreetAgents(inkManifest, 10000)];
  }, [baseAgents, inkManifest]);
  const meshRef = useRef<T.InstancedMesh>(null);
  const obj = useMemo(() => new T.Object3D(), []);
  const col = useMemo(() => new T.Color(), []);

  // NEXT_PUBLIC_RENDER_TEST-gated INK-15 pedestrian loop telemetry probe (absent from default production builds)
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_RENDER_TEST !== "1") return;
    const w = window as unknown as Record<string, unknown>;
    w.__inkCrowdProbe = () =>
      agents
        .filter((a) => a.sidewalkBand?.isGateDMarket && a.behavior === "walk")
        .map((a) => ({
          id: a.id,
          x: Number(a.x.toFixed(2)),
          z: Number(a.z.toFixed(2)),
          tx: Number(a.tx.toFixed(2)),
          tz: Number(a.tz.toFixed(2)),
          yaw: Number(a.yaw.toFixed(3)),
          speed: Number(a.speed.toFixed(2)),
          turnCount: a.turnCount ?? 0,
          completedLoops: Math.floor((a.turnCount ?? 0) / 2),
          minX: a.sidewalkBand!.minX,
          maxX: a.sidewalkBand!.maxX,
          laneZ: Number(a.sidewalkBand!.laneZ.toFixed(2)),
        }));
    return () => {
      delete w.__inkCrowdProbe;
    };
  }, [agents]);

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
      // Medium-distance LOD halves crowd density smoothly to protect FPS (keep nearby bazaar street lively!)
      if (!a.sidewalkBand) {
        if (distToDest > 180) activeRatio *= 0.5;
        if (seeded(a.id * 7.3) > activeRatio) continue;
      } else if (distToDest > 320) {
        continue;
      }

      const isNear = a.sidewalkBand ? Math.hypot(a.x - px, a.z - pz) < 195 : distToDest < 165;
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
            // Reached shop/waypoint: record turn, dwell briefly, then pick next purposeful target inside zone
            a.turnCount = (a.turnCount ?? 0) + 1;
            a.dwell = a.behavior === "chat"
              ? 3.5 + seeded(a.id + t) * 4
              : a.sidewalkBand?.isGateDMarket
                ? 0.45 + seeded(a.id * 3 + Math.floor(t)) * 0.55
                : 1.2 + seeded(a.id * 3 + Math.floor(t)) * 2.5;
            if (a.sidewalkBand) {
              const span = a.sidewalkBand.maxX - a.sidewalkBand.minX;
              const pad = Math.min(18, span * 0.14);
              const midX = (a.sidewalkBand.minX + a.sidewalkBand.maxX) * 0.5;
              a.tx = a.x < midX
                ? a.sidewalkBand.maxX - 2 - seeded(a.id * 11 + Math.floor(t)) * pad
                : a.sidewalkBand.minX + 2 + seeded(a.id * 11 + Math.floor(t)) * pad;
              a.tz = a.sidewalkBand.laneZ;
            } else {
              const ang = seeded(a.id * 19 + Math.floor(t * 0.5)) * Math.PI * 2;
              const rad =
                a.dest.archetype === "bazaar"
                  ? 28 + seeded(a.id * 5 + Math.floor(t)) * 24
                  : 6 + seeded(a.id * 5 + Math.floor(t)) * Math.min(24, a.dest.radius * 0.55);
              a.tx = a.dest.x + Math.cos(ang) * rad;
              a.tz = a.dest.z + Math.sin(ang) * rad;
            }
          } else {
            const stepDist = a.speed * (rainNow > 0.2 ? 1.22 : 1) * dt;
            const nx = a.x + (dx / d) * stepDist;
            const nz = a.z + (dz / d) * stepDist;
            // Avoid vehicles & solid buildings cleanly
            const carNear =
              (Math.hypot(px - nx, pz - nz) < 5.2) ||
              space.traffic.some((tp) => Math.hypot(tp.x - nx, tp.z - nz) < 4.4);
            const blocked = !a.sidewalkBand && space.block(nx, nz, 0.55) > a.dest.y + 0.45;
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
