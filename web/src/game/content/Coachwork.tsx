"use client";
import { profiles, fleet, trafficModel } from "./vehicleShapes";
import { buildVehicleCoach, buildGreenhouseGlass, sharedCoach } from "./vehicleBuilder";
import { CarAssembler, type Vec3 } from "./autoGeometry";
import { buildLorry, buildMotorbike, buildRickshaw } from "./vehicles/painted";
import { art } from "./livery";
import { outfitFor, people, type Pose } from "@/components/city/People";
import { MAT } from "./automotiveMaterials";
import type { TrafficRole } from "../ai/NpcTraffic";
import type { PaintFinishMode } from "./automotiveMaterials";
import { bodyShadow, coachTown, glassMaterial, movingCoach, WHOLE } from "./coachInk";
import { urban } from "@/lib/city/relief";
import { computeCreasedNormals } from "./autoGeometry";
import { creaseLines } from "@/ink/build/creases";
import { seen } from "@/ink/palette";
import { PALETTE } from "@/lib/city/palette";
import * as T from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { CarVariant } from "./cars";
import type { NpcTraffic } from "../ai/NpcTraffic";
import { kerbPaint, roadPaint, service, shapeOf, type Ride } from "./rides";

export const paints = [...PALETTE.carPaints];
export type { PaintFinishMode };

export function savedPaintOf(id: CarVariant): string | null {
  try {
    return (
      paints.find((p) => localStorage.getItem("northstar.paint." + id) === p) ??
      null
    );
  } catch {
    return null;
  }
}

export function paintOf(id: CarVariant) {
  return savedPaintOf(id) ?? paints[profiles[id][9]];
}

/** What the wheels are doing, read once per frame. */
export type WheelsInput = { speed: number; steer: number; spinning: number; locked: boolean };
/** 0 seen from outside, 1 from the driver's seat, 2 the driver looks back and only the shadow of the car stays. */
export type Seat = { current: 0 | 1 | 2 };

export function Motor({
  id,
  color,
  finishMode = "gloss",
  brake,
  damage = 0,
  lightsOn = true,
  motion,
  indoors = false,
  seat,
  ride = null,
}: {
  /** Set when it is not the car `id` with your own paint, but something you found in the street. */
  ride?: Ride | null;
  /** Set for the car you drive, so it can show only its bonnet. */
  seat?: Seat;
  /** Standing in a hall with its own lamps. */
  indoors?: boolean;
  motion?: React.RefObject<WheelsInput>;
  damage?: number;
  id: CarVariant;
  color?: string;
  finishMode?: PaintFinishMode;
  brake?: React.RefObject<boolean>;
  /** On or off, or read every frame: 0 dark, 1 full. */
  lightsOn?: boolean | (() => number);
}) {
  const paint = color ?? ride?.paint ?? paintOf(id), shape = shapeOf(ride, id), kind = ride && service(ride), look = ride?.look ?? 0;
  const coach = useMemo(() => movingCoach(indoors, seat ? { value: WHOLE } : undefined), [indoors, seat]);
  useEffect(() => () => coach.dispose(), [coach]);

  const body = useMemo(() => {
    const geometry = kind ? buildService(kind, look, 0) : buildVehicleCoach(id, paint, 0, finishMode);
    if (damage > 0) {
      const vertices = geometry.getAttribute("position");
      const length = shape.size[1];
      for (let i = 0; i < vertices.count; i++) {
        const z = vertices.getZ(i);
        if (z < -length * 0.74) {
          const x = vertices.getX(i);
          const y = vertices.getY(i);
          const dent = (-z - length * 0.74) * damage * 0.004;
          vertices.setZ(i, z + dent * (1 + 0.24 * Math.sin(x * 5 + y * 4)));
          vertices.setY(i, y + dent * 0.31 * Math.sin(x * 4 - y));
        }
      }
      computeCreasedNormals(geometry, 32);
      creaseLines(geometry);
    }
    return geometry;
  }, [id, paint, finishMode, damage, kind, look, shape]);
  const windows = useMemo(() => (shape.base ? buildGreenhouseGlass(shape.base) : null), [shape]);
  useEffect(() => () => body.dispose(), [body]);
  useEffect(() => () => windows?.dispose(), [windows]);

  const turned = useRef(0), glass = useRef<T.Mesh>(null);
  useFrame((_, delta) => {
    const state = coach.state.value;
    state.set(typeof lightsOn === "function" ? lightsOn() : lightsOn ? 1 : 0, brake?.current ? 1 : 0, damage / 100, state.w);
    if (seat) {
      if (glass.current) glass.current.visible = !seat.current;
      coach.show(seat.current === 0 ? WHOLE : seat.current === 1 ? (shape.base ? profiles[shape.base][4]! - 0.02 : shape.cut ?? WHOLE) : -WHOLE);
    }
    if (!motion?.current) return;
    const { speed, steer, spinning, locked } = motion.current;
    const rolling = locked ? speed * 0.15 : speed + spinning * 16;
    turned.current = (turned.current + (rolling / shape.tyre) * Math.min(delta, 0.1)) % (Math.PI * 200);
    coach.wheel.value.set(turned.current, T.MathUtils.clamp(steer * 0.62, -0.6, 0.6));
    state.w = T.MathUtils.smoothstep(Math.abs(rolling), 11, 24);
  });

  return (
    <group>
      {windows && <mesh ref={glass} geometry={windows} material={glassMaterial(indoors)} renderOrder={2} />}
      <mesh geometry={body} material={coach.material} customDepthMaterial={bodyShadow} castShadow receiveShadow />
    </group>
  );
}

