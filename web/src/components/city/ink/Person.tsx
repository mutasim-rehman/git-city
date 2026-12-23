"use client";

import { useEffect, useMemo } from "react";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Profile } from "@/game/post";
import { createSilhouetteProxyGeometry } from "./Contours";

export interface InkWalkerPivots {
  root: T.Group | null;
  torso: T.Group | null;
  head: T.Group | null;
  leftArm: T.Group | null;
  rightArm: T.Group | null;
  leftLeg: T.Group | null;
  rightLeg: T.Group | null;
  satchel: T.Group | null;
}

const SKIN_TONES = ["#a96747", "#eab184", "#6b4338"] as const;
// Preserve coat selector while giving default coat 0 the approved P2 cobalt kurta (#245E99)
const INK_TUNIC_PALETTE = [
  "#245E99", // P2 signature cobalt kurta
  "#2A6F68", // deep teal kameez
  "#9E4138", // terracotta kurta
  "#5D4774", // plum kurta
  "#C78B36", // ochre kurta
] as const;

function makePartKit() {
  const parts: T.BufferGeometry[] = [];
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    hex: string,
    r = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const raw = r
      ? new RoundedBoxGeometry(w, h, d, 2, r)
      : new T.BoxGeometry(w, h, d).toNonIndexed();
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (g.getAttribute("uv")) g.deleteAttribute("uv");
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    const col = new T.Color(hex);
    const count = g.getAttribute("position").count;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) col.toArray(arr, i * 3);
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    parts.push(g);
  };
  const finish = () => {
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    if (!merged) throw new Error("[INK-14] mergeGeometries failed in Person.tsx");
    return merged;
  };
  return { box, finish };
}

function buildTorsoGeo(profile: Profile): T.BufferGeometry {
  const { box, finish } = makePartKit();
  const tunic = INK_TUNIC_PALETTE[profile.coat % INK_TUNIC_PALETTE.length];
  const tunicShade = "#1A4573";
  const collar = "#18395D";
  const strap = "#8A5322";

  // Upper chest & shoulders (narrowed waist under flaring knee-length South Asian cobalt kurta per 05-ASSET-GRAMMAR.md)
  box(0, 0.37, 0, 0.54, 0.56, 0.29, tunic, 0.06);
  // Subtle waist taper into flaring knee-length kurta hem (split side panels for authentic rear read)
  box(0, 0.04, 0, 0.48, 0.22, 0.28, tunic, 0.04);
  box(0, -0.17, 0.015, 0.53, 0.38, 0.32, tunic, 0.04);
  // Subtle collar band & vertical front placket
  box(0, 0.66, 0, 0.26, 0.08, 0.24, collar, 0.02);
  box(0, 0.46, -0.15, 0.07, 0.32, 0.02, tunicShade);
  // Diagonal ochre satchel strap running from left shoulder across back & chest to right hip!
  box(-0.02, 0.28, 0.165, 0.075, 0.72, 0.025, strap, 0.01, 0, 0, -0.52);
  box(-0.02, 0.28, -0.165, 0.075, 0.72, 0.025, strap, 0.01, 0, 0, -0.52);
  // Optional letter bundle when carrying post mail
  if (profile.carrying) {
    box(0.22, 0.08, 0.2, 0.26, 0.18, 0.05, "#FFF3D1", 0.01);
  }
  return finish();
}

function buildHeadGeo(profile: Profile): T.BufferGeometry {
  const { box, finish } = makePartKit();
  const skin = SKIN_TONES[profile.skin % SKIN_TONES.length];
  const hair = "#1D1B22";
  const hairShade = "#292734";

  // Neck & sculpted head with ear silhouettes
  box(0, 0.06, 0, 0.15, 0.13, 0.15, skin, 0.03);
  box(0, 0.27, 0, 0.33, 0.35, 0.33, skin, 0.08);
  // Natural tousled dark hair crown, nape & side volume (approved.png P2/P4/P5 silhouette — NO tall postal cap!)
  box(0, 0.42, 0.025, 0.38, 0.2, 0.37, hair, 0.07);
  box(0.04, 0.49, 0.01, 0.26, 0.11, 0.28, hairShade, 0.05, 0, 0.18, -0.12);
  box(-0.06, 0.47, 0.04, 0.22, 0.1, 0.26, hair, 0.05, 0, -0.15, 0.1);
  box(0, 0.28, 0.145, 0.34, 0.24, 0.12, hair, 0.05);
  for (const s of [-1, 1]) {
    box(0.162 * s, 0.32, 0.035, 0.065, 0.18, 0.22, hair, 0.025);
    // Subtle ears
    box(0.172 * s, 0.24, -0.01, 0.04, 0.08, 0.06, skin, 0.015);
    // Subtle dark eyes on front (-Z)
    box(0.072 * s, 0.28, -0.164, 0.036, 0.045, 0.018, "#171C30");
  }
  return finish();
}

