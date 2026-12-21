import * as T from "three";
import { stylizedUniforms, getBrushAtlas } from "@/lib/city/stylizedShader";

/**
 * NORTHSTAR — Project Canvas
 * Painterly Animated-Film Material Pipeline (Ghibli × Arcane)
 *
 * Key artistic properties:
 *  - Controlled 3-to-4-tone shading with soft brush-perturbed transitions
 *    (eliminates both flat plastic PBR and harsh comic-book cel bands)
 *  - Dual-scale prime-ratio world brushwork (zero visible texture tiling!)
 *  - Warm earth bounce in mid-shadows + cool chromatic core shadows
 *  - Soft sunlit upper-edge rim accent without outlining internal polygons
 *  - Subtle vertex-AO & ground-contact darkening support
 */

export interface NPROptions {
  map?: T.Texture | null;
  alphaMap?: T.Texture | null;
  alphaTest?: number;
  side?: T.Side;
  vertexColors?: boolean;
  color?: T.ColorRepresentation;
  /** Softness vs step control of the 3-4 tone ramp (0.0 = smooth, 1.0 = crisp painted planes) */
  celCrispness?: number;
  /** Chromatic cool shadow saturation & blend */
  shadowStrength?: number;
  /** Soft sunlit upper-plane rim lift */
  rimStrength?: number;
  /** Subtle silhouette darkening on curved solid forms (0 on terrain/foliage!) */
  inkEdge?: number;
  /** Dual-scale gouache brushwork modulation */
  brushMix?: number;
  brushScale?: number;
  roughness?: number;
  /** Gentle organic wind sway amplitude */
  windSway?: number;
  /** Upward-facing painted moss cap blend (for stone walls, boulders, bridge arches) */
  mossCap?: number;
  /** Height-based lower plinth weathering / damp earth gradient */
  groundWeathering?: number;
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
    celCrispness = 0.72,
    shadowStrength = 0.74,
    rimStrength = 0.24,
    inkEdge = 0.0,
    brushMix = 0.16,
    brushScale = 0.15,
    roughness = 0.93,
    windSway = 0,
    mossCap = 0,
    groundWeathering = 0,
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
    envMapIntensity: 0.22,
    emissive,
    emissiveIntensity,
  });

  mat.customProgramCacheKey = () => "npr-v3-" + cacheKey;
  mat.onBeforeCompile = (shader) => {
    getBrushAtlas();
    Object.assign(shader.uniforms, stylizedUniforms, { uNprTime: nprTime });

    shader.vertexShader =
      `uniform float uNprTime;
varying vec3 vNprWorld;
varying vec3 vNprWorldNormal;
varying float vNprLocalY;
` +
      shader.vertexShader
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vNprLocalY = position.y;
          ${
            windSway > 0.0001
              ? `{
            #ifdef USE_INSTANCING
              vec3 wOrigin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            #else
              vec3 wOrigin = (modelMatrix * vec4(position, 1.0)).xyz;
            #endif
            float phase = dot(wOrigin.xz, vec2(0.23, 0.17)) + uNprTime * 1.35;
            float micro = dot(position.xyz, vec3(1.7, 1.1, 1.9)) + uNprTime * 2.3;
            float lift = clamp(position.y + 0.55, 0.0, 1.6);
            transformed.x += (sin(phase) * 0.78 + sin(micro) * 0.22) * ${windSway.toFixed(4)} * lift;
            transformed.z += (cos(phase * 0.87) * 0.78 + cos(micro * 0.91) * 0.22) * ${(windSway * 0.75).toFixed(4)} * lift;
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
varying float vNprLocalY;
` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float nprBrushStroke = 0.0;
          {
            // Dual-scale rotated triplanar-projected gouache brushwork — eliminates any periodic tiling!
            vec2 pBase = vNprWorld.xz + vec2(vNprWorld.y * 0.68, -vNprWorld.y * 0.52);
            vec2 uvA = pBase * ${brushScale.toFixed(4)};
            vec2 uvB = mat2(0.80, -0.60, 0.60, 0.80) * pBase * ${(brushScale * 0.273).toFixed(5)} + vec2(0.37, 0.71);
            vec4 bA = texture2D(uBrushAtlas, uvA);
            vec4 bB = texture2D(uBrushAtlas, uvB);

            nprBrushStroke = (bA.r - 0.5) * 0.58 + (bA.b - 0.5) * 0.42 + (bB.a - 0.5) * 0.48;
            float fade = 1.0 - smoothstep(120.0, 460.0, length(cameraPosition - vNprWorld));
            diffuseColor.rgb *= 1.0 + nprBrushStroke * ${brushMix.toFixed(3)} * fade;

            // Subtle warm/cool gouache pigment temperature variation across painted planes
            float tempMix = bA.g * 0.55 + bB.g * 0.45;
            diffuseColor.rgb *= mix(vec3(0.96, 0.99, 1.03), vec3(1.04, 1.00, 0.95), tempMix);

            ${
              mossCap > 0.001
                ? `
            // Natural painted moss & olive lichen settling onto upward-facing stone ledges & crevices
            float mossField = (bA.a - 0.5) * 0.36 + (bB.g - 0.5) * 0.34;
            float mossAmt = smoothstep(0.46, 0.78, vNprWorldNormal.y + mossField) * ${mossCap.toFixed(3)};
            vec3 mossDark = vec3(0.24, 0.37, 0.25);
            vec3 mossWarm = vec3(0.45, 0.56, 0.30);
            vec3 mossTone = mix(mossDark, mossWarm, smoothstep(0.50, 0.92, vNprWorldNormal.y + bA.r * 0.22));
            diffuseColor.rgb = mix(diffuseColor.rgb, mossTone, mossAmt);
            `
                : ""
            }

            ${
              groundWeathering > 0.001
                ? `
            // Arcane-style lower wall dampness / earth-splash weathering patina
            float splash = (1.0 - smoothstep(-0.2, 1.35, vNprLocalY + (bB.a - 0.5) * 0.55)) * ${groundWeathering.toFixed(3)};
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.76, 0.74, 0.70), splash);
            `
                : ""
            }
          }`,
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          {
            // Controlled 4-tone painterly ramp with brush-softened terminators
            float dirLum = dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722));
            float indLum = dot(reflectedLight.indirectDiffuse, vec3(0.2126, 0.7152, 0.0722));
            float ratio = clamp(dirLum / max(dirLum + indLum, 0.15), 0.0, 1.35);

            // Perturb light ratio subtly with brush stroke texture so shadow transitions look hand-brushed!
            float brushedRatio = ratio + nprBrushStroke * 0.11;
            float tone1 = smoothstep(0.06, 0.26, brushedRatio);   // shadow -> half-tone
            float tone2 = smoothstep(0.34, 0.60, brushedRatio);   // half-tone -> main lit
            float tone3 = smoothstep(0.70, 0.94, brushedRatio);   // main lit -> warm key highlight
            float paintedRamp = 0.12 + 0.36 * tone1 + 0.34 * tone2 + 0.18 * tone3;

            float scale = mix(1.0, paintedRamp / max(ratio, 0.13), ${celCrispness.toFixed(3)} * smoothstep(0.015, 0.22, dirLum));
            reflectedLight.directDiffuse *= clamp(scale, 0.64, 1.42);

            // Cool chromatic shadow fill + subtle warm earth bounce on downward/side planes
            float shadowMask = 1.0 - smoothstep(0.03, 0.42, dirLum);
            float bounceFacing = clamp(0.5 - 0.5 * vNprWorldNormal.y, 0.0, 1.0);
            vec3 warmBounce = vec3(0.72, 0.56, 0.42) * (0.28 + 0.32 * uSunStrength);
            vec3 coolCore = uShadowTint * (0.56 + 0.46 * uSunStrength);
            vec3 shadowTone = material.diffuseColor * mix(coolCore, warmBounce, bounceFacing * 0.28);

            reflectedLight.indirectDiffuse = mix(
              reflectedLight.indirectDiffuse,
              max(reflectedLight.indirectDiffuse * mix(vec3(1.0), uShadowTint * 1.52, 0.56), shadowTone),
              shadowMask * ${shadowStrength.toFixed(3)}
            );

            // Matte gouache finish — suppress glossy plastic specular
            reflectedLight.directSpecular *= 0.14;

            // Soft sunlit upper-plane rim lift (separates layered architectural eaves & foliage crowns)
            float ndotv = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
            float upFacing = smoothstep(-0.15, 0.80, vNprWorldNormal.y * 0.5 + 0.5);
            float rim = smoothstep(0.52, 0.92, 1.0 - ndotv) * upFacing;
            reflectedLight.indirectDiffuse += uRimColor * material.diffuseColor * rim * ${rimStrength.toFixed(3)} * (0.28 + 0.72 * tone1);

            ${
              inkEdge > 0.001
                ? `
            // Very delicate warm-sepia grazing contour on solid rounded props only
            float inkBand = smoothstep(0.76, 0.95, 1.0 - ndotv) * (1.0 - smoothstep(28.0, 85.0, length(cameraPosition - vNprWorld)));
            vec3 inkCol = material.diffuseColor * vec3(0.28, 0.26, 0.32);
            reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, inkCol, inkBand * ${inkEdge.toFixed(3)});
            `
                : ""
            }
          }`,
        );
  };

  return mat;
}
