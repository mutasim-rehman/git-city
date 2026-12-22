"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import {
  Motor,
  paints,
  paintOf,
  savedPaintOf,
  type PaintFinishMode,
} from "@/game/content/Coachwork";
import type { InkMode } from "@/components/city/ink/Mode";
import { INK_REFERENCE_COUPE_YELLOW } from "@/components/city/ink/Coupe";
import { getVehicleLightRig } from "@/game/content/vehicleBuilder";
import { DuskReflections } from "@/components/city/Festival";
import { profiles } from "@/game/content/vehicleShapes";
import {
  CAR_VARIANTS,
  getGameCarConfig,
  streetTuning,
  type CarVariant,
} from "@/game/content/cars";

const notes: Record<CarVariant, string> = {
  cm1: "A tight turn and a quick getaway. Built for threading the old market lanes.",
  cm3: "Long gears and a wide turning circle. Give it the whole waterfront.",
  cm4: "Room for the night shift. A steady hand through stop-and-go traffic.",
  cm5: "The lightest car in the workshop. Flick it through the hairpins above Azure.",
  cm6: "Tall stance, heavy chassis. Leave room to brake on the descent from Snowcap.",
  cm7: "Chrome fins and a low rumble. Take the coast road at sundown.",
};
const views = ["Exterior", "Wheels", "Cockpit", "Tail"];
const FINISH_MODES: PaintFinishMode[] = ["gloss", "satin", "matte"];

