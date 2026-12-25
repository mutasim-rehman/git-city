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

/** Seconds, and 1 at night. */
const beat = { moteAge: { value: 0 }, moteNight: { value: 0 } };
// The graphics chip lets each speck rise and sway by itself. Nothing is sent to it but the time.
const drift = (shader: T.WebGLProgramParametersWithUniforms) => {
  Object.assign(shader.uniforms, beat);
  shader.vertexShader = "attribute float seed;uniform float moteAge,moteNight;\n" + shader.vertexShader
    .replace("#include <begin_vertex>", "vec3 transformed=vec3(position.x+sin(moteAge*.35+seed*12.)*1.4,mod(position.y+moteAge*(.18+seed*.22),18.),position.z);")
    // Fireflies glow one after the other. Dust stays as it is.
    .replace("#include <color_vertex>", "#include <color_vertex>\n vColor*=mix(1.,pow(max(0.,sin(moteAge*(.7+seed)+seed*40.)),2.),moteNight);");
};

export function Motes({ a }: { a: Climate }) {
  const points = useRef<T.Points>(null);
  const { positions, seeds, white } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const seeds = new Float32Array(COUNT);
    const white = new Float32Array(COUNT * 3).fill(1);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (seededRng(i * 17 + 3) - 0.5) * 70;
      positions[i * 3 + 1] = seededRng(i * 29 + 5) * 18;
      positions[i * 3 + 2] = (seededRng(i * 41 + 7) - 0.5) * 70;
      seeds[i] = seededRng(i * 53 + 11);
    }
    return { positions, seeds, white };
  }, []);

  useFrame(({ camera, clock }) => {
    const mesh = points.current;
    if (!mesh) return;
    mesh.position.copy(camera.position);
    mesh.position.y -= 4;
    // Rain washes the air.
    mesh.visible = a.rain < 0.3;
    if (!mesh.visible) return;
    const night = a.day < 0.28;
    beat.moteAge.value = clock.elapsedTime;
    beat.moteNight.value = +night;
    const mat = mesh.material as T.PointsMaterial;
    mat.color.set(night ? "#ffd27a" : "#fff0cf");
    mat.opacity = night ? 0.9 : 0.42;
    mat.size = night ? 0.13 : 0.075;
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[white, 3]} />
        <bufferAttribute attach="attributes-seed" args={[seeds, 1]} />
      </bufferGeometry>
      <pointsMaterial
        onBeforeCompile={drift}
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
