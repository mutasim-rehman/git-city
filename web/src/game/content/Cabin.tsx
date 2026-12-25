"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { people, type Act, type Outfit } from "@/components/city/People";
import { inkUniforms } from "@/ink/language";
import { DIAL, type CarVariant } from "./cars";
import { cabin, cabinMaterial, drops, dropsMaterial, MOVE } from "./cabinInk";
import { planCabin, type CabinPlan } from "./cabinShapes";
import { TOP } from "./cabinSheet";
import { profiles } from "./vehicleShapes";
import type { Seat } from "./Coachwork";

/** What the driver's seat needs to know about the drive. Filled once a frame by StreetView. */
export type DriveInput = {
  speed: number; top: number; steer: number;
  /** Sideways and forward pull, as the vehicle feels them. */
  sway: number; surge: number;
  /** Springs of the body: how far it dips and how fast it moves up and down. */
  heave: number; shake: number;
};
export const restingDrive = (): DriveInput => ({ speed: 0, top: 30, steer: 0, sway: 0, surge: 0, heave: 0, shake: 0 });

let worn: Outfit | null = null;
/** The hands on the wheel wear what the player wears. */
export function dressDriver(outfit: Outfit) {
  worn = outfit;
  cabin.driverTop.value.set(outfit.top);
  cabin.driverSkin.value.set(outfit.skin);
}

const plans = new Map<string, CabinPlan>();
/** Cut once per car and kept: every one is a small model. */
export function cabinPlan(id: CarVariant, whole = false) {
  const key = id + (whole ? " whole" : "");
  let made = plans.get(key);
  if (!made) plans.set(key, (made = planCabin(id, whole)));
  return made;
}

const place = new T.Vector3(), ahead = new T.Vector3();
/**
 * Whoever sits behind the wheel, for everybody who looks at the car from outside. Without
 * an outfit it is the player. From the driver's own seat only the hands are left.
 */
export function Driver({ id, seat, outfit, rider }: { id: CarVariant; seat?: Seat; outfit?: Outfit; /** Sits in the open instead of behind the wheel of a car: see rides.ts. */ rider?: [number, number, number, number] }) {
  const at = useRef<T.Group>(null), p = profiles[id], pose = (rider?.[3] ?? 10) as Act["pose"];
  useEffect(() => {
    const act: Act = { phase: 0, stride: 0, pose };
    return people.last(() => {
      const g = at.current, who = outfit ?? worn;
      if (!g || !who || seat?.current) return;
      for (let o: T.Object3D | null = g; o; o = o.parent) if (!o.visible) return;
      g.updateWorldMatrix(true, false);
      const e = g.matrixWorld.elements;
      place.set(e[12]!, e[13]!, e[14]!); ahead.set(e[8]!, 0, e[10]!);
      act.phase = performance.now() * 0.0012;
      people.put(place.x, place.y, place.z, Math.atan2(-ahead.x, -ahead.z), rider ? 0.92 : 1, who, act);
    });
  }, [seat, outfit, pose, rider]);
  if (rider) return <group ref={at} position={[rider[0], rider[1], rider[2]]} />;
  // The head is where the eye of the driver is.
  return <group ref={at} position={[p[0]! * 0.34, p[2]! + 0.54 * (p[3]! - p[2]!) - 1.99, p[4]! + 2.15]} />;
}

const angles = { face: new T.Vector3(), blade: new T.Vector3(), turn: new T.Matrix3() };

