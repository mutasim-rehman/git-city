import * as T from "three";

/**
 * NORTHSTAR — Project Canvas
 * Shared Stylized Animated-Film Rendering Core
 *
 * Combines Arcane painterly brush planes, Studio Ghibli environmental warmth,
 * Zelda real-time soft cel shading, and Firewatch colored shadows & atmosphere.
 *
 * All stylized materials share one set of live uniforms updated once per frame
 * from `Climate.tsx` / `atmosphere.ts`, avoiding per-mesh material bloat.
 */

// ─── Shared Live Mood Uniforms ────────────────────────────────────────────────

export const stylizedUniforms = {
  /** Colored shadow tint (cool spruce/indigo/teal per time-of-day & rain) */
  uShadowTint: { value: new T.Color("#365470") },
  /** Warm sunlight bounce / rim tint */
  uRimColor: { value: new T.Color("#f6dca3") },
  /** Near-to-mid atmospheric scatter color (Firewatch layered haze) */
  uHazeMid: { value: new T.Color("#89a9c4") },
  /** Far horizon atmospheric silhouette color */
  uHazeFar: { value: new T.Color("#bcdde0") },
  /** 0 = night, 1 = full day */
  uSunStrength: { value: 1.0 },
  /** 0 = clear, 1 = heavy sunset/golden warmth */
  uSunsetFactor: { value: 0.0 },
  /** 0 = dry, 1 = rainy atmospheric mood */
  uRainMood: { value: 0.0 },
  /** Painterly brushstroke atlas */
  uBrushAtlas: { value: null as T.DataTexture | null },
};

// ─── Procedural Painterly Brushwork Atlas (256x256, shared once) ──────────────

let cachedBrushAtlas: T.DataTexture | null = null;

/**
 * Generates a tileable painterly canvas / gouache brushstroke texture:
 *  R = directional horizontal brush dabs (for plaster, paint, wood)
 *  G = soft stippled watercolor wash (for terrain, foliage, stone)
 *  B = crisp palette-knife facet variation (for Arcane architecture & cliffs)
 *  A = broad pigment density clouds (for organic color modulation)
 */
export function getBrushAtlas(): T.DataTexture {
  if (cachedBrushAtlas) return cachedBrushAtlas;
  const size = 256;
  const data = new Uint8Array(size * size * 4);

  let seed = 918273;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  // Base periodic value fields
  const f1 = new Float32Array(size * size);
  const f2 = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    f1[i] = rand();
    f2[i] = rand();
  }

  const sample = (field: Float32Array, x: number, y: number, period: number) => {
    const px = ((x % period) + period) % period;
    const py = ((y % period) + period) % period;
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const fx = px - ix;
    const fy = py - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const x1 = (ix + 1) % period;
    const y1 = (iy + 1) % period;
    const a = field[ix + iy * size];
    const b = field[x1 + iy * size];
    const c = field[ix + y1 * size];
    const d = field[x1 + y1 * size];
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
  };

  // Paint overlapping soft gouache strokes into channel buffers
  const strokes = new Float32Array(size * size).fill(0.5);
  const facets = new Float32Array(size * size).fill(0.5);

  for (let s = 0; s < 420; s++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const len = 10 + rand() * 26;
    const wid = 2.5 + rand() * 5.5;
    const ang = (rand() - 0.5) * 0.45 + (s % 4 === 0 ? Math.PI * 0.5 : 0);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const tone = 0.25 + rand() * 0.55;
    const facetTone = 0.18 + rand() * 0.68;
    const rad = Math.ceil(Math.max(len, wid));

    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        const lx = dx * ca + dy * sa;
        const ly = -dx * sa + dy * ca;
        const nx = lx / len;
        const ny = ly / wid;
        const dist2 = nx * nx + ny * ny;
        if (dist2 < 1.0) {
          const w = (1 - dist2) * (1 - dist2);
          const tx = (Math.floor(cx + dx) + size * 4) % size;
          const ty = (Math.floor(cy + dy) + size * 4) % size;
          const idx = tx + ty * size;
          strokes[idx] = strokes[idx] * (1 - w * 0.55) + tone * (w * 0.55);
          if (s < 180) {
            facets[idx] = facets[idx] * (1 - w * 0.65) + facetTone * (w * 0.65);
          }
        }
      }
    }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = x + y * size;
      const wash =
        0.55 * sample(f1, x / 16, y / 16, size / 16) +
        0.3 * sample(f2, x / 8, y / 8, size / 8) +
        0.15 * sample(f1, x / 4, y / 4, size / 4);
      const cloud =
        0.65 * sample(f2, x / 32, y / 32, size / 32) +
        0.35 * sample(f1, x / 16, y / 16, size / 16);

      data[idx * 4 + 0] = Math.round(T.MathUtils.clamp(strokes[idx], 0, 1) * 255);
      data[idx * 4 + 1] = Math.round(T.MathUtils.clamp(wash, 0, 1) * 255);
      data[idx * 4 + 2] = Math.round(T.MathUtils.clamp(facets[idx], 0, 1) * 255);
      data[idx * 4 + 3] = Math.round(T.MathUtils.clamp(cloud, 0, 1) * 255);
    }
  }

  const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedBrushAtlas = tex;
  stylizedUniforms.uBrushAtlas.value = tex;
  return tex;
}

