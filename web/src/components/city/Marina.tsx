import * as T from "three";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { Space } from "@/game/airspace";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { daylight, windStrength } from "./Surfaces";

// A cast iron lantern on a striped masonry tower. One static draw call
// for the tower, masonry rings, gallery, storm shutters and stairs.
function station() {
  const parts: T.BufferGeometry[] = [];
  function add(
    geometry: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    color: string,
    angle = 0,
  ) {
    const g = (geometry.index ? geometry.toNonIndexed() : geometry)
      .rotateY(angle)
      .translate(x, y, z);
    const c = new T.Color(color),
      a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  const ink = "#19364a",
    red = "#bf3925",
    chalk = "#ffebc6";
  const ring = (y: number, bottom: number, top: number, h: number, c: string) =>
    add(new T.CylinderGeometry(top, bottom, h, 32), 0, y, 0, c);
  ring(-8, 16, 13, 24, "#5a5556");
  ring(4, 13.6, 13.6, 1.4, ink);
  for (let i = 0; i < 5; i++) {
    const r = 10 - i * 0.96;
    ring(9.5 + i * 10, r, r - 0.96, 10, i % 2 ? red : chalk);
    ring(4.8 + i * 10, r + 0.12, r + 0.12, 0.48, i % 2 ? "#913523" : "#d7bc9b");
    for (let j = 0; j < 4; j++) {
      const angle = Math.PI * (j * 0.5 + i * 0.18);
      const x = Math.sin(angle) * (r - 0.46),
        z = Math.cos(angle) * (r - 0.46);
      add(new T.BoxGeometry(1.55, 3.6, 0.25), x, 9.4 + i * 10, z, ink, angle);
      add(new T.BoxGeometry(2, 0.24, 0.65), x, 7.6 + i * 10, z, ink, angle);
    }
  }
  ring(55, 5.45, 8.35, 2.5, ink);
  ring(56.4, 8.55, 8.55, 0.58, chalk);
  ring(57, 4.7, 4.7, 1.5, red);
  ring(63.8, 5.3, 5.4, 0.5, ink);
  ring(65.8, 5.6, 0.35, 4, red);
  ring(69, 0.19, 0.16, 6, ink);
  for (let i = 0; i < 28; i++) {
    const a = (Math.PI * i) / 14;
    const at = (r: number, y: number, w: number, h: number, d: number) =>
      add(
        new T.BoxGeometry(w, h, d),
        r * Math.sin(a),
        y,
        r * Math.cos(a),
        ink,
        a,
      );
    at(8.13, 57.7, 0.13, 2.5, 0.13);
    at(8.13, 58.8, 1.86, 0.14, 0.14);
    at(8.13, 57.7, 1.86, 0.12, 0.12);
    if (i % 2 === 0) at(4.36, 60, 0.29, 7, 0.29);
  }
  for (let i = 0; i < 9; i++)
    add(
      new T.BoxGeometry(0.68, 0.5, 4.1),
      -12.3 + i * 0.48,
      4.9 + i * 0.49,
      0,
      "#94816f",
    );
  add(new T.BoxGeometry(0.54, 7, 3.9), -9.42, 9, 0, ink);
  add(new T.BoxGeometry(3, 0.6, 5), -9.8, 13.2, 0, red);
  const tower = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  return tower;
}
export function Marina({
  space,
  restored,
}: {
  space: Space;
  restored: boolean;
}) {
  const geo = useMemo(station, []);
  const lens = useRef<T.MeshBasicMaterial>(null),
    group = useRef<T.Group>(null),
    birds = useRef<T.Group>(null);
  useLayoutEffect(() => space.add(1811, -840, 8, 8, 68), [space]);
  useFrame(({ camera, clock }) => {
    const near =
      Math.hypot(camera.position.x - 1811, camera.position.z + 840) < 2250;
    group.current!.visible = near;
    if (!near) return;
    const t = clock.elapsedTime;
    const beacon = Math.pow(0.5 + 0.5 * Math.cos(t * 2.3), 12);
    lens
      .current!.color.set(restored ? "#7affe3" : "#ffb450")
      .multiplyScalar(0.95 + (1 - daylight.value) * 1.4 + beacon * 6);
    birds.current!.visible = daylight.value > 0.2 && windStrength.value < 0.85;
    birds.current!.children.forEach((bird, i) => {
      const a = t * (0.18 + 0.01 * i) + i * 4;
      bird.position.set(
        Math.sin(a) * (46 + i * 2) - 27,
        39 + i * 2 + Math.sin(2 * a) * 4,
        Math.cos(a) * 52,
      );
      bird.rotation.y = a + Math.PI * 0.5;
      bird.rotation.z = 0.26;
      bird.children.forEach(
        (wing, j) =>
          (wing.rotation.z =
            (j ? 1 : -1) *
            (0.15 + 0.55 * Math.sin(6 * t + i) * Math.max(0, Math.sin(a)))),
      );
    });
  });
  return (
    <group ref={group} position={[1811, 0, -840]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.76} />
      </mesh>
      <mesh position-y={60.64}>
        <cylinderGeometry args={[4.27, 4.27, 5.85, 24]} />
        <meshBasicMaterial ref={lens} toneMapped={false} />
      </mesh>
      <group ref={birds}>
        {[0, 1, 2, 3, 4].map((i) => (
          <group key={i}>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position-x={s * 0.75} scale={[0.93, 0.096, 0.43]}>
                  <sphereGeometry args={[1, 6, 4]} />
                  <meshStandardMaterial color="#f5ead4" />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