function buildArmGeo(profile: Profile): T.BufferGeometry {
  const { box, finish } = makePartKit();
  const tunic = INK_TUNIC_PALETTE[profile.coat % INK_TUNIC_PALETTE.length];
  const skin = SKIN_TONES[profile.skin % SKIN_TONES.length];
  // Sleeved kurta arm pivoting cleanly at shoulder (0, 0, 0)
  box(0, -0.24, 0, 0.17, 0.5, 0.18, tunic, 0.045);
  box(0, -0.53, 0, 0.14, 0.14, 0.14, skin, 0.04);
  return finish();
}

function buildLegGeo(): T.BufferGeometry {
  const { box, finish } = makePartKit();
  const shalwar = "#EAE0C8";
  const shoe = "#2B2220";
  const sole = "#D9CEB8";
  // Loose pale shalwar trouser leg pivoting cleanly at hip (0, 0, 0)
  box(0, -0.34, 0, 0.22, 0.66, 0.24, shalwar, 0.05);
  // Planted shoe & sole (bottom sits cleanly at y = -0.77 -> hip height 0.77 m!)
  box(0, -0.71, -0.045, 0.19, 0.11, 0.31, shoe, 0.03);
  box(0, -0.76, -0.045, 0.2, 0.035, 0.32, sole, 0.01);
  return finish();
}

function buildSatchelGeo(): T.BufferGeometry {
  const { box, finish } = makePartKit();
  // Warm saffron-ochre messenger bag at right hip (P2/P4/P5 iconic read!)
  box(0, 0, 0, 0.16, 0.32, 0.34, "#D99430", 0.035);
  // Flap & brass buckle
  box(0.03, 0.05, 0, 0.14, 0.18, 0.35, "#BA7520", 0.025);
  box(0.095, -0.03, 0, 0.03, 0.06, 0.07, "#FFF0D6", 0.008);
  return finish();
}

/**
 * INK-14 Named-Pivot Kite Press Walker Rig (replaces indexed children coupling in preview mode).
 * Zero per-frame allocations; hides head cleanly in first-person mode; supports idle, walk,
 * sprint, jump, turn, slope, and seated bus poses with planted feet and zero bag clipping.
 */
