"use client";
import { profiles, fleet } from "./vehicleShapes";
import {
  buildVehicleCoach,
  buildGreenhouseGlass,
  buildLampCovers,
  getVehicleLightRig,
} from "./vehicleBuilder";
import { CarAssembler } from "./autoGeometry";
import { MAT } from "./automotiveMaterials";
import {
  getAutomotiveMaterials,
  getGlazingMaterial,
  getLampCoverMaterial,
  type PaintFinishMode,
} from "./automotiveMaterials";
import {wheelRig} from "./WheelRig";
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
  mechanical,
  ride,
  crush,
  lightsOn = true,
}: {
  damage?: number;
  ride?: import("../physics/Ride").Ride;
  mechanical?: import("../physics/Impact").DamageState;
  crush?: import("../physics/Impact").Crush;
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
      const [width,length,belt]=profiles[id];
      const [nose,boot,left,right]=crush??[damage,0,0,0];
      for (let i = 0; i < vertices.count; i++) {
        const x=vertices.getX(i), y=vertices.getY(i), z=vertices.getZ(i);
        const end=Math.max(0,Math.abs(z)-length*.74)*(z<0?nose:boot)*.004;
        const side=Math.max(0,Math.abs(x)-width*.72)*(x<0?left:right)*.006
          *T.MathUtils.smoothstep(y,.48,1.2)*(1-T.MathUtils.smoothstep(y,belt,belt+.34));
        const wheel=mechanical?.wheels[(x>0?1:0)+(z>0?2:0)]??0;
        if(wheel>0 && y<belt && Math.abs(x)>width*.65 && Math.abs(Math.abs(z)-length*.61)<1.05)
          vertices.setY(i,y+wheel*.0025*(Math.abs(x)-width*.65));
        if (end+side>0) {
          const dent=end+side;
          vertices.setX(i,x-Math.sign(x)*side*(1+.2*Math.sin(z*4+y)));
          vertices.setZ(i,z-Math.sign(z)*end*(1+.24*Math.sin(x*5+y*4)));
          vertices.setY(i,y+dent*.31*Math.sin(x*4-y));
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
  }, [id, paint, finishMode, damage, crush, mechanical]);

  const rig=useMemo(()=>ride?wheelRig(body,coachMaterials):undefined,[body,coachMaterials,ride]);
  useEffect(()=>()=>{rig?.mesh.skeleton.dispose()},[rig]);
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

  const cracks=useMemo(()=>{
    if(!mechanical||mechanical.glass<5)return null;
    const [, ,belt,roof,foot,header]=profiles[id];
    const lines:number[]=[];
    for(let i=0;i<Math.min(12,3+mechanical.glass/4);i++){
      const a=i*2.4,r=.18+(i%4)*.076;
      for(const t of [0,.58,.58,1]){
        const v=.43+Math.cos(a)*r*t;
        lines.push(-.44+Math.sin(a)*r*t*1.8+(t===.58 ? .06:0),belt+(roof-belt)*v,foot+(header-foot)*v-.075);
      }
    }
    return new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(lines,3));
  },[mechanical,id]);
  const tailMats = useRef<T.MeshBasicMaterial[]>([]);
  useFrame(() => {
    if(ride&&rig)rig.update(ride,mechanical?.wheels);
    const isBraking = !!brake?.current;
    const baseHex = isBraking ? "#ff4e3b" : "#b81d22";
    const mult = isBraking ? 2.4 : lightsOn ? 1.25 : 0.45;
    for (const mat of tailMats.current) {
      if (mat) mat.color.set(baseHex).multiplyScalar(mult);
    }
  });

  const headOn = lightsOn && (crush?.[0]??damage) <= 65;

  return (
    <group>
      {/* Child 0: Contoured tinted automotive glazing (preserved for cinema/lens.js) */}
      <mesh geometry={windows} material={glazingMat} />

      {/* Child 1: Multi-material hard-surface coachwork + wheels + interior */}
      {rig?<primitive object={rig.mesh}/>:<mesh geometry={body} material={coachMaterials} castShadow receiveShadow/>}

      {cracks&&<lineSegments geometry={cracks}><lineBasicMaterial transparent opacity={.72} color="#dae6ea"/></lineSegments>}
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
          key={`hl-${idx}`} visible={(mechanical?.wheels[hl.x<0?0:1]??0)<38}
          position={[hl.x, hl.y, hl.z + (crush?.[0]??damage) * 0.001 * l]}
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
        <group key={`tl-${idx}`} visible={(crush?.[1]??0)<58 && (mechanical?.wheels[tl.x<0?2:3]??0)<43} position={[tl.x, tl.y, tl.z]}>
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

function buildServiceVehicle(kind: "ambulance" | "police" | "delivery" | "truck" | "construction" | "scooter"): T.BufferGeometry {
  const asm = new CarAssembler();
  const addWheels = (wx: number, zf: number, zr: number, r: number, w: number) => {
    for (const sx of [-1, 1]) {
      for (const z of [zf, zr]) {
        const tire = new T.CylinderGeometry(r, r, w, 12);
        tire.rotateZ(Math.PI / 2);
        asm.add(tire, "#1b1e23", MAT.RUBBER, sx * wx, r, z);
        tire.dispose();
        const rim = new T.CylinderGeometry(r * 0.56, r * 0.56, w + 0.04, 10);
        rim.rotateZ(Math.PI / 2);
        asm.add(rim, "#adb6bf", MAT.ALUMINUM, sx * wx, r, z);
        rim.dispose();
      }
    }
  };

  if (kind === "ambulance") {
    addWheels(1.22, -2.1, 2.0, 0.56, 0.42);
    asm.chamferBox(0, 1.0, -2.0, 2.45, 1.0, 2.2, 0.1, "#f2f5f8", MAT.PAINT_GLOSS); // Cab nose
    asm.chamferBox(0, 1.9, -1.35, 2.38, 0.95, 1.35, 0.08, "#223442", MAT.GLASS_DARK); // Windshield
    asm.chamferBox(0, 1.72, 1.05, 2.6, 2.25, 4.15, 0.1, "#f4f7fa", MAT.PAINT_GLOSS); // Medical box
    asm.box(0, 1.25, 1.05, 2.66, 0.36, 4.2, "#dc2626", MAT.PAINT_SATIN); // Crimson stripe
    asm.box(0, 1.9, 1.05, 2.66, 0.8, 0.25, "#dc2626", MAT.PAINT_SATIN); // Cross V
    asm.box(0, 1.9, 1.05, 2.66, 0.25, 0.8, "#dc2626", MAT.PAINT_SATIN); // Cross H
    asm.box(-0.45, 2.98, -1.2, 0.65, 0.22, 0.36, "#ef4444", MAT.LAMP_LENS); // Red beacon
    asm.box(0.45, 2.98, -1.2, 0.65, 0.22, 0.36, "#38bdf8", MAT.LAMP_LENS); // Blue beacon
    asm.box(0, 0.52, -3.05, 2.4, 0.28, 0.3, "#2a3038", MAT.PLASTIC);
    asm.box(0, 0.95, -3.12, 1.95, 0.28, 0.12, "#fff1c7", MAT.LAMP_LENS);
    return asm.build();
  }

  if (kind === "police") {
    addWheels(1.16, -1.8, 1.75, 0.52, 0.38);
    asm.chamferBox(0, 0.95, 0, 2.35, 0.88, 5.45, 0.1, "#1e3a5f", MAT.PAINT_GLOSS); // Navy body
    asm.chamferBox(0, 1.0, 0, 2.38, 0.78, 2.2, 0.08, "#f3f6fa", MAT.PAINT_GLOSS); // White doors
    asm.chamferBox(0, 1.65, 0.1, 2.02, 0.72, 2.55, 0.08, "#f3f6fa", MAT.PAINT_GLOSS); // White roof
    asm.box(0, 1.56, 0.1, 2.06, 0.52, 2.32, "#1c2c38", MAT.GLASS_DARK); // Cabin glass
    asm.box(-0.38, 2.12, 0.1, 0.6, 0.18, 0.34, "#ef4444", MAT.LAMP_LENS); // Lightbar red
    asm.box(0.38, 2.12, 0.1, 0.6, 0.18, 0.34, "#38bdf8", MAT.LAMP_LENS); // Lightbar blue
    asm.box(0, 0.72, -2.85, 1.2, 0.55, 0.26, "#1f252c", MAT.PLASTIC); // Push bar
    asm.box(0, 0.95, -2.74, 1.95, 0.24, 0.1, "#fff1c7", MAT.LAMP_LENS);
    return asm.build();
  }

  if (kind === "delivery") {
    addWheels(1.22, -2.0, 2.0, 0.54, 0.4);
    asm.chamferBox(0, 1.12, -2.05, 2.4, 1.25, 1.85, 0.1, "#e2e6ea", MAT.PAINT_SATIN); // Van cab
    asm.box(0, 1.65, -2.1, 2.25, 0.75, 1.45, "#233442", MAT.GLASS_DARK);
    asm.chamferBox(0, 1.82, 0.85, 2.65, 2.45, 4.25, 0.08, "#ebe4d6", MAT.PAINT_SATIN); // Cargo box
    asm.box(0, 1.82, 0.85, 2.7, 0.42, 3.6, "#2c7a7b", MAT.PAINT_SATIN); // Delivery livery stripe
    asm.box(0, 0.52, -2.98, 2.4, 0.3, 0.26, "#2c323b", MAT.PLASTIC);
    return asm.build();
  }

  if (kind === "truck" || kind === "construction") {
    addWheels(1.36, -2.5, 2.1, 0.66, 0.48);
    const cabCol = kind === "construction" ? "#eab308" : "#8f3b2e";
    const cargoCol = kind === "construction" ? "#c28f32" : "#355d72";
    asm.chamferBox(0, 1.65, -2.55, 2.7, 2.1, 2.0, 0.12, cabCol, MAT.PAINT_SATIN); // Forward truck cab
    asm.box(0, 2.05, -2.85, 2.48, 0.9, 1.2, "#1f2e3a", MAT.GLASS_DARK);
    asm.box(0, 0.92, 0.85, 2.75, 0.42, 4.9, "#343b45", MAT.PLASTIC); // Steel chassis
    asm.chamferBox(0, 2.15, 0.95, 2.82, 2.15, 4.7, 0.08, cargoCol, MAT.PAINT_SATIN); // Cargo/dump bed
    if (kind === "construction") {
      asm.box(0, 2.8, -2.4, 0.5, 0.22, 0.5, "#f97316", MAT.LAMP_LENS); // Amber warning beacon
    }
    return asm.build();
  }

  // Urban Scooter / Motorcycle with Stylized Rider Silhouette!
  for (const z of [-1.05, 1.05]) {
    const tire = new T.CylinderGeometry(0.42, 0.42, 0.22, 12);
    tire.rotateZ(Math.PI / 2);
    asm.add(tire, "#1b1e23", MAT.RUBBER, 0, 0.42, z);
    tire.dispose();
  }
  asm.chamferBox(0, 0.72, 0.05, 0.58, 0.56, 2.05, 0.08, "#2b7a78", MAT.PAINT_GLOSS); // Scooter fairing
  asm.box(0, 1.18, -0.78, 0.72, 0.12, 0.14, "#cfd6de", MAT.CHROME); // Handlebars
  asm.box(0, 1.15, -0.95, 0.26, 0.24, 0.12, "#fff2c6", MAT.LAMP_LENS); // Headlamp
  // Stylized rider + helmet
  asm.box(0, 1.38, 0.18, 0.56, 0.72, 0.42, "#35495e", MAT.FABRIC);
  asm.chamferBox(0, 1.98, 0.14, 0.44, 0.44, 0.46, 0.1, "#e63946", MAT.PAINT_GLOSS);
  return asm.build();
}

export function Fleet({
  traffic,
  radius,
}: {
  traffic: NpcTraffic;
  radius: number;
}) {
  const coachMaterials = useMemo(() => getAutomotiveMaterials(), []);
  const models = useMemo(() => {
    const cars = fleet.map((id) => buildVehicleCoach(id, paints[profiles[id][9]], 1));
    const service = {
      ambulance: buildServiceVehicle("ambulance"),
      police: buildServiceVehicle("police"),
      delivery: buildServiceVehicle("delivery"),
      truck: buildServiceVehicle("truck"),
      construction: buildServiceVehicle("construction"),
      scooter: buildServiceVehicle("scooter"),
    };
    return { cars, service };
  }, []);
  useEffect(
    () => () => {
      models.cars.forEach((m) => m.dispose());
      Object.values(models.service).forEach((m) => m.dispose());
    },
    [models],
  );

  const group = useRef<T.Group>(null);
  useFrame(({ camera }) => {
    traffic.getCars().forEach(({ vehicle: v, active, pitch, damage }, i) => {
      const mesh = group.current!.children[i];
      if (!mesh) return;
      mesh.visible =
        active && v.position.distanceToSquared(camera.position) <= radius * radius;
      if (!mesh.visible) return;
      mesh.position.set(v.position.x, v.position.y - 1.4, v.position.z);
      mesh.rotation.set(pitch, v.yaw, -damage*.0008, "YXZ");
      mesh.scale.z=1-damage*.0011;
    });
  });
  return (
    <group ref={group}>
      {traffic.getCars().map(({ id, role, profile }) => (
        <mesh
          key={id}
          geometry={role === "private" || role === "taxi"
            ? models.cars[fleet.indexOf(profile.model as CarVariant)]
            : models.service[role]}
          material={coachMaterials}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
