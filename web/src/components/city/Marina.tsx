import * as T from "three";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { Space } from "@/game/airspace";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { daylight, windStrength } from "./Surfaces";
import { applyStylizedShader } from "@/lib/city/stylizedShader";
import { sea } from "@/lib/city/relief";
import { PALETTE } from "@/lib/city/palette";
import { MarinaFleet, type SlipPlacement } from "./Boats";

const ORIGIN_X = 1811;
const ORIGIN_Z = -840;

const _col = new T.Color();

function pushColored(
  parts: T.BufferGeometry[],
  geometry: T.BufferGeometry,
  x: number,
  y: number,
  z: number,
  color: string,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g.attributes.uv) g.deleteAttribute("uv");
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  if (!g.attributes.normal) g.computeVertexNormals();
  _col.set(color);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) _col.toArray(a, i);
  g.setAttribute("color", new T.BufferAttribute(a, 3));
  parts.push(g);
}

/**
 * Builds the entire Saffron Marina architectural complex in two crisp static batches:
 *  - `solid`: Lighthouse + breakwater rock base + ashlar stone seawall + cedar/travertine
 *             waterfront esplanade + Yacht Club Pavilion + North Boathouse + South Cafe
 *             + 4 floating timber piers with finger docks, pilings, cleats, bumpers & gangways
 *  - `glass`: Panoramic clubhouse/boathouse coastal glazing
 *  - `lamps`: Warm harbor bollard & esplanade lantern globes (emissive at dusk/night)
 */
