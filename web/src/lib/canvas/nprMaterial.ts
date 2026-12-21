import * as T from "three";
import { stylizedUniforms, getBrushAtlas } from "@/lib/city/stylizedShader";

/**
 * NORTHSTAR — Project Canvas
 * True Non-Photorealistic (NPR) Illustrated Shader Pipeline
 *
 * Unlike subtle post-hoc PBR toning, this shader drives genuine animated-film
 * graphic lighting across every surface:
 *  - Deliberate 3-band illustrated cel shading (highlight / warm mid / colored shadow)
 *  - Rich chromatic shadow fill (teal / indigo / violet — never grey or black)
 *  - Painted gouache brush & watercolor pigment modulation
 *  - Subtle grazing ink contour darkening (reinforcing silhouette readability)
 *  - Sunlit warm rim highlight separating foreground objects from atmospheric haze
 */

export interface NPROptions {
  /** Base diffuse painted texture (optional) */
  map?: T.Texture | null;
  /** Alpha cutout mask (for painted foliage leaf cards / moss curtains) */
  alphaMap?: T.Texture | null;
  alphaTest?: number;
  side?: T.Side;
  vertexColors?: boolean;
  color?: T.ColorRepresentation;
  /** How crisp the cel-shading step bands are (0.0 = soft, 1.0 = graphic illustrated) */
  celCrispness?: number;
  /** Colored shadow saturation & lift */
  shadowStrength?: number;
  /** Sunlit rim highlight strength */
  rimStrength?: number;
  /** Subtle grazing ink edge darkening on 3D silhouettes */
  inkEdge?: number;
  /** World-space gouache brush modulation */
  brushMix?: number;
  brushScale?: number;
  /** Slight roughness override (high = matte painted paper/plaster; lower = lacquered car) */
  roughness?: number;
  /** Animated wind sway amplitude (for foliage, moss, banners) */
  windSway?: number;
  /** Optional world-space upward moss cap blend (for rocks & ruins) */
  mossCap?: number;
  /** Emissive tint for warm glowing windows / signs */
  emissive?: T.ColorRepresentation;
  emissiveIntensity?: number;
  cacheKey: string;
}

export const nprTime = { value: 0 };

