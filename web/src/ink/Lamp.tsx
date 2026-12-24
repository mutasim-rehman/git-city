"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { inkUniforms } from "./language";

/**
 * A lamp that moves: headlights, a search light, or the lamps of one room.
 * There are two of them for the whole world and every material knows both, so
 * switching one on never makes the browser build its shaders again.
 */
export function setLamp(slot: 0 | 1, at: T.Vector3, reach: number, hue: T.Color, power: number, to?: T.Vector3, spread = 0.5) {
  inkUniforms.inkBeamAt.value[slot]!.set(at.x, at.y, at.z, reach);
  inkUniforms.inkBeamHue.value[slot]!.set(hue.r * power, hue.g * power, hue.b * power);
  if (to) inkUniforms.inkBeamTo.value[slot]!.set(to.x, to.y, to.z, Math.cos(spread));
  else inkUniforms.inkBeamTo.value[slot]!.set(0, -1, 0, -2);
}
export function darken(slot: 0 | 1) {
  inkUniforms.inkBeamHue.value[slot]!.set(0, 0, 0);
}

/** Put it inside any group. It shines from there, in every direction or along local `to`. */
export function InkLamp({ slot, color, reach, power, to, spread, dim }: {
  slot: 0 | 1; color: string; reach: number; power: number;
  /** Which way it points. Without it the lamp shines all round. */
  to?: [number, number, number]; spread?: number;
  /** Read every frame: 0 off, 1 full strength, more when the brakes are on. */
  dim?: () => number;
}) {
  const spot = useRef<T.Group>(null);
  const hue = useMemo(() => new T.Color(color), [color]), at = useMemo(() => new T.Vector3(), []), way = useMemo(() => new T.Vector3(), []);
  useFrame(() => {
    const g = spot.current, k = dim ? dim() : 1;
    if (!g || k <= 0) return darken(slot);
    g.getWorldPosition(at);
    if (to) way.set(...to).transformDirection(g.matrixWorld);
    setLamp(slot, at, reach, hue, power * k, to ? way : undefined, spread);
  });
  useEffect(() => () => darken(slot), [slot]);
  return <group ref={spot} />;
}
