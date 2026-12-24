"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { inked } from "@/ink/language";
import { seen } from "@/ink/palette";

/**
 * Kites mark the places that matter. Each quarter flies its own colour, and a
 * bigger one hangs over wherever you are going, on a string tied to the spot.
 */
export const QUARTERS = ["#2f8583", "#c93c3e", "#e9ae3c", "#3b5488", "#8a8f35", "#c2417a", "#d9702f"];
const INK = "#1a1c1f";

/** A Lahore fighter kite: a paper square on its corner, bowed by its cross spar. */
function paperKite(main: string, second: string) {
  const at: number[] = [], paint: number[] = [], c = new T.Color();
  const bow = (x: number) => -0.2 * x * x, half = (y: number) => (y > 0 ? (1 - y) ** 0.9 : Math.max(0, 1 + y / 1.12));
  const tri = (a: number[], b: number[], d: number[], color: string, lift = 0) => {
    c.set(seen(color));
    for (const [x, y] of [a, b, d]) { at.push(x!, y!, bow(x!) + lift); paint.push(c.r, c.g, c.b); }
  };
  const bands: [number, number, string][] = [[1, 0.5, second], [0.5, 0.16, main], [0.16, -0.16, "#f5e3bf"], [-0.16, -0.62, main], [-0.62, -1.12, second]];
  for (const [top, low, color] of bands)
    for (let i = 0; i < 6; i++) {
      const u = -1 + i / 3, v = u + 1 / 3, a = half(top), b = half(low);
      tri([u * b, low], [v * b, low], [v * a, top], color);
      tri([u * b, low], [v * a, top], [u * a, top], color);
    }
  tri([0, -0.98], [-0.3, -1.5], [0.3, -1.5], main);
  // Two thin spars of split bamboo.
  for (const lift of [0.02, -0.02]) {
    for (let i = 0; i < 8; i++) { const u = -1 + i / 4, v = u + 0.25, y = (x: number) => 0.34 * (1 - x * x) - 0.04; tri([u, y(u)], [v, y(v)], [v, y(v) + 0.05], INK, lift); tri([u, y(u)], [v, y(v) + 0.05], [u, y(u) + 0.05], INK, lift); }
    tri([-0.025, -1.12], [0.025, -1.12], [0.025, 1], INK, lift); tri([-0.025, -1.12], [0.025, 1], [-0.025, 1], INK, lift);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(paint, 3));
  g.computeVertexNormals();
  return g;
}
const paperMaterial = inked(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { moves: true, true: true, line: 2, stroke: 0 });
const stringMaterial = new T.LineBasicMaterial({ color: INK });
const STEPS = 20;

export function Kite({ at: [x, y, z], paint, second = "#f0d8ae", high = 14, least = 1.5, tied = true, seed = 0 }: {
  at: [number, number, number]; paint: string; second?: string;
  /** How far above its anchor it flies when you stand next to it. */
  high?: number; least?: number; tied?: boolean; seed?: number;
}) {
  const kite = useRef<T.Mesh>(null);
  const shape = useMemo(() => paperKite(paint, second), [paint, second]);
  const line = useMemo(() => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array((STEPS + 1) * 3), 3));
    const l = new T.Line(g, stringMaterial);
    l.frustumCulled = false;
    return l;
  }, []);
  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(() => () => line.geometry.dispose(), [line]);
  useFrame(({ camera, clock }) => {
    const m = kite.current!, t = clock.elapsedTime + seed * 7.3, far = Math.hypot(camera.position.x - x, camera.position.z - z);
    // It grows and climbs with distance, so it can be read from across the bay.
    const size = T.MathUtils.clamp(far / 62, least, 11), up = high + Math.min(60, far * 0.075);
    m.position.set(up * 0.24 * Math.sin(t * 0.31) + size * 0.5 * Math.sin(t * 1.1), up + size * 0.35 * Math.sin(t * 0.83), up * 0.2 * Math.cos(t * 0.27));
    m.rotation.set(-0.22, Math.atan2(camera.position.x - x - m.position.x, camera.position.z - z - m.position.z), 0.3 * Math.sin(t * 1.27) + 0.08 * Math.sin(t * 4.1), "YXZ");
    m.scale.setScalar(size);
    if (!tied) return;
    const p = line.geometry.attributes.position as T.BufferAttribute;
    for (let i = 0; i <= STEPS; i++) {
      const u = i / STEPS, sag = Math.sin(u * Math.PI) * up * 0.1;
      p.setXYZ(i, m.position.x * u * u + sag * 0.5, 0.2 + (m.position.y - 0.2) * u - sag, m.position.z * u * u);
    }
    p.needsUpdate = true;
  });
  return (
    <group position={[x, y, z]}>
      <mesh ref={kite} geometry={shape} material={paperMaterial} frustumCulled={false} />
      {tied && <primitive object={line} />}
    </group>
  );
}

/** A broken ring painted on the ground around a goal. */
export function ChalkRing({ radius, width = 1.1, paint = "#e9a83a" }: { radius: number; width?: number; paint?: string }) {
  const shape = useMemo(() => {
    const at: number[] = [], n = Math.max(12, Math.round(radius * 2));
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const a = ((i + (k / 3) * 0.66) / n) * 2 * Math.PI, b = ((i + ((k + 1) / 3) * 0.66) / n) * 2 * Math.PI, r = radius - width, R = radius;
        const p = (q: number, s: number) => [Math.sin(q) * s, 0, Math.cos(q) * s];
        at.push(...p(a, r), ...p(a, R), ...p(b, R), ...p(a, r), ...p(b, R), ...p(b, r));
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    return g;
  }, [radius, width]);
  useEffect(() => () => shape.dispose(), [shape]);
  return <mesh geometry={shape}><meshBasicMaterial color={paint} side={T.DoubleSide} toneMapped={false} /></mesh>;
}
