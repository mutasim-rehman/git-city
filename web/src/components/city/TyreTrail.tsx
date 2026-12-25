"use client";

import { BEND_GLSL, bendState } from "./bend";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Game } from "@/game/Game";
import { ground } from "@/game/airspace";
import { inkUniforms, page } from "@/ink/language";
import { puffs, wakes } from "./puffs";

/**
 * What the wheels leave behind: solid clouds of dust with an ink edge, a low veil
 * of water on a wet road, and black marks when the tyres slide. The clouds change
 * shape twelve times a second, the way drawn smoke does.
 */
const PUFFS = 110, WAKES = 44, MARKS = 360;
type Run = { puff: number; wake: number; mark: number; wait: number; last: (T.Vector3 | null)[]; /** Seconds since the start, and when the last mark has worn off. */ age: number; worn: number };
/** How much of a mark wears off in a second. */
const WEAR = 0.035;

const DUST = new T.Color("#e6d9c8"), EARTH = new T.Color("#dfbf92"), SMOKE = new T.Color("#ece6de"), SPRAY = new T.Color("#f1f6fa");

function build() {
  const { shape, spot, life, paint } = puffs(PUFFS, DUST), drift = new Float32Array(PUFFS * 4), water = wakes(WAKES, SPRAY), stream = new Float32Array(WAKES * 3);

  const corners = new Float32Array(MARKS * 12), fade = new Float32Array(MARKS * 4), index: number[] = [];
  for (let i = 0; i < MARKS; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  const marks = new T.BufferGeometry();
  marks.setAttribute("position", new T.BufferAttribute(corners, 3));
  marks.setAttribute("fade", new T.BufferAttribute(fade, 1));
  marks.setIndex(index);
  const rubber = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { bendState, age: { value: 0 } },
    // Each mark knows how strong it was and when it was made. The rest is arithmetic, so nothing has to be sent again.
    vertexShader: BEND_GLSL + "attribute float fade;uniform float age;varying float f;void main(){f=max(0.,fade-age*" + WEAR + ");gl_Position=projectionMatrix*viewMatrix*vec4(bendWorld((modelMatrix*vec4(position,1.)).xyz),1.);}",
    fragmentShader: "varying float f;void main(){if(f<.01)discard;gl_FragColor=vec4(.012,.012,.018,min(.8,f*.9));}",
  });
  return { spot, life, drift, shape, cloud: paint, water, stream, corners, fade, marks, rubber, live: false, wet: false };
}

const LIGHT = new T.Vector3();

/** Move the veils on. Each one is carried along by the car for a moment, then it hangs over the road and falls apart. */
function flow({ water, stream }: ReturnType<typeof build>, dt: number) {
  const S = water.spot.array as Float32Array, L = water.life.array as Float32Array;
  let live = false;
  for (let i = 0; i < WAKES; i++) {
    if (L[i * 4]! <= 0) continue;
    live = true;
    L[i * 4] = Math.max(0, L[i * 4]! - dt * stream[i * 3 + 2]!);
    const slow = Math.exp(-7 * dt), way = (1 - slow) / 7;
    S[i * 4]! += stream[i * 3]! * way;
    S[i * 4 + 2]! += stream[i * 3 + 1]! * way;
    stream[i * 3]! *= slow;
    stream[i * 3 + 1]! *= slow;
  }
  return live;
}

