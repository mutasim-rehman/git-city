"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { inkUniforms } from "@/ink/language";
import type { Ship } from "@/game/airspace";
import { cockpit, cockpitMaterial, wet, wetMaterial } from "./kestrelInk";
import { planCockpit, TURN, type CockpitPlan } from "./kestrelShapes";
import { FULL, SWEEP } from "./kestrelSheet";

/** What the pilot asks for, each from -1 to 1. */
export type Hands = { ahead: number; side: number; lift: number; turn: number };
export function readHands(keys: Set<string>, to: Hands) {
  const on = (...names: string[]) => (names.some((n) => keys.has(n)) ? 1 : 0);
  to.ahead = on("Numpad8", "ArrowUp") - on("Numpad5", "ArrowDown");
  to.side = on("Numpad6", "ArrowRight") - on("Numpad4", "ArrowLeft");
  to.lift = on("KeyW") - on("KeyS");
  to.turn = on("KeyA") - on("KeyD");
}

let made: CockpitPlan | null = null;
const plan = () => (made ??= planCockpit());

const start = () => ({ ahead: 0, side: 0, lift: 0, turn: 0, speed: 0, climb: 0, x: 0, vx: 0, z: 0, vz: 0, lamp: 0, wet: 0, t: 0 });
type Live = ReturnType<typeof start>;
const face = new T.Vector3(), turned = new T.Matrix3();

function run(v: Live, p: CockpitPlan, s: Ship, hands: Hands, frame: T.Matrix4, delta: number) {
  const dt = Math.min(delta, 0.05), move = cockpit.kesMove.value, near = (rate: number) => 1 - Math.exp(-dt * rate);
  v.t += dt;
  face.set(...p.face);
  const dial = (role: number, angle: number) => move[role]!.copy(face).multiplyScalar(angle);
  v.speed += (s.speed * 3.6 - v.speed) * near(6);
  v.climb += ((s.landed ? 0 : s.vy) - v.climb) * near(5);
  dial(TURN.SPEED, -SWEEP * Math.min(1, v.speed / FULL.speed));
  dial(TURN.ROTOR, -SWEEP * Math.min(1, (s.rpm * 100 + (s.rpm > 0.5 ? Math.sin(v.t * 9) * 0.6 : 0)) / FULL.rotor));
  dial(TURN.CLIMB, -T.MathUtils.clamp(v.climb / FULL.climb, -1, 1) * Math.PI * 0.86);
  dial(TURN.LONG, (-Math.max(0, s.agl) / 100) * Math.PI * 2);
  dial(TURN.SHORT, (-Math.max(0, s.agl) / 1000) * Math.PI * 2);
  dial(TURN.CARD, -s.yaw);
  move[TURN.BALL]!.set(0, Math.PI - s.yaw, 0);
  cockpit.kesLevel.value.set(s.roll, -s.pitch * 1.6);

  // Hands and feet follow the keys. A light tremble tells you the engine runs.
  v.ahead += (hands.ahead - v.ahead) * near(7);
  v.side += (hands.side - v.side) * near(7);
  v.lift += (hands.lift - v.lift) * near(5);
  v.turn += (hands.turn - v.turn) * near(7);
  const hum = Math.sin(v.t * 43) * 0.0012 * s.rpm;
  move[TURN.STICK]!.set(-0.13 * v.ahead + hum, 0, -0.13 * v.side + hum);
  move[TURN.LEVER]!.set(0.02 + 0.10 * v.lift + (s.landed ? -0.03 : 0.02) + hum, 0, 0);
  move[TURN.LEFT]!.set(-0.24 * v.turn, 0, 0);
  move[TURN.RIGHT]!.set(0.24 * v.turn, 0, 0);

  // What hangs keeps pointing at the ground while the machine leans round it.
  const breath = Math.sin(v.t * 1.7) * 0.012 * s.rpm;
  for (let i = 0; i < 2; i++) {
    const h = dt / 2;
    v.vz += ((-s.roll * 0.9 + breath - v.z) * 38 - v.vz * 2.6) * h;
    v.z = T.MathUtils.clamp(v.z + v.vz * h, -0.7, 0.7);
    v.vx += ((-s.pitch * 0.9 + breath * 0.6 - v.x) * 38 - v.vx * 2.6) * h;
    v.x = T.MathUtils.clamp(v.x + v.vx * h, -0.6, 0.6);
  }
  move[TURN.GARLAND]!.set(v.x, 0, v.z);
  move[TURN.CHARM]!.set(v.x * 1.15, 0, v.z * 1.15);
  move[TURN.FRINGE]!.set(v.x * 0.8 + hum * 6, 0, v.z);

  const rain = inkUniforms.inkFall.value.x;
  v.wet += ((rain > 0.02 ? 1 : 0) - v.wet) * near(1.5);
  wet.rain.value = rain * v.wet;
  wet.clock.value = v.t % 1000;
  wet.flow.value += dt * (Math.min(1, s.speed / 40) * 0.75 - 0.1);
  wet.dim.value = inkUniforms.inkAir.value.x;

  v.lamp += (Math.max(inkUniforms.inkOn.value, inkUniforms.inkAir.value.x) - v.lamp) * near(3);
  cockpit.kesLamp.value.set(...p.lamp, v.lamp);
  cockpit.kesSun.value.copy(inkUniforms.inkToSun.value).applyMatrix3(turned.setFromMatrix4(frame).transpose()).normalize();
  return rain > 0.02;
}

/** The pilot's seat. Put it inside the group that carries the helicopter. */
export function KestrelCockpit({ s, hands }: { s: Ship; hands: React.RefObject<Hands> }) {
  const p = useMemo(() => plan(), []), live = useRef<Live | null>(null), pane = useRef<T.Mesh>(null), group = useRef<T.Group>(null);
  useEffect(() => { live.current = start(); }, []);
  useFrame((_, delta) => {
    const v = live.current, g = group.current;
    if (!v || !g?.parent) return;
    const rains = run(v, p, s, hands.current, g.parent.matrixWorld, delta);
    if (pane.current) pane.current.visible = rains;
  });
  return (
    <group ref={group}>
      <mesh geometry={p.geometry} material={cockpitMaterial()} receiveShadow frustumCulled={false} />
      <mesh ref={pane} geometry={p.pane} material={wetMaterial()} visible={false} renderOrder={8} frustumCulled={false} />
    </group>
  );
}
