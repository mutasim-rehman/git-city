"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createSilhouetteHullMaterial, createSilhouetteProxyGeometry } from "./Contours";
import {
  createInkMaterial,
  createInkUniformBank,
  updateInkUniformBank,
} from "./InkMaterial";
import { INK_SWATCHES, weatherStateFromIndex } from "./Palette";

/**
 * Explicit Kite Press reference preview paint for cm1 Comet GT (05-ASSET-GRAMMAR.md).
 * Passed explicitly to <Motor> in slice mode — NEVER persisted to localStorage or global PALETTE.
 */
export const INK_REFERENCE_COUPE_YELLOW = INK_SWATCHES.actors[2]; // "#FFCD32"

function normalize(raw: T.BufferGeometry): T.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  if (!g.getAttribute("uv")) {
    const c = g.getAttribute("position").count;
    g.setAttribute("uv", new T.BufferAttribute(new Float32Array(c * 2), 2));
  }
  for (const name of Object.keys(g.attributes)) {
    if (name !== "position" && name !== "normal" && name !== "uv") {
      g.deleteAttribute(name);
    }
  }
  return g;
}

function mergeClean(parts: T.BufferGeometry[]): T.BufferGeometry {
  const norm = parts.map(normalize);
  const merged = mergeGeometries(norm, false);
  norm.forEach((g) => g.dispose());
  parts.forEach((g) => g.dispose());
  if (!merged) throw new Error("[INK-12] mergeGeometries failed in Coupe.ts");
  return merged;
}

/**
 * Build Kite Press local-axis trim overlays aligned to cometGT.ts dimensions
 * (W=2.04, L=4.82, Z_NOSE=-4.82, Z_TAIL=+4.82, ROOF_Y=2.74):
 * - Twin dark longitudinal racing stripes over hood, roof, and decklid
 * - Dark rear tail-lamp surround panel (brake lights sit proud at z=4.81 for high contrast!)
 * - Crisp thin bright chrome rear bumper & beltline shoulder accents
 * - License plate recess frame
 */