/** Procedural honed architectural terrazzo/concrete floor with expansion joints & subtle aggregate */
function createStudioConcreteMaps() {
  const size = 512;
  const albedo = document.createElement("canvas");
  albedo.width = albedo.height = size;
  const ctx = albedo.getContext("2d")!;

  const rough = document.createElement("canvas");
  rough.width = rough.height = size;
  const rctx = rough.getContext("2d")!;

  ctx.fillStyle = "#525861";
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = "#cecece";
  rctx.fillRect(0, 0, size, size);

  let seed = 4219;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  // Soft honed trowel clouds & stone variation
  for (let i = 0; i < 380; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 18 + rand() * 64;
    const v = 72 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.14)`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const rv = 182 + Math.floor(rand() * 48);
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.22)`;
    rctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  // Fine mineral terrazzo flecks
  for (let i = 0; i < 2600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const l = 64 + Math.floor(rand() * 42);
    ctx.fillStyle = `rgba(${l},${l + 1},${l + 3},0.28)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Precision architectural slab expansion joints
  ctx.strokeStyle = "rgba(28, 32, 38, 0.68)";
  ctx.lineWidth = 3;
  rctx.strokeStyle = "#f2f2f2";
  rctx.lineWidth = 4;
  for (const pos of [0, size / 2]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();

    rctx.beginPath();
    rctx.moveTo(pos, 0);
    rctx.lineTo(pos, size);
    rctx.moveTo(0, pos);
    rctx.lineTo(size, pos);
    rctx.stroke();
  }

  const colorMap = new T.CanvasTexture(albedo);
  colorMap.colorSpace = T.SRGBColorSpace;
  colorMap.wrapS = colorMap.wrapT = T.RepeatWrapping;
  colorMap.repeat.set(7, 7);
  colorMap.anisotropy = 8;

  const roughMap = new T.CanvasTexture(rough);
  roughMap.wrapS = roughMap.wrapT = T.RepeatWrapping;
  roughMap.repeat.set(7, 7);
  roughMap.anisotropy = 4;

  return { colorMap, roughMap };
}

/** Branded architectural signage texture for the Northstar Motor Club gallery wall */
function createClubSignageTexture() {
  const w = 1024,
    h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#1d222a";
  ctx.fillRect(0, 0, w, h);

  // Subtle brushed anodized framing border
  ctx.strokeStyle = "rgba(196, 158, 98, 0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Four-point Northstar compass star emblem
  ctx.fillStyle = "#d9b06a";
  const cx = 112,
    cy = 128;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 42);
  ctx.lineTo(cx + 11, cy - 11);
  ctx.lineTo(cx + 42, cy);
  ctx.lineTo(cx + 11, cy + 11);
  ctx.lineTo(cx, cy + 42);
  ctx.lineTo(cx - 11, cy + 11);
  ctx.lineTo(cx - 42, cy);
  ctx.lineTo(cx - 11, cy - 11);
  ctx.closePath();
  ctx.fill();

  // Crisp architectural typography
  ctx.fillStyle = "#f2ece1";
  ctx.font = "700 58px Arial, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("NORTHSTAR MOTOR CLUB", 180, 108);

  ctx.fillStyle = "#c8a464";
  ctx.font = "600 24px monospace";
  ctx.fillText("COACHWORK ATELIER  ·  ISLAMABAD  ·  EST. 1958", 184, 168);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Architectural automotive technical blueprint board texture for gallery frames */
function createBlueprintTexture(variant: "coupe" | "chassis") {
  const w = 512,
    h = 320;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#1b2430";
  ctx.fillRect(0, 0, w, h);

  // Fine technical drafting grid
  ctx.strokeStyle = "rgba(165, 194, 222, 0.12)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(228, 214, 188, 0.78)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  if (variant === "coupe") {
    // Crisp side-elevation coupe silhouette drawing
    ctx.beginPath();
    ctx.moveTo(64, 206);
    ctx.lineTo(94, 166);
    ctx.lineTo(188, 154);
    ctx.lineTo(248, 108);
    ctx.lineTo(346, 108);
    ctx.lineTo(408, 152);
    ctx.lineTo(448, 158);
    ctx.lineTo(448, 206);
    ctx.closePath();
    ctx.stroke();
    // Wheels & dimension callout lines
    for (const wx of [146, 368]) {
      ctx.beginPath();
      ctx.arc(wx, 206, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wx, 206, 19, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(217, 176, 106, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(146, 258);
    ctx.lineTo(368, 258);
    ctx.stroke();
  } else {
    // Plan-view chassis & suspension layout
    ctx.strokeRect(108, 86, 296, 148);
    ctx.strokeStyle = "rgba(217, 176, 106, 0.75)";
    ctx.beginPath();
    ctx.moveTo(154, 72);
    ctx.lineTo(154, 248);
    ctx.moveTo(358, 72);
    ctx.lineTo(358, 248);
    ctx.moveTo(154, 160);
    ctx.lineTo(358, 160);
    ctx.stroke();
    for (const wx of [154, 358]) {
      for (const wy of [74, 246]) {
        ctx.strokeRect(wx - 22, wy - 10, 44, 20);
      }
    }
  }

  ctx.fillStyle = "rgba(230, 218, 194, 0.72)";
  ctx.font = "600 13px monospace";
  ctx.fillText(
    variant === "coupe"
      ? "FIG 01 · COACHWORK ELEVATION · SCALE 1:18"
      : "FIG 02 · CHASSIS & TRACK GEOMETRY · MARGALLA SPEC",
    28,
    42,
  );

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Subtle architectural horizon vista outside the studio clerestory curtain wall */
function createVistaTexture() {
  const w = 1024,
    h = 384;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#2f3c4e");
  grad.addColorStop(0.45, "#556478");
  grad.addColorStop(0.76, "#88919c");
  grad.addColorStop(0.92, "#b89c82");
  grad.addColorStop(1, "#4e535b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const layers = [
    { base: 238, amp: 54, freq: 0.008, color: "#445060" },
    { base: 274, amp: 34, freq: 0.013, color: "#343e4b" },
    { base: 308, amp: 20, freq: 0.019, color: "#272e38" },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const y =
        L.base -
        Math.abs(Math.sin(x * L.freq + 1.2)) * L.amp -
        Math.sin(x * L.freq * 2.7) * (L.amp * 0.35);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/** Structural Steel H-Column (flanges + web + bolted anchor base plate) */
function SteelHColumn({
  position,
  height = 10.2,
}: {
  position: [number, number, number];
  height?: number;
}) {
  const steel = "#232830";
  return (
    <group position={position}>
      <mesh position={[0, height * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, height, 0.54]} />
        <meshStandardMaterial color={steel} roughness={0.54} metalness={0.72} />
      </mesh>
      {[-0.27, 0.27].map((fz) => (
        <mesh key={fz} position={[0, height * 0.5, fz]} castShadow receiveShadow>
          <boxGeometry args={[0.48, height, 0.08]} />
          <meshStandardMaterial color={steel} roughness={0.48} metalness={0.76} />
        </mesh>
      ))}
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[0.72, 0.28, 0.8]} />
        <meshStandardMaterial color="#1a1e24" roughness={0.6} metalness={0.68} />
      </mesh>
    </group>
  );
}

/**
 * Northstar Motor Club — Cinema-Ready Architectural Showroom & Coachwork Atelier
 * Features:
 * - Honed terrazzo/concrete flooring with flush basalt turntable, brass & steel rings
 * - Branded "NORTHSTAR MOTOR CLUB" architectural gallery signage & technical blueprints
 * - Glazed architectural Design Lounge partition (left wing) for multi-room depth
 * - Cantilevered rear mezzanine gallery overlooking the Margalla twilight curtain wall
 * - Precision Italian workshop cabinet bank, two-post hydraulic lift & alloy stand (right wing)
 * - Exposed structural steel Pratt ceiling trusses, acoustic oak baffles & overhead softbox rig
 */
function AtelierArchitecture() {
  const floorMaps = useMemo(() => createStudioConcreteMaps(), []);
  const vistaMap = useMemo(() => createVistaTexture(), []);
  const signMap = useMemo(() => createClubSignageTexture(), []);
  const bpCoupe = useMemo(() => createBlueprintTexture("coupe"), []);
  const bpChassis = useMemo(() => createBlueprintTexture("chassis"), []);

  useEffect(
    () => () => {
      floorMaps.colorMap.dispose();
      floorMaps.roughMap.dispose();
      vistaMap.dispose();
      signMap.dispose();
      bpCoupe.dispose();
      bpChassis.dispose();
    },
    [floorMaps, vistaMap, signMap, bpCoupe, bpChassis],
  );

  const wallConcrete = "#4d545e";
  const panelConcrete = "#5c6470";
  const revealDark = "#1f232a";
  const steel = "#242931";
  const aluminum = "#9aa3ad";
  const brass = "#be985e";
  const oak = "#73563d";

  return (
    <group>
      {/* ── Honed Matte Architectural Concrete & Terrazzo Floor ── */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[68, 68]} />
        <meshStandardMaterial
          map={floorMaps.colorMap}
          roughnessMap={floorMaps.roughMap}
          roughness={0.84}
          metalness={0.04}
          envMapIntensity={0.38}
        />
      </mesh>

      {/* ── Flush Precision Basalt Turntable Plinth with Inlaid Brass/Steel Rings & Degree Ticks ── */}
      <group position={[0, 0.004, 0]}>
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[6.15, 96]} />
          <meshStandardMaterial
            color="#3f454e"
            roughnessMap={floorMaps.roughMap}
            roughness={0.86}
            metalness={0.04}
            envMapIntensity={0.32}
          />
        </mesh>
        {/* Outer inlaid brushed-brass gallery ring */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.004}>
          <ringGeometry args={[6.13, 6.23, 96]} />
          <meshStandardMaterial color={brass} roughness={0.34} metalness={0.85} />
        </mesh>
        {/* Inner brushed-steel precision index ring */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.003}>
          <ringGeometry args={[5.78, 5.82, 96]} />
          <meshStandardMaterial color={aluminum} roughness={0.4} metalness={0.8} />
        </mesh>
        {/* 24 subtle architectural degree tick inlays around the turntable perimeter */}
        {Array.from({ length: 24 }, (_, k) => {
          const ang = (k * Math.PI * 2) / 24;
          const major = k % 6 === 0;
          return (
            <mesh
              key={k}
              position={[Math.sin(ang) * 5.97, 0.004, Math.cos(ang) * 5.97]}
              rotation={[-Math.PI / 2, 0, -ang]}
            >
              <planeGeometry args={[major ? 0.055 : 0.024, major ? 0.24 : 0.14]} />
              <meshStandardMaterial
                color={major ? brass : aluminum}
                roughness={0.38}
                metalness={0.82}
              />
            </mesh>
          );
        })}
      </group>

      {/* ── Flush Stainless Studio Drainage Trenches & Recessed Floor Power Boxes ── */}
      {[-9.6, 9.6].map((x) => (
        <group key={x} position={[x, 0.004, 0]}>
          <mesh rotation-x={-Math.PI / 2}>
            <planeGeometry args={[0.28, 34]} />
            <meshStandardMaterial color="#1e2229" roughness={0.68} metalness={0.5} />
          </mesh>
          {Array.from({ length: 30 }, (_, k) => (
            <mesh key={k} position={[0, 0.004, -14.5 + k * 1.0]}>
              <boxGeometry args={[0.24, 0.01, 0.12]} />
              <meshStandardMaterial color="#808892" roughness={0.4} metalness={0.8} />
            </mesh>
          ))}
        </group>
      ))}

      {/* ── RIGHT WING (+X = 16.5): Branded Feature Wall, Oak Acoustic Slats, Workshop Cabinets & Hydraulic Lift ── */}
      <group>
        {/* Backing wall creating shadow-gap reveals */}
        <mesh position={[16.82, 5.2, 0]} receiveShadow>
          <boxGeometry args={[0.4, 10.6, 38]} />
          <meshStandardMaterial color={revealDark} roughness={0.88} />
        </mesh>
        {/* Lower concrete plinth & brushed aluminum datum rail */}
        <mesh position={[16.54, 0.65, 0]} receiveShadow>
          <boxGeometry args={[0.22, 1.3, 37.5]} />
          <meshStandardMaterial color="#383e47" roughness={0.82} />
        </mesh>
        <mesh position={[16.41, 1.32, 0]}>
          <boxGeometry args={[0.04, 0.055, 37.2]} />
          <meshStandardMaterial color={brass} roughness={0.34} metalness={0.84} />
        </mesh>

        {/* Modular precast architectural concrete panels */}
        {[-14, -9.5, -5, -0.5, 4, 8.5, 13].map((pz, idx) => (
          <mesh key={pz} position={[16.55, 5.8, pz]} receiveShadow>
            <boxGeometry args={[0.18, 8.8, 4.28]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? panelConcrete : wallConcrete}
              roughness={0.84}
              metalness={0.04}
            />
          </mesh>
        ))}

        {/* Fluted Warm Oak Acoustic Feature Bay + Branded NORTHSTAR MOTOR CLUB Signage Plaque */}
        <group position={[16.36, 4.8, 0]}>
          <mesh position={[0.08, 0, 0]}>
            <boxGeometry args={[0.08, 7.0, 9.6]} />
            <meshStandardMaterial color="#1d2128" roughness={0.9} />
          </mesh>
          {Array.from({ length: 20 }, (_, sl) => (
            <mesh key={sl} position={[-0.02, 0, -4.56 + sl * 0.48]}>
              <boxGeometry args={[0.14, 6.8, 0.2]} />
              <meshStandardMaterial color={oak} roughness={0.72} metalness={0.04} />
            </mesh>
          ))}
          {/* Illuminated Branded Northstar Motor Club Architectural Wall Sign */}
          <mesh position={[-0.14, 1.15, 0]} rotation-y={-Math.PI / 2}>
            <boxGeometry args={[7.2, 1.8, 0.1]} />
            <meshStandardMaterial color={steel} roughness={0.44} metalness={0.76} />
          </mesh>
          <mesh position={[-0.2, 1.15, 0]} rotation-y={-Math.PI / 2}>
            <planeGeometry args={[7.0, 1.72]} />
            <meshStandardMaterial
              map={signMap}
              emissiveMap={signMap}
              emissive="#ffffff"
              emissiveIntensity={0.28}
              roughness={0.42}
              metalness={0.25}
            />
          </mesh>
          {/* Warm linear architectural wall-washer bar above signage */}
          <mesh position={[-0.24, 2.28, 0]}>
            <boxGeometry args={[0.12, 0.06, 7.2]} />
            <meshStandardMaterial color={steel} roughness={0.45} metalness={0.75} />
          </mesh>
          <mesh position={[-0.24, 2.24, 0]} rotation-x={Math.PI / 2}>
            <planeGeometry args={[0.08, 7.0]} />
            <meshBasicMaterial color="#ffe8c4" />
          </mesh>
        </group>

        {/* Modular Italian Atelier Workshop Cabinet Bank & Oak Workbench (Right Front Bay) */}
        <group position={[14.9, 0, -6.2]}>
          {/* Lower matte charcoal drawer modules */}
          <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 1.16, 6.4]} />
            <meshStandardMaterial color="#242931" roughness={0.52} metalness={0.48} />
          </mesh>
          {/* Warm oak butcher-block worktop */}
          <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.24, 0.08, 6.52]} />
            <meshStandardMaterial color="#9e7852" roughness={0.62} metalness={0.04} />
          </mesh>
          {/* Brushed aluminum drawer handles across 3 cabinet bays */}
          {[-2.1, 0, 2.1].map((bz) =>
            [0.32, 0.56, 0.8, 1.0].map((by) => (
              <mesh key={`${bz}-${by}`} position={[-0.59, by, bz]}>
                <boxGeometry args={[0.04, 0.032, 1.68]} />
                <meshStandardMaterial color={aluminum} roughness={0.28} metalness={0.86} />
              </mesh>
            )),
          )}
          {/* Upper wall-mounted matte charcoal storage cabinets + under-cabinet LED task strip */}
          <mesh position={[0.22, 3.0, 0]}>
            <boxGeometry args={[0.72, 0.96, 6.4]} />
            <meshStandardMaterial color="#242931" roughness={0.52} metalness={0.48} />
          </mesh>
          <mesh position={[0.08, 2.51, 0]} rotation-x={Math.PI / 2}>
            <planeGeometry args={[0.14, 6.1]} />
            <meshBasicMaterial color="#fff0d6" />
          </mesh>
          {/* Brushed steel backsplash & precision tool bar */}
          <mesh position={[0.52, 1.88, 0]}>
            <boxGeometry args={[0.04, 1.24, 6.2]} />
            <meshStandardMaterial color="#606872" roughness={0.42} metalness={0.78} />
          </mesh>
        </group>

        {/* Precision Asymmetric Two-Post Hydraulic Lift (Right Rear Service Bay) */}
        <group position={[12.8, 0, 8.2]}>
          {[-2.6, 2.6].map((lz) => (
            <group key={lz} position={[0, 0, lz]}>
              <mesh position={[0, 2.55, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.42, 5.1, 0.44]} />
                <meshStandardMaterial color="#2a313c" roughness={0.46} metalness={0.68} />
              </mesh>
              {/* Bolted steel floor anchor plate */}
              <mesh position={[0, 0.06, 0]}>
                <boxGeometry args={[0.84, 0.12, 0.84]} />
                <meshStandardMaterial color={steel} roughness={0.5} metalness={0.74} />
              </mesh>
              {/* Brass-accented hydraulic lift carriage & telescoping swing arm */}
              <mesh position={[-0.32, 0.72, 0]}>
                <boxGeometry args={[0.52, 0.62, 0.5]} />
                <meshStandardMaterial color={brass} roughness={0.38} metalness={0.76} />
              </mesh>
              <mesh position={[-1.08, 0.44, 0]}>
                <boxGeometry args={[1.42, 0.13, 0.16]} />
                <meshStandardMaterial color={steel} roughness={0.44} metalness={0.72} />
              </mesh>
              {/* Rubber contact pad */}
              <mesh position={[-1.68, 0.54, 0]}>
                <cylinderGeometry args={[0.14, 0.14, 0.08, 14]} />
                <meshStandardMaterial color="#181a1f" roughness={0.9} />
              </mesh>
            </group>
          ))}
          {/* Overhead hydraulic equalizer gantry beam */}
          <mesh position={[0, 5.05, 0]}>
            <boxGeometry args={[0.36, 0.3, 5.65]} />
            <meshStandardMaterial color="#2a313c" roughness={0.46} metalness={0.68} />
          </mesh>
        </group>

        {/* Structural H-Columns along right bay */}
        {[-12, -4, 4, 12].map((cz) => (
          <SteelHColumn key={`r-${cz}`} position={[16.05, 0, cz]} height={10.2} />
        ))}
      </group>

      {/* ── LEFT WING (-X = -15.6): Glazed Architectural Design Lounge Partition & Technical Blueprints ── */}
      <group>
        {/* Inner architectural Design Lounge back wall behind glass partition (creates real depth!) */}
        <mesh position={[-20.8, 5.2, 0]} receiveShadow>
          <boxGeometry args={[0.4, 10.6, 38]} />
          <meshStandardMaterial color="#3c424b" roughness={0.86} />
        </mesh>
        {/* Warm walnut architectural lounge accent wall panel behind glass */}
        <mesh position={[-20.52, 4.4, 0]}>
          <boxGeometry args={[0.14, 6.2, 16]} />
          <meshStandardMaterial color="#58412f" roughness={0.74} />
        </mesh>
        {/* Warm recessed ceiling cove glow illuminating the Design Lounge behind the glass! */}
        <mesh position={[-18.2, 8.8, 0]} rotation-x={Math.PI / 2}>
          <planeGeometry args={[3.4, 18]} />
          <meshBasicMaterial color="#f5e2c2" />
        </mesh>
        {/* Framed Technical Automotive Elevation Blueprints inside the Design Lounge */}
        {[
          { z: -4.2, map: bpCoupe },
          { z: 4.2, map: bpChassis },
        ].map(({ z, map }) => (
          <group key={z} position={[-20.38, 3.6, z]} rotation-y={Math.PI / 2}>
            <mesh>
              <boxGeometry args={[4.4, 2.75, 0.08]} />
              <meshStandardMaterial color={aluminum} roughness={0.34} metalness={0.82} />
            </mesh>
            <mesh position={[0, 0, 0.05]}>
              <planeGeometry args={[4.2, 2.55]} />
              <meshStandardMaterial
                map={map}
                emissiveMap={map}
                emissive="#ffffff"
                emissiveIntensity={0.22}
                roughness={0.5}
              />
            </mesh>
          </group>
        ))}
        {/* Architectural walnut credenza & minimalist lounge bench inside glass lounge */}
        <mesh position={[-19.6, 0.55, 0]}>
          <boxGeometry args={[1.1, 1.1, 8.4]} />
          <meshStandardMaterial color={oak} roughness={0.68} />
        </mesh>
        <mesh position={[-17.6, 0.42, 0]}>
          <boxGeometry args={[1.2, 0.24, 5.2]} />
          <meshStandardMaterial color="#3a2c24" roughness={0.72} />
        </mesh>

        {/* Floor-to-Ceiling Blackened Steel & Glass Interior Partition Wall separating Showroom & Lounge */}
        <mesh position={[-15.6, 0.55, 0]} receiveShadow>
          <boxGeometry args={[0.32, 1.1, 36]} />
          <meshStandardMaterial color="#363c44" roughness={0.82} />
        </mesh>
        <mesh position={[-15.6, 9.4, 0]}>
          <boxGeometry args={[0.38, 1.6, 36]} />
          <meshStandardMaterial color={wallConcrete} roughness={0.84} />
        </mesh>
        {[-12, -8, -4, 0, 4, 8, 12].map((mz) => (
          <mesh key={mz} position={[-15.6, 5.1, mz]}>
            <boxGeometry args={[0.24, 8.8, 0.16]} />
            <meshStandardMaterial color={steel} roughness={0.44} metalness={0.76} />
          </mesh>
        ))}
        {[3.8, 6.8].map((my) => (
          <mesh key={my} position={[-15.6, my, 0]}>
            <boxGeometry args={[0.2, 0.12, 35]} />
            <meshStandardMaterial color={steel} roughness={0.44} metalness={0.76} />
          </mesh>
        ))}
        <mesh position={[-15.52, 5.0, 0]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[34, 7.6]} />
          <meshPhysicalMaterial
            color="#9cb0c2"
            roughness={0.1}
            metalness={0.08}
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </mesh>

        {/* Structural H-Columns along left bay */}
        {[-12, -4, 4, 12].map((cz) => (
          <SteelHColumn key={`l-${cz}`} position={[-15.1, 0, cz]} height={10.2} />
        ))}
      </group>

      {/* ── REAR GALLERY (+Z = 18.2): Clerestory Curtain Wall & Cantilevered Mezzanine Walkway ── */}
      <group position={[0, 0, 18.2]}>
        {/* Twilight mountain vista outside glass */}
        <mesh position={[0, 5.2, 2.6]}>
          <planeGeometry args={[44, 14]} />
          <meshBasicMaterial map={vistaMap} />
        </mesh>
        {/* Concrete parapet bench wall */}
        <mesh position={[0, 0.85, 0]} receiveShadow>
          <boxGeometry args={[34, 1.7, 0.7]} />
          <meshStandardMaterial color={panelConcrete} roughness={0.82} />
        </mesh>
        {/* Upper concrete lintel */}
        <mesh position={[0, 9.5, 0]}>
          <boxGeometry args={[34, 1.6, 0.85]} />
          <meshStandardMaterial color={wallConcrete} roughness={0.84} />
        </mesh>
        {/* Cantilevered Architectural Mezzanine Viewing Deck & Glass Balustrade */}
        <group position={[0, 5.4, -2.0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[32, 0.34, 3.6]} />
            <meshStandardMaterial color="#3c424b" roughness={0.78} metalness={0.12} />
          </mesh>
          {/* Steel fascia edge beam + warm linear soffit accent */}
          <mesh position={[0, 0, -1.82]}>
            <boxGeometry args={[32, 0.38, 0.1]} />
            <meshStandardMaterial color={steel} roughness={0.46} metalness={0.75} />
          </mesh>
          <mesh position={[0, -0.18, -1.45]} rotation-x={Math.PI / 2}>
            <planeGeometry args={[30, 0.14]} />
            <meshBasicMaterial color="#ffe5be" />
          </mesh>
          {/* Glass balustrade & brushed-steel handrail */}
          <mesh position={[0, 0.78, -1.78]}>
            <planeGeometry args={[31.5, 1.15]} />
            <meshPhysicalMaterial
              color="#a4b6c8"
              roughness={0.1}
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 1.38, -1.78]}>
            <boxGeometry args={[31.6, 0.06, 0.08]} />
            <meshStandardMaterial color={aluminum} roughness={0.32} metalness={0.86} />
          </mesh>
        </group>

        {/* Curtain wall mullions & transoms */}
        {[-12, -8, -4, 0, 4, 8, 12].map((mx) => (
          <mesh key={mx} position={[mx, 5.2, 0]}>
            <boxGeometry args={[0.18, 8.6, 0.32]} />
            <meshStandardMaterial color={steel} roughness={0.42} metalness={0.76} />
          </mesh>
        ))}
        {[4.2, 7.2].map((my) => (
          <mesh key={my} position={[0, my, 0]}>
            <boxGeometry args={[33, 0.14, 0.24]} />
            <meshStandardMaterial color={steel} roughness={0.42} metalness={0.76} />
          </mesh>
        ))}
        <mesh position={[0, 5.2, 0.08]}>
          <planeGeometry args={[32.5, 7.2]} />
          <meshPhysicalMaterial
            color="#8ea0b2"
            roughness={0.14}
            metalness={0.08}
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* ── FRONT BAY ENTRANCE WALL (-Z = -18.2, framed in Tail & Cockpit views) ── */}
      <group position={[0, 0, -18.2]}>
        <mesh position={[0, 5.2, 0]} receiveShadow>
          <boxGeometry args={[34, 10.6, 0.65]} />
          <meshStandardMaterial color={wallConcrete} roughness={0.84} />
        </mesh>
        {/* Branded NORTHSTAR MOTOR CLUB Entrance Header Plaque above Motorized Bay Door */}
        <mesh position={[0, 8.65, 0.44]}>
          <planeGeometry args={[8.2, 1.4]} />
          <meshStandardMaterial
            map={signMap}
            emissiveMap={signMap}
            emissive="#ffffff"
            emissiveIntensity={0.25}
            roughness={0.42}
            metalness={0.25}
          />
        </mesh>
        {/* Architectural anodized-aluminum motorized studio bay door */}
        <mesh position={[0, 3.0, 0.38]}>
          <boxGeometry args={[13.2, 6.0, 0.22]} />
          <meshStandardMaterial color="#313740" roughness={0.56} metalness={0.48} />
        </mesh>
        {Array.from({ length: 7 }, (_, k) => (
          <mesh key={k} position={[0, 0.72 + k * 0.76, 0.51]}>
            <boxGeometry args={[13.0, 0.045, 0.05]} />
            <meshStandardMaterial color={revealDark} roughness={0.7} />
          </mesh>
        ))}
        {/* Frosted architectural transom clerestory above bay door */}
        <mesh position={[0, 6.9, 0.44]}>
          <boxGeometry args={[13.2, 1.25, 0.12]} />
          <meshStandardMaterial
            color="#a2aebc"
            emissive="#8e9cae"
            emissiveIntensity={0.32}
            roughness={0.38}
          />
        </mesh>
        {[-6.78, 6.78].map((px) => (
          <mesh key={px} position={[px, 3.8, 0.48]}>
            <boxGeometry args={[0.36, 7.6, 0.38]} />
            <meshStandardMaterial color={steel} roughness={0.44} metalness={0.76} />
          </mesh>
        ))}
        <mesh position={[0, 6.1, 0.48]}>
          <boxGeometry args={[13.9, 0.28, 0.38]} />
          <meshStandardMaterial color={steel} roughness={0.44} metalness={0.76} />
        </mesh>
        <mesh position={[0, 7.65, 0.48]}>
          <boxGeometry args={[13.9, 0.28, 0.38]} />
          <meshStandardMaterial color={steel} roughness={0.44} metalness={0.76} />
        </mesh>
      </group>

      {/* ── ARCHITECTURAL CEILING: Structural Steel Trusses, Oak Acoustic Baffles & Photography Softbox Rig ── */}
      <mesh position={[0, 10.4, 0]}>
        <boxGeometry args={[42, 0.35, 38]} />
        <meshStandardMaterial color="#21262d" roughness={0.92} />
      </mesh>
      {/* Structural steel roof trusses with upper/lower chords and diagonal web struts */}
      {[-12, -4, 4, 12].map((z) => (
        <group key={z} position={[0, 9.5, z]}>
          <mesh position-y={0.35}>
            <boxGeometry args={[32.5, 0.16, 0.24]} />
            <meshStandardMaterial color={steel} roughness={0.5} metalness={0.74} />
          </mesh>
          <mesh position-y={-0.32}>
            <boxGeometry args={[32.5, 0.14, 0.36]} />
            <meshStandardMaterial color={steel} roughness={0.5} metalness={0.74} />
          </mesh>
          {[-12, -8, -4, 0, 4, 8, 12].map((tx) => (
            <mesh key={tx} position={[tx, 0.02, 0]}>
              <boxGeometry args={[0.1, 0.62, 0.16]} />
              <meshStandardMaterial color={steel} roughness={0.52} metalness={0.72} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Warm suspended oak acoustic ceiling baffles flanking the photography light rig */}
      {[-11.8, 11.8].map((bx) =>
        Array.from({ length: 12 }, (_, k) => (
          <mesh key={`${bx}-${k}`} position={[bx, 8.65, -13.2 + k * 2.4]}>
            <boxGeometry args={[4.2, 0.32, 0.12]} />
            <meshStandardMaterial color={oak} roughness={0.74} metalness={0.04} />
          </mesh>
        )),
      )}

      {/* Hero Suspended Automotive Photography Softbox Light Canopy (Center Grid + Flanking Angled Strips) */}
      {[
        { x: 0, y: 7.45, z: 0, w: 7.4, d: 12.8, rx: 0, rz: 0, tint: "#f7f5f0" },
        { x: -6.3, y: 7.1, z: 0, w: 2.1, d: 11.6, rx: 0, rz: -0.24, tint: "#eef3f8" },
        { x: 6.3, y: 7.1, z: 0, w: 2.1, d: 11.6, rx: 0, rz: 0.24, tint: "#eef3f8" },
      ].map((sb, idx) => (
        <group key={idx} position={[sb.x, sb.y, sb.z]} rotation={[sb.rx, 0, sb.rz]}>
          <mesh position-y={0.14}>
            <boxGeometry args={[sb.w + 0.28, 0.22, sb.d + 0.28]} />
            <meshStandardMaterial color={steel} roughness={0.46} metalness={0.74} />
          </mesh>
          {/* Louvered photography grid baffles */}
          {idx === 0 &&
            [-3.2, 0, 3.2].map((gz) => (
              <mesh key={gz} position={[0, 0.003, gz]}>
                <boxGeometry args={[sb.w, 0.055, 0.07]} />
                <meshStandardMaterial color={steel} roughness={0.5} metalness={0.72} />
              </mesh>
            ))}
          <mesh position-y={0.02} rotation-x={Math.PI / 2}>
            <planeGeometry args={[sb.w, sb.d]} />
            <meshBasicMaterial color={sb.tint} />
          </mesh>
          {/* Brushed steel suspension rods to roof trusses */}
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <mesh
                key={`${sx}-${sz}`}
                position={[sx * (sb.w * 0.44), 1.5, sz * (sb.d * 0.42)]}
              >
                <cylinderGeometry args={[0.022, 0.022, 2.8, 8]} />
                <meshStandardMaterial color="#626b75" roughness={0.44} metalness={0.8} />
              </mesh>
            )),
          )}
        </group>
      ))}
    </group>
  );
}

export function Bay({
  cinematic = false,
  id,
  paint,
  finishMode = "gloss",
  view,
  lights,
  angle,
  inkStyle = false,
}: {
  cinematic?: boolean;
  id: CarVariant;
  paint: string;
  finishMode?: PaintFinishMode;
  view: number;
  lights: boolean;
  angle: React.RefObject<number>;
  inkStyle?: boolean;
}) {
  const { size } = useThree();
  const [w, l, h, H, , , , , R] = profiles[id];
  const lightRig = useMemo(() => getVehicleLightRig(id), [id]);
  const eye = useMemo(() => new T.Vector3(), []),
    look = useMemo(() => new T.Vector3(0, 1, 0), []),
    aim = useMemo(() => new T.Vector3(), []);

  useFrame(({ camera, clock }, dt) => {
    if (cinematic) return;
    if (!(camera instanceof T.PerspectiveCamera)) return;
    const slim = size.width < 740 && size.height > 510,
      theta = angle.current + 0.05 * Math.sin(clock.elapsedTime * 0.22);
    const desired = Math.max(14.0, (slim ? 18.5 : 23.2) / camera.aspect);
    const d = Math.min(14.2, desired);
    eye.set(d * Math.sin(theta), 3.05, -d * Math.cos(theta));
    aim.set(0, 1.15, 0);
    if (view === 1) {
      eye.set(w + 3.85, 1.08, -l * 0.62 - 0.55);
      aim.set(w * 0.9, R * 0.92, -l * 0.61);
    }
    if (view === 2) {
      eye.set(-w * 0.34, Math.min(H - 0.34, h + 0.56), -0.02);
      aim.set(-w * 0.24, h + 0.08, -1.65);
    }
    if (view === 3) {
      eye.set(-d * 0.58, 2.6, d * 0.82);
    }
    const f = 1 - Math.exp(-dt * 5);
    camera.position.lerp(eye, f);
    look.lerp(aim, f);
    camera.lookAt(look);
    const exterior = T.MathUtils.radToDeg(
      2 * Math.atan((Math.tan(Math.PI / 10) * desired) / d),
    );
    camera.fov = view === 2 ? 72 : view === 1 ? (slim ? 62 : 33) : exterior;
    camera.setViewOffset(
      size.width,
      size.height,
      slim ? 0 : -size.width * 0.146,
      slim ? size.height * 0.19 : 0,
      size.width,
      size.height,
    );
  });

  const beamTargetL = useMemo(() => new T.Object3D(), []);
  const beamTargetR = useMemo(() => new T.Object3D(), []);
  const [bx, by, bz] = lightRig.beamOrigin;

  return (
    <>
      <color attach="background" args={["#273C58"]} />
      <fog attach="fog" args={["#273C58", 26, 72]} />
      <DuskReflections studio />

      {/* Professional Automotive Photography Studio Lighting */}
      <hemisphereLight args={["#F4B477", "#14243D", 0.88]} />

      {/* Primary overhead softbox key — crisp bevel highlights & grounded soft contact shadows */}
      <directionalLight
        position={[5.8, 13.5, -7.8]}
        intensity={1.68}
        color="#F6DCA3"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={2}
        shadow-camera-far={38}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0002}
        shadow-normalBias={0.025}
      />

      {/* Diffused cool-neutral studio side fill */}
      <directionalLight position={[-11, 6.5, -4]} intensity={0.72} color="#75B9DA" />

      {/* Clean architectural rim light separating roofline and haunches */}
      <directionalLight position={[-6.5, 5.5, 11.5]} intensity={0.65} color="#E8D5A5" />

      <AtelierArchitecture />

      <Motor id={id} color={paint} finishMode={finishMode} lightsOn={lights} inkStyle={inkStyle} />

      {/* Subtle forward headlamp projection far ahead of nose (zero under-car hotspot) */}
      {lights && (
        <>
          <primitive object={beamTargetL} position={[-bx * 1.15, 0.05, bz - 16]} />
          <primitive object={beamTargetR} position={[bx * 1.15, 0.05, bz - 16]} />
          <spotLight
            position={[-bx, by, bz - 0.15]}
            target={beamTargetL}
            color="#fff1d8"
            intensity={2.4}
            distance={22}
            angle={0.34}
            penumbra={1}
          />
          <spotLight
            position={[bx, by, bz - 0.15]}
            target={beamTargetR}
            color="#fff1d8"
            intensity={2.4}
            distance={22}
            angle={0.34}
            penumbra={1}
          />
        </>
      )}
    </>
  );
}

function rev(id: CarVariant) {
  const ctx = new AudioContext(),
    t = ctx.currentTime,
    base = 84000 / streetTuning(id).mass;
  const out = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  filter.frequency.value = 630;
  filter.connect(out).connect(ctx.destination);
  out.gain.value = 0.001;
  out.gain.linearRampToValueAtTime(0.072, t + 0.1);
  out.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
  for (const ratio of [1, 1.014, 2.5]) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = base * ratio;
    osc.frequency.exponentialRampToValueAtTime(base * ratio * 3.8, t + 0.48);
    osc.frequency.exponentialRampToValueAtTime(base * ratio, t + 1.45);
    osc.connect(filter);
    osc.start();
    osc.stop(t + 1.85);
  }
  setTimeout(() => void ctx.close(), 2050);
}

export function CarShowroom({
  initialCar,
  driver,
  cityLabel,
  inkMode = "off",
  onStart,
  back,
}: {
  initialCar: CarVariant;
  driver: string;
  cityLabel: string;
  inkMode?: InkMode;
  onStart: (id: CarVariant) => void;
  back: () => void;
}) {
  const [id, choose] = useState(initialCar),
    [paint, dye] = useState(() => paintOf(initialCar)),
    [customPaintPicked, setCustomPaintPicked] = useState(
      () => savedPaintOf(initialCar) !== null,
    ),
    [finishMode, setFinishMode] = useState<PaintFinishMode>("gloss"),
    [view, show] = useState(0),
    [lights, light] = useState(true);
  const angle = useRef(0.82),
    drag = useRef<number | null>(null),
    index = CAR_VARIANTS.indexOf(id),
    spec = streetTuning(id);
  const inkCoupeActive = inkMode === "slice" && id === "cm1";
  const displayPaint = inkCoupeActive && !customPaintPicked ? INK_REFERENCE_COUPE_YELLOW : paint;
  function cycle(step: number) {
    const next =
      CAR_VARIANTS[(index + step + CAR_VARIANTS.length) % CAR_VARIANTS.length];
    choose(next);
    dye(paintOf(next));
    setCustomPaintPicked(savedPaintOf(next) !== null);
    angle.current = 0.82;
  }
  function cycleFinish() {
    const nextIdx = (FINISH_MODES.indexOf(finishMode) + 1) % FINISH_MODES.length;
    setFinishMode(FINISH_MODES[nextIdx]);
  }
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (e.key === "Escape") back();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft")
        cycle(e.key === "ArrowRight" ? 1 : -1);
      if (
        e.key === "Enter" &&
        !e.repeat &&
        !(e.target instanceof HTMLButtonElement)
      )
        onStart(id);
    }
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  });
  return (
    <div className="ns-bay">
      <div
        className="ns-stage"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = e.clientX;
          show(0);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onPointerMove={(e) => {
          if (drag.current !== null) {
            angle.current += (e.clientX - drag.current) * 0.009;
            drag.current = e.clientX;
          }
        }}
      >
        <Canvas
          shadows
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            toneMapping: T.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
          camera={{ position: [12, 4, -13], near: 0.04, far: 90, fov: 35 }}
        >
          <Bay {...{ id, paint: displayPaint, finishMode, view, lights, angle, inkStyle: inkCoupeActive }} />
        </Canvas>
      </div>
      <header>
        <button onClick={back}>
          ←　{driver}　/　{cityLabel}
        </button>
        <span>✦　Northstar Motor Club</span>
      </header>
      <section>
        <small>02　 /　 Select your car　　0{index + 1} — 06</small>
        <h2>{getGameCarConfig(id).label}</h2>
        <p>{notes[id]}</p>
        <div className="ns-spec">
          {Math.round(spec.maxSpeed * 3.6)} km/h　 {spec.mass} kg　{" "}
          {spec.accel.toFixed(1)} m/s²
        </div>
        <div className="ns-swatches">
          {paints.map((c, i) => (
            <button
              key={c}
              style={{ background: c }}
              aria-label={
                [
                  "Rosso",
                  "Saffron",
                  "Alpine",
                  "Cobalt",
                  "Chalk",
                  "Obsidian",
                  "Mulberry",
                ][i]
              }
              aria-pressed={paint === c}
              onClick={() => {
                dye(c);
                setCustomPaintPicked(true);
                try {
                  localStorage.setItem("northstar.paint." + id, c);
                } catch {}
              }}
            />
          ))}
        </div>
        <div className="ns-options">
          <button onClick={() => light(!lights)}>
            Lights {lights ? "on" : "off"}
          </button>
          <button onClick={cycleFinish}>Finish: {finishMode}</button>
          <button onClick={() => rev(id)}>Rev engine</button>
        </div>
        <div className="ns-shift">
          <button aria-label="Previous vehicle" onClick={() => cycle(-1)}>
            ←
          </button>
          <button aria-label="Next vehicle" onClick={() => cycle(1)}>
            →
          </button>
          <button className="ns-go" onClick={() => onStart(id)}>
            Drive
          </button>
        </div>
      </section>
      <nav className="ns-options">
        {views.map((v, i) => (
          <button key={v} aria-pressed={view === i} onClick={() => show(i)}>
            {v}
          </button>
        ))}
      </nav>
    </div>
  );
}
