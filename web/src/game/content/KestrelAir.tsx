"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { puffs } from "@/components/city/puffs";
import { ground, type Ship } from "@/game/airspace";
import { inkUniforms, page } from "@/ink/language";
import { TANK } from "@/lib/city/park";
import { surface } from "@/lib/city/relief";
import { washMaterial } from "./kestrelInk";

/** What the air does round the helicopter: dust under the rotor, and the signal smoke that marks a landing site. */

const sun = new T.Vector3();
const face = (paint: T.ShaderMaterial, camera: T.Camera) => { (paint.uniforms.lightFrom!.value as T.Vector3).copy(sun.copy(page.toSun).transformDirection(camera.matrixWorldInverse)); };
const chance = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

const DUST = 22;
function buildWash() {
  return { cloud: puffs(DUST, "#d9bea2", 90), rings: washMaterial(), flat: new T.RingGeometry(3, 14, 72, 5), run: { t: 0, power: 0, water: 0 } };
}
function blow(kit: ReturnType<typeof buildWash>, mesh: T.Mesh, dust: T.Mesh, s: Ship, camera: T.Camera, delta: number) {
  const dt = Math.min(delta, 0.05), { run, cloud } = kit, want = s.agl < 15 && s.rpm > 0.6 ? (1 - s.agl / 15) * T.MathUtils.smoothstep(s.rpm, 0.6, 0.95) : 0;
  run.power += (want - run.power) * (1 - Math.exp(-dt * 4));
  mesh.visible = run.power > 0.03;
  if (!mesh.visible) { dust.visible = false; return; }
  // The park tank is dug into the ground, so its water lies lower than the ground around it.
  const tank = Math.abs(s.x - TANK.x) < TANK.w - 2 && Math.abs(s.z - TANK.z) < TANK.d - 2, y = tank ? TANK.water : s.y - s.agl, sea = surface(s.x, s.z), water = tank || (sea > ground(s.x, s.z) && y <= sea + 0.05);
  if (water !== run.water > 0.5) run.water = water ? 1 : 0;
  mesh.position.set(s.x, y + 0.12, s.z);
  kit.rings.uniforms.power!.value = Math.min(1, run.power * 1.6);
  kit.rings.uniforms.water!.value = run.water;
  dust.visible = !water && inkUniforms.inkAir.value.y < 0.4;
  if (!dust.visible) return;
  run.t += dt;
  face(cloud.paint, camera);
  // Each curl of dust rolls out from under the tips and lies down again.
  const spot = cloud.spot.array as Float32Array, life = cloud.life.array as Float32Array;
  for (let i = 0; i < DUST; i++) {
    const beat = run.t * 0.55 + i / DUST, turn = Math.floor(beat), t = beat - turn, id = chance(i * 3.1 + turn * 7.7), a = (i / DUST + id * 0.09) * Math.PI * 2 + turn * 2.4, r = 5.4 + 7 * (1 - (1 - t) ** 2);
    spot.set([s.x + Math.sin(a) * r, y + 0.05 + t * 0.5, s.z + Math.cos(a) * r, (0.5 + 0.7 * id) * (0.4 + 0.6 * run.power)], i * 4);
    life.set([chance(i + turn * 3.3) < run.power * 0.9 ? 1 - t : 0, id, Math.sin(a), 0], i * 4);
  }
  cloud.spot.needsUpdate = cloud.life.needsUpdate = true;
}

/** Drawn dust curls on land, rings of strokes on water. Only close to the ground. */
export function Wash({ s }: { s: Ship }) {
  const kit = useMemo(() => buildWash(), []), rings = useRef<T.Mesh>(null), dust = useRef<T.Mesh>(null);
  useEffect(() => () => [kit.cloud.shape, kit.cloud.paint, kit.rings, kit.flat].forEach((o) => o.dispose()), [kit]);
  useFrame(({ camera }, delta) => { if (rings.current && dust.current) blow(kit, rings.current, dust.current, s, camera, delta); });
  return (
    <>
      <mesh ref={rings} geometry={kit.flat} material={kit.rings} rotation-x={-Math.PI / 2} visible={false} frustumCulled={false} renderOrder={5} />
      <mesh ref={dust} geometry={kit.cloud.shape} material={kit.cloud.paint} visible={false} frustumCulled={false} renderOrder={6} />
    </>
  );
}

const PUFFS = 44, TALL = 62;
/** Which way the smoke leans, and how far by the time it reaches the top. */
const WIND = [19, 8] as const;
const ORANGE = new T.Color("#ee6a1c"), tint = new T.Color();
function rise(kit: ReturnType<typeof puffs>, clock: { t: number }, at: { x: number; y: number; z: number }, camera: T.Camera, delta: number) {
  clock.t += Math.min(delta, 0.05);
  face(kit.paint, camera);
  // After dark the flare at the foot lights its own smoke.
  (kit.paint.uniforms.tint!.value as T.Color).copy(tint.copy(ORANGE).multiplyScalar(1 + 1.5 * inkUniforms.inkAir.value.x));
  const spot = kit.spot.array as Float32Array, life = kit.life.array as Float32Array, far = Math.hypot(at.x - camera.position.x, at.z - camera.position.z), grow = 1 + Math.min(1.6, far / 700), tall = TALL * grow;
  for (let i = 0; i < PUFFS; i++) {
    const beat = clock.t * 0.062 + i / PUFFS, turn = Math.floor(beat), t = beat - turn, id = chance(i * 5.3 + turn), sway = Math.sin(t * 9 + clock.t * 0.35) * (0.4 + t * 1.8), lean = t ** 1.7;
    // The newest puff is the smallest and the lowest. Draw the high ones first.
    spot.set([at.x + WIND[0] * grow * lean + sway + (id - 0.5) * 2.4 * t, at.y + tall * t ** 0.86, at.z + WIND[1] * grow * lean - sway * 0.6, (0.9 + 6.4 * t ** 0.8) * grow * (0.8 + 0.4 * id)], i * 4);
    life.set([1 - 0.18 - t * 0.62, id, id - 0.5, 0], i * 4);
  }
  kit.spot.needsUpdate = kit.life.needsUpdate = true;
}

/** A column of orange signal smoke. You can see it from the other side of the city. */
export function SignalSmoke({ x, y, z, shown }: { x: number; y: number; z: number; shown: () => boolean }) {
  const kit = useMemo(() => puffs(PUFFS, ORANGE, 1400, 2.7, 1), []), mesh = useRef<T.Mesh>(null), clock = useRef({ t: 40 });
  useEffect(() => () => { kit.shape.dispose(); kit.paint.dispose(); }, [kit]);
  useFrame(({ camera }, delta) => {
    if (!mesh.current) return;
    mesh.current.visible = shown();
    if (mesh.current.visible) rise(kit, clock.current, { x, y, z }, camera, delta);
  });
  return <mesh ref={mesh} geometry={kit.shape} material={kit.paint} frustumCulled={false} renderOrder={4} />;
}
