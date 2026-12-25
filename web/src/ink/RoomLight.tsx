"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { readPage, type Air } from "./chapters";
import { NO_POOLS, inkUniforms, page } from "./language";

/**
 * A page of the book that happens indoors. It sets the same shared colours as
 * Daylight, with one window light, deep teal shade and lamps that never go out.
 */
export type Mood = {
  /** Paint in the light, in shade, and in shade near the floor. */
  sun: [number, number, number];
  shade: [number, number, number];
  bounce: [number, number, number];
  /** Light on whatever faces away from the window. Left out, it follows from the shade. */
  glow?: [number, number, number];
  ink?: string;
  /** What shiny things mirror, from low to high. */
  low?: string;
  mid?: string;
  top?: string;
  /** 0 to 1: how strongly lamps show. */
  lamp?: number;
  night?: number;
};

export const LATE_SUN: Mood = {
  sun: [1.22, 1.0, 0.76],
  shade: [0.25, 0.31, 0.40],
  bounce: [0.36, 0.28, 0.29],
  ink: "#17181d",
  low: "#d99a68",
  mid: "#6f8a86",
  top: "#2c4a52",
  lamp: 0.55,
  night: 0.25,
};

export function RoomLight({
  mood = LATE_SUN,
  air,
  from,
  at = [0, 0, 0],
  reach = 24,
  near = 2,
  far = 90,
  size = 2048,
  strokes = 1,
  dry = false,
}: {
  mood?: Mood;
  /** Use the colours of this hour and weather instead of a mood. */
  air?: Air;
  from: [number, number, number];
  at?: [number, number, number];
  reach?: number;
  near?: number;
  far?: number;
  size?: number;
  strokes?: number;
  /** Keep the colours of rain or snow but let none of it fall, for a reader who has stepped inside. */
  dry?: boolean;
}) {
  const light = useRef<T.DirectionalLight>(null);
  const target = useMemo(() => new T.Object3D(), []);
  const { scene } = useThree();
  useEffect(() => {
    scene.add(target);
    return () => void scene.remove(target);
  }, [scene, target]);
  useFrame(({ clock, scene }) => {
    target.position.set(...at);
    if (air) {
      readPage(air, page);
      page.toSun.set(from[0] - at[0], from[1] - at[1], from[2] - at[2]).normalize();
      inkUniforms.inkAir.value.set(page.night, air.rain, clock.elapsedTime, strokes);
      inkUniforms.inkOn.value = T.MathUtils.smoothstep(page.lamp, 0.12, 0.7);
      inkUniforms.inkFall.value.set(dry ? 0 : air.rain, dry ? 0 : air.snow);
      inkUniforms.inkMist.value.x = dry ? 0 : air.mist;
      inkUniforms.inkLamp.value.setRGB(2.5, 1.22, 0.36).multiplyScalar(page.lamp * (0.25 + 0.75 * page.night));
      inkUniforms.inkPools.value = NO_POOLS;
      if (scene.fog instanceof T.Fog) scene.fog.color.copy(page.low).lerp(page.mid, 0.35);
      return;
    }
    page.sun.setRGB(...mood.sun);
    page.shade.setRGB(...mood.shade);
    page.bounce.setRGB(...mood.bounce);
    if (mood.glow) page.glow.setRGB(...mood.glow);
    else page.glow.copy(page.shade).lerp(page.bounce, 0.4).multiplyScalar(1.12);
    page.ink.set(mood.ink ?? "#17181d");
    page.low.set(mood.low ?? "#d99a68");
    page.mid.set(mood.mid ?? "#6f8a86");
    page.top.set(mood.top ?? "#2c4a52");
    page.haze.set(mood.mid ?? "#6f8a86");
    page.cloud.set("#fde0c4");
    page.cloudShade.set("#e79f83");
    page.lamp = mood.lamp ?? 0.5;
    page.night = mood.night ?? 0;
    page.toSun.set(from[0] - at[0], from[1] - at[1], from[2] - at[2]).normalize();
    inkUniforms.inkAir.value.set(page.night, 0, clock.elapsedTime, strokes);
    inkUniforms.inkOn.value = page.night;
    inkUniforms.inkFall.value.set(0, 0);
    inkUniforms.inkMist.value.x = 0;
    inkUniforms.inkLamp.value.setRGB(2.5, 1.22, 0.36).multiplyScalar(page.lamp);
    inkUniforms.inkPools.value = NO_POOLS;
  });
  return (
    <directionalLight
      ref={light}
      target={target}
      position={from}
      intensity={1}
      castShadow
      shadow-mapSize-width={size}
      shadow-mapSize-height={size}
      shadow-camera-near={near}
      shadow-camera-far={far}
      shadow-camera-left={-reach}
      shadow-camera-right={reach}
      shadow-camera-top={reach}
      shadow-camera-bottom={-reach}
      shadow-bias={-0.0004}
      shadow-normalBias={0.04}
    />
  );
}