// ─── Shared Soft Cel-Shading + Colored Shadows + Painterly Rim Patch ──────────

export interface StylizedOptions {
  /** Strength of soft cel-band quantization (0 = realistic, 1 = full animated-film ramp) */
  rampStrength?: number;
  /** Strength of colored shadow lift in dark / occluded zones */
  shadowTintStrength?: number;
  /** Strength of subtle sunlit / sky rim light on grazing silhouettes */
  rimStrength?: number;
  /** World-space painterly brushwork modulation strength (0 disables brush sampling) */
  brushStrength?: number;
  /** World-space brush UV scale */
  brushScale?: number;
  /** Specular tightening / stylization factor (0 = keep PBR, 1 = crisp controlled sheen) */
  specStyle?: number;
  /** Whether the geometry is instanced */
  instanced?: boolean;
}

/**
 * Patches any Three.js MeshStandardMaterial or MeshPhysicalMaterial shader via
 * `onBeforeCompile` to render with Project Canvas's unified animated-film shading:
 *   1. Soft 3-band cel diffuse ramp (smoothstep bands — never harsh binary cuts).
 *   2. Chromatic colored shadows driven by live mood palette (`uShadowTint`).
 *   3. Subtle Arcane/Ghibli painterly brushstroke plane modulation.
 *   4. Controlled specular highlights (eliminating plastic sheen).
 *   5. View-dependent sunlit & sky silhouette rim light.
 */