export function createNPRMaterial(opts: NPROptions): T.MeshStandardMaterial {
  const {
    map = null,
    alphaMap = null,
    alphaTest = 0,
    side = T.FrontSide,
    vertexColors = true,
    color = "#ffffff",
    celCrispness = 0.88,
    shadowStrength = 0.78,
    rimStrength = 0.34,
    inkEdge = 0.24,
    brushMix = 0.16,
    brushScale = 0.16,
    roughness = 0.92,
    windSway = 0,
    mossCap = 0,
    emissive = "#000000",
    emissiveIntensity = 0,
    cacheKey,
  } = opts;

  const mat = new T.MeshStandardMaterial({
    color,
    map,
    alphaMap,
    alphaTest,
    side,
    vertexColors,
    roughness,
    metalness: 0.0,
    envMapIntensity: 0.28,
    emissive,
    emissiveIntensity,
  });

  mat.customProgramCacheKey = () => "npr-canvas-" + cacheKey;
  mat.onBeforeCompile = (shader) => {
    getBrushAtlas();
    Object.assign(shader.uniforms, stylizedUniforms, { uNprTime: nprTime });

    shader.vertexShader =
      `uniform float uNprTime;
varying vec3 vNprWorld;
varying vec3 vNprWorldNormal;
` +
      shader.vertexShader
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          ${
            windSway > 0.0001
              ? `{
            #ifdef USE_INSTANCING
              vec3 wOrigin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            #else
              vec3 wOrigin = (modelMatrix * vec4(position, 1.0)).xyz;
            #endif
            float phase = dot(wOrigin.xz, vec2(0.19, 0.14)) + uNprTime * 1.55;
            float lift = clamp(position.y + 0.5, 0.0, 1.5);
            transformed.x += sin(phase) * ${windSway.toFixed(4)} * lift;
            transformed.z += cos(phase * 0.83) * ${(windSway * 0.7).toFixed(4)} * lift;
          }`
              : ""
          }`,
        )
        .replace(
          "#include <project_vertex>",
          `#include <project_vertex>
          #ifdef USE_INSTANCING
            vNprWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
            vNprWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
          #else
            vNprWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
            vNprWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
          #endif`,
        );

    shader.fragmentShader =
      `uniform vec3 uShadowTint;
uniform vec3 uRimColor;
uniform float uSunStrength;
uniform float uSunsetFactor;
uniform float uRainMood;
uniform sampler2D uBrushAtlas;
varying vec3 vNprWorld;
varying vec3 vNprWorldNormal;
` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          {
            // Hand-painted gouache brush value & subtle warm/cool pigment split
            vec2 bUv = (vNprWorld.xz + vec2(vNprWorld.y * 0.65, -vNprWorld.y * 0.45)) * ${brushScale.toFixed(4)};
            vec4 bTex = texture2D(uBrushAtlas, bUv);
            float stroke = (bTex.r - 0.5) * 0.72 + (bTex.b - 0.5) * 0.52;
            float fade = 1.0 - smoothstep(160.0, 640.0, length(cameraPosition - vNprWorld));
            diffuseColor.rgb *= 1.0 + stroke * ${brushMix.toFixed(3)} * fade;
            diffuseColor.rgb *= mix(vec3(0.95, 0.99, 1.05), vec3(1.05, 1.00, 0.94), bTex.g);

            ${
              mossCap > 0.001
                ? `
            // Lush painted forest moss blanketing upward-facing stone & ruin ledges (Image 4!)
            float mossNoise = (bTex.a - 0.5) * 0.35 + (bTex.g - 0.5) * 0.25;
            float mossAmt = smoothstep(0.42, 0.72, vNprWorldNormal.y + mossNoise) * ${mossCap.toFixed(3)};
            vec3 mossTone = mix(vec3(0.20, 0.48, 0.34), vec3(0.56, 0.78, 0.34), smoothstep(0.52, 0.90, vNprWorldNormal.y + bTex.r * 0.2));
            diffuseColor.rgb = mix(diffuseColor.rgb, mossTone, mossAmt);
            `
                : ""
            }
          }`,
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          {
            // Graphic 3-tone illustrated cel lighting ramp (crisp sunlit step + warm mid + colored shadow!)
            float dirLum = dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722));
            float indLum = dot(reflectedLight.indirectDiffuse, vec3(0.2126, 0.7152, 0.0722));
            float ratio = clamp(dirLum / max(dirLum + indLum, 0.14), 0.0, 1.35);

            // Deliberate graphic cel bands (soft enough to avoid jagged aliasing, crisp enough to read as illustration!)
            float band1 = smoothstep(0.10, 0.24, ratio);
            float band2 = smoothstep(0.42, 0.58, ratio);
            float band3 = smoothstep(0.76, 0.92, ratio);
            float celVal = 0.08 + 0.44 * band1 + 0.34 * band2 + 0.14 * band3;
            float scale = mix(1.0, celVal / max(ratio, 0.12), ${celCrispness.toFixed(3)} * smoothstep(0.015, 0.22, dirLum));
            reflectedLight.directDiffuse *= clamp(scale, 0.58, 1.52);

            // Rich chromatic colored shadows (teal/indigo/violet shadow planes — NEVER flat grey!)
            float shadowMask = 1.0 - smoothstep(0.04, 0.38, dirLum);
            vec3 paintedShadow = material.diffuseColor * uShadowTint * (0.58 + 0.52 * uSunStrength);
            reflectedLight.indirectDiffuse = mix(
              reflectedLight.indirectDiffuse,
              max(reflectedLight.indirectDiffuse * mix(vec3(1.0), uShadowTint * 1.65, 0.62), paintedShadow),
              shadowMask * ${shadowStrength.toFixed(3)}
            );

            // Suppress realistic glossy specular hotspots; keep only soft painted sheen
            reflectedLight.directSpecular *= 0.22;

            // Sunlit / atmospheric rim light + subtle hand-drawn Fresnel ink edge accent
            float ndotv = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
            float upFacing = smoothstep(-0.2, 0.75, vNprWorldNormal.y * 0.5 + 0.5);
            float rim = smoothstep(0.45, 0.88, 1.0 - ndotv) * upFacing;
            reflectedLight.indirectDiffuse += uRimColor * material.diffuseColor * rim * ${rimStrength.toFixed(3)} * (0.35 + 0.65 * band1);

            ${
              inkEdge > 0.001
                ? `
            // Subtle warm hand-drawn silhouette ink contour on grazing curved forms
            float inkBand = smoothstep(0.68, 0.92, 1.0 - ndotv) * (1.0 - smoothstep(45.0, 165.0, length(cameraPosition - vNprWorld)));
            vec3 inkCol = vec3(0.09, 0.09, 0.15);
            reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, inkCol * 0.2, inkBand * ${inkEdge.toFixed(3)});
            reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, inkCol * 0.35, inkBand * ${inkEdge.toFixed(3)});
            `
                : ""
            }
          }`,
        );
  };

  return mat;
}
