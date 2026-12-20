"use client";
import { profiles, fleet } from "./vehicleShapes";
import {
  buildVehicleCoach,
  buildGreenhouseGlass,
  buildLampCovers,
  getVehicleLightRig,
} from "./vehicleBuilder";
import {
  getAutomotiveMaterials,
  getGlazingMaterial,
  getLampCoverMaterial,
  type PaintFinishMode,
} from "./automotiveMaterials";
import { computeCreasedNormals } from "./autoGeometry";
import { PALETTE } from "@/lib/city/palette";
import * as T from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { CarVariant } from "./cars";
import type { NpcTraffic } from "../ai/NpcTraffic";

export const paints = [...PALETTE.carPaints];
export type { PaintFinishMode };

export function paintOf(id: CarVariant) {
  try {
    return (
      paints.find((p) => localStorage.getItem("northstar.paint." + id) === p) ??
      paints[profiles[id][9]]
    );
  } catch {
    return paints[profiles[id][9]];
  }
}

// Soft elliptical ground ambient-occlusion contact shadow texture (shared once)
let shadowTexture: T.CanvasTexture | null = null;
function getContactShadowTexture() {
  if (shadowTexture) return shadowTexture;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, "rgba(8, 10, 14, 0.72)");
  grad.addColorStop(0.5, "rgba(8, 10, 14, 0.44)");
  grad.addColorStop(0.82, "rgba(8, 10, 14, 0.12)");
  grad.addColorStop(1, "rgba(8, 10, 14, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  shadowTexture = new T.CanvasTexture(c);
  shadowTexture.needsUpdate = true;
  return shadowTexture;
}

