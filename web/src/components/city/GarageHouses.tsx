"use client";

/**
 * What React still has to carry for the garages in the world: the car on show, and the
 * physics. The buildings themselves are drawn in ink/build/garages/street, and what is solid
 * about them stands in lib/city/garageWalls.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { GARAGES, garagePoint, type Garage } from "@/lib/city/garages";
import { wallsOf } from "@/lib/city/garageWalls";
import type { Space } from "@/game/airspace";
import { box } from "@/game/physics/Footprints";
import { sharedCoach } from "@/game/content/vehicleBuilder";
import { bodyShadow, coachMaterial } from "@/game/content/coachInk";
import { paints } from "@/game/content/Coachwork";
import { profiles } from "@/game/content/vehicleShapes";

const floorOf = (g: Garage) => g.y ?? 0;
/** Where the car on show stands: across, out. It looks at the road. */
const SHOW = [6.45, -2.3] as const;

export function GarageHouses({ space }: { space: Space }) {
  const root = useRef<T.Group>(null);
  const cars = useMemo(() => GARAGES.map((g) => ({ g, car: sharedCoach(g.cars[1], paints[(profiles[g.cars[1]][9] + 2) % paints.length]!) })), []);
  useEffect(() => {
    const clear = GARAGES.flatMap((g) => {
      const [w, l, , H] = profiles[g.cars[1]], s = garagePoint(g, ...SHOW);
      const walls = wallsOf(g.id).map(([name, [across, out, hw, hd, high]]) => {
        const p = garagePoint(g, across, out);
        return space.physical.add(box("building", g.name + " " + name, p.x, p.z, hw, hd, high, floorOf(g), g.yaw));
      });
      return [...walls, space.physical.add(box("npc", g.name + " show car", s.x, s.z, w, l, H, floorOf(g), g.yaw + Math.PI))];
    });
    return () => clear.forEach((fn) => fn());
  }, [space]);
  useFrame(({ camera }) => {
    root.current?.children.forEach((c) => (c.visible = Math.hypot(c.position.x - camera.position.x, c.position.z - camera.position.z) < 900));
  });
  return (
    <group ref={root}>
      {cars.map(({ g, car }) => (
        <group key={g.id} position={[g.x, floorOf(g), g.z]} rotation-y={g.yaw}>
          <mesh geometry={car} material={coachMaterial()} customDepthMaterial={bodyShadow} position={[SHOW[0], 0.1, SHOW[1]]} rotation-y={Math.PI} castShadow receiveShadow />
        </group>
      ))}
    </group>
  );
}