function buildInkCometTrimGeometries() {
  const darkParts: T.BufferGeometry[] = [];
  const chromeParts: T.BufferGeometry[] = [];

  // 1. Twin dark longitudinal racing stripes along hood, roof, and rear trunk decklid
  //    Match cometGT.ts exact hoodSurfaceY(xAbs, z) = beltY(z) + 0.055*(1-u^2) + powerBulge so stripes NEVER clip!
  const smoothstep = (e0: number, e1: number, v: number) => {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const hoodY = (z: number) => {
    const t = Math.max(0, Math.min(1, (z - -4.82) / (-1.68 - -4.82)));
    const base = 1.36 + (1.69 - 1.36) * Math.pow(t, 0.65);
    const brow = 0.065 * Math.exp(-Math.pow((z - -2.96) / 0.85, 2));
    const u = 0.42 / (2.04 * 0.75);
    const crown = 0.055 * (1 - u * u);
    const bulge =
      0.036 *
      smoothstep(0.58, 0.22, u) *
      smoothstep(-4.42, -3.47, z) *
      smoothstep(-1.6, -2.23, z);
    return base + brow + crown + bulge + 0.022;
  };
  for (const sx of [-0.42, 0.42]) {
    const hoodSegs = 10;
    for (let i = 0; i < hoodSegs; i++) {
      const z0 = -4.55 + (i / hoodSegs) * 2.75;
      const z1 = -4.55 + ((i + 1) / hoodSegs) * 2.75;
      const y0 = hoodY(z0);
      const y1 = hoodY(z1);
      const dz = z1 - z0;
      const dy = y1 - y0;
      const len = Math.hypot(dz, dy) + 0.02;
      const pitch = Math.atan2(dy, dz);
      const seg = new T.BoxGeometry(0.35, 0.024, len).toNonIndexed();
      seg.rotateX(-pitch);
      seg.translate(sx, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      darkParts.push(seg);
    }

    // Roof stripe (z = -0.26 .. 1.42, ROOF_Y = 2.74)
    const roof = new T.BoxGeometry(0.35, 0.032, 1.72).toNonIndexed();
    roof.translate(sx, 2.772, 0.58);
    darkParts.push(roof);

    // Rear trunk decklid stripe (z = 3.44 .. 4.74, slopes gently from 1.78 to 1.67)
    const trunk = new T.BoxGeometry(0.35, 0.03, 1.32).toNonIndexed();
    trunk.rotateX(0.085);
    trunk.translate(sx, 1.755, 4.09);
    darkParts.push(trunk);

    // Subtle vertical trunk lip drop accent
    const drop = new T.BoxGeometry(0.35, 0.14, 0.035).toNonIndexed();
    drop.translate(sx, 1.61, 4.775);
    darkParts.push(drop);
  }

  // 2. Matte black recessed rear tail panel behind live brake lamps (z = 4.795)
  const rearPanel = new T.BoxGeometry(3.38, 0.42, 0.045).toNonIndexed();
  rearPanel.translate(0, 1.32, 4.788);
  darkParts.push(rearPanel);

  // Dark license plate recess surround beneath rear panel
  const plateRecess = new T.BoxGeometry(0.96, 0.28, 0.05).toNonIndexed();
  plateRecess.translate(0, 0.96, 4.79);
  darkParts.push(plateRecess);

  // 3. Crisp bright thin chrome rear bumper & beltline highlights (05-ASSET-GRAMMAR)
  const rearBumper = new T.BoxGeometry(3.62, 0.15, 0.12).toNonIndexed();
  rearBumper.translate(0, 0.68, 4.86);
  chromeParts.push(rearBumper);

  const frontBumper = new T.BoxGeometry(3.42, 0.14, 0.12).toNonIndexed();
  frontBumper.translate(0, 0.64, -4.84);
  chromeParts.push(frontBumper);

  // Crisp light plate face inside dark recess
  const plateFace = new T.BoxGeometry(0.82, 0.2, 0.03).toNonIndexed();
  plateFace.translate(0, 0.96, 4.815);
  chromeParts.push(plateFace);

  // Beltline chrome highlight strips along left & right door/fender shoulder creases
  for (const side of [-1, 1]) {
    const belt = new T.BoxGeometry(0.032, 0.055, 6.2).toNonIndexed();
    belt.translate(side * 1.945, 1.56, 0.12);
    chromeParts.push(belt);
  }

  return {
    darkTrim: mergeClean(darkParts),
    chromeTrim: mergeClean(chromeParts),
  };
}

/**
 * Isolated Project Ink overlay for the playable cm1 Comet GT (shared between
 * CarShowroom preview and StreetView driving). Never mutates global automotiveMaterials.
 */
export function InkCometOverlay({
  bodyGeometry,
}: {
  bodyGeometry: T.BufferGeometry;
}) {
  const { gl, camera } = useThree();
  const bank = useMemo(() => createInkUniformBank(), []);

  const trim = useMemo(() => buildInkCometTrimGeometries(), []);
  const hullGeo = useMemo(
    () => createSilhouetteProxyGeometry(bodyGeometry, { edgeWeight: 1.15 }),
    [bodyGeometry],
  );

  const materials = useMemo(() => {
    return {
      darkTrim: createInkMaterial({
        bank,
        materialClass: "masonry",
        color: INK_SWATCHES.contour[0], // Ink Contour #171C30
        lowTier: false,
      }),
      chromeTrim: createInkMaterial({
        bank,
        materialClass: "chrome",
        color: "#E8EEF2",
        lowTier: false,
      }),
      hull: createSilhouetteHullMaterial(bank, { linePx: 1.85 }),
    };
  }, [bank]);

  useEffect(() => {
    return () => {
      trim.darkTrim.dispose();
      trim.chromeTrim.dispose();
      hullGeo.dispose();
      materials.darkTrim.dispose();
      materials.chromeTrim.dispose();
      materials.hull.dispose();
    };
  }, [trim, hullGeo, materials]);

  useFrame(({ clock }) => {
    updateInkUniformBank(bank, {
      camera,
      renderer: gl,
      hour: 16.75,
      weather: weatherStateFromIndex(0),
      elapsedSeconds: clock.elapsedTime,
      shadowsEnabled: true,
      powered: 1.0,
      linePx: 1.85,
    });
  });

  return (
    <group name="ink-cm1-overlay">
      <mesh geometry={trim.darkTrim} material={materials.darkTrim} />
      <mesh geometry={trim.chromeTrim} material={materials.chromeTrim} />
      <mesh geometry={hullGeo} material={materials.hull} />
    </group>
  );
}
