"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { wet } from "../Surfaces";
import type { InkStreetManifest } from "./Sites";

const RAIN_COUNT = 720;
const SPRAY_COUNT = 48;
const FIELD = 38;

function hash11(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function underCover(
  x: number,
  z: number,
  manifest: InkStreetManifest,
): boolean {
  for (const site of manifest.sites) {
    const b = site.bounds;
    if (x >= b.minX - 0.6 && x <= b.maxX + 0.6 && z >= b.minZ - 0.6 && z <= b.maxZ + 0.6) {
      return true;
    }
  }
  const clock = manifest.clock.bounds;
  if (x >= clock.minX && x <= clock.maxX && z >= clock.minZ && z <= clock.maxZ) return true;
  if (manifest.scope === "gate-d") {
    const g = manifest.garden.bounds;
    if (x >= g.minX && x <= g.maxX && z >= g.minZ && z <= g.maxZ) return true;
    const shedsMinX = 444;
    const shedsMaxX = 454;
    if (x >= shedsMinX && x <= shedsMaxX && z >= manifest.quay.bounds.minZ && z <= manifest.quay.bounds.maxZ) {
      if (Math.abs(z - manifest.quay.entryZ) > manifest.quay.entryHalfWidth) return true;
    }
  }
  return false;
}

export function InkWet({
  manifest,
  rain,
  hour,
  pose,
}: {
  manifest: InkStreetManifest;
  rain: number;
  hour: number;
  pose?: { x: number; z: number; yaw: number; speed: number } | null;
}) {
  const { camera } = useThree();
  const rainRef = useRef<T.LineSegments>(null);
  const sprayRef = useRef<T.Points>(null);
  const streakRef = useRef<T.InstancedMesh>(null);
  const tailRef = useRef<T.Group>(null);
  const hullRef = useRef<T.Group>(null);
  const rainMatRef = useRef<T.ShaderMaterial | null>(null);
  const streakMatRef = useRef<T.MeshBasicMaterial | null>(null);
  const puddleMatRef = useRef<T.MeshBasicMaterial | null>(null);
  const tailMatRef = useRef<T.MeshBasicMaterial | null>(null);
  const hullMatRef = useRef<T.MeshBasicMaterial | null>(null);
  const dummy = useMemo(() => new T.Object3D(), []);

  const rainGeo = useMemo(() => {
    const pos = new Float32Array(RAIN_COUNT * 6);
    const seed = new Float32Array(RAIN_COUNT * 2);
    for (let i = 0; i < RAIN_COUNT; i++) {
      seed[i * 2] = hash11(i + 1);
      seed[i * 2 + 1] = hash11(i + 19);
      pos[i * 6] = (seed[i * 2] - 0.5) * FIELD * 2;
      pos[i * 6 + 1] = seed[i * 2 + 1] * 22;
      pos[i * 6 + 2] = (hash11(i + 41) - 0.5) * FIELD * 2;
      pos[i * 6 + 3] = pos[i * 6] + 0.04;
      pos[i * 6 + 4] = pos[i * 6 + 1] - 0.72;
      pos[i * 6 + 5] = pos[i * 6 + 2];
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new T.BufferAttribute(seed, 2));
    return g;
  }, []);

  const rainMat = useMemo(
    () =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uWet: { value: 0 },
          uCam: { value: new T.Vector3() },
          uCover: { value: 0 },
        },
        vertexShader: `
          attribute vec2 aSeed;
          uniform float uTime;
          uniform vec3 uCam;
          uniform float uCover;
          varying float vFade;
          void main() {
            vec3 p = position;
            float fall = fract(aSeed.y + uTime * 0.85);
            p.y = 18.0 - fall * 20.0;
            p.x += sin(uTime * 1.7 + aSeed.x * 12.0) * 0.08;
            vec3 world = p + vec3(uCam.x, 0.0, uCam.z);
            float edge = max(abs(p.x), abs(p.z)) / ${FIELD.toFixed(1)};
            vFade = (1.0 - smoothstep(0.72, 1.0, edge)) * (1.0 - uCover);
            vFade *= smoothstep(0.4, 1.2, length(world - cameraPosition));
            gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uWet;
          varying float vFade;
          void main() {
            float a = uWet * vFade * 0.82;
            if (a < 0.02) discard;
            gl_FragColor = vec4(0.78, 0.84, 0.90, a);
          }
        `,
      }),
    [],
  );

  const sprayGeo = useMemo(() => {
    const pos = new Float32Array(SPRAY_COUNT * 3);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    return g;
  }, []);

  const streakGeo = useMemo(() => new T.PlaneGeometry(0.55, 7.4), []);
  const streakMat = useMemo(
    () =>
      new T.MeshBasicMaterial({
        color: "#D7B48A",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );
  const puddleMat = useMemo(
    () =>
      new T.MeshBasicMaterial({
        color: "#2A3144",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  const tailMat = useMemo(
    () =>
      new T.MeshBasicMaterial({
        color: "#E23A32",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );
  const hullMat = useMemo(
    () =>
      new T.MeshBasicMaterial({
        color: "#D8C4A4",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  const roadWetMat = useMemo(
    () =>
      new T.MeshBasicMaterial({
        color: "#2A3344",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  const roadWetMatRef = useRef<T.MeshBasicMaterial | null>(null);

  const streakCount = 18;
  const puddles = useMemo(() => {
    const items: Array<{ x: number; z: number; sx: number; sz: number }> = [];
    for (let i = 0; i < 14; i++) {
      items.push({
        x: 40 + i * 28,
        z: -1155 + ((i % 2) * 2 - 1) * 2.4,
        sx: 3.2 + (i % 3),
        sz: 1.4 + (i % 2) * 0.4,
      });
    }
    return items;
  }, []);

  useEffect(() => {
    rainMatRef.current = rainMat;
    streakMatRef.current = streakMat;
    puddleMatRef.current = puddleMat;
    tailMatRef.current = tailMat;
    hullMatRef.current = hullMat;
    roadWetMatRef.current = roadWetMat;
  }, [rainMat, streakMat, puddleMat, tailMat, hullMat, roadWetMat]);

  useEffect(
    () => () => {
      rainGeo.dispose();
      rainMat.dispose();
      sprayGeo.dispose();
      streakGeo.dispose();
      streakMat.dispose();
      puddleMat.dispose();
      tailMat.dispose();
      hullMat.dispose();
      roadWetMat.dispose();
    },
    [rainGeo, rainMat, sprayGeo, streakGeo, streakMat, puddleMat, tailMat, hullMat, roadWetMat],
  );

  useFrame(({ clock }) => {
    const w = wet.value;
    const night = hour < 5.6 || hour > 18.3 ? 1 : 0;
    const covered = underCover(camera.position.x, camera.position.z, manifest) ? 1 : 0;
    const rainMaterial = rainMatRef.current;
    if (rainMaterial) {
      rainMaterial.uniforms.uTime.value = clock.elapsedTime;
      rainMaterial.uniforms.uWet.value = rain;
      rainMaterial.uniforms.uCam.value.set(camera.position.x, 0, camera.position.z);
      rainMaterial.uniforms.uCover.value = covered;
    }
    if (rainRef.current) rainRef.current.visible = rain > 0.04 && covered < 0.5;

    if (streakMatRef.current) streakMatRef.current.opacity = w * (0.2 + 0.2 * night);
    if (puddleMatRef.current) puddleMatRef.current.opacity = w * 0.28;
    if (tailMatRef.current) tailMatRef.current.opacity = w * 0.88;
    if (hullMatRef.current) hullMatRef.current.opacity = w * 0.26;
    if (roadWetMatRef.current) roadWetMatRef.current.opacity = w * 0.22;

    if (streakRef.current) {
      for (let i = 0; i < streakCount; i++) {
        const site = manifest.sites[i % manifest.sites.length];
        dummy.position.set(site.x, 0.09, -1155);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        streakRef.current.setMatrixAt(i, dummy.matrix);
      }
      streakRef.current.instanceMatrix.needsUpdate = true;
      streakRef.current.visible = w > 0.04;
    }

    if (tailRef.current && pose) {
      const back = 3.15;
      tailRef.current.position.set(
        pose.x - Math.sin(pose.yaw) * back,
        0.1,
        pose.z - Math.cos(pose.yaw) * back,
      );
      tailRef.current.rotation.y = pose.yaw;
      tailRef.current.visible = w > 0.04;
    }

    if (sprayRef.current && pose) {
      const attr = sprayRef.current.geometry.attributes.position;
      const moving = Math.abs(pose.speed) > 1.2 && w > 0.08;
      sprayRef.current.visible = moving;
      if (moving) {
        for (let i = 0; i < SPRAY_COUNT; i++) {
          const side = i % 2 === 0 ? -0.85 : 0.85;
          const back = 1.6 + (i % 8) * 0.18;
          const lx = side + Math.sin(clock.elapsedTime * 9 + i) * 0.12;
          const lz = back;
          const wx = pose.x + Math.cos(pose.yaw) * lx + Math.sin(pose.yaw) * lz;
          const wz = pose.z - Math.sin(pose.yaw) * lx + Math.cos(pose.yaw) * lz;
          attr.setXYZ(i, wx, 0.12 + (i % 5) * 0.05, wz);
        }
        attr.needsUpdate = true;
      }
    }
  });

  return (
    <group name="ink-wet">
      <mesh position={[216, 0.068, -1155]} rotation={[-Math.PI / 2, 0, 0]} material={roadWetMat}>
        <planeGeometry args={[432, 14.2]} />
      </mesh>
      <lineSegments ref={rainRef} geometry={rainGeo} material={rainMat} frustumCulled={false} />
      <instancedMesh ref={streakRef} args={[streakGeo, streakMat, streakCount]} frustumCulled={false} />
      {puddles.map((p, i) => (
        <mesh
          key={`puddle-${i}`}
          position={[p.x, 0.075, p.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={puddleMat}
          scale={[p.sx, p.sz, 1]}
        >
          <circleGeometry args={[1, 12]} />
        </mesh>
      ))}
      <group ref={tailRef}>
        {[
          [-0.46, 0.62, 0.34, 0.52],
          [-0.4, 1.28, 0.26, 0.44],
          [-0.48, 1.92, 0.32, 0.68],
          [-0.38, 2.72, 0.22, 0.5],
          [-0.44, 3.42, 0.28, 0.58],
          [0.46, 0.7, 0.34, 0.5],
          [0.4, 1.36, 0.24, 0.46],
          [0.48, 2.02, 0.32, 0.64],
          [0.38, 2.8, 0.22, 0.48],
          [0.44, 3.5, 0.28, 0.56],
        ].map(([x, z, w, len], i) => (
          <mesh key={`tail-frag-${i}`} position={[x, 0, z]} rotation={[-Math.PI / 2, 0, 0]} material={tailMat}>
            <planeGeometry args={[w, len]} />
          </mesh>
        ))}
      </group>
      {manifest.scope === "gate-d" && (
        <group ref={hullRef}>
          {[ -1138, -1118, -1096, -1075 ].map((z) => (
            <mesh
              key={z}
              position={[498.6, -6.92, z]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={hullMat}
            >
              <planeGeometry args={[2.35, 0.48]} />
            </mesh>
          ))}
        </group>
      )}
      <points ref={sprayRef} geometry={sprayGeo} frustumCulled={false}>
        <pointsMaterial color="#D7E2EA" size={0.11} transparent opacity={0.45} depthWrite={false} />
      </points>
    </group>
  );
}
