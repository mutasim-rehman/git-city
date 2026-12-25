"use client";

/**
 * Cars that stand where the player left them, the two in the bays of the avenue, and the drivers
 * who had to get out. The pool knows which: see game/world/motorpool.ts.
 */
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { ground, type Space } from "@/game/airspace";
import { Motor } from "@/game/content/Coachwork";
import { baseOf, shapeOf } from "@/game/content/rides";
import { box } from "@/game/physics/Footprints";
import { pool, type Left } from "@/game/world/motorpool";
import { outfitFor, people } from "./People";

/** It leans with the hill it stands on. */
function lie({ x, z, yaw }: Left, along: number, across: number) {
  const here = ground(x, z), s = Math.sin(yaw), c = Math.cos(yaw), at = (u: number, v: number) => { const h = ground(u, v) - here; return Math.abs(h) > 3 ? 0 : h; };
  return new T.Euler(Math.atan2(at(x - along * s, z - along * c) - at(x + along * s, z + along * c), 2 * along), yaw, Math.atan2(at(x + across * c, z - across * s) - at(x - across * c, z + across * s), 2 * across), "YXZ");
}
function Standing({ car, space }: { car: Left; space: Space }) {
  const at = useRef<T.Group>(null), shape = shapeOf(car.ride, "cm1"), [w, l, h] = shape.size, y = car.y ?? ground(car.x, car.z);
  const turn = useMemo(() => lie(car, l * 0.6, w * 0.8), [car, l, w]);
  useEffect(() => space.physical.add(box("npc", "left " + car.key, car.x, car.z, w, l, h, y, car.yaw)), [space, car, w, l, h, y]);
  useFrame(({ camera }) => { if (at.current) at.current.visible = Math.hypot(camera.position.x - car.x, camera.position.z - car.z) < 420; });
  return (
    <group ref={at} position={[car.x, y + 0.02, car.z]} rotation={turn}>
      <Motor id={baseOf(car.ride)} ride={car.ride} damage={car.wear} lightsOn={false} />
    </group>
  );
}
export function LeftCars({ space }: { space: Space }) {
  const cars = useSyncExternalStore(pool.subscribe, pool.seen, pool.seen);
  useFrame(({ clock, camera }) => {
    const now = clock.elapsedTime;
    pool.now = now;
    if (!pool.ousted.length) return;
    // They stay and look after their car until you are out of sight.
    pool.ousted = pool.ousted.filter((o) => now < o.until || Math.hypot(camera.position.x - o.x, camera.position.z - o.z) < 70);
    for (const o of pool.ousted) people.put(o.x, ground(o.x, o.z), o.z, Math.atan2(camera.position.x - o.x, camera.position.z - o.z), 1, outfitFor(o.seed, o.seed % 5 < 3 ? "kameez" : "youth"), { phase: now + o.seed, stride: 0, pose: 4 });
  });
  return cars.map((c) => <Standing key={c.key + c.x.toFixed(1) + c.z.toFixed(1)} car={c} space={space} />);
}
