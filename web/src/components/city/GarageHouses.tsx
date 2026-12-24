"use client";

/** The garages standing in the world, with a car on show in one bay and room for yours in the other. */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { GARAGES, garagePoint, HOUSE, type Garage } from "@/lib/city/garages";
import { ground, type Space } from "@/game/airspace";
import { box } from "@/game/physics/Footprints";
import { sharedCoach } from "@/game/content/vehicleBuilder";
import { bodyShadow, coachMaterial } from "@/game/content/coachInk";
import { paints } from "@/game/content/Coachwork";
import { profiles } from "@/game/content/vehicleShapes";
import { garageHouse, garageSign } from "./garageModels";
import { grain } from "./Surfaces";
import { applyPainterly } from "./painterly";

const floorOf = (g: Garage) => g.y ?? 0;
/** Walls, pump and the car on show, in the garage's own axes: across, out, half width, half depth, height. */
const WALLS: [number, number, number, number, number][] = [
  [0, HOUSE.back, 9.7, 0.3, 6],
  [-HOUSE.w, -2.4, 0.3, 5.6, 6],
  [HOUSE.w, -2.4, 0.3, 5.6, 6],
  [-6.3, HOUSE.front, 3.2, 0.35, 6],
  [-3.1, HOUSE.front, 0.35, 0.35, 6],
  [3.55, HOUSE.front, 0.35, 0.35, 6],
  [9, 4.5, 0.85, 0.6, 3],
];

export function GarageHouses({ space, night }: { space: Space; night: boolean }) {
  const root = useRef<T.Group>(null);
  const materials = useMemo(() => {
    const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
    paint.defines = { ...paint.defines, BEND_RIGID: "" };
    paint.onBeforeCompile = (shader) => void (shader.uniforms.grain = grain);
    applyPainterly(paint, "garage-house", 0.14);
    const light = new T.MeshBasicMaterial({ vertexColors: true });
    light.defines = { ...light.defines, BEND_RIGID: "" };
    return { paint, light };
  }, []);
  const houses = useMemo(
    () =>
      GARAGES.map((g) => {
        const car = g.cars[1],
          sign = new T.MeshBasicMaterial({ map: garageSign(g), transparent: true });
        sign.defines = { ...sign.defines, BEND_RIGID: "" };
        return { g, ...garageHouse(g), sign, car: sharedCoach(car, paints[(profiles[car][9] + 2) % paints.length]!) };
      }),
    [],
  );
  useEffect(
    () => () => {
      houses.forEach((h) => {
        h.sign.map?.dispose();
        [h.body, h.glow, h.sign, h.car].forEach((o) => o.dispose());
      });
      materials.paint.dispose();
      materials.light.dispose();
    },
    [houses, materials],
  );
  useEffect(() => {
    // Lamps and windows glow after dark and sit back in daylight.
    materials.light.color.setScalar(night ? 1.5 : 0.92);
  }, [materials, night]);
  useEffect(() => {
    const clear = GARAGES.flatMap((g) => {
      const [w, l, , H] = profiles[g.cars[1]];
      const walls = WALLS.map(([across, out, hw, hd, h], i) => {
        const p = garagePoint(g, across, out);
        return space.physical.add(box("building", g.name + " wall " + i, p.x, p.z, hw, hd, h, floorOf(g), g.yaw));
      });
      const p = garagePoint(g, 6.45, -2.3);
      return [...walls, space.physical.add(box("npc", g.name + " show car", p.x, p.z, w, l, H, floorOf(g), g.yaw + Math.PI))];
    });
    return () => clear.forEach((fn) => fn());
  }, [space]);
  useFrame(({ camera }) => {
    root.current?.children.forEach((c) => (c.visible = Math.hypot(c.position.x - camera.position.x, c.position.z - camera.position.z) < 900));
  });
  return (
    <group ref={root}>
      {houses.map(({ g, body, glow, sign, car }) => (
        <group key={g.id} position={[g.x, floorOf(g), g.z]} rotation-y={g.yaw}>
          <mesh geometry={body} material={materials.paint} castShadow receiveShadow />
          <mesh geometry={glow} material={materials.light} />
          <mesh material={sign} position={[0.4, 5.62, HOUSE.front + 0.42]}>
            <planeGeometry args={[9.2, 1.72]} />
          </mesh>
          <mesh geometry={car} material={coachMaterial()} customDepthMaterial={bodyShadow} position={[6.45, 0.1, -2.3]} rotation-y={Math.PI} castShadow receiveShadow />
        </group>
      ))}
    </group>
  );
}

/** Kept honest by `check-collisions`: a garage floor must sit level with the ground around it. */
export const garageFloorGap = (g: Garage) => Math.abs(ground(g.x, g.z) - floorOf(g));