export function Motor({
  id,
  color,
  finishMode = "gloss",
  brake,
  damage = 0,
  lightsOn = true,
}: {
  damage?: number;
  id: CarVariant;
  color?: string;
  finishMode?: PaintFinishMode;
  brake?: React.RefObject<boolean>;
  lightsOn?: boolean;
}) {
  const paint = color ?? paintOf(id);
  const coachMaterials = useMemo(() => getAutomotiveMaterials(), []);
  const glazingMat = useMemo(() => getGlazingMaterial(), []);
  const lampCoverMat = useMemo(() => getLampCoverMaterial(), []);

  const body = useMemo(() => {
    const geometry = buildVehicleCoach(id, paint, 0, finishMode);
    if (damage > 0) {
      const vertices = geometry.getAttribute("position");
      const colors = geometry.getAttribute("color");
      const length = profiles[id][1];
      for (let i = 0; i < vertices.count; i++) {
        const z = vertices.getZ(i);
        if (z < -length * 0.74) {
          const x = vertices.getX(i);
          const y = vertices.getY(i);
          const dent = (-z - length * 0.74) * damage * 0.004;
          vertices.setZ(i, z + dent * (1 + 0.24 * Math.sin(x * 5 + y * 4)));
          vertices.setY(i, y + dent * 0.31 * Math.sin(x * 4 - y));
          const scuff = Math.max(0.55, 1 - dent * 0.7);
          colors.setXYZ(
            i,
            colors.getX(i) * scuff,
            colors.getY(i) * scuff,
            colors.getZ(i) * scuff,
          );
        }
      }
      computeCreasedNormals(geometry, 32);
    }
    return geometry;
  }, [id, paint, finishMode, damage]);

  const windows = useMemo(() => buildGreenhouseGlass(id), [id]);
  const lampCovers = useMemo(() => buildLampCovers(id), [id]);
  const lightRig = useMemo(() => getVehicleLightRig(id), [id]);
  const contactMap = useMemo(() => getContactShadowTexture(), []);

  useEffect(
    () => () => {
      body.dispose();
    },
    [body],
  );
  useEffect(
    () => () => {
      windows.dispose();
    },
    [windows],
  );
  useEffect(
    () => () => {
      lampCovers?.dispose();
    },
    [lampCovers],
  );

  const [w, l] = profiles[id];

  const tailMats = useRef<T.MeshBasicMaterial[]>([]);
  useFrame(() => {
    const isBraking = !!brake?.current;
    const baseHex = isBraking ? "#ff4e3b" : "#b81d22";
    const mult = isBraking ? 2.4 : lightsOn ? 1.25 : 0.45;
    for (const mat of tailMats.current) {
      if (mat) mat.color.set(baseHex).multiplyScalar(mult);
    }
  });

  const headOn = lightsOn && damage <= 65;

  return (
    <group>
      {/* Child 0: Contoured tinted automotive glazing (preserved for cinema/lens.js) */}
      <mesh geometry={windows} material={glazingMat} />

      {/* Child 1: Multi-material hard-surface coachwork + wheels + interior */}
      <mesh
        geometry={body}
        material={coachMaterials}
        castShadow
        receiveShadow
      />

      {/* Flush transparent headlight optical cover lenses */}
      {lampCovers && <mesh geometry={lampCovers} material={lampCoverMat} />}

      {/* Soft grounded ambient-occlusion contact shadow */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.025, 0]}
        scale={[w * 2.28, l * 2.08, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={contactMap}
          color="#0a0c10"
          transparent
          opacity={0.68}
          depthWrite={false}
        />
      </mesh>

      {/* Recessed Headlight Emissive Optics */}
      {lightRig.headlights.map((hl, idx) => (
        <group
          key={`hl-${idx}`}
          position={[hl.x, hl.y, hl.z + damage * 0.001 * l]}
          rotation={[hl.pitch ?? -0.06, hl.yaw ?? 0, 0]}
        >
          {hl.style === "twinRound" && (
            <>
              {[-0.14, 0.11].map((off, bi) => (
                <mesh
                  key={bi}
                  position={[Math.sign(hl.x || 1) * off, 0, -0.04]}
                  rotation-y={Math.PI}
                >
                  <circleGeometry args={[0.056, 16]} />
                  <meshBasicMaterial
                    color={headOn ? "#fff1d4" : "#5e6872"}
                    toneMapped={!headOn}
                  />
                </mesh>
              ))}
            </>
          )}
          {hl.style === "angularBlade" && (
            <mesh position={[0, 0, -0.02]}>
              <boxGeometry args={[hl.w * 0.92, 0.028, 0.018]} />
              <meshBasicMaterial
                color={headOn ? "#eef6ff" : "#5f6c78"}
                toneMapped={!headOn}
              />
            </mesh>
          )}
          {hl.style === "rectClassic" && (
            <mesh position={[0, 0, -0.03]}>
              <boxGeometry args={[hl.w * 0.78, hl.h * 0.62, 0.018]} />
              <meshBasicMaterial
                color={headOn ? "#ffedd0" : "#6c7278"}
                toneMapped={!headOn}
              />
            </mesh>
          )}
          {(hl.style === "rallyRound" || hl.style === "suvRound") && (
            <mesh position={[0, 0, -0.03]} rotation-y={Math.PI}>
              <circleGeometry args={[hl.h * 0.42, 18]} />
              <meshBasicMaterial
                color={headOn ? "#fff0cf" : "#6a7178"}
                toneMapped={!headOn}
              />
            </mesh>
          )}
          {hl.style === "quadChrome" && (
            <>
              {[-0.15, 0.15].map((off, bi) => (
                <mesh
                  key={bi}
                  position={[off, 0, -0.03]}
                  rotation-y={Math.PI}
                >
                  <circleGeometry args={[0.072, 16]} />
                  <meshBasicMaterial
                    color={headOn ? "#ffe9c2" : "#6c7076"}
                    toneMapped={!headOn}
                  />
                </mesh>
              ))}
            </>
          )}
        </group>
      ))}

      {/* Variant-Specific Recessed Taillight Elements */}
      {lightRig.taillights.map((tl, idx) => (
        <group key={`tl-${idx}`} position={[tl.x, tl.y, tl.z]}>
          {tl.style === "twinBar" && (
            <>
              {/* Classic JDM twin sculpted tail lamp bars + outer round accent */}
              {[-1, 1].map((s, si) => (
                <group key={s}>
                  <mesh position={[s * (tl.w * 0.28), 0.025, 0.025]}>
                    <boxGeometry args={[tl.w * 0.34, 0.055, 0.022]} />
                    <meshBasicMaterial
                      ref={(m) => {
                        if (m) tailMats.current[idx * 4 + si] = m;
                      }}
                      color="#b81d22"
                      toneMapped={false}
                    />
                  </mesh>
                  <mesh position={[s * (tl.w * 0.28), -0.048, 0.025]}>
                    <boxGeometry args={[tl.w * 0.34, 0.036, 0.022]} />
                    <meshBasicMaterial
                      ref={(m) => {
                        if (m) tailMats.current[idx * 4 + 2 + si] = m;
                      }}
                      color="#b81d22"
                      toneMapped={false}
                    />
                  </mesh>
                  <mesh position={[s * (tl.w * 0.07), -0.048, 0.026]}>
                    <boxGeometry args={[0.14, 0.032, 0.02]} />
                    <meshStandardMaterial
                      color="#cfd6dc"
                      roughness={0.2}
                      metalness={0.2}
                    />
                  </mesh>
                </group>
              ))}
            </>
          )}
          {tl.style === "supercarLed" && (
            <>
              {[-1, 1].map((s, si) => (
                <mesh key={s} position={[s * (tl.w * 0.33), 0, 0.02]}>
                  <boxGeometry args={[tl.w * 0.28, 0.045, 0.02]} />
                  <meshBasicMaterial
                    ref={(m) => {
                      if (m) tailMats.current[idx * 2 + si] = m;
                    }}
                    color="#c82026"
                    toneMapped={false}
                  />
                </mesh>
              ))}
            </>
          )}
          {(tl.style === "rectSedan" ||
            tl.style === "hatchBlock" ||
            tl.style === "suvVertical" ||
            tl.style === "finRocket") && (
            <mesh position={[0, 0, 0.02]}>
              <boxGeometry args={[tl.w, tl.h, 0.025]} />
              <meshBasicMaterial
                ref={(m) => {
                  if (m) tailMats.current[idx] = m;
                }}
                color="#b81d22"
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

export function Fleet({
  traffic,
  radius,
}: {
  traffic: NpcTraffic;
  radius: number;
}) {
  const coachMaterials = useMemo(() => getAutomotiveMaterials(), []);
  const models = useMemo(
    () => fleet.map((id) => buildVehicleCoach(id, paints[profiles[id][9]], 1)),
    [],
  );
  useEffect(() => () => models.forEach((m) => m.dispose()), [models]);

  const group = useRef<T.Group>(null);
  useFrame(({ camera }) => {
    traffic.getCars().forEach(({ vehicle: v }, i) => {
      const mesh = group.current!.children[i];
      mesh.position.set(v.position.x, v.position.y - 1.4, v.position.z);
      mesh.rotation.y = v.yaw;
      mesh.visible =
        v.position.distanceToSquared(camera.position) <= radius * radius;
    });
  });
  return (
    <group ref={group}>
      {traffic.getCars().map(({ id }) => (
        <mesh
          key={id}
          geometry={models[id % fleet.length]}
          material={coachMaterials}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
