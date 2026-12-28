"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { sunBox } from "@/components/city/cull";
import { drawnLand } from "@/lib/city/relief";
import { settlementPadAt } from "@/lib/city/roadNetwork";
import { shelter } from "@/game/world/shelter";
import { cedars, CEDARS } from "./land/zones";
import { drawPools, relight } from "./lamplight";
import { inkUniforms, page } from "./language";
import { readPage, type Air } from "./chapters";

/**
 * Turns the page. Reads the hour and the weather, sets the colours every material
 * shares, and moves the one light that casts shadows.
 */
export function Daylight({
  air,
  wet = 0,
  shadow = 2048,
  reach = 76,
  strokes = 1,
  centre,
}: {
  air: Air;
  wet?: number | { value: number };
  /** Size of the shadow map. 0 means no shadows: the light then says so, and every shader is built again without them. */
  shadow?: number;
  /** Half the width of the ground covered by shadows. */
  reach?: number;
  strokes?: number;
  /** A film says itself where its shadows are needed. The shadow map then keeps its size, however slowly pictures are made. */
  centre?: { x: number; y: number; z: number };
}) {
  const light = useRef<T.DirectionalLight>(null);
  const target = useMemo(() => new T.Object3D(), []);
  const budget = useRef({ time: 0, frames: 0, applied: 0 });
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    canvas.addEventListener("webglcontextrestored", relight);
    return () => canvas.removeEventListener("webglcontextrestored", relight);
  }, [canvas]);

  // Apply requested shadow map size without remounting Daylight (avoids full shader rebuilds).
  useEffect(() => {
    const sun = light.current;
    if (!sun) return;
    const want = shadow > 0 ? shadow : 0;
    sun.castShadow = want > 0;
    if (!want) {
      budget.current.applied = 0;
      return;
    }
    const s = sun.shadow;
    if (s.mapSize.x === want && budget.current.applied === want) return;
    // Resize in place; Three allocates a new map on the next shadow render.
    if (s.map && s.mapSize.x !== want) {
      s.map.dispose();
      s.map = null!;
    }
    s.mapSize.set(want, want);
    s.needsUpdate = true;
    budget.current.applied = want;
    budget.current.time = budget.current.frames = 0;
  }, [shadow]);

  useFrame(({ scene, camera, clock, gl }, dt) => {
    readPage(air, page);
    const u = inkUniforms;
    u.inkAir.value.set(page.night, typeof wet === "number" ? wet : wet.value, clock.elapsedTime, strokes * (1 - 0.7 * page.still));
    u.inkOn.value = T.MathUtils.smoothstep(page.lamp, 0.12, 0.7);
    // Under a roof nothing falls on the page.
    u.inkFall.value.set(air.rain * (1 - shelter.dry), air.snow * (1 - shelter.dry));
    u.inkMist.value.x = air.mist;
    // Amber, strongest at night.
    u.inkLamp.value.setRGB(2.5, 1.22, 0.36).multiplyScalar(page.lamp * (0.25 + 0.75 * Math.max(page.night, air.rain * 0.7)));
    drawPools(gl);
    // The old forest keeps its own air. It closes round you as you go in, and thins out above the crowns and in clearings.
    const { x: ex, y: ey, z: ez } = camera.position, close = Math.hypot(ex - CEDARS.x, ez - CEDARS.z) < 1100, deep = close ? cedars(ex, ez) : 0;
    u.inkWood.value.set(deep > 0 ? deep * (1 - T.MathUtils.smoothstep(ey - drawnLand(ex, ez), 16, 52)) * (1 - 0.62 * (1 - air.mist) * settlementPadAt(ex, ez).blend) : 0, close ? 1 : 0, 1 + 1.3 * air.mist + 0.3 * air.rain + 0.4 * air.snow);
    if (scene.fog instanceof T.Fog) {
      scene.fog.color.copy(page.low).lerp(page.mid, 0.35);
    }
    const sun = light.current;
    if (!sun) return;
    const s = sun.shadow, b = budget.current;
    b.time += Math.min(dt, 0.1);
    b.frames++;
    // Hold a size for six seconds. One missed frame cannot force a new shadow map.
    // Only downscale from the configured size — never dispose upward thrash within the window.
    if (b.time >= 6 && shadow && !centre && b.applied > 0) {
      const mean = b.time / b.frames;
      const size = mean > 0.026 ? Math.max(512, shadow / 2) : mean < 0.017 ? shadow : s.mapSize.x;
      if (size !== s.mapSize.x) {
        if (s.map) {
          s.map.dispose();
          s.map = null!;
        }
        s.mapSize.set(size, size);
        s.needsUpdate = true;
        b.applied = size;
      }
      b.time = b.frames = 0;
    }
    const step = (reach * 2) / Math.max(1, s.mapSize.x);
    const at = centre ?? camera.position, x = Math.round(at.x / step) * step, z = Math.round(at.z / step) * step;
    const y = centre ? Math.round(at.y / step) * step : Math.max(0, Math.round((at.y - 16) / step) * step);
    target.position.set(x, y, z);
    sun.position.copy(target.position).addScaledVector(page.toSun, 640);
    sunBox.at.copy(target.position);
    sunBox.sun.copy(page.toSun);
    sunBox.reach = reach;
  });
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        color="#ffffff"
        intensity={1}
        castShadow={shadow > 0}
        shadow-mapSize-width={shadow || 512}
        shadow-mapSize-height={shadow || 512}
        shadow-camera-near={200}
        shadow-camera-far={1100}
        shadow-normalBias={0.06}
        shadow-bias={-0.00025}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
      />
    </>
  );
}