function advance(kit: ReturnType<typeof build>, run: Run, game: Game, camera: T.Camera, delta: number, [halfW, halfL]: readonly number[]) {
  const dt = Math.min(delta, 0.05), car = game.state.player.vehicle, tyre = game.vehicle, wet = inkUniforms.inkAir.value.y;
  const pace = Math.hypot(car.velocity.x, car.velocity.z), loose = tyre.traction < 0.6;
  // Dirt gives clouds and a wet road gives spray. A pavement is a little dusty. Dry asphalt gives only a wisp, so a big cloud means a slide or a hard start.
  const dust = loose ? Math.min(0.9, (pace - 7) / 20) * (wet > 0.15 ? 1.5 : 1) : tyre.traction < 0.71 && wet < 0.15 ? Math.min(0.3, (pace - 7) / 50) : wet > 0.15 ? Math.min(0.75, (pace - 7) / 31) : Math.min(0.12, (pace - 12) / 110),
    amount = tyre.airborne ? 0 : Math.max(0, tyre.slide, dust, pace < 14 ? tyre.spinning * 0.9 : 0), full = Math.min(1, amount * 4);
  const { spot, life, drift } = kit, S = spot.array as Float32Array, L = life.array as Float32Array;
  LIGHT.copy(page.toSun).transformDirection(camera.matrixWorldInverse);
  (kit.cloud.uniforms.lightFrom!.value as T.Vector3).copy(LIGHT);
  let live = false, wetAir = flow(kit, dt);
  run.age += dt;
  kit.rubber.uniforms.age!.value = run.age;
  (kit.cloud.uniforms.tint!.value as T.Color).lerp(loose ? EARTH : Math.max(tyre.slide, tyre.spinning) > 0.3 ? SMOKE : DUST, 1 - Math.exp(-dt * 3));
  for (let i = 0; i < PUFFS; i++) {
    if (L[i * 4]! <= 0) continue;
    live = true;
    L[i * 4] = Math.max(0, L[i * 4]! - dt * drift[i * 4 + 3]!);
    S[i * 4]! += drift[i * 4]! * dt;
    S[i * 4 + 1]! += drift[i * 4 + 1]! * dt;
    S[i * 4 + 2]! += drift[i * 4 + 2]! * dt;
    drift[i * 4]! *= 1 - 2.2 * dt;
    drift[i * 4 + 2]! *= 1 - 2.2 * dt;
  }
  const sin = Math.sin(car.yaw), cos = Math.cos(car.yaw);
  run.wait -= dt;
  // Where the rear wheels are. A motorbike has them on one line and stirs up little.
  const track = Math.max(0.04, halfW! < 1 ? 0.04 : halfW! - 0.36), axle = halfL! * 0.61, small = Math.min(1, 0.35 + halfW! * 0.34);
  [-1, 1].forEach((side, k) => {
    const x = car.position.x + side * track * cos + axle * sin, z = car.position.z - side * track * sin + axle * cos, y = ground(x, z);
    if (run.wait <= 0 && amount > 0.06 && wet > 0.15) {
      // Water leaves low and flat. The faster the car, the longer the veil, but it hardly ever rises above the wheel.
      const i = run.wake++ % WAKES, long = 1.5 + Math.min(5.2, pace * 0.115) + Math.random() * 0.8, out = side * (0.5 + Math.random() * 0.9), bx = pace > 1 ? -car.velocity.x / pace : sin, bz = pace > 1 ? -car.velocity.z / pace : cos;
      const fx = x + side * 0.08 * cos + bx * 0.1, fz = z - side * 0.08 * sin + bz * 0.1, fy = ground(fx, fz), rise = (ground(fx + bx * long, fz + bz * long) - fy) / long;
      kit.water.spot.set([fx, fy + 0.03, fz, 0.42 + 0.42 * amount + Math.random() * 0.16], i * 4);
      kit.water.life.set([1, Math.random(), long, 0.75 + 0.7 * amount], i * 4);
      kit.water.way.set([bx, Math.max(-0.4, Math.min(0.4, rise)), bz], i * 3);
      kit.water.way.needsUpdate = true;
      kit.stream.set([car.velocity.x * 0.6 + out * cos, car.velocity.z * 0.6 - out * sin, 2.2], i * 3);
      wetAir = true;
    } else if (run.wait <= 0 && amount > 0.06) {
      const i = run.puff++ % PUFFS, out = side * (1.1 + Math.random() * 1.7), back = 0.12;
      S.set([x + out * 0.12 * cos + sin * 0.7, y + 0.03, z - out * 0.12 * sin + cos * 0.7, small * (0.2 + 0.3 * full + 0.75 * amount + Math.random() * (0.08 + 0.22 * full))], i * 4);
      L.set([1, Math.random(), out, 0], i * 4);
      live = true;
      drift.set([car.velocity.x * back + out * cos, 0.12 + Math.random() * 0.35, car.velocity.z * back - out * sin, 2.1 - Math.min(1, amount * 1.4)], i * 4);
    }
    const strength = loose || tyre.airborne ? 0 : tyre.slide, last = run.last[k];
    if (strength < 0.14) {
      run.last[k] = null;
      return;
    }
    const now = new T.Vector3(x, y + 0.1, z);
    if (!last) run.last[k] = now;
    else {
      const dx = x - last.x, dz = z - last.z, far = Math.hypot(dx, dz);
      if (far > 3) run.last[k] = now;
      else if (far > 0.28) {
        const i = run.mark++ % MARKS, nx = (-dz / far) * 0.15, nz = (dx / far) * 0.15;
        kit.corners.set([last.x + nx, last.y, last.z + nz, last.x - nx, last.y, last.z - nz, x + nx, now.y, z + nz, x - nx, now.y, z - nz], i * 12);
        kit.fade.fill(strength + run.age * WEAR, i * 4, i * 4 + 4);
        run.last[k] = now;
        run.worn = Math.max(run.worn, run.age + strength / WEAR);
        for (const [name, size] of [["position", 12], ["fade", 4]] as const) {
          const a = kit.marks.attributes[name] as T.BufferAttribute;
          a.addUpdateRange(i * size, size);
          a.needsUpdate = true;
        }
      }
    }
  });
  // Water comes off without a break, so its veils follow each other sooner than clouds do.
  if (run.wait <= 0) run.wait = full < 1 ? 0.1 : wet > 0.15 ? 0.045 : 0.06;
  // One more picture after the last cloud is gone, or it would hang in the air.
  if (live || kit.live) spot.needsUpdate = life.needsUpdate = true;
  kit.live = live;
  if (wetAir || kit.wet) kit.water.spot.needsUpdate = kit.water.life.needsUpdate = true;
  kit.wet = wetAir;
  return { dust: live, spray: wetAir, marks: run.age < run.worn };
}