function buildMarinaArchitecture(): {
  solid: T.BufferGeometry;
  glass: T.BufferGeometry;
  lamps: T.BufferGeometry;
} {
  const parts: T.BufferGeometry[] = [];
  const glass: T.BufferGeometry[] = [];
  const lamps: T.BufferGeometry[] = [];

  const add = (
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    c: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => pushColored(parts, geo, x, y, z, c, rx, ry, rz);

  const addW = (
    geo: T.BufferGeometry,
    wx: number,
    wy: number,
    wz: number,
    c: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => add(geo, wx - ORIGIN_X, wy, wz - ORIGIN_Z, c, rx, ry, rz);

  const addGlassW = (
    geo: T.BufferGeometry,
    wx: number,
    wy: number,
    wz: number,
    c: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) =>
    pushColored(glass, geo, wx - ORIGIN_X, wy, wz - ORIGIN_Z, c, rx, ry, rz);

  const addLampW = (
    geo: T.BufferGeometry,
    wx: number,
    wy: number,
    wz: number,
    c: string,
  ) => pushColored(lamps, geo, wx - ORIGIN_X, wy, wz - ORIGIN_Z, c);

  // =========================================================================
  // 1. HISTORIC MASONRY LIGHTHOUSE + STONE BREAKWATER RING (local origin 0,0,0)
  // =========================================================================
  const ink = "#1e303e";
  const red = "#9e3b2e";
  const chalk = "#e8dcc6";
  const stoneBase = "#65605b";
  const ring = (y: number, bottom: number, top: number, h: number, c: string) =>
    add(new T.CylinderGeometry(top, bottom, h, 32), 0, y, 0, c);

  // Rubble-stone breakwater rock collar anchoring lighthouse into sea
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = 14.5 + ((i * 7) % 5) * 0.9;
    const rock = new T.DodecahedronGeometry(3.4 + ((i * 3) % 3) * 0.9, 1);
    rock.scale(1.25, 0.72, 1.08);
    add(
      rock,
      Math.sin(a) * rad,
      sea + 0.5 + (i % 3) * 0.45,
      Math.cos(a) * rad,
      i % 2 ? "#595551" : "#6c665f",
      0.2 * i,
      a,
      0.15 * i,
    );
  }
  ring(-8, 16, 13, 24, stoneBase);
  ring(4, 13.6, 13.6, 1.4, ink);
  for (let i = 0; i < 5; i++) {
    const r = 10 - i * 0.96;
    ring(9.5 + i * 10, r, r - 0.96, 10, i % 2 ? red : chalk);
    ring(4.8 + i * 10, r + 0.12, r + 0.12, 0.48, i % 2 ? "#7a2c22" : "#cbb89c");
    for (let j = 0; j < 4; j++) {
      const angle = Math.PI * (j * 0.5 + i * 0.18);
      const x = Math.sin(angle) * (r - 0.46);
      const z = Math.cos(angle) * (r - 0.46);
      add(new T.BoxGeometry(1.55, 3.6, 0.25), x, 9.4 + i * 10, z, ink, 0, angle);
      add(new T.BoxGeometry(2, 0.24, 0.65), x, 7.6 + i * 10, z, ink, 0, angle);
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
        0,
        a,
      );
    at(8.13, 57.7, 0.13, 2.5, 0.13);
    at(8.13, 58.8, 1.86, 0.14, 0.14);
    at(8.13, 57.7, 1.86, 0.12, 0.12);
    if (i % 2 === 0) at(4.36, 60, 0.29, 7, 0.29);
  }
  for (let i = 0; i < 9; i++) {
    add(
      new T.BoxGeometry(0.68, 0.5, 4.1),
      -12.3 + i * 0.48,
      4.9 + i * 0.49,
      0,
      "#8b7d6c",
    );
  }
  add(new T.BoxGeometry(0.54, 7, 3.9), -9.42, 9, 0, ink);
  add(new T.BoxGeometry(3, 0.6, 5), -9.8, 13.2, 0, red);

  // =========================================================================
  // 2. WATERFRONT ASHLAR STONE SEAWALL & CEDAR/TRAVERTINE ESPLANADE
  //    World X: 1554..1598, World Z: -1105..-575
  // =========================================================================
  const quayEdgeX = 1596;
  const seawallDepth = 9.2;
  const travertine = PALETTE.architecture.travertine;
  const seawallStone = "#7a7369";
  const copingStone = "#cfc2ac";
  const cedar = "#a68b6b";
  const cedarDark = "#544132";
  const bronze = "#3b3530";
  const roofZinc = "#3f4b54";

  // Continuous dressed ashlar seawall dropping below water level
  addW(
    new T.BoxGeometry(44, seawallDepth, 530),
    quayEdgeX - 22,
    0.25 - seawallDepth * 0.5,
    -840,
    seawallStone,
  );
  // Warm limestone esplanade paving deck
  addW(new T.BoxGeometry(42, 0.45, 528), quayEdgeX - 21, 0.35, -840, travertine);
  // Timber boardwalk strip along the water's edge
  addW(new T.BoxGeometry(7.2, 0.24, 528), quayEdgeX - 3.9, 0.62, -840, cedar);
  // Dressed stone coping along outer seawall edge
  addW(new T.BoxGeometry(1.1, 0.42, 528), quayEdgeX - 0.5, 0.72, -840, copingStone);
  // Lower stone tidal step shelf right at water edge
  addW(
    new T.BoxGeometry(3.5, 1.4, 526),
    quayEdgeX + 1.2,
    sea + 0.3,
    -840,
    "#57524c",
  );

  // Esplanade bronze harbor lamp posts, benches, stone planters & railings
  const pierZs = [-988, -898, -782, -692];
  for (let wz = -1080; wz <= -600; wz += 28) {
    // Bronze harbor street lamp
    addW(new T.CylinderGeometry(0.14, 0.22, 6.2, 8), quayEdgeX - 5.2, 3.8, wz, bronze);
    addW(new T.CylinderGeometry(0.55, 0.16, 0.45, 8), quayEdgeX - 5.2, 7.2, wz, bronze);
    addLampW(new T.SphereGeometry(0.46, 8, 8), quayEdgeX - 5.2, 6.82, wz, "#ffe3a8");

    // Skip planter/railing directly in front of pier gangway entrances
    const nearPier = pierZs.some((pz) => Math.abs(wz - pz) < 14);
    if (!nearPier) {
      // Coastal stone planter box with clipped greenery shrub
      addW(new T.BoxGeometry(3.6, 1.05, 5.4), quayEdgeX - 8.6, 1.1, wz + 11, copingStone);
      addW(new T.BoxGeometry(3.0, 0.3, 4.8), quayEdgeX - 8.6, 1.65, wz + 11, "#4a3f34");
      const shrub = new T.DodecahedronGeometry(1.65, 1);
      shrub.scale(1.1, 0.85, 1.45);
      addW(
        shrub,
        quayEdgeX - 8.6,
        2.55,
        wz + 11,
        wz % 56 === 0 ? PALETTE.foliage.deodarMid : PALETTE.foliage.chinarGreen,
      );
      // Timber waterside bench
      addW(new T.BoxGeometry(1.1, 0.18, 3.8), quayEdgeX - 3.6, 1.25, wz + 11, cedar);
      addW(new T.BoxGeometry(0.22, 0.65, 3.8), quayEdgeX - 4.1, 1.55, wz + 11, cedarDark);
    }
    // Seawall timber mooring bollards
    addW(new T.CylinderGeometry(0.28, 0.32, 1.35, 8), quayEdgeX - 0.8, 1.4, wz, bronze);
  }

  // =========================================================================
  // 3. SAFFRON MARINA YACHT CLUB & HARBORMASTER PAVILION (centerpiece)
  //    World X: 1564..1588, World Z: -876..-804
  // =========================================================================
  const clubX = 1576;
  const clubZ = -840;
  // Elevated travertine plinth + wide harbor terrace steps
  addW(new T.BoxGeometry(24, 1.4, 68), clubX, 1.15, clubZ, copingStone);
  addW(new T.BoxGeometry(3.2, 0.55, 42), clubX + 13.4, 0.8, clubZ, travertine);
  // Ground floor stone piers & warm timber core
  addW(new T.BoxGeometry(16, 5.4, 52), clubX - 2, 4.5, clubZ, PALETTE.architecture.warmPlaster);
  addGlassW(new T.BoxGeometry(0.3, 4.6, 46), clubX + 6.1, 4.5, clubZ, "#182b3a");
  addGlassW(new T.BoxGeometry(14, 4.6, 0.3), clubX - 1.5, 4.5, clubZ - 26.1, "#182b3a");
  addGlassW(new T.BoxGeometry(14, 4.6, 0.3), clubX - 1.5, 4.5, clubZ + 26.1, "#182b3a");
  // Warm timber interior ceiling glowing gently through windows
  addLampW(new T.BoxGeometry(12, 0.3, 44), clubX - 1, 6.7, clubZ, "#ffd596");
  // Timber colonnade supporting deep cantilevered veranda
  for (let dz = -24; dz <= 24; dz += 8) {
    addW(new T.BoxGeometry(0.55, 5.4, 0.55), clubX + 10.6, 4.5, clubZ + dz, cedarDark);
  }
  // Second floor mezzanine slab & glass balcony parapet
  addW(new T.BoxGeometry(24.5, 0.65, 62), clubX + 0.5, 7.5, clubZ, copingStone);
  addW(new T.BoxGeometry(14.5, 4.8, 38), clubX - 2.5, 10.2, clubZ, PALETTE.architecture.travertine);
  addGlassW(new T.BoxGeometry(0.3, 3.8, 34), clubX + 4.8, 10.2, clubZ, "#182b3a");
  addGlassW(new T.BoxGeometry(0.18, 1.35, 58), clubX + 12.2, 8.5, clubZ, "#233c4f");
  // Deep cantilevered architectural cantilevered timber roof + standing-seam zinc cap
  addW(new T.BoxGeometry(26.5, 0.55, 52), clubX + 1.2, 12.85, clubZ, cedar);
  addW(new T.BoxGeometry(27.2, 0.45, 53), clubX + 1.2, 13.32, clubZ, roofZinc);
  // Harbor master watch-tower cupola on north corner of clubhouse
  addW(new T.BoxGeometry(8.5, 4.2, 8.5), clubX + 1.0, 15.4, clubZ - 14, PALETTE.architecture.warmPlaster);
  addGlassW(new T.BoxGeometry(8.7, 2.2, 8.7), clubX + 1.0, 16.0, clubZ - 14, "#182b3a");
  addW(new T.BoxGeometry(10.8, 0.5, 10.8), clubX + 1.0, 17.75, clubZ - 14, roofZinc);
  // Nautical timber flagstaff with cross-yardarm
  addW(new T.CylinderGeometry(0.12, 0.24, 18, 8), clubX + 12, 9.6, clubZ - 32, chalk);
  addW(new T.CylinderGeometry(0.08, 0.08, 5.2, 6), clubX + 12, 14.5, clubZ - 32, chalk, Math.PI / 2);

  // Pergola sun-shades & café umbrella terrace along clubhouse apron
  for (const dz of [-42, 42]) {
    const pz = clubZ + dz;
    for (const dx of [-5, 5]) {
      for (const lz of [-9, 0, 9]) {
        addW(new T.BoxGeometry(0.45, 4.4, 0.45), clubX + 3 + dx, 2.8, pz + lz, cedarDark);
      }
    }
    for (let lz = -10; lz <= 10; lz += 2.2) {
      addW(new T.BoxGeometry(11.4, 0.22, 0.28), clubX + 3, 5.1, pz + lz, cedar);
    }
    // Café tables + warm cream parasols
    for (const lz of [-5.5, 5.5]) {
      addW(new T.CylinderGeometry(1.1, 1.1, 0.14, 10), clubX + 5, 1.55, pz + lz, travertine);
      addW(new T.CylinderGeometry(0.09, 0.09, 3.2, 6), clubX + 5, 2.2, pz + lz, bronze);
      addW(new T.ConeGeometry(2.6, 0.85, 10), clubX + 5, 3.9, pz + lz, dz < 0 ? "#e6d8be" : "#b86b4b");
    }
  }

  // =========================================================================
  // 4. NORTH CHANDLERY BOATHOUSE (z = -1042) & SOUTH WATERFRONT CAFE (z = -638)
  // =========================================================================
  for (const [bz, accent] of [
    [-1042, PALETTE.maritime.hullNavy],
    [-638, PALETTE.maritime.sailTanbark],
  ] as [number, string][]) {
    const bx = 1575;
    addW(new T.BoxGeometry(19, 1.0, 38), bx, 0.9, bz, copingStone);
    addW(new T.BoxGeometry(14.5, 6.2, 32), bx - 1.2, 4.5, bz, PALETTE.architecture.warmPlaster);
    addW(new T.BoxGeometry(14.8, 1.1, 32.4), bx - 1.2, 1.9, bz, accent);
    addGlassW(new T.BoxGeometry(0.28, 3.6, 26), bx + 6.1, 4.8, bz, "#182b3a");
    // Pitched coastal gable zinc roof (2 sloped planes + ridge cap)
    for (const s of [-1, 1]) {
      addW(
        new T.BoxGeometry(9.6, 0.38, 35.5),
        bx - 1.2 + s * 4.1,
        9.1,
        bz,
        roofZinc,
        0,
        0,
        s * -0.34,
      );
    }
    addW(new T.BoxGeometry(0.7, 0.5, 35.6), bx - 1.2, 10.65, bz, chalk);
  }

  // =========================================================================
  // 5. FOUR FLOATING TIMBER MARINA PIERS + FINGER DOCKS + PILINGS + GANGWAYS
  //    Water surface = sea (-7.0). Deck top sits realistically at y = -6.12!
  // =========================================================================
  const deckY = sea + 0.88; // 0.88m freeboard above waterline
  const pierLen = 114;
  const pierStartX = quayEdgeX + 12; // 1608 -> 1722
  const pierMidX = pierStartX + pierLen * 0.5;

  for (let p = 0; p < pierZs.length; p++) {
    const pz = pierZs[p];
    // Angled timber & steel gangway ramp sloping from seawall (y=0.65) down to floating pier (y=-6.12)
    const rampDx = 14.5;
    const rampDy = 0.65 - deckY;
    const rampLen = Math.hypot(rampDx, rampDy);
    const rampAngle = Math.atan2(rampDy, rampDx);
    const rampX = quayEdgeX + 5.8;
    const rampY = (0.65 + deckY) * 0.5;
    addW(new T.BoxGeometry(rampLen, 0.28, 3.6), rampX, rampY, pz, cedar, 0, 0, -rampAngle);
    for (const rs of [-1, 1]) {
      addW(
        new T.BoxGeometry(rampLen, 0.14, 0.14),
        rampX,
        rampY + 1.05,
        pz + rs * 1.75,
        bronze,
        0,
        0,
        -rampAngle,
      );
    }
    // Floating header landing pontoon
    addW(new T.BoxGeometry(6.5, 0.52, 9.2), pierStartX, deckY - 0.1, pz, cedar);
    addW(new T.BoxGeometry(6.7, 0.65, 9.4), pierStartX, sea - 0.05, pz, "#282e35");

    // Main floating walkway pier: concrete/steel pontoons + planked cedar deck + dark rubber bumper rails
    addW(new T.BoxGeometry(pierLen, 0.36, 4.8), pierMidX, deckY, pz, cedar);
    addW(new T.BoxGeometry(pierLen, 0.72, 4.4), pierMidX, sea - 0.04, pz, "#2a3038");
    for (const side of [-1, 1]) {
      addW(new T.BoxGeometry(pierLen + 0.3, 0.26, 0.24), pierMidX, deckY - 0.06, pz + side * 2.48, "#1e2228");
    }

    // Timber pilings driven into seabed with white/copper caps + shore-power pedestals + bollards
    for (let dx = 6; dx <= pierLen; dx += 18) {
      const px = pierStartX + dx;
      for (const side of [-1, 1]) {
        // Dark weathered timber piling
        addW(
          new T.CylinderGeometry(0.32, 0.36, 9.4, 8),
          px,
          sea + 0.1,
          pz + side * 2.75,
          cedarDark,
        );
        // Painted white marine piling cap
        addW(
          new T.CylinderGeometry(0.33, 0.33, 0.45, 8),
          px,
          sea + 4.85,
          pz + side * 2.75,
          chalk,
        );
      }
      // Shore-power pedestal with warm amber dock bollard light
      addW(new T.BoxGeometry(0.55, 1.35, 0.55), px, deckY + 0.8, pz, "#ded8cc");
      addLampW(new T.BoxGeometry(0.46, 0.28, 0.46), px, deckY + 1.52, pz, "#ffd790");
    }

    // Perpendicular finger docks creating individual boat slips on both sides of the pier
    for (let dx = 18; dx <= pierLen - 8; dx += 26) {
      const fx = pierStartX + dx;
      for (const side of [-1, 1]) {
        // Leave central fairway wide between pier 1 (-898) and pier 2 (-782)
        const fingerLen = 14.5;
        const fz = pz + side * (2.4 + fingerLen * 0.5);
        addW(new T.BoxGeometry(2.1, 0.32, fingerLen), fx, deckY - 0.02, fz, cedar);
        addW(new T.BoxGeometry(1.9, 0.62, fingerLen - 0.3), fx, sea - 0.08, fz, "#2a3038");
        // Black rubber fender edge + end piling + bronze mooring cleats
        addW(new T.BoxGeometry(2.26, 0.22, 0.24), fx, deckY - 0.05, pz + side * (2.4 + fingerLen), "#1e2228");
        addW(
          new T.CylinderGeometry(0.28, 0.32, 8.6, 8),
          fx,
          sea - 0.1,
          pz + side * (2.8 + fingerLen),
          cedarDark,
        );
        addW(
          new T.CylinderGeometry(0.29, 0.29, 0.36, 8),
          fx,
          sea + 4.2,
          pz + side * (2.8 + fingerLen),
          chalk,
        );
        // Mooring cleats
        for (const cz of [0.3, 0.72]) {
          addW(
            new T.BoxGeometry(0.55, 0.14, 0.18),
            fx,
            deckY + 0.2,
            pz + side * (2.4 + fingerLen * cz),
            bronze,
          );
        }
      }
    }
  }

  const solidGeo = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  const glassGeo = mergeGeometries(glass)!;
  glass.forEach((g) => g.dispose());
  const lampsGeo = mergeGeometries(lamps)!;
  lamps.forEach((g) => g.dispose());
  return { solid: solidGeo, glass: glassGeo, lamps: lampsGeo };
}

/**
 * Curated, natural berth allocation across Saffron Marina's 4 piers + open fairway:
 * Varied boat types, scales, bow-in/stern-in headings, and subtle slip angle offsets
 * so the marina feels lived-in rather than cloned!
 */
const SAFFRON_SLIPS: SlipPlacement[] = [
  // Pier 0 (north, z = -988) — trawlers near boathouse + cruising sloops
  { x: 1639, z: -1006, yaw: 0.04, scale: 0.94, preset: 8, phase: 0.4 },
  { x: 1665, z: -1007, yaw: Math.PI - 0.05, scale: 1.0, preset: 1, phase: 1.2 },
  { x: 1691, z: -1006, yaw: 0.03, scale: 0.92, preset: 0, phase: 2.1 },
  { x: 1715, z: -1006, yaw: Math.PI + 0.04, scale: 0.96, preset: 9, phase: 2.9 },
  { x: 1639, z: -970, yaw: Math.PI - 0.04, scale: 1.02, preset: 6, phase: 3.4 },
  { x: 1665, z: -969, yaw: -0.05, scale: 0.95, preset: 2, phase: 4.0 },
  { x: 1691, z: -970, yaw: Math.PI + 0.02, scale: 0.88, preset: 3, phase: 4.8 },

  // Pier 1 (center-north, z = -898) — luxury motor yachts & sailboats
  { x: 1639, z: -916, yaw: 0.05, scale: 0.95, preset: 3, phase: 0.8 },
  { x: 1665, z: -916, yaw: Math.PI - 0.03, scale: 1.04, preset: 0, phase: 1.7 },
  { x: 1691, z: -917, yaw: -0.04, scale: 0.96, preset: 5, phase: 2.5 },
  { x: 1639, z: -879, yaw: Math.PI + 0.06, scale: 0.98, preset: 7, phase: 3.1 },
  { x: 1665, z: -878, yaw: 0.02, scale: 0.92, preset: 1, phase: 3.9 },
  { x: 1705, z: -877, yaw: Math.PI - 0.04, scale: 0.96, preset: 4, phase: 4.6 },

  // Pier 2 (center-south, z = -782) — prime yacht & sloop berths facing Yacht Club fairway
  { x: 1639, z: -801, yaw: -0.04, scale: 0.96, preset: 6, phase: 0.3 },
  { x: 1665, z: -802, yaw: Math.PI + 0.03, scale: 1.05, preset: 2, phase: 1.5 },
  { x: 1704, z: -803, yaw: -0.02, scale: 0.98, preset: 5, phase: 2.4 },
  { x: 1639, z: -764, yaw: Math.PI - 0.05, scale: 0.94, preset: 1, phase: 3.3 },
  { x: 1665, z: -763, yaw: 0.06, scale: 1.02, preset: 0, phase: 4.2 },
  { x: 1691, z: -764, yaw: Math.PI + 0.02, scale: 0.95, preset: 7, phase: 5.1 },

  // Pier 3 (south, z = -692) — runabouts, sloops & visiting superyacht
  { x: 1639, z: -710, yaw: 0.03, scale: 0.92, preset: 3, phase: 0.9 },
  { x: 1665, z: -710, yaw: Math.PI - 0.04, scale: 0.98, preset: 2, phase: 1.9 },
  { x: 1694, z: -711, yaw: 0.02, scale: 0.94, preset: 4, phase: 2.8 },
  { x: 1639, z: -674, yaw: Math.PI + 0.04, scale: 1.05, preset: 6, phase: 3.7 },
  { x: 1665, z: -673, yaw: -0.03, scale: 0.96, preset: 0, phase: 4.5 },

  // Two vessels underway / anchored gracefully in the central fairway & outer basin
  { x: 1736, z: -842, yaw: 0.72, scale: 1.08, preset: 0, phase: 1.1 },
  { x: 1756, z: -754, yaw: -0.45, scale: 0.96, preset: 2, phase: 2.6 },
];

export function Marina({
  space,
  restored,
}: {
  space: Space;
  restored: boolean;
}) {
  const { solid, glass, lamps } = useMemo(buildMarinaArchitecture, []);
  const lens = useRef<T.MeshBasicMaterial>(null);
  const lampMat = useRef<T.MeshStandardMaterial>(null);
  const group = useRef<T.Group>(null);
  const birds = useRef<T.Group>(null);

  useLayoutEffect(() => {
    const cleanups = [
      space.add(ORIGIN_X, ORIGIN_Z, 8, 8, 68),
      // Yacht Club Pavilion + Boathouse + South Cafe colliders
      space.add(1576, -840, 12, 34, 18, "building"),
      space.add(1575, -1042, 9, 18, 11, "building"),
      space.add(1575, -638, 9, 18, 11, "building"),
    ];
    return () => cleanups.forEach((fn) => fn());
  }, [space]);

  useFrame(({ camera, clock }) => {
    const near =
      Math.hypot(camera.position.x - ORIGIN_X, camera.position.z - ORIGIN_Z) <
      2450;
    group.current!.visible = near;
    if (!near) return;
    const t = clock.elapsedTime;
    const beacon = Math.pow(0.5 + 0.5 * Math.cos(t * 2.3), 12);
    lens
      .current!.color.set(restored ? "#89f0d8" : "#f5b058")
      .multiplyScalar(0.9 + (1 - daylight.value) * 1.45 + beacon * 5.2);
    if (lampMat.current) {
      lampMat.current.emissiveIntensity = 0.45 + (1 - daylight.value) * 2.4;
    }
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
    <group ref={group} position={[ORIGIN_X, 0, ORIGIN_Z]}>
      <mesh geometry={solid} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.86}
          metalness={0.02}
          customProgramCacheKey={() => "canvas-marina-solid"}
          onBeforeCompile={(shader) =>
            applyStylizedShader(shader, {
              rampStrength: 0.84,
              shadowTintStrength: 0.64,
              rimStrength: 0.25,
              brushStrength: 0.16,
              brushScale: 0.16,
            })
          }
        />
      </mesh>
      <mesh geometry={glass}>
        <meshPhysicalMaterial
          color="#2c5973"
          roughness={0.14}
          metalness={0.08}
          clearcoat={0.65}
          clearcoatRoughness={0.14}
          customProgramCacheKey={() => "canvas-marina-glass"}
          onBeforeCompile={(shader) =>
            applyStylizedShader(shader, {
              rampStrength: 0.65,
              shadowTintStrength: 0.4,
              rimStrength: 0.35,
              brushStrength: 0,
              specStyle: 0.82,
            })
          }
        />
      </mesh>
      <mesh geometry={lamps}>
        <meshStandardMaterial
          ref={lampMat}
          vertexColors
          emissive="#ffcf82"
          emissiveIntensity={0.8}
          roughness={0.35}
        />
      </mesh>

      {/* Moored & underway bespoke maritime fleet */}
      <MarinaFleet slips={SAFFRON_SLIPS} originX={ORIGIN_X} originZ={ORIGIN_Z} />

      {/* Lighthouse Fresnel lens lantern */}
      <mesh position-y={60.64}>
        <cylinderGeometry args={[4.27, 4.27, 5.85, 24]} />
        <meshBasicMaterial ref={lens} toneMapped={false} />
      </mesh>

      {/* Circling coastal seabirds */}
      <group ref={birds}>
        {[0, 1, 2, 3, 4].map((i) => (
          <group key={i}>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position-x={s * 0.75} scale={[0.93, 0.096, 0.43]}>
                  <sphereGeometry args={[1, 6, 4]} />
                  <meshStandardMaterial color="#e8e0cf" roughness={0.8} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