export function InkPerson({
  profile,
  pivotsRef,
  firstPerson = false,
}: {
  profile: Profile;
  pivotsRef: React.MutableRefObject<InkWalkerPivots>;
  firstPerson?: boolean;
}) {
  const geos = useMemo(() => {
    const torso = buildTorsoGeo(profile);
    const head = buildHeadGeo(profile);
    const arm = buildArmGeo(profile);
    const leg = buildLegGeo();
    const satchel = buildSatchelGeo();
    const torsoHull = createSilhouetteProxyGeometry(torso, { edgeWeight: 0.75 });
    return { torso, head, arm, leg, satchel, torsoHull };
  }, [profile]);

  const mats = useMemo(() => {
    const body = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.02,
    });
    const hull = new T.MeshBasicMaterial({
      color: "#171C30",
      side: T.BackSide,
    });
    return { body, hull };
  }, []);

  useEffect(() => {
    return () => {
      geos.torso.dispose();
      geos.head.dispose();
      geos.arm.dispose();
      geos.leg.dispose();
      geos.satchel.dispose();
      geos.torsoHull.dispose();
      mats.body.dispose();
      mats.hull.dispose();
    };
  }, [geos, mats]);

  return (
    <group
      name="ink-walker-root"
      ref={(el) => {
        pivotsRef.current.root = el;
      }}
    >
      {/* Pelvis / Torso pivot at hip height y = 0.77 m */}
      <group
        name="ink-walker-torso"
        position={[0, 0.77, 0]}
        ref={(el) => {
          pivotsRef.current.torso = el;
        }}
      >
        <mesh geometry={geos.torso} material={mats.body} castShadow receiveShadow />
        <mesh
          geometry={geos.torsoHull}
          material={mats.hull}
          scale={[1.035, 1.015, 1.045]}
        />

        {/* Head pivot (hidden cleanly in first-person view!) */}
        <group
          name="ink-walker-head"
          position={[0, 0.68, 0]}
          visible={!firstPerson}
          ref={(el) => {
            pivotsRef.current.head = el;
          }}
        >
          <mesh geometry={geos.head} material={mats.body} castShadow />
        </group>

        {/* Left & Right shoulder pivots */}
        <group
          name="ink-walker-left-arm"
          position={[-0.35, 0.56, 0]}
          ref={(el) => {
            pivotsRef.current.leftArm = el;
          }}
        >
          <mesh geometry={geos.arm} material={mats.body} castShadow />
        </group>
        <group
          name="ink-walker-right-arm"
          position={[0.35, 0.56, 0]}
          ref={(el) => {
            pivotsRef.current.rightArm = el;
          }}
        >
          <mesh geometry={geos.arm} material={mats.body} castShadow />
        </group>

        {/* Diagonal shoulder bag resting cleanly beside right hip (zero torso/arm clip!) */}
        <group
          name="ink-walker-satchel"
          position={[0.31, -0.02, 0.1]}
          rotation={[0, 0.14, -0.1]}
          ref={(el) => {
            pivotsRef.current.satchel = el;
          }}
        >
          <mesh geometry={geos.satchel} material={mats.body} castShadow />
        </group>
      </group>

      {/* Left & Right hip pivots at y = 0.77 m (sole hits exact y = 0.0 m!) */}
      <group
        name="ink-walker-left-leg"
        position={[-0.14, 0.77, 0]}
        ref={(el) => {
          pivotsRef.current.leftLeg = el;
        }}
      >
        <mesh geometry={geos.leg} material={mats.body} castShadow />
      </group>
      <group
        name="ink-walker-right-leg"
        position={[0.14, 0.77, 0]}
        ref={(el) => {
          pivotsRef.current.rightLeg = el;
        }}
      >
        <mesh geometry={geos.leg} material={mats.body} castShadow />
      </group>
    </group>
  );
}

/**
 * Deterministic per-frame pose updater using named pivots (zero allocations).
 */
export function updateInkWalkerPose(
  pivots: InkWalkerPivots,
  opts: {
    stridePhase: number;
    speed: number;
    jumpHeight: number;
    seated: boolean;
    slopePitch: number;
    elapsedSec: number;
  },
) {
  const { stridePhase, speed, jumpHeight, seated, slopePitch, elapsedSec } = opts;
  const move01 = Math.min(1, speed / 4.4);
  const sprint01 = Math.max(0, Math.min(1, (speed - 4.4) / 4.6));
  const swing = seated ? 0 : Math.sin(stridePhase) * (0.58 * move01 + 0.24 * sprint01);
  const idleBreath = Math.sin(elapsedSec * 2.2) * 0.015;

  if (pivots.torso) {
    pivots.torso.position.y = (seated ? 0.56 : 0.77) + (seated ? 0 : Math.abs(swing) * 0.045) + idleBreath;
    pivots.torso.rotation.x = seated ? 0.08 : -0.06 * move01 - 0.1 * sprint01 + slopePitch * 0.35;
    pivots.torso.rotation.y = seated ? 0 : Math.sin(stridePhase) * 0.06 * move01;
  }
  if (pivots.leftLeg && pivots.rightLeg) {
    if (seated) {
      pivots.leftLeg.rotation.x = -1.25;
      pivots.rightLeg.rotation.x = -1.25;
    } else if (jumpHeight > 0.08) {
      pivots.leftLeg.rotation.x = -0.45;
      pivots.rightLeg.rotation.x = 0.28;
    } else {
      pivots.leftLeg.rotation.x = swing;
      pivots.rightLeg.rotation.x = -swing;
    }
  }
  if (pivots.leftArm && pivots.rightArm) {
    if (seated) {
      pivots.leftArm.rotation.x = -0.42;
      pivots.rightArm.rotation.x = -0.42;
    } else {
      pivots.leftArm.rotation.x = -swing * 0.82;
      pivots.rightArm.rotation.x = swing * 0.82;
    }
  }
  if (pivots.satchel) {
    // Gentle satchel pendulum lag behind walk stride (zero torso penetration!)
    pivots.satchel.rotation.x = seated ? 0 : -swing * 0.16;
  }
}