/** Dust, spray and tyre marks behind the player's car. */
const CAR = [2.02, 4.75] as const;
/** `size`: half width and half length of what you drive. */
export function TyreTrail({ game, size = CAR }: { game: Game; size?: readonly number[] }) {
  const kit = useMemo(() => build(), []);
  const state = useRef<Run>({ puff: 0, wake: 0, mark: 0, wait: 0, last: [null, null], age: 0, worn: 0 }), road = useRef<T.Mesh>(null), air = useRef<T.Mesh>(null), spray = useRef<T.Mesh>(null);
  useEffect(() => () => [kit.shape, kit.cloud, kit.water.shape, kit.water.paint, kit.marks, kit.rubber].forEach((o) => o.dispose()), [kit]);
  useFrame(({ camera }, delta) => {
    const show = advance(kit, state.current, game, camera, delta, size);
    if (road.current) road.current.visible = show.marks;
    if (air.current) air.current.visible = show.dust;
    if (spray.current) spray.current.visible = show.spray;
  });
  return (
    <>
      <mesh ref={road} geometry={kit.marks} material={kit.rubber} frustumCulled={false} />
      <mesh ref={air} geometry={kit.shape} material={kit.cloud} frustumCulled={false} renderOrder={6} />
      <mesh ref={spray} name="tyre spray" geometry={kit.water.shape} material={kit.water.paint} frustumCulled={false} renderOrder={6} />
    </>
  );
}
