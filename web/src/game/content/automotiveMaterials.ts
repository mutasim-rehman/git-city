import * as T from "three";
import { stylizeMaterial } from "@/lib/city/stylizedShader";

/**
 * Northstar — Calibrated PBR Automotive Material System
 *
 * Layered automotive finishes with material-specific roughness and controlled
 * clearcoat response — avoiding both the excessive polished-plastic look and
 * overly flat/dull shading.
 */

export const MAT = {
  PAINT_GLOSS: 0,
  PAINT_SATIN: 1,
  PAINT_MATTE: 2,
  RUBBER: 3,
  PLASTIC: 4,
  ALUMINUM: 5,
  CHROME: 6,
  GLASS_DARK: 7,
  LEATHER: 8,
  FABRIC: 9,
  PANEL_GAP: 10,
  LAMP_LENS: 11,
} as const;

export type MatSlot = (typeof MAT)[keyof typeof MAT];

export type PaintFinishMode = "gloss" | "satin" | "matte";

export function paintSlotForFinish(mode: PaintFinishMode): MatSlot {
  if (mode === "satin") return MAT.PAINT_SATIN;
  if (mode === "matte") return MAT.PAINT_MATTE;
  return MAT.PAINT_GLOSS;
}

function makeMicroTexture(
  size: number,
  seedInit: number,
  mode: "stipple" | "brushed" | "leather" | "fabric" | "tire",
): T.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  let seed = seedInit >>> 0;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  if (mode === "stipple") {
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + Math.round((rand() - 0.5) * 44);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  } else if (mode === "tire") {
    // Realistic directional rubber tread blocks & fine sipes
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + Math.round((rand() - 0.5) * 32);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // Circumferential drainage grooves + angled tread chevron sipes
    ctx.fillStyle = "rgba(45,45,45,0.75)";
    for (const gx of [size * 0.24, size * 0.5, size * 0.76]) {
      ctx.fillRect(gx - 3, 0, 6, size);
    }
    ctx.strokeStyle = "rgba(55,55,55,0.65)";
    ctx.lineWidth = 4;
    for (let y = 0; y < size; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size * 0.45, y + 7);
      ctx.moveTo(size, y);
      ctx.lineTo(size * 0.55, y + 7);
      ctx.stroke();
    }
  } else if (mode === "brushed") {
    for (let y = 0; y < size; y++) {
      const v = 114 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < size * 2; i++) {
      const y = Math.floor(rand() * size);
      const x = Math.floor(rand() * size);
      const w = 14 + Math.floor(rand() * 44);
      const v = 98 + Math.floor(rand() * 60);
      ctx.fillStyle = `rgba(${v},${v},${v},0.42)`;
      ctx.fillRect(x, y, w, 1);
    }
  } else if (mode === "leather") {
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 2 + rand() * 3.2;
      const v = 112 + Math.floor(rand() * 32);
      ctx.fillStyle = `rgba(${v},${v},${v},0.52)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === "fabric") {
    const step = 4;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const checker = ((x / step + y / step) & 1) === 0;
        const v = (checker ? 142 : 114) + Math.floor((rand() - 0.5) * 14);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, step, step);
      }
    }
  }

  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(
    mode === "brushed" ? 3 : mode === "tire" ? 5 : 6,
    mode === "brushed" ? 3 : mode === "tire" ? 5 : 6,
  );
  tex.needsUpdate = true;
  return tex;
}

let cachedMaterials: T.Material[] | null = null;
let cachedGlazing: T.MeshPhysicalMaterial | null = null;
let cachedLampCover: T.MeshPhysicalMaterial | null = null;

/**
 * Shared ordered array of independent PBR automotive materials matching MAT slots.
 * Compatible with BufferGeometry.groups so a single coachwork Mesh renders
 * every surface with true material separation and zero shader hacks.
 */
export function getAutomotiveMaterials(): T.Material[] {
  if (cachedMaterials) return cachedMaterials;

  const stippleBump = makeMicroTexture(128, 1013, "stipple");
  const tireBump = makeMicroTexture(128, 2029, "tire");
  const brushedBump = makeMicroTexture(128, 3041, "brushed");
  const leatherBump = makeMicroTexture(128, 4057, "leather");
  const fabricBump = makeMicroTexture(128, 5077, "fabric");

  cachedMaterials = [
    // 0: Gloss Illustrated Coachwork — graphic cel band + crisp hand-painted rim & subtle ink edge
    stylizeMaterial(
      new T.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.42,
        metalness: 0.08,
        clearcoat: 0.42,
        clearcoatRoughness: 0.28,
        reflectivity: 0.42,
        envMapIntensity: 0.46,
      }),
      "auto-paint-gloss",
      { rampStrength: 0.94, shadowTintStrength: 0.78, rimStrength: 0.42, brushStrength: 0.11, brushScale: 0.65, specStyle: 0.92 },
    ),

    // 1: Satin Illustrated Paint
    stylizeMaterial(
      new T.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.56,
        metalness: 0.05,
        clearcoat: 0.18,
        clearcoatRoughness: 0.36,
        reflectivity: 0.32,
        envMapIntensity: 0.38,
      }),
      "auto-paint-satin",
      { rampStrength: 0.94, shadowTintStrength: 0.78, rimStrength: 0.38, brushStrength: 0.12, brushScale: 0.6, specStyle: 0.92 },
    ),

    // 2: Matte Illustrated Paint
    stylizeMaterial(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.86,
        metalness: 0.0,
        envMapIntensity: 0.24,
      }),
      "auto-paint-matte",
      { rampStrength: 0.95, shadowTintStrength: 0.8, rimStrength: 0.32, brushStrength: 0.14, brushScale: 0.55, specStyle: 0.92 },
    ),

    // 3: Rubber — crisp readable dark tires & window seals
    stylizeMaterial(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.01,
        envMapIntensity: 0.24,
        bumpMap: tireBump ?? undefined,
        bumpScale: 0.018,
      }),
      "auto-rubber",
      { rampStrength: 0.78, shadowTintStrength: 0.5, rimStrength: 0.18, brushStrength: 0, specStyle: 0.8 },
    ),

    // 4: Stylized Trim Plastic
    stylizeMaterial(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.76,
        metalness: 0.03,
        envMapIntensity: 0.32,
        bumpMap: stippleBump ?? undefined,
        bumpScale: 0.006,
      }),
      "auto-plastic",
      { rampStrength: 0.8, shadowTintStrength: 0.55, rimStrength: 0.2, brushStrength: 0, specStyle: 0.8 },
    ),

    // 5: Painted / Brushed Alloy Wheels & Trim
    stylizeMaterial(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.36,
        metalness: 0.68,
        envMapIntensity: 0.75,
        bumpMap: brushedBump ?? undefined,
        bumpScale: 0.004,
      }),
      "auto-alloy",
      { rampStrength: 0.74, shadowTintStrength: 0.52, rimStrength: 0.28, brushStrength: 0, specStyle: 0.84 },
    ),

    // 6: Stylized Chrome Accent
    stylizeMaterial(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.2,
        metalness: 0.82,
        envMapIntensity: 0.88,
      }),
      "auto-chrome",
      { rampStrength: 0.65, shadowTintStrength: 0.42, rimStrength: 0.32, brushStrength: 0, specStyle: 0.88 },
    ),

    // 7: Stylized Dark Automotive Glass (crisp sky-tinted sheen)
    stylizeMaterial(
      new T.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.16,
        metalness: 0.08,
        clearcoat: 0.56,
        clearcoatRoughness: 0.12,
        envMapIntensity: 0.86,
      }),
      "auto-glass-dark",
      { rampStrength: 0.72, shadowTintStrength: 0.45, rimStrength: 0.36, brushStrength: 0, specStyle: 0.9 },
    ),

    // 8: Leather
    stylizeMaterial(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.68,
        metalness: 0.02,
        envMapIntensity: 0.3,
        bumpMap: leatherBump ?? undefined,
        bumpScale: 0.009,
      }),
      "auto-leather",
      { rampStrength: 0.8, shadowTintStrength: 0.55, rimStrength: 0.18, brushStrength: 0, specStyle: 0.75 },
    ),

    // 9: Fabric
    stylizeMaterial(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.2,
        bumpMap: fabricBump ?? undefined,
        bumpScale: 0.012,
      }),
      "auto-fabric",
      { rampStrength: 0.82, shadowTintStrength: 0.55, rimStrength: 0.14, brushStrength: 0, specStyle: 0.75 },
    ),

    // 10: Panel Gap / Cavity
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.08,
    }),

    // 11: Optical Lamp Lens
    new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.85,
    }),
  ];

  return cachedMaterials;
}

/** Transparent stylized automotive glazing for windshield, side glass & rear window */
export function getGlazingMaterial(): T.MeshPhysicalMaterial {
  if (cachedGlazing) return cachedGlazing;
  cachedGlazing = stylizeMaterial(
    new T.MeshPhysicalMaterial({
      color: "#2b4d66",
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.54,
      clearcoatRoughness: 0.12,
      ior: 1.5,
      reflectivity: 0.62,
      envMapIntensity: 0.88,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    }),
    "auto-glazing",
    { rampStrength: 0.7, shadowTintStrength: 0.38, rimStrength: 0.38, brushStrength: 0, specStyle: 0.9 },
  );
  return cachedGlazing;
}

/** Transparent optical polycarbonate cover glass for recessed headlight & taillight housings */
export function getLampCoverMaterial(): T.MeshPhysicalMaterial {
  if (cachedLampCover) return cachedLampCover;
  cachedLampCover = new T.MeshPhysicalMaterial({
    color: "#e2ebf2",
    roughness: 0.05,
    metalness: 0.03,
    clearcoat: 0.92,
    clearcoatRoughness: 0.05,
    ior: 1.52,
    reflectivity: 0.78,
    envMapIntensity: 1.15,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  return cachedLampCover;
}
