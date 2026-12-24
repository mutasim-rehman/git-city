"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Climate } from "./Climate";
import { seededRng } from "./utils/seededRng";

const COUNT = 280;

// A round dot with a clean edge, the kind a pen leaves. Without it each point is drawn as a square.
function speck() {
  const n = 32,
    pixels = new Uint8Array(n * n * 4).fill(255);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5) / 15.5;
      pixels[(y * n + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, (0.9 - d) * 6));
    }
  const map = new T.DataTexture(pixels, n, n);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
const round = speck();

export function Motes({ a }: { a: Climate }) {
  const points = useRef<T.Points>(null);
  const { positions, seeds, glow } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const seeds = new Float32Array(COUNT);
    const glow = new Float32Array(COUNT * 3).fill(1);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (seededRng(i * 17 + 3) - 0.5) * 70;
      positions[i * 3 + 1] = seededRng(i * 29 + 5) * 18;
      positions[i * 3 + 2] = (seededRng(i * 41 + 7) - 0.5) * 70;
      seeds[i] = seededRng(i * 53 + 11);
    }
    return { positions, seeds, glow };
  }, []);

  useFrame(({ camera, clock }) => {
    const mesh = points.current;
    if (!mesh) return;
    mesh.position.copy(camera.position);
    mesh.position.y -= 4;
    // Rain washes the air.
    mesh.visible = a.rain < 0.3;
    if (!mesh.visible) return;
    const attr = mesh.geometry.attributes.position, light = mesh.geometry.attributes.color;
    const t = clock.elapsedTime, night = a.day < 0.28;
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      attr.setY(i, ((positions[i * 3 + 1] + t * (0.18 + s * 0.22)) % 18));
      attr.setX(i, positions[i * 3] + Math.sin(t * 0.35 + s * 12) * 1.4);
      // Fireflies glow one after the other. Dust stays as it is.
      const g = night ? Math.max(0, Math.sin(t * (0.7 + s) + s * 40)) ** 2 : 1;
      light.setXYZ(i, g, g, g);
    }
    attr.needsUpdate = light.needsUpdate = true;
    const mat = mesh.material as T.PointsMaterial;
    mat.color.set(night ? "#ffd27a" : "#fff0cf");
    mat.opacity = night ? 0.9 : 0.42;
    mat.size = night ? 0.13 : 0.075;
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[glow, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#fff0cf"
        vertexColors
        map={round}
        size={0.11}
        transparent
        opacity={0.3}
        depthWrite={false}
        blending={T.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}
