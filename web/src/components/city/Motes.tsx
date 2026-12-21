"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Climate } from "./Climate";
import { LOOK } from "@/lib/city/artDirection";
import { seededRng } from "./utils/seededRng";

const COUNT = 280;

export function Motes({ a }: { a: Climate }) {
  const points = useRef<T.Points>(null);
  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const seeds = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (seededRng(i * 17 + 3) - 0.5) * 70;
      positions[i * 3 + 1] = seededRng(i * 29 + 5) * 18;
      positions[i * 3 + 2] = (seededRng(i * 41 + 7) - 0.5) * 70;
      seeds[i] = seededRng(i * 53 + 11);
    }
    return { positions, seeds };
  }, []);

  useFrame(({ camera, clock }) => {
    const mesh = points.current;
    if (!mesh) return;
    mesh.position.copy(camera.position);
    mesh.position.y -= 4;
    const attr = mesh.geometry.attributes.position;
    const t = clock.elapsedTime;
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      attr.setY(i, ((positions[i * 3 + 1] + t * (0.18 + s * 0.22)) % 18));
      attr.setX(i, positions[i * 3] + Math.sin(t * 0.35 + s * 12) * 1.4);
    }
    attr.needsUpdate = true;
    const mat = mesh.material as T.PointsMaterial;
    const night = a.day < 0.28;
    mat.color.set(night ? LOOK.night.lamp : a.rain > 0.3 ? LOOK.rain.paper : LOOK.morning.sun);
    mat.opacity = night ? 0.72 : a.rain > 0.4 ? 0.18 : 0.34;
    mat.size = night ? 0.22 : 0.14;
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={LOOK.morning.sun}
        size={0.16}
        transparent
        opacity={0.3}
        depthWrite={false}
        blending={T.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}
