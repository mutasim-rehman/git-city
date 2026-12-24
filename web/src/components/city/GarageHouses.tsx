"use client";

/**
 * What React still has to carry for the garages in the world: the car on show, and the
 * physics. The buildings themselves are drawn in ink/build/garages/street. A garage that
 * is not in the list there yet keeps its old building, so the city stays whole.
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { GARAGES, garagePoint, HOUSE, type Garage } from "@/lib/city/garages";
import { isDrawn, wallsOf, type Wall } from "@/lib/city/garageWalls";
import type { Space } from "@/game/airspace";
import { box } from "@/game/physics/Footprints";
import { sharedCoach } from "@/game/content/vehicleBuilder";
import { bodyShadow, coachMaterial } from "@/game/content/coachInk";
import { paints } from "@/game/content/Coachwork";
import { profiles } from "@/game/content/vehicleShapes";
import { garageHouse, garageSign } from "./garageModels";
import { grain } from "./Surfaces";
import { applyPainterly } from "./painterly";

const floorOf = (g: Garage) => g.y ?? 0;
/** Where the car on show stands: across, out. It looks at the road. */
const SHOW = [6.45, -2.3] as const;
/** Walls and pump of the old buildings. */
const OLD: [string, Wall][] = ([
  [0, HOUSE.back, 9.7, 0.3, 6], [-HOUSE.w, -2.4, 0.3, 5.6, 6], [HOUSE.w, -2.4, 0.3, 5.6, 6], [-6.3, HOUSE.front, 3.2, 0.35, 6],
  [-3.1, HOUSE.front, 0.35, 0.35, 6], [3.55, HOUSE.front, 0.35, 0.35, 6], [9, 4.5, 0.85, 0.6, 3],
] as Wall[]).map((w, i) => ["wall " + i, w]);

export function GarageHouses({ space, night }: { space: Space; night: boolean }) {
  const root = useRef<T.Group>(null);
  const cars = useMemo(() => GARAGES.map((g) => ({ g, car: sharedCoach(g.cars[1], paints[(profiles[g.cars[1]][9] + 2) % paints.length]!) })), []);
  useEffect(() => {
    const clear = GARAGES.flatMap((g) => {
      const [w, l, , H] = profiles[g.cars[1]], s = garagePoint(g, ...SHOW);
      const walls = (isDrawn(g.id) ? wallsOf(g.id) : OLD).map(([name, [across, out, hw, hd, high]]) => {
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
          {!isDrawn(g.id) && <OldHouse g={g} night={night} />}
          <mesh geometry={car} material={coachMaterial()} customDepthMaterial={bodyShadow} position={[SHOW[0], 0.1, SHOW[1]]} rotation-y={Math.PI} castShadow receiveShadow />
        </group>
      ))}
    </group>
  );
}

/** The building from before the ink drawings. Goes away, with garageModels.ts, when every garage is drawn. */
function OldHouse({ g, night }: { g: Garage; night: boolean }) {
  const made = useMemo(() => {
    const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
    paint.defines = { ...paint.defines, BEND_RIGID: "" };
    paint.onBeforeCompile = (shader) => void (shader.uniforms.grain = grain);
    applyPainterly(paint, "garage-house", 0.14);
    // Lamps and windows glow after dark and sit back in daylight.
    const light = new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color().setScalar(night ? 1.5 : 0.92) }), sign = new T.MeshBasicMaterial({ map: garageSign(g), transparent: true });
    for (const m of [light, sign]) m.defines = { ...m.defines, BEND_RIGID: "" };
    return { ...garageHouse(g), paint, light, sign };
  }, [g, night]);
  useEffect(() => () => { made.sign.map?.dispose(); for (const o of [made.body, made.glow, made.paint, made.light, made.sign]) o.dispose(); }, [made]);
  return (
    <>
      <mesh geometry={made.body} material={made.paint} castShadow receiveShadow />
      <mesh geometry={made.glow} material={made.light} />
      <mesh material={made.sign} position={[0.4, 5.62, HOUSE.front + 0.42]}>
        <planeGeometry args={[9.2, 1.72]} />
      </mesh>
    </>
  );
}