const VANS = {
  ambulance: { paint: "#f4f1e8", box: "#f8f5ec", stripe: "#b8342c" },
  delivery: { paint: "#e8d3a8", box: "#efe0c0", stripe: "#1d6f6c" },
} as const;

/** Any vehicle that is not one of the six cars. At level 0 you can look in through its windows. */
export function buildService(kind: NonNullable<ReturnType<typeof service>>, look = 0, lod = 1): T.BufferGeometry {
  switch (kind) {
    case "motorbike": return buildMotorbike(look);
    case "rickshaw": return buildRickshaw(look);
    case "lorry": return buildLorry(look);
    case "tipper": return buildLorry(2, 1);
    case "van": return buildServiceVehicle("delivery", lod);
    default: return buildServiceVehicle(kind, lod);
  }
}
/** Working vehicles start from the same coachwork the player drives. */
function buildServiceVehicle(kind: "ambulance" | "police" | "delivery", lod = 1): T.BufferGeometry {
  const asm = new CarAssembler();
  if (kind === "police") {
    const base = buildVehicleCoach("cm4", "#f3efe6", lod, "gloss", 0);
    asm.absorb(base);
    base.dispose();
    // Deep blue doors and a light bar that covers the taxi sign.
    for (const s of [-1, 1]) asm.box(s * 1.965, 1.12, 0.15, 0.03, 0.62, 3.5, "#24497a", MAT.PAINT_SATIN);
    asm.chamferBox(0, 3.02, -0.18, 1.96, 0.42, 0.66, 0.05, "#2b323b", MAT.PLASTIC);
    asm.chamferBox(-0.62, 3.1, -0.18, 0.7, 0.4, 0.56, 0.06, "#c23a2c", MAT.LAMP_LENS);
    asm.chamferBox(0.62, 3.1, -0.18, 0.7, 0.4, 0.56, 0.06, "#5f9fd0", MAT.LAMP_LENS);
    return asm.build();
  }
  const look = VANS[kind], base = buildVehicleCoach("cm6", look.paint, lod, "gloss", 0), box = seen(look.box), stripe = seen(look.stripe);
  asm.absorb(base);
  base.dispose();
  const top = 4.6, back = 5.1, front = -0.95, mid = (front + back) / 2, deep = back - front;
  asm.chamferBox(0, (1.18 + top) / 2, mid, 4.3, top - 1.18, deep, 0.16, box, MAT.PAINT_SATIN);
  for (const s of [-1, 1]) {
    asm.box(s * 2.16, 2.05, mid, 0.03, 0.34, deep - 0.5, stripe, MAT.PAINT_SATIN);
    asm.box(s * 2.16, 2.42, mid, 0.03, 0.1, deep - 0.5, stripe, MAT.PAINT_SATIN);
  }
  // Rear doors: seam, handles and lamps.
  asm.box(0, (1.4 + top) / 2, back + 0.01, 0.05, top - 1.8, 0.03, "#5b6068", MAT.PANEL_GAP);
  for (const s of [-1, 1]) {
    asm.box(s * 0.26, 2.5, back + 0.04, 0.08, 0.7, 0.07, "#a7adb4", MAT.CHROME);
    asm.box(s * 1.86, 1.62, back + 0.03, 0.26, 0.46, 0.06, "#c02a22", MAT.LAMP_LENS);
  }
  // Sun visor over the cab.
  asm.chamferBox(0, 3.82, -1.15, 3.1, 0.52, 0.7, 0.14, seen(look.paint), MAT.PAINT_SATIN, 0.32);
  if (kind === "ambulance") {
    // A white H on a blue panel. The red cross is a protected sign.
    for (const s of [-1, 1]) {
      asm.box(s * 2.165, 3.32, mid, 0.03, 1.36, 1.36, seen("#24508c"), MAT.PAINT_SATIN);
      for (const e of [-1, 1]) asm.box(s * 2.185, 3.32, mid + e * 0.3, 0.03, 0.96, 0.2, box, MAT.PAINT_SATIN);
      asm.box(s * 2.185, 3.32, mid, 0.03, 0.2, 0.5, box, MAT.PAINT_SATIN);
    }
    asm.chamferBox(-0.8, 4.2, -1.05, 1, 0.34, 0.5, 0.07, "#c23a2c", MAT.LAMP_LENS);
    asm.chamferBox(0.8, 4.2, -1.05, 1, 0.34, 0.5, 0.07, "#5f9fd0", MAT.LAMP_LENS);
  } else {
    for (const s of [-1, 1]) asm.picture(...([[s * 2.18, 2.7, s > 0 ? 3.6 : 0.4], [s * 2.18, 2.7, s > 0 ? 0.4 : 3.6], [s * 2.18, 4.1, s > 0 ? 0.4 : 3.6], [s * 2.18, 4.1, s > 0 ? 3.6 : 0.4]] as [Vec3, Vec3, Vec3, Vec3]), art("medallion").map((v, i) => v + (i === 1 ? 0.06 : i === 3 ? -0.06 : 0)) as [number, number, number, number]);
  }
  return asm.build();
}