export function applyStylizedShader(
  shader: T.WebGLProgramParametersWithUniforms,
  opts: StylizedOptions = {},
) {
  const {
    rampStrength = 0.78,
    shadowTintStrength = 0.58,
    rimStrength = 0.22,
    brushStrength = 0.14,
    brushScale = 0.18,
    specStyle = 0.65,
  } = opts;

  getBrushAtlas();
  Object.assign(shader.uniforms, stylizedUniforms);

  // Inject world position varying if painterly brushwork is active
  if (brushStrength > 0.001) {
    if (!shader.vertexShader.includes("varying vec3 vCanvasWorld;")) {
      shader.vertexShader =
        "varying vec3 vCanvasWorld;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
          #ifdef USE_INSTANCING
            vCanvasWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vCanvasWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
          #endif`,
        );
    }
  }

  // Add uniforms & stylized helper functions to fragment shader
  const decl = `
uniform vec3 uShadowTint;
uniform vec3 uRimColor;
uniform float uSunStrength;
uniform float uSunsetFactor;
uniform float uRainMood;
uniform sampler2D uBrushAtlas;
${brushStrength > 0.001 ? "varying vec3 vCanvasWorld;\n" : ""}
// Soft 3-band animated-film diffuse ramp (Zelda / Arcane aesthetic)
float canvasDiffuseRamp(float ndotl) {
  float shadowBand = smoothstep(-0.08, 0.18, ndotl);
  float midBand = smoothstep(0.24, 0.56, ndotl);
  float litBand = smoothstep(0.68, 0.94, ndotl);
  float cel = 0.16 + 0.42 * shadowBand + 0.30 * midBand + 0.12 * litBand;
  return mix(max(ndotl, 0.0), cel, ${rampStrength.toFixed(3)});
}
`;

  if (!shader.fragmentShader.includes("canvasDiffuseRamp")) {
    shader.fragmentShader = decl + shader.fragmentShader;
  }

  // 1. Subtle painterly brushwork value & hue plane variation in color_fragment
  if (brushStrength > 0.001) {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      {
        vec2 bUv = (vCanvasWorld.xz + vec2(vCanvasWorld.y * 0.72, -vCanvasWorld.y * 0.48)) * ${brushScale.toFixed(4)};
        vec4 bTex = texture2D(uBrushAtlas, bUv);
        float strokeVal = (bTex.r - 0.5) * 0.65 + (bTex.b - 0.5) * 0.55;
        float pigment = (bTex.a - 0.5) * 0.42;
        float dFade = 1.0 - smoothstep(140.0, 520.0, length(cameraPosition - vCanvasWorld));
        diffuseColor.rgb *= 1.0 + (strokeVal * ${brushStrength.toFixed(3)} + pigment * ${(brushStrength * 0.7).toFixed(3)}) * dFade;
        // Subtle warm/cool hue split across painted brush strokes
        diffuseColor.rgb *= mix(vec3(0.97, 0.99, 1.03), vec3(1.03, 1.00, 0.96), bTex.g);
      }`,
    );
  }

  // 2. Inject stylized cel ramp, colored shadows, controlled specular & sky-biased rim light
  // right after #include <lights_fragment_end>.
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <lights_fragment_end>",
    `#include <lights_fragment_end>
    {
      float dirLum = dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722));
      float indLum = dot(reflectedLight.indirectDiffuse, vec3(0.2126, 0.7152, 0.0722));
      float totalLum = max(dirLum + indLum, 0.0001);
      float litRatio = clamp(dirLum / max(totalLum, 0.16), 0.0, 1.45);

      // Soft 3-step animated-film cel curve on direct diffuse ratio
      float ramped = canvasDiffuseRamp(clamp(litRatio * 0.86, 0.0, 1.0));
      float remapScale = mix(1.0, ramped / max(litRatio, 0.14), ${rampStrength.toFixed(3)} * smoothstep(0.02, 0.24, dirLum));
      reflectedLight.directDiffuse *= clamp(remapScale, 0.68, 1.44);

      // Chromatic colored shadows (never muddy grey/black)
      float shadowMask = 1.0 - smoothstep(0.025, 0.44, dirLum);
      vec3 coloredShadow = material.diffuseColor * uShadowTint * (0.34 + 0.36 * uSunStrength);
      reflectedLight.indirectDiffuse = mix(
        reflectedLight.indirectDiffuse,
        max(reflectedLight.indirectDiffuse * mix(vec3(1.0), uShadowTint * 1.48, 0.52), coloredShadow),
        shadowMask * ${shadowTintStrength.toFixed(3)}
      );

      // Controlled painterly specular sheen (clean soft band, avoids plastic glare)
      float specLum = dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722));
      float styledSpec = smoothstep(0.06, 0.28, specLum) * 0.40 + smoothstep(0.32, 0.78, specLum) * 0.52;
      reflectedLight.directSpecular = mix(
        reflectedLight.directSpecular,
        reflectedLight.directSpecular * (styledSpec / max(specLum, 0.001)),
        ${specStyle.toFixed(3)} * smoothstep(0.01, 0.08, specLum)
      );

      // Subtle animated-film rim light biased toward world-up sky/sun edge
      vec3 viewUp = normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]));
      float upBias = smoothstep(-0.25, 0.75, dot(geometryNormal, viewUp) * 0.5 + 0.5);
      float ndotv = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
      float rim = pow(1.0 - ndotv, 3.0) * (0.35 + 0.65 * upBias);
      float rimMask = ${rimStrength.toFixed(3)} * (0.32 + 0.68 * smoothstep(0.03, 0.34, dirLum + 0.16 * uSunStrength));
      reflectedLight.indirectDiffuse += uRimColor * material.diffuseColor * rim * rimMask * (1.0 - 0.30 * uRainMood);
    }`,
  );
}

/**
 * Convenience helper to attach Project Canvas stylized shading to a material
 * while preserving any existing `onBeforeCompile` hook.
 */
export function stylizeMaterial<TMat extends T.MeshStandardMaterial>(
  mat: TMat,
  cacheKey: string,
  opts: StylizedOptions = {},
): TMat {
  const prev = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => "canvas-" + cacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    applyStylizedShader(shader, opts);
  };
  mat.needsUpdate = true;
  return mat;
}
