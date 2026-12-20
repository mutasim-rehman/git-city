"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { Motor, paints, paintOf } from "@/game/content/Coachwork";
import { DuskReflections } from "@/components/city/Festival";
import { profiles } from "@/game/content/vehicleShapes";
import {
  CAR_VARIANTS,
  getGameCarConfig,
  streetTuning,
  type CarVariant,
} from "@/game/content/cars";

const notes = {
  cm1: "A tight turn and a quick getaway. Built for threading the old market lanes.",
  cm3: "Long gears and a wide turning circle. Give it the whole waterfront.",
  cm4: "Room for the night shift. A steady hand through stop-and-go traffic.",
  cm5: "The lightest car in the workshop. Flick it through the hairpins above Azure.",
  cm6: "Tall stance, heavy chassis. Leave room to brake on the descent from Snowcap.",
  cm7: "Chrome fins and a low rumble. Take the coast road at sundown.",
};
const views = ["Exterior", "Wheels", "Cockpit", "Tail"];

/** Procedural honed architectural concrete floor texture with expansion joints & subtle aggregate */
function createConcreteFloorMaps() {
  const size = 512;
  const albedo = document.createElement("canvas");
  albedo.width = albedo.height = size;
  const ctx = albedo.getContext("2d")!;

  const rough = document.createElement("canvas");
  rough.width = rough.height = size;
  const rctx = rough.getContext("2d")!;

  ctx.fillStyle = "#262b33";
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = "#787878";
  rctx.fillRect(0, 0, size, size);

  // Subtle concrete mottling & stone aggregate
  let seed = 4219;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 14 + rand() * 54;
    const v = 34 + Math.floor(rand() * 16);
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 7},0.16)`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const rv = 88 + Math.floor(rand() * 68);
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.22)`;
    rctx.beginPath();
    rctx.arc(x, y, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  // Fine mineral grain
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const l = 24 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgba(${l},${l + 2},${l + 5},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp architectural expansion joints (2x2 large honed slabs)
  ctx.strokeStyle = "rgba(12, 14, 18, 0.72)";
  ctx.lineWidth = 3;
  rctx.strokeStyle = "#e0e0e0";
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
  colorMap.repeat.set(6, 6);
  colorMap.anisotropy = 8;

  const roughMap = new T.CanvasTexture(rough);
  roughMap.wrapS = roughMap.wrapT = T.RepeatWrapping;
  roughMap.repeat.set(6, 6);
  roughMap.anisotropy = 4;

  return { colorMap, roughMap };
}

/** Architectural backdrop panorama outside the atelier glass curtain wall */
function createVistaTexture() {
  const w = 1024,
    h = 384;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  // Dusk twilight sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#0b1424");
  grad.addColorStop(0.45, "#192942");
  grad.addColorStop(0.75, "#424152");
  grad.addColorStop(0.92, "#7d5b49");
  grad.addColorStop(1, "#2a2325");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Layered Margalla mountain silhouettes
  const layers = [
    { base: 235, amp: 58, freq: 0.008, color: "#1d2638" },
    { base: 270, amp: 38, freq: 0.013, color: "#151c29" },
    { base: 305, amp: 22, freq: 0.019, color: "#0f141e" },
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

  // Distant warm city lights along the valley floor
  let seed = 9012;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 180; i++) {
    const x = rand() * w;
    const y = 305 + rand() * 58;
    const r = 1 + rand() * 2.2;
    ctx.fillStyle =
      rand() > 0.25 ? "rgba(255, 206, 138, 0.7)" : "rgba(155, 210, 238, 0.55)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/** Architectural Garage & Workshop Environment — "Northstar Atelier" */
function AtelierArchitecture() {
  const floorMaps = useMemo(() => createConcreteFloorMaps(), []);
  const vistaMap = useMemo(() => createVistaTexture(), []);

  useEffect(
    () => () => {
      floorMaps.colorMap.dispose();
      floorMaps.roughMap.dispose();
      vistaMap.dispose();
    },
    [floorMaps, vistaMap],
  );

  const concrete = "#30363f";
  const concreteLight = "#454c56";
  const steel = "#1d2229";
  const walnut = "#5c3f2b";
  const brass = "#b88d54";
  const toolRed = "#8f2b24";

  return (
    <group>
      {/* ── Honed Architectural Concrete Floor ── */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial
          map={floorMaps.colorMap}
          roughnessMap={floorMaps.roughMap}
          roughness={0.44}
          metalness={0.14}
          envMapIntensity={0.85}
        />
      </mesh>

      {/* ── Recessed Display Turntable Plinth ── */}
      <group position={[0, 0.015, 0]}>
        {/* Outer brushed brass inlaid bezel ring */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
          <ringGeometry args={[6.18, 6.32, 96]} />
          <meshStandardMaterial
            color={brass}
            roughness={0.28}
            metalness={0.88}
          />
        </mesh>
        {/* Subtle inner architectural reference ring */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.014}>
          <ringGeometry args={[5.78, 5.83, 96]} />
          <meshStandardMaterial
            color="#586370"
            roughness={0.35}
            metalness={0.75}
          />
        </mesh>
        {/* Dark matte slate turntable deck */}
        <mesh receiveShadow position-y={-0.01}>
          <cylinderGeometry args={[6.18, 6.24, 0.04, 96]} />
          <meshStandardMaterial
            color="#20252d"
            roughness={0.38}
            metalness={0.22}
          />
        </mesh>
      </group>

      {/* ── Stainless Floor Drainage Channels flanking the turntable ── */}
      {[-8.4, 8.4].map((x) => (
        <group key={x} position={[x, 0.008, 0]}>
          <mesh rotation-x={-Math.PI / 2}>
            <planeGeometry args={[0.36, 28]} />
            <meshStandardMaterial
              color="#15181e"
              roughness={0.5}
              metalness={0.8}
            />
          </mesh>
          {Array.from({ length: 24 }, (_, k) => (
            <mesh key={k} position={[0, 0.006, -11.5 + k * 1.0]}>
              <boxGeometry args={[0.32, 0.015, 0.14]} />
              <meshStandardMaterial
                color="#6f7882"
                roughness={0.32}
                metalness={0.86}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* ── Structural Perimeter Columns, Concrete Bays & Fluted Walnut Slats ── */}
      {[-15.5, 15.5].map((wallX, sideIdx) => {
        const s = sideIdx === 0 ? -1 : 1;
        return (
          <group key={wallX}>
            {/* Continuous architectural back wall behind columns */}
            <mesh position={[wallX + s * 0.45, 5.2, 0]} receiveShadow>
              <boxGeometry args={[0.6, 10.6, 36]} />
              <meshStandardMaterial
                color={concrete}
                roughness={0.82}
                metalness={0.05}
              />
            </mesh>
            {/* Lower dark steel wainscoting dado band */}
            <mesh position={[wallX + s * 0.05, 0.9, 0]}>
              <boxGeometry args={[0.25, 1.8, 36]} />
              <meshStandardMaterial
                color={steel}
                roughness={0.52}
                metalness={0.62}
              />
            </mesh>
            {/* Warm brass horizontal architectural reveal strip */}
            <mesh position={[wallX - s * 0.08, 1.82, 0]}>
              <boxGeometry args={[0.06, 0.07, 35.5]} />
              <meshStandardMaterial
                color={brass}
                roughness={0.3}
                metalness={0.85}
              />
            </mesh>

            {/* 5 Structural concrete piers + recessed fluted walnut acoustic bays */}
            {[-12, -6, 0, 6, 12].map((z, bayIdx) => (
              <group key={z}>
                {/* Chamfered structural concrete pier */}
                <mesh
                  position={[wallX - s * 0.35, 5.2, z]}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[1.05, 10.4, 0.95]} />
                  <meshStandardMaterial
                    color={concreteLight}
                    roughness={0.78}
                    metalness={0.06}
                  />
                </mesh>
                {/* Steel base collar */}
                <mesh position={[wallX - s * 0.35, 0.25, z]}>
                  <boxGeometry args={[1.15, 0.5, 1.05]} />
                  <meshStandardMaterial
                    color={steel}
                    roughness={0.45}
                    metalness={0.72}
                  />
                </mesh>
                {/* Warm architectural wall sconce fixture on each pier */}
                <mesh position={[wallX - s * 0.92, 3.6, z]}>
                  <boxGeometry args={[0.14, 0.58, 0.18]} />
                  <meshStandardMaterial
                    color={steel}
                    roughness={0.4}
                    metalness={0.8}
                  />
                </mesh>
                <mesh position={[wallX - s * 0.96, 3.6, z]}>
                  <boxGeometry args={[0.06, 0.44, 0.12]} />
                  <meshBasicMaterial color="#ffe0ad" />
                </mesh>

                {/* Fluted walnut timber acoustic slat panels between piers */}
                {bayIdx < 4 &&
                  Array.from({ length: 9 }, (_, sl) => (
                    <mesh
                      key={sl}
                      position={[
                        wallX + s * 0.08,
                        5.2,
                        z + 1.05 + sl * 0.49,
                      ]}
                    >
                      <boxGeometry args={[0.14, 6.4, 0.22]} />
                      <meshStandardMaterial
                        color={walnut}
                        roughness={0.68}
                        metalness={0.04}
                      />
                    </mesh>
                  ))}
              </group>
            ))}
          </group>
        );
      })}

      {/* ── Rear Glass Curtain Wall overlooking Twilight Mountain Skyline (+Z) ── */}
      <group position={[0, 0, 17.5]}>
        {/* Twilight mountain & city vista backdrop behind glass */}
        <mesh position={[0, 4.9, 1.8]}>
          <planeGeometry args={[38, 13.5]} />
          <meshBasicMaterial map={vistaMap} />
        </mesh>
        {/* Low architectural concrete parapet sill */}
        <mesh position={[0, 0.75, 0]} receiveShadow>
          <boxGeometry args={[32, 1.5, 0.75]} />
          <meshStandardMaterial color={concreteLight} roughness={0.78} />
        </mesh>
        {/* Upper concrete lintel beam */}
        <mesh position={[0, 9.5, 0]}>
          <boxGeometry args={[32, 1.6, 0.9]} />
          <meshStandardMaterial color={concrete} roughness={0.8} />
        </mesh>
        {/* Blackened steel vertical curtain-wall mullions */}
        {[-12, -8, -4, 0, 4, 8, 12].map((mx) => (
          <mesh key={mx} position={[mx, 5.1, 0]}>
            <boxGeometry args={[0.22, 8.8, 0.34]} />
            <meshStandardMaterial
              color={steel}
              roughness={0.38}
              metalness={0.78}
            />
          </mesh>
        ))}
        {/* Horizontal transoms */}
        {[3.8, 6.6].map((my) => (
          <mesh key={my} position={[0, my, 0]}>
            <boxGeometry args={[31, 0.16, 0.26]} />
            <meshStandardMaterial
              color={steel}
              roughness={0.38}
              metalness={0.78}
            />
          </mesh>
        ))}
        {/* Subtle reflective architectural glass pane */}
        <mesh position={[0, 5.1, 0.08]}>
          <planeGeometry args={[30.5, 7.6]} />
          <meshPhysicalMaterial
            color="#1a2c3e"
            roughness={0.08}
            metalness={0.12}
            transparent
            opacity={0.28}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* ── Front Architectural Entrance Wall (-Z, seen in Tail & Cockpit views) ── */}
      <group position={[0, 0, -17.5]}>
        <mesh position={[0, 5.2, 0]} receiveShadow>
          <boxGeometry args={[32, 10.6, 0.7]} />
          <meshStandardMaterial color={concrete} roughness={0.82} />
        </mesh>
        {/* Recessed dark aluminum motorized garage roller door */}
        <mesh position={[0, 3.1, 0.42]}>
          <boxGeometry args={[12.8, 6.2, 0.24]} />
          <meshStandardMaterial
            color="#232830"
            roughness={0.46}
            metalness={0.55}
          />
        </mesh>
        {/* Horizontal door panel ribs */}
        {Array.from({ length: 8 }, (_, k) => (
          <mesh key={k} position={[0, 0.65 + k * 0.74, 0.56]}>
            <boxGeometry args={[12.6, 0.07, 0.08]} />
            <meshStandardMaterial
              color={steel}
              roughness={0.4}
              metalness={0.7}
            />
          </mesh>
        ))}
        {/* Steel portal frame around garage door */}
        {[-6.55, 6.55].map((px) => (
          <mesh key={px} position={[px, 3.2, 0.52]}>
            <boxGeometry args={[0.36, 6.4, 0.42]} />
            <meshStandardMaterial
              color={steel}
              roughness={0.38}
              metalness={0.78}
            />
          </mesh>
        ))}
        <mesh position={[0, 6.35, 0.52]}>
          <boxGeometry args={[13.5, 0.36, 0.42]} />
          <meshStandardMaterial
            color={steel}
            roughness={0.38}
            metalness={0.78}
          />
        </mesh>
        {/* Warm linear welcome header strip above door */}
        <mesh position={[0, 6.62, 0.56]}>
          <boxGeometry args={[11.2, 0.07, 0.07]} />
          <meshBasicMaterial color="#ffdca8" />
        </mesh>
      </group>

      {/* ── Ceiling Structure: Dark Roof Deck, Steel I-Beam Trusses, HVAC Ducts & Studio Softboxes ── */}
      <mesh position={[0, 10.35, 0]}>
        <boxGeometry args={[34, 0.4, 37]} />
        <meshStandardMaterial color="#181c22" roughness={0.9} />
      </mesh>
      {[-12, -6, 0, 6, 12].map((z) => (
        <group key={z} position={[0, 9.65, z]}>
          {/* Main transverse steel I-beam */}
          <mesh>
            <boxGeometry args={[31.5, 0.52, 0.28]} />
            <meshStandardMaterial
              color={steel}
              roughness={0.46}
              metalness={0.72}
            />
          </mesh>
          <mesh position-y={-0.28}>
            <boxGeometry args={[31.5, 0.09, 0.48]} />
            <meshStandardMaterial
              color={steel}
              roughness={0.46}
              metalness={0.72}
            />
          </mesh>
        </group>
      ))}
      {/* Brushed steel ceiling HVAC ventilation ducts */}
      {[-10.5, 10.5].map((dx) => (
        <mesh
          key={dx}
          position={[dx, 8.95, 0]}
          rotation-x={Math.PI / 2}
        >
          <cylinderGeometry args={[0.42, 0.42, 34, 16]} />
          <meshStandardMaterial
            color="#5b636e"
            roughness={0.38}
            metalness={0.75}
          />
        </mesh>
      ))}

      {/* Suspended Automotive Studio Softbox Light Banks directly above the car */}
      {[
        [0, 7.6, 0, 6.2, 11.4],
        [-6.6, 7.4, 0, 2.2, 9.6],
        [6.6, 7.4, 0, 2.2, 9.6],
      ].map(([lx, ly, lz, lw, ld], idx) => (
        <group key={idx} position={[lx, ly, lz]}>
          {/* Matte black aluminum housing frame */}
          <mesh position-y={0.14}>
            <boxGeometry args={[lw + 0.28, 0.22, ld + 0.28]} />
            <meshStandardMaterial
              color={steel}
              roughness={0.45}
              metalness={0.75}
            />
          </mesh>
          {/* Diffused softbox emissive panel */}
          <mesh position-y={0.01} rotation-x={Math.PI / 2}>
            <planeGeometry args={[lw, ld]} />
            <meshBasicMaterial color={idx === 0 ? "#f7f3ea" : "#e3ecf5"} />
          </mesh>
          {/* Suspension cables to roof trusses */}
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <mesh
                key={`${sx}-${sz}`}
                position={[sx * (lw * 0.45), 1.35, sz * (ld * 0.45)]}
              >
                <cylinderGeometry args={[0.02, 0.02, 2.5, 6]} />
                <meshStandardMaterial
                  color="#4a525c"
                  roughness={0.4}
                  metalness={0.8}
                />
              </mesh>
            )),
          )}
        </group>
      ))}

      {/* ── Workshop & Showroom Equipment (Left Bay: -X) ── */}
      {/* Rolling Mechanic's Tool Chest */}
      <group position={[-12.6, 0, -3.6]} rotation-y={Math.PI / 2}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 1.18, 0.85]} />
          <meshStandardMaterial
            color={toolRed}
            roughness={0.34}
            metalness={0.45}
          />
        </mesh>
        {/* Maple butcher-block worktop */}
        <mesh position={[0, 1.34, 0]}>
          <boxGeometry args={[2.48, 0.09, 0.92]} />
          <meshStandardMaterial color="#b3885a" roughness={0.62} />
        </mesh>
        {/* Brushed aluminum drawer handles */}
        {[0.38, 0.62, 0.84, 1.06].map((dy) => (
          <mesh key={dy} position={[0, dy, 0.44]}>
            <boxGeometry args={[2.1, 0.045, 0.04]} />
            <meshStandardMaterial
              color="#c8cfd6"
              roughness={0.25}
              metalness={0.88}
            />
          </mesh>
        ))}
        {/* Casters */}
        {[-0.95, 0.95].map((cx) =>
          [-0.3, 0.3].map((cz) => (
            <mesh
              key={`${cx}-${cz}`}
              position={[cx, 0.09, cz]}
              rotation-z={Math.PI / 2}
            >
              <cylinderGeometry args={[0.09, 0.09, 0.07, 12]} />
              <meshStandardMaterial color="#181a1f" roughness={0.85} />
            </mesh>
          )),
        )}
      </group>

      {/* Wall-Mounted Spare Alloy Wheel Display Rack (Left Wall) */}
      <group position={[-14.5, 2.8, 3.2]}>
        <mesh>
          <boxGeometry args={[0.25, 0.14, 5.4]} />
          <meshStandardMaterial
            color={steel}
            roughness={0.4}
            metalness={0.78}
          />
        </mesh>
        {[-1.95, -0.65, 0.65, 1.95].map((wz, wi) => (
          <group key={wz} position={[0.35, 0.1, wz]} rotation-z={Math.PI / 2}>
            <mesh castShadow>
              <cylinderGeometry args={[0.48, 0.48, 0.34, 20]} />
              <meshStandardMaterial
                color="#1c1e24"
                roughness={0.86}
                metalness={0.05}
              />
            </mesh>
            <mesh position-y={0.14}>
              <cylinderGeometry args={[0.33, 0.33, 0.09, 20]} />
              <meshStandardMaterial
                color={wi % 2 === 0 ? "#b8c0c8" : "#666e78"}
                roughness={0.22}
                metalness={0.9}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ── Service Bay Equipment (Right Bay: +X) ── */}
      {/* Two-Post Hydraulic Lift Columns */}
      {[-3.2, 3.2].map((lz) => (
        <group key={lz} position={[12.4, 0, lz]}>
          <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.46, 5.2, 0.48]} />
            <meshStandardMaterial
              color="#28313d"
              roughness={0.42}
              metalness={0.65}
            />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.88, 0.16, 0.88]} />
            <meshStandardMaterial
              color={steel}
              roughness={0.48}
              metalness={0.75}
            />
          </mesh>
          {/* Lift carriage & articulated swing arm */}
          <mesh position={[-0.36, 0.65, 0]}>
            <boxGeometry args={[0.56, 0.58, 0.54]} />
            <meshStandardMaterial
              color={brass}
              roughness={0.38}
              metalness={0.7}
            />
          </mesh>
          <mesh position={[-1.1, 0.42, 0]}>
            <boxGeometry args={[1.4, 0.14, 0.18]} />
            <meshStandardMaterial
              color={steel}
              roughness={0.42}
              metalness={0.72}
            />
          </mesh>
        </group>
      ))}
      {/* Overhead lift equalizer bridge */}
      <mesh position={[12.4, 5.15, 0]}>
        <boxGeometry args={[0.38, 0.34, 6.8]} />
        <meshStandardMaterial
          color="#28313d"
          roughness={0.42}
          metalness={0.65}
        />
      </mesh>

      {/* Stacked Performance Tires near right rear corner */}
      <group position={[12.2, 0, 10.6]}>
        {[0, 1, 2, 3].map((k) => (
          <mesh
            key={k}
            position={[k === 3 ? 0.08 : 0, 0.24 + k * 0.46, k === 2 ? -0.05 : 0]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.56, 0.56, 0.44, 22]} />
            <meshStandardMaterial
              color="#1c1e24"
              roughness={0.88}
              metalness={0.04}
            />
          </mesh>
        ))}
      </group>

      {/* Architectural Concrete Planters with Sculpted Indoor Trees */}
      {[
        [-11.8, 12.2],
        [11.8, 13.6],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.55, 1.1, 1.55]} />
            <meshStandardMaterial color={concreteLight} roughness={0.82} />
          </mesh>
          <mesh position={[0, 1.06, 0]}>
            <boxGeometry args={[1.38, 0.1, 1.38]} />
            <meshStandardMaterial color="#3b2f26" roughness={0.95} />
          </mesh>
          <mesh position={[0, 2.0, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.11, 1.9, 8]} />
            <meshStandardMaterial color="#523f32" roughness={0.88} />
          </mesh>
          {[
            [0, 3.05, 0, 0.72],
            [0.42, 2.75, 0.28, 0.52],
            [-0.38, 2.8, -0.24, 0.56],
            [0.12, 3.45, -0.18, 0.48],
          ].map(([fx, fy, fz, fr], fi) => (
            <mesh key={fi} position={[fx, fy, fz]} castShadow>
              <dodecahedronGeometry args={[fr, 1]} />
              <meshStandardMaterial
                color={fi % 2 ? "#3d573a" : "#4b6643"}
                roughness={0.85}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function Bay({
  cinematic = false,
  id,
  paint,
  view,
  lights,
  angle,
}: {
  cinematic?: boolean;
  id: CarVariant;
  paint: string;
  view: number;
  lights: boolean;
  angle: React.RefObject<number>;
}) {
  const { size } = useThree();
  const [w, l, h, H, , , , , R] = profiles[id];
  const eye = useMemo(() => new T.Vector3(), []),
    look = useMemo(() => new T.Vector3(0, 1, 0), []),
    aim = useMemo(() => new T.Vector3(), []);

  useFrame(({ camera, clock }, dt) => {
    if (cinematic) return;
    if (!(camera instanceof T.PerspectiveCamera)) return;
    const slim = size.width < 740 && size.height > 510,
      theta = angle.current + 0.1 * Math.sin(clock.elapsedTime * 0.26);
    const desired = Math.max(14.5, (slim ? 19 : 24) / camera.aspect);
    const d = Math.min(14.6, desired);
    eye.set(d * Math.sin(theta), 3.4, -d * Math.cos(theta));
    aim.set(0, 1.25, 0);
    if (view === 1) {
      eye.set(w + 4.2, 1.2, -l * 0.85);
      aim.set(w, R, -l * 0.615);
    }
    if (view === 2) {
      eye.set(-0.62, Math.min(H - 0.3, h + 0.68), -0.35);
      aim.set(-0.48, h + 0.3, -1.45);
    }
    if (view === 3) eye.set(-d * 0.56, 2.75, d * 0.84);
    const f = 1 - Math.exp(-dt * 5);
    camera.position.lerp(eye, f);
    look.lerp(aim, f);
    camera.lookAt(look);
    const exterior = T.MathUtils.radToDeg(
      2 * Math.atan((Math.tan(Math.PI / 10) * desired) / d),
    );
    camera.fov = view === 2 ? 78 : view === 1 ? (slim ? 66 : 34) : exterior;
    camera.setViewOffset(
      size.width,
      size.height,
      slim ? 0 : -size.width * 0.146,
      slim ? size.height * 0.19 : 0,
      size.width,
      size.height,
    );
  });

  // Subtle projected headlamp floor pools (only when lights are toggled on)
  const beamTargetL = useMemo(() => new T.Object3D(), []);
  const beamTargetR = useMemo(() => new T.Object3D(), []);

  return (
    <>
      <color attach="background" args={["#121720"]} />
      <fog attach="fog" args={["#141922", 18, 56]} />
      <DuskReflections studio />

      {/* Controlled, sculpted studio lighting — crisp highlights & grounded contact shadows */}
      <hemisphereLight args={["#c5d8eb", "#3b322b", 0.48]} />
      {/* Overhead softbox primary key */}
      <directionalLight
        position={[4.5, 11.5, -5.5]}
        intensity={2.6}
        color="#fff6e8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-bias={-0.0002}
        shadow-normalBias={0.03}
      />
      {/* Warm architectural golden rim light */}
      <directionalLight
        position={[-9.5, 4.8, 7.5]}
        intensity={1.15}
        color="#ffca94"
      />
      {/* Cool studio side fill */}
      <directionalLight
        position={[10, 4, 4]}
        intensity={0.55}
        color="#9ec3e6"
      />

      <AtelierArchitecture />

      <Motor id={id} color={paint} lightsOn={lights} />

      {/* Realistic projected headlamp beams on the studio floor when lights are on */}
      {lights && (
        <>
          <primitive object={beamTargetL} position={[-w * 0.65, 0, -l - 10.5]} />
          <primitive object={beamTargetR} position={[w * 0.65, 0, -l - 10.5]} />
          <spotLight
            position={[-w * 0.58, h * 0.62, -l - 0.05]}
            target={beamTargetL}
            color="#fff0d4"
            intensity={8.5}
            distance={18}
            angle={0.42}
            penumbra={0.9}
          />
          <spotLight
            position={[w * 0.58, h * 0.62, -l - 0.05]}
            target={beamTargetR}
            color="#fff0d4"
            intensity={8.5}
            distance={18}
            angle={0.42}
            penumbra={0.9}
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
  onStart,
  back,
}: {
  initialCar: CarVariant;
  driver: string;
  cityLabel: string;
  onStart: (id: CarVariant) => void;
  back: () => void;
}) {
  const [id, choose] = useState(initialCar),
    [paint, dye] = useState(() => paintOf(initialCar)),
    [view, show] = useState(0),
    [lights, light] = useState(true);
  const angle = useRef(0.82),
    drag = useRef<number | null>(null),
    index = CAR_VARIANTS.indexOf(id),
    spec = streetTuning(id);
  function cycle(step: number) {
    const next =
      CAR_VARIANTS[(index + step + CAR_VARIANTS.length) % CAR_VARIANTS.length];
    choose(next);
    dye(paintOf(next));
    angle.current = 0.82;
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
          camera={{ position: [12, 4, -13], near: 0.04, far: 80, fov: 35 }}
        >
          <Bay {...{ id, paint, view, lights, angle }} />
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