/** Every body style in two paint jobs, then the working vehicles, for the kerb. Their numbers are PARKED in lib/city/places.ts. */
export function parkedModels() {
  return [
    ...fleet.flatMap((id) => [0, 2].map((i) => sharedCoach(id, kerbPaint(id, i > 0)))),
    buildMotorbike(0),
    buildServiceVehicle("delivery"),
    buildRickshaw(0),
    buildRickshaw(1),
    buildMotorbike(1),
    buildLorry(0),
    buildLorry(2, 1),
    buildServiceVehicle("ambulance"),
    buildServiceVehicle("police"),
  ];
}

const TYRE: Partial<Record<TrafficRole, number>> = { scooter: 0.56, rickshaw: 0.48, truck: 0.92, construction: 0.92 };
/** Who sits where: sideways, up, back, facing, pose, how often, and what they wear. */
const SEATS: Partial<Record<TrafficRole, [number, number, number, number, Pose, number, "dupatta" | "braid" | "child" | undefined][]>> = {
  scooter: [[0, 0.76, 0.3, 0, 9, 1, undefined], [0.1, 0.8, 1.02, Math.PI / 2, 1, 0.42, "dupatta"], [0, 0.86, -0.2, 0, 9, 0.14, "child"]],
  rickshaw: [[0, 0.44, -0.42, 0, 10, 1, undefined], [-0.5, 0.42, 1.62, 0, 1, 0.75, "braid"], [0.52, 0.42, 1.62, 0, 1, 0.55, undefined]],
};
const lot = (n: number) => { const v = Math.sin(n * 53.17 + 2.3) * 43758.5453; return v - Math.floor(v); };
/** Put real people on motorbikes and in rickshaws near the camera. */
function seat(role: TrafficRole, id: number, x: number, y: number, z: number, yaw: number, time: number) {
  const seats = SEATS[role];
  if (!seats) return;
  const s = Math.sin(yaw), c = Math.cos(yaw);
  seats.forEach(([lx, ly, lz, turn, pose, share, look], i) => {
    const seed = id * 31 + i * 7;
    if (lot(seed) > share) return;
    people.put(x + lx * c + lz * s, y + ly, z - lx * s + lz * c, yaw + Math.PI + turn, look === "child" ? 0.62 : 0.92, outfitFor(seed + 400, look ?? (i ? undefined : lot(seed + 3) < 0.6 ? "kameez" : "youth")), { phase: time + seed, stride: 0, pose });
  });
}

