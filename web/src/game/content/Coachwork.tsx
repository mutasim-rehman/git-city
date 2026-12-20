"use client";
import { profiles, fleet } from "./vehicleShapes";
import {
  buildVehicleCoach,
  buildGreenhouseGlass,
  evaluateBodyProfile,
} from "./vehicleBuilder";
import { PALETTE } from "@/lib/city/palette";
import * as T from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { CarVariant } from "./cars";
import type { NpcTraffic } from "../ai/NpcTraffic";

export const paints = [...PALETTE.carPaints];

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

const finish = new T.MeshPhysicalMaterial({
  vertexColors: true,
  clearcoat: 1,
  clearcoatRoughness: 0.065,
  envMapIntensity: 1.55,
});

finish.onBeforeCompile = (shader) => {
  shader.vertexShader =
    "attribute vec3 finish; varying vec3 surfaceFinish;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n surfaceFinish=finish;",
    );
  shader.fragmentShader =
    "varying vec3 surfaceFinish;\n" +
    shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor=surfaceFinish.x;",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "float metalnessFactor=surfaceFinish.y;",
      )
      .replace(
        "#include <lights_physical_fragment>",
        "#include <lights_physical_fragment>\n material.clearcoat*=surfaceFinish.z;",
      );
};

// Soft radial ground ambient-occlusion shadow texture (shared once)
let shadowTexture: T.CanvasTexture | null = null;
function getContactShadowTexture() {
  if (shadowTexture) return shadowTexture;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
  grad.addColorStop(0, "rgba(8, 10, 16, 0.78)");
  grad.addColorStop(0.55, "rgba(8, 10, 16, 0.48)");
  grad.addColorStop(0.85, "rgba(8, 10, 16, 0.14)");
  grad.addColorStop(1, "rgba(8, 10, 16, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  shadowTexture = new T.CanvasTexture(c);
  shadowTexture.needsUpdate = true;
  return shadowTexture;
}

const NOSE_DROP: Record<CarVariant, number> = {
  cm1: 0.72,
  cm3: 0.61,
  cm4: 0.78,
  cm5: 0.76,
  cm6: 0.86,
  cm7: 0.8,
};
const FRONT_TAPER: Record<CarVariant, number> = {
  cm1: 0.86,
  cm3: 0.82,
  cm4: 0.89,
  cm5: 0.88,
  cm6: 0.93,
  cm7: 0.87,
};
const TAIL_HEIGHT: Record<CarVariant, number> = {
  cm1: 0.94,
  cm3: 1.03,
  cm4: 0.95,
  cm5: 0.98,
  cm6: 0.99,
  cm7: 0.92,
};
const REAR_TAPER: Record<CarVariant, number> = {
  cm1: 0.92,
  cm3: 0.96,
  cm4: 0.93,
  cm5: 0.94,
  cm6: 0.96,
  cm7: 0.89,
};

export function Motor({
  id,
  color,
  brake,
  damage = 0,
  lightsOn = true,
}: {
  damage?: number;
  id: CarVariant;
  color?: string;
  brake?: React.RefObject<boolean>;
  lightsOn?: boolean;
}) {
  const paint = color ?? paintOf(id);

  const body = useMemo(() => {
    const geometry = buildVehicleCoach(id, paint, 0);
    if (damage > 0) {
      const vertices = geometry.getAttribute("position");
      const length = profiles[id][1];
      const fAttr = geometry.getAttribute("finish");
      for (let i = 0; i < vertices.count; i++) {
        const z = vertices.getZ(i);
        if (z < -length * 0.74) {
          const x = vertices.getX(i);
          const y = vertices.getY(i);
          const dent = (-z - length * 0.74) * damage * 0.004;
          vertices.setZ(i, z + dent * (1 + 0.24 * Math.sin(x * 5 + y * 4)));
          vertices.setY(i, y + dent * 0.31 * Math.sin(x * 4 - y));
          fAttr.setX(i, Math.min(1, fAttr.getX(i) + dent));
          fAttr.setZ(i, fAttr.getZ(i) * 0.23);
        }
      }
      geometry.computeVertexNormals();
    }
    return geometry;
  }, [id, paint, damage]);

  const windows = useMemo(() => buildGreenhouseGlass(id), [id]);
  const contactMap = useMemo(() => getContactShadowTexture(), []);

  const [w, l] = profiles[id];
  const noseEnv = useMemo(() => evaluateBodyProfile(id, -l * 0.975), [id, l]);
  const tailEnv = useMemo(() => evaluateBodyProfile(id, l * 0.985), [id, l]);
  const noseHalfW = noseEnv.planW;
  const grilleY =
    noseEnv.bottomCenterY + (noseEnv.beltY - noseEnv.bottomCenterY) * 0.42;
  const hlY = grilleY + (noseEnv.beltY - grilleY) * 0.64;
  const hlX = noseHalfW * 0.63;
  const hlW = noseHalfW * 0.42;
  const rearHalfW = tailEnv.planW;
  const tailY =
    tailEnv.bottomCenterY + (tailEnv.beltY - tailEnv.bottomCenterY) * 0.62;

  const tail = useRef<T.MeshBasicMaterial>(null);
  useFrame(() => {
    if (tail.current) {
      tail.current.color
        .set(brake?.current ? "#ff5b45" : "#c81820")
        .multiplyScalar(brake?.current ? 2.8 : 1.35);
    }
  });

  const drlColor =
    damage > 65 ? "#4a4340" : lightsOn ? "#fff2d6" : "#8b96a3";

  return (
    <group>
      {/* Child 0: Curved tinted automotive glass */}
      <mesh geometry={windows}>
        <meshPhysicalMaterial
          color="#13222e"
          metalness={0.14}
          roughness={0.055}
          clearcoat={1.0}
          clearcoatRoughness={0.04}
          envMapIntensity={1.95}
          transparent
          depthWrite={false}
          opacity={0.74}
        />
      </mesh>

      {/* Child 1: Sculpted coachwork + wheels + interior */}
      <mesh geometry={body} material={finish} castShadow receiveShadow />

      {/* Soft grounded ambient-occlusion contact shadow */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.045, 0]}
        scale={[w * 2.45, l * 2.15, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={contactMap}
          color="#0a0c12"
          transparent
          opacity={0.82}
          depthWrite={false}
        />
      </mesh>

      {/* Recessed sleek LED rear light bar + twin brake elements */}
      <mesh position={[0, tailY, l + 0.042]}>
        <boxGeometry args={[rearHalfW * 1.44, 0.048, 0.022]} />
        <meshBasicMaterial ref={tail} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* Sculpted LED DRL signature blade + recessed projector lenses */}
          <group
            position={[s * hlX, hlY, -l - 0.052 + damage * 0.001 * l]}
            rotation-x={-0.1}
            rotation-y={s * -0.1}
          >
            <mesh position={[0, -0.068, -0.006]}>
              <boxGeometry args={[hlW * 0.88, 0.024, 0.014]} />
              <meshBasicMaterial
                color={drlColor}
                toneMapped={!lightsOn || damage > 65}
              />
            </mesh>
            {lightsOn && damage <= 65 && (
              <>
                <mesh position={[-hlW * 0.24, 0.008, -0.004]}>
                  <circleGeometry args={[0.042, 14]} />
                  <meshBasicMaterial color="#fff3d6" toneMapped={false} />
                </mesh>
                <mesh position={[hlW * 0.19, 0.008, -0.004]}>
                  <circleGeometry args={[0.042, 14]} />
                  <meshBasicMaterial color="#fff3d6" toneMapped={false} />
                </mesh>
              </>
            )}
          </group>

          {/* Subtle recessed clear reverse light slit in rear cluster */}
          <mesh position={[s * (rearHalfW * 0.42), tailY - 0.062, l + 0.04]}>
            <boxGeometry args={[rearHalfW * 0.2, 0.026, 0.02]} />
            <meshStandardMaterial
              color="#cfd6dc"
              roughness={0.18}
              metalness={0.4}
            />
          </mesh>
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
  const models = useMemo(
    () => fleet.map((id) => buildVehicleCoach(id, paints[profiles[id][9]], 1)),
    [],
  );
  // A fixed fleet of at most 20 cars shares six geometries. The same pose is
  // used by the narrow phase, avoidance, camera clipping and presentation.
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
          material={finish}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