export function Cabin({ id, seat, drive, whole = false }: { id: CarVariant; seat: Seat; drive: React.RefObject<DriveInput>; /** With the driver's own seat. */ whole?: boolean }) {
  const plan = useMemo(() => cabinPlan(id, whole), [id, whole]);
  const group = useRef<T.Group>(null), pane = useRef<T.Mesh>(null);
  const live = useRef({ pace: 0, rev: 0.1, gear: 0, steer: 0, x: 0, vx: 0, z: 0, vz: 0, nod: 0, vn: 0, wipe: 0, blade: 0, wet: 0, lamp: 0 });

  useEffect(() => {
    const [F, H, B, R] = plan.glass;
    cabin.cabinGlass.value.set(F, H, B, R);
    cabin.cabinWide.value.set(...plan.wide);
    cabin.cabinLamp.value.set(...plan.lamp, 0);
    drops.fans.value.set(...plan.fans);
  }, [plan]);

  useFrame(({ clock }, delta) => {
    const g = group.current, on = seat.current === 1;
    if (!g) return;
    g.visible = on;
    const s = live.current, d = drive.current;
    if (!on || !d) return;
    const dt = Math.min(delta, 0.05), move = cabin.cabinMove.value, face = angles.face.set(...plan.face), t = clock.elapsedTime;

    // Needles. The engine climbs through five gears and drops back at each change.
    const pace = Math.abs(d.speed), share = Math.min(1, pace / d.top) * 4.999, gear = d.speed < -0.5 ? 0 : Math.floor(share);
    const rev = pace < 0.4 ? 0.11 + 0.004 * Math.sin(t * 21) : d.speed < 0 ? 0.2 + share * 0.24 : (gear ? 0.40 : 0.16) + (share - gear) * (gear ? 0.40 : 0.62);
    s.rev += (rev - s.rev) * (1 - Math.exp(-dt * (rev < s.rev ? 13 : 7)));
    s.pace += (Math.min(1, (pace * DIAL) / TOP[id]) - s.pace) * (1 - Math.exp(-dt * 9));
    move[MOVE.SPEED]!.copy(face).multiplyScalar(T.MathUtils.lerp(plan.speed[0], plan.speed[1], s.pace));
    move[MOVE.ENGINE]!.copy(face).multiplyScalar(T.MathUtils.lerp(plan.engine[0], plan.engine[1], s.rev));
    s.steer += (T.MathUtils.clamp(d.steer * 1.25, -0.95, 0.95) - s.steer) * (1 - Math.exp(-dt * 14));
    move[MOVE.WHEEL]!.copy(face).multiplyScalar(s.steer);

    // Everything that hangs is a pendulum: it swings out of the curve and forward under the brakes.
    const h = dt / 2, jog = d.shake * 26 * Math.sin(t * 31), idle = pace > 0.5 ? Math.sin(t * 2.3) * 0.25 * Math.min(1, pace / 12) : 0;
    for (let i = 0; i < 2; i++) {
      s.vz += (-s.z * 46 - s.vz * 2.6 + T.MathUtils.clamp(d.sway, -14, 14) * 1.15 + idle + jog) * h;
      s.z = T.MathUtils.clamp(s.z + s.vz * h, -0.75, 0.75);
      s.vx += (-s.x * 46 - s.vx * 2.6 + T.MathUtils.clamp(d.surge, -16, 16) * 0.75 + jog * 0.6) * h;
      s.x = T.MathUtils.clamp(s.x + s.vx * h, -0.6, 0.6);
      s.vn += (-s.nod * 130 - s.vn * 3.4 + d.heave * 90 + T.MathUtils.clamp(d.surge, -16, 16) * 1.3 + idle * 14 + jog) * h;
      s.nod = T.MathUtils.clamp(s.nod + s.vn * h, -0.42, 0.42);
    }
    move[MOVE.MIRROR]!.set(s.x * 0.6, 0, s.z);
    move[MOVE.FRINGE]!.set(s.x * 0.9, 0, s.z * 1.15);
    move[MOVE.NOD]!.set(s.nod, 0, s.z * 0.2);

    // Wipers work harder the harder it rains, and always finish their stroke.
    const rain = inkUniforms.inkFall.value.x;
    s.wet += ((rain > 0.02 ? 1 : 0) - s.wet) * (1 - Math.exp(-dt * 1.5));
    if (rain > 0.02 || s.wipe % 1 > 0.02) s.wipe += dt * (0.55 + 0.55 * rain);
    const phase = s.wipe % 1, sweep = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2), blade = 0.05 + sweep * 1.72;
    const axis = angles.blade.set(...plan.blade);
    move[MOVE.WIPER_NEAR]!.copy(axis).multiplyScalar(blade);
    move[MOVE.WIPER_FAR]!.copy(axis).multiplyScalar(blade);
    drops.blade.value.set(blade, blade > s.blade ? 1 : -1);
    s.blade = blade;
    drops.rain.value = rain * s.wet;
    drops.clock.value = t % 1000;
    drops.air.value.set(inkUniforms.inkAir.value.x, 0);
    if (pane.current) pane.current.visible = rain > 0.02;

    s.lamp += (Math.max(inkUniforms.inkOn.value, inkUniforms.inkAir.value.x) - s.lamp) * (1 - Math.exp(-dt * 3));
    cabin.cabinLamp.value.w = s.lamp;
    if (g.parent) cabin.cabinSun.value.copy(inkUniforms.inkToSun.value).applyMatrix3(angles.turn.setFromMatrix4(g.parent.matrixWorld).transpose()).normalize();
  });

  return (
    <group ref={group} visible={false}>
      <mesh geometry={plan.geometry} material={cabinMaterial()} receiveShadow frustumCulled={false} />
      <mesh ref={pane} geometry={plan.pane} material={dropsMaterial()} renderOrder={3} frustumCulled={false} />
    </group>
  );
}