export function Fleet({
  traffic,
  radius,
}: {
  traffic: NpcTraffic;
  radius: number;
}) {
  const sets = useMemo(() => traffic.getCars().map(() => movingCoach()), [traffic]);
  useEffect(() => () => sets.forEach((s) => s.dispose()), [sets]);
  const models = useMemo(() => {
    // Two paint jobs per body, so a busy street never looks cloned.
    const cars = fleet.flatMap((id) => [
      sharedCoach(id, roadPaint(id, false)),
      sharedCoach(id, roadPaint(id, true)),
    ]);
    const service = {
      ambulance: buildServiceVehicle("ambulance"),
      police: buildServiceVehicle("police"),
      delivery: buildServiceVehicle("delivery"),
    };
    const painted = { truck: [buildLorry(0), buildLorry(1)], construction: [buildLorry(2, 1)], scooter: [0, 1, 2].map(buildMotorbike), rickshaw: [0, 1, 2].map(buildRickshaw) };
    return { cars, service, painted };
  }, []);
  useEffect(
    () => () => {
      [...Object.values(models.service), ...Object.values(models.painted).flat()].forEach((m) => m.dispose());
    },
    [models],
  );

  const pickGeometry = (role: TrafficRole, id: number) => {
    const drawn = models.painted[role as keyof typeof models.painted];
    if (drawn) return drawn[id % drawn.length]!;
    if (role === "taxi") return models.cars[0]!; // cm4 Crosstown Taxi
    if (role === "ambulance") return models.service.ambulance;
    if (role === "police") return models.service.police;
    if (role === "delivery") return models.service.delivery;
    return models.cars[fleet.indexOf(trafficModel(role, id)) * 2 + (Math.floor(id / 5) % 2)]!;
  };

  const group = useRef<T.Group>(null), before = useRef<number[]>([]);
  useFrame(({ camera, clock }, delta) => {
    const t = traffic.blend;
    // Rooftops slide over the paint in town, open sky and hills outside it.
    coachTown.value.x = 1 - T.MathUtils.smoothstep(urban(camera.position.x, camera.position.z), -2, 30);
    traffic.getCars().forEach(({ vehicle: v, from, pitch, roll, steer, role, id }, i) => {
      const wheel = sets[i]?.wheel.value,
        tyre = TYRE[role] ?? profiles[trafficModel(role, id)][8]!;
      wheel?.set((wheel.x + (v.speed / tyre) * Math.min(delta, 0.1)) % (Math.PI * 200), steer);
      const state = sets[i]?.state.value;
      if (state) {
        const slowing = (before.current[i] ?? v.speed) - v.speed;
        before.current[i] = v.speed;
        state.y += ((slowing > 0.02 || v.speed < 0.4 ? 1 : 0) - state.y) * Math.min(1, delta * 9);
        state.w = T.MathUtils.smoothstep(v.speed, 11, 24);
      }
      const mesh = group.current!.children[i];
      if (!mesh) return;
      mesh.position.set(
        from.x + (v.position.x - from.x) * t,
        v.position.y - 1.4,
        from.z + (v.position.z - from.z) * t,
      );
      const turn = Math.atan2(Math.sin(v.yaw - from.yaw), Math.cos(v.yaw - from.yaw));
      mesh.rotation.set(pitch, from.yaw + turn * t, roll, "YXZ");
      const distSq = v.position.distanceToSquared(camera.position);
      mesh.visible = distSq <= radius * radius;
      // Only nearby cars cast into the sun map (~100 m); distant fleet is shade-only.
      mesh.castShadow = mesh.visible && distSq < 10000;
      if (mesh.visible && distSq < 14400) seat(role, id, mesh.position.x, mesh.position.y, mesh.position.z, mesh.rotation.y, clock.elapsedTime);
    });
  });
  return (
    <group ref={group}>
      {traffic.getCars().map(({ id, role }, i) => (
        <mesh
          key={id}
          geometry={pickGeometry(role, id)}
          material={sets[i]!.material}
          customDepthMaterial={bodyShadow}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
