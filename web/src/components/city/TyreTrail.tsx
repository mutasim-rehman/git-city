"use client";

import { BEND_GLSL, bendState } from "./bend";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Game } from "@/game/Game";
import { ground } from "@/game/airspace";
import { inkUniforms, page } from "@/ink/language";
import { puffs } from "./puffs";

/**
 * What the wheels leave behind: solid clouds of dust with an ink edge, white
 * spray on a wet road, and black marks when the tyres slide. The clouds change
 * shape twelve times a second, the way drawn smoke does.
 */
const PUFFS = 110, MARKS = 360;
type Run = { puff: number; mark: number; wait: number; last: (T.Vector3 | null)[]; /** Seconds since the start, and when the last mark has worn off. */ age: number; worn: number };
/** How much of a mark wears off in a second. */
const WEAR = 0.035;

const DUST = new T.Color("#e6d9c8"), EARTH = new T.Color("#dfbf92"), SMOKE = new T.Color("#ece6de"), SPRAY = new T.Color("#f1f6fa");

function build() {
  const { shape, spot, life, paint } = puffs(PUFFS, DUST), drift = new Float32Array(PUFFS * 4);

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
  return { spot, life, drift, shape, cloud: paint, corners, fade, marks, rubber, live: false };
}

const LIGHT = new T.Vector3();

function advance(kit: ReturnType<typeof build>, run: Run, game: Game, camera: T.Camera, delta: number) {
  const dt = Math.min(delta, 0.05), car = game.state.player.vehicle, tyre = game.vehicle, wet = inkUniforms.inkAir.value.y;
  const pace = Math.hypot(car.velocity.x, car.velocity.z), loose = tyre.traction < 0.6;
  // Dirt gives clouds and a wet road gives spray. A pavement is a little dusty. Dry asphalt gives only a wisp, so a big cloud means a slide or a hard start.
  const dust = loose ? Math.min(0.9, (pace - 7) / 20) * (wet > 0.15 ? 1.5 : 1) : tyre.traction < 0.71 && wet < 0.15 ? Math.min(0.3, (pace - 7) / 50) : wet > 0.15 ? Math.min(0.75, (pace - 7) / 31) : Math.min(0.12, (pace - 12) / 110),
    amount = tyre.airborne ? 0 : Math.max(0, tyre.slide, dust, pace < 14 ? tyre.spinning * 0.9 : 0), full = Math.min(1, amount * 4);
  const { spot, life, drift } = kit, S = spot.array as Float32Array, L = life.array as Float32Array;
  LIGHT.copy(page.toSun).transformDirection(camera.matrixWorldInverse);
  (kit.cloud.uniforms.lightFrom!.value as T.Vector3).copy(LIGHT);
  let live = false;
  run.age += dt;
  kit.rubber.uniforms.age!.value = run.age;
  (kit.cloud.uniforms.tint!.value as T.Color).lerp(wet > 0.15 ? SPRAY : loose ? EARTH : Math.max(tyre.slide, tyre.spinning) > 0.3 ? SMOKE : DUST, 1 - Math.exp(-dt * 3));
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
  [-1, 1].forEach((side, k) => {
    const x = car.position.x + side * 1.66 * cos + 2.9 * sin, z = car.position.z - side * 1.66 * sin + 2.9 * cos, y = ground(x, z);
    if (run.wait <= 0 && amount > 0.06) {
      const i = run.puff++ % PUFFS, out = side * (1.1 + Math.random() * 1.7), back = 0.12;
      S.set([x + out * 0.12 * cos + sin * 0.7, y + 0.03, z - out * 0.12 * sin + cos * 0.7, 0.2 + 0.3 * full + 0.75 * amount + Math.random() * (0.08 + 0.22 * full)], i * 4);
      L.set([1, Math.random(), out, wet > 0.15 ? 1 : 0], i * 4);
      live = true;
      drift.set([car.velocity.x * back + out * cos, 0.12 + Math.random() * 0.35, car.velocity.z * back - out * sin, wet > 0.15 ? 2.4 : 2.1 - Math.min(1, amount * 1.4)], i * 4);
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
  if (run.wait <= 0) run.wait = full < 1 ? 0.1 : 0.06;
  // One more picture after the last cloud is gone, or it would hang in the air.
  if (live || kit.live) spot.needsUpdate = life.needsUpdate = true;
  kit.live = live;
  return { dust: live, marks: run.age < run.worn };
}

/** Dust, spray and tyre marks behind the player's car. */
export function TyreTrail({ game }: { game: Game }) {
  const kit = useMemo(() => build(), []);
  const state = useRef<Run>({ puff: 0, mark: 0, wait: 0, last: [null, null], age: 0, worn: 0 }), road = useRef<T.Mesh>(null), air = useRef<T.Mesh>(null);
  useEffect(() => () => [kit.shape, kit.cloud, kit.marks, kit.rubber].forEach((o) => o.dispose()), [kit]);
  useFrame(({ camera }, delta) => {
    const show = advance(kit, state.current, game, camera, delta);
    if (road.current) road.current.visible = show.marks;
    if (air.current) air.current.visible = show.dust;
  });
  return (
    <>
      <mesh ref={road} geometry={kit.marks} material={kit.rubber} frustumCulled={false} />
      <mesh ref={air} geometry={kit.shape} material={kit.cloud} frustumCulled={false} renderOrder={6} />
    </>
  );
}
