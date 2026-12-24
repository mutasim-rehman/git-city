"use client";

import { BEND_GLSL, bendState } from "./bend";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Run } from "@/game/skyline";

// A fabric ray assembled from mirrored panels. The span follows a swept leading edge,
// while the trailing edge and split tassels lag behind the wing stroke.
function pattern() {
  const pos: number[] = [],
    colors: number[] = [];
  const palette = [
    "#142444",
    "#11aeb2",
    "#f7dc8b",
    "#e9554d",
    "#fff5ce",
    "#155076",
  ].map((c) => new T.Color(c));
  const triangle = (a: number[], b: number[], c: number[], k: number) => {
    pos.push(...a, ...b, ...c);
    const color = palette[k];
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  };
  const spans = [0, 0.1, 0.22, 0.33, 0.48, 0.62, 0.74, 0.82, 0.93, 1];
  const bands = [0, 0.08, 0.14, 0.36, 0.53, 0.66, 0.74, 0.95, 1];
  for (const side of [-1, 1]) {
    const pt = (i: number, j: number) => {
      const u = spans[i],
        v = bands[j];
      const lead = -0.56 + 0.95 * u ** 1.6;
      return [
        side * u,
        0.14 * Math.sin(Math.PI * v) * (1 - u) - 0.08 * u,
        lead + (1 - u) * (0.97 - 0.15 * Math.sin(4 * u)) * v,
      ];
    };
    for (let i = 0; i < spans.length - 1; i++)
      for (let j = 0; j < bands.length - 1; j++) {
        const a = pt(i, j),
          b = pt(i + 1, j),
          c = pt(i + 1, j + 1),
          d = pt(i, j + 1);
        const paint = [0, 2, 1, 5, 5, 2, 0, 3][j];
        const star = i % 3 === 1 && j === 3;
        triangle(a, b, c, star ? 4 : i === 0 ? 3 : paint);
        triangle(a, c, d, star ? 2 : j === 2 && i % 2 === 0 ? 5 : paint);
      }
    for (let i = 0; i < 30; i++) {
      const z = 0.32 + i * 0.052,
        w = (1 - i / 31) * 0.026;
      const x = side * (0.033 + i * 0.003);
      triangle(
        [x - w, 0, z],
        [x + w, 0, z],
        [x + w, 0, z + 0.055],
        i % 5 ? 3 : 2,
      );
      triangle(
        [x - w, 0, z],
        [x - w, 0, z + 0.055],
        [x + w, 0, z + 0.055],
        i % 5 ? 3 : 2,
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return g;
}

const vertexShader = BEND_GLSL + `
uniform float beat;
varying vec3 tint;
void main(){
 vec3 p=position;
 float span=abs(p.x);
 float tail=max(0.,p.z-.35);
 float wave=beat-p.z*2.6-span*1.2;
 p.y+=span*span*(.12+.44*sin(wave))+tail*.16*sin(wave*1.6);
 p.x+=tail*.115*cos(wave);
 tint=color*(.85+.15*cos(wave));
 gl_Position=projectionMatrix*viewMatrix*vec4(bendWorld((modelMatrix*vec4(p,1.)).xyz),1.);
}`;
const fragmentShader = `
varying vec3 tint;
void main(){
 gl_FragColor=vec4(tint,1.);
 #include <colorspace_fragment>
}`;

export function MantaFlight({ run }: { run: Run }) {
  const geometry = useMemo(() => pattern(), []);
  const wings = useRef<T.Group>(null);
  const uniforms = useMemo(() => ({ beat: { value: 0 }, bendState }), []);
  const material = useRef<T.ShaderMaterial>(null);
  useFrame((_, delta) => {
    const t = run.ticks / 60;
    if (material.current) material.current.uniforms.beat.value = t * 1.72;
    const group = wings.current!;
    const lead = group.children[0];
    // The festival's giant kite passes overhead. A sustained chain draws the two smaller rays alongside.
    lead.position.set(
      -114 + Math.sin(t * 0.35) * 38,
      32 + Math.sin(t * 0.62) * 11,
      -run.d - 215 + Math.cos(t * 0.48) * 52,
    );
    lead.rotation.set(
      0.36,
      Math.sin(t * 0.54) * 0.42,
      -0.48 + Math.sin(t * 0.37) * 0.24,
    );
    for (let i = 1; i <= 2; i++) {
      const ray = group.children[i],
        side = i === 1 ? -1 : 1;
      const blend = run.ticks < 7 ? 1 : 1 - Math.exp(-delta * 2);
      const target = run.combo >= 3 ? 30 : 165;
      ray.position.x += (run.x + side * target - ray.position.x) * blend;
      ray.position.y = run.y + Math.sin(t * 2 + i) * 4 - 7;
      ray.position.z = -run.d - 26 + Math.sin(t + i) * 5;
      ray.rotation.set(0.45, 0.18 * side, -0.28 * side);
    }
  });
  return (
    <group ref={wings}>
      {[54, 8, 8].map((size, i) => (
        <mesh key={i} scale={size} geometry={geometry} frustumCulled={false}>
          <shaderMaterial
            ref={i === 0 ? material : undefined}
            side={T.DoubleSide}
            uniforms={uniforms}
            vertexColors
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
          />
        </mesh>
      ))}
    </group>
  );
}
