import * as T from "three";
import {
  createResolvedLighting,
  INK_SWATCHES,
  sampleInkLighting,
  type InkResolvedLighting,
  type InkWeatherState,
} from "./Palette";

export const INK_SHADER_REVISION = "ink-v2-night";

export type InkMaterialClass =
  | "unlit"
  | "masonry"
  | "cloth"
  | "foliage"
  | "clearcoat"
  | "glass"
  | "chrome"
  | "trim"
  | "clay";

export interface InkUniformBank {
  uSunV: { value: T.Vector3 };
  uKey: { value: T.Color };
  uFill: { value: T.Color };
  uShade: { value: T.Color };
  uHaze: { value: T.Color };
  uInkPigment: { value: T.Color };
  uFogRange: { value: T.Vector2 };
  uHeight: { value: number };
  uWet: { value: number };
  uNight: { value: number };
  uCloud: { value: number };
  uClock: { value: number };
  uShadowStrength: { value: number };
  uViewport: { value: T.Vector2 };
  uScale: { value: number };
  uLinePx: { value: number };
  uEmissionColor: { value: T.Color };
  uPowered: { value: number };
}

export interface InkAnchorDiagnostic {
  key: string;
  revision: string;
  materialClass: InkMaterialClass;
  anchorsOk: boolean;
  missingAnchors: string[];
  compileCount: number;
}

const diagnosticsMap = new Map<string, InkAnchorDiagnostic>();

export function getInkShaderDiagnostics(): InkAnchorDiagnostic[] {
  return [...diagnosticsMap.values()];
}

export function resetInkShaderDiagnostics() {
  diagnosticsMap.clear();
}

export function createInkUniformBank(): InkUniformBank {
  return {
    uSunV: { value: new T.Vector3(0.5, 0.7, 0.5).normalize() },
    uKey: { value: new T.Color("#FFCA89") },
    uFill: { value: new T.Color("#A0AECF") },
    uShade: { value: new T.Color("#493956") },
    uHaze: { value: new T.Color("#FFC19B") },
    uInkPigment: { value: new T.Color(INK_SWATCHES.contour[0]) },
    uFogRange: { value: new T.Vector2(55, 1900) },
    uHeight: { value: 2 },
    uWet: { value: 0 },
    uNight: { value: 0 },
    uCloud: { value: 0 },
    uClock: { value: 0 },
    uShadowStrength: { value: 1 },
    uViewport: { value: new T.Vector2(1920, 1080) },
    uScale: { value: 1 },
    uLinePx: { value: 1.6 },
    uEmissionColor: { value: new T.Color("#FFBF56") },
    uPowered: { value: 1 },
  };
}

const _sunWorld = new T.Vector3();
const _targetWorld = new T.Vector3();
const _viewNormalMat = new T.Matrix3();
const _resolved: InkResolvedLighting = createResolvedLighting();

/**
 * Single per-frame mutable uniform update (03-RENDERING-SPECIFICATION.md).
 * Computes sun direction once from the actual directional light position minus
 * target, transforms to view space, and updates all shared uniforms without React state.
 */
export function updateInkUniformBank(
  bank: InkUniformBank,
  opts: {
    camera: T.Camera;
    renderer: T.WebGLRenderer;
    sunLight?: T.DirectionalLight | null;
    hour: number;
    weather: InkWeatherState;
    elapsedSeconds: number;
    shadowsEnabled: boolean;
    powered?: number;
    linePx?: number;
  },
): InkResolvedLighting {
  const lit = sampleInkLighting(opts.hour, opts.weather, _resolved);

  if (opts.sunLight) {
    opts.sunLight.getWorldPosition(_sunWorld);
    opts.sunLight.target.getWorldPosition(_targetWorld);
    _sunWorld.sub(_targetWorld);
    if (_sunWorld.lengthSq() > 1e-6) {
      _sunWorld.normalize();
    } else {
      _sunWorld.copy(lit.sunDirWorld);
    }
  } else {
    _sunWorld.copy(lit.sunDirWorld);
  }

  // Transform world sun vector into view space once per frame
  opts.camera.updateMatrixWorld();
  _viewNormalMat.setFromMatrix4(opts.camera.matrixWorldInverse);
  bank.uSunV.value.copy(_sunWorld).applyMatrix3(_viewNormalMat).normalize();

  bank.uKey.value.copy(lit.key);
  bank.uFill.value.copy(lit.fill);
  bank.uShade.value.copy(lit.shade);
  bank.uHaze.value.copy(lit.haze);
  bank.uInkPigment.value.copy(lit.inkPigment);
  bank.uFogRange.value.set(lit.hazeNear, lit.hazeFar);
  bank.uHeight.value = Math.max(0, opts.camera.position.y);
  bank.uWet.value = T.MathUtils.clamp(opts.weather.rain + 0.18 * opts.weather.snow, 0, 1);
  bank.uNight.value = lit.nightWeight;
  bank.uCloud.value = opts.weather.cloud;
  bank.uClock.value = opts.elapsedSeconds % 3600;
  bank.uShadowStrength.value = opts.shadowsEnabled ? 1.0 : 0.0;
  bank.uPowered.value = opts.powered ?? 1.0;

  const rt = opts.renderer.getRenderTarget();
  const w = rt ? rt.width : opts.renderer.domElement.width;
  const h = rt ? rt.height : opts.renderer.domElement.height;
  bank.uViewport.value.set(Math.max(1, w), Math.max(1, h));
  bank.uScale.value = Math.max(0.5, h / 1080);
  if (opts.linePx !== undefined) bank.uLinePx.value = opts.linePx;

  return lit;
}

function replaceOnce(
  source: string,
  anchor: string,
  replacement: string,
  missing: string[],
): string {
  const first = source.indexOf(anchor);
  if (first === -1 || source.indexOf(anchor, first + anchor.length) !== -1) {
    missing.push(anchor);
    return source;
  }
  return source.slice(0, first) + replacement + source.slice(first + anchor.length);
}

export interface InkMaterialOptions {
  bank: InkUniformBank;
  materialClass: InkMaterialClass;
  color?: T.ColorRepresentation;
  map?: T.Texture | null;
  maskMap?: T.Texture | null;
  alphaTest?: number;
  side?: T.Side;
  vertexColors?: boolean;
  /** Optional per-material ink strength multiplier (default 1.0) */
  inkWeight?: number;
  /** Optional per-material emission multiplier for lit shops/windows (default 1.0) */
  emissionStrength?: number;
  /** Optional uv repeat/offset baked into texture, or tile repeat inside region */
  fogEnabled?: boolean;
  /** Distinguish low-tier cached program (no shadow sampling) */
  lowTier?: boolean;
  /** Optional clearcoat stripe color for coupe study */
  stripeMask?: boolean;
}

const CLASS_CODE: Record<InkMaterialClass, number> = {
  unlit: 0,
  masonry: 1,
  cloth: 2,
  foliage: 3,
  clearcoat: 4,
  glass: 5,
  chrome: 6,
  trim: 7,
  clay: 8,
};

/**
 * Named, versioned MeshLambertMaterial.onBeforeCompile variant (03-RENDERING-SPECIFICATION.md).
 * - Preserves built-in projection, skinning, instancing (nonuniform-scale safe normals),
 *   cutouts, directional shadows via #include <shadowmask_pars_fragment>, and depth passes.
 * - Sets toneMapped=false and performs single final output conversion via #include <colorspace_fragment>.
 * - Caches strictly by (revision, class, map, masks, cutout, fog, lowTier, stripe) — NEVER by hour or color.
 */
export function createInkMaterial(opts: InkMaterialOptions): T.MeshLambertMaterial {
  const {
    bank,
    materialClass,
    color = "#ffffff",
    map = null,
    maskMap = null,
    alphaTest = 0,
    side = T.FrontSide,
    vertexColors = false,
    inkWeight = 1.0,
    emissionStrength = 1.0,
    fogEnabled = true,
    lowTier = false,
    stripeMask = false,
  } = opts;

  const mat = new T.MeshLambertMaterial({
    color,
    map,
    alphaTest,
    side,
    vertexColors,
    fog: false, // Custom aerial haze in Ink fragment kernel; never double-fog
    toneMapped: false, // Single linear-to-sRGB conversion via <colorspace_fragment>
  });

  const hasMap = !!map;
  const hasMasks = !!maskMap;
  const hasCutout = alphaTest > 0;
  const cacheKey = `${INK_SHADER_REVISION}|${materialClass}|m${Number(hasMap)}|k${Number(hasMasks)}|a${Number(hasCutout)}|f${Number(fogEnabled)}|l${Number(lowTier)}|s${Number(stripeMask)}`;

  mat.customProgramCacheKey = () => cacheKey;

  const localUniforms = {
    uMaskMap: { value: maskMap },
    uInkWeight: { value: inkWeight },
    uEmissionStrength: { value: emissionStrength },
    uClassId: { value: CLASS_CODE[materialClass] },
  };

  mat.userData.inkUniforms = localUniforms;
  mat.userData.inkClass = materialClass;
  mat.userData.inkCacheKey = cacheKey;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, bank, localUniforms);

    const missing: string[] = [];

    // Vertex: export positive eye depth, world position, and object position for stripes/UVs
    shader.vertexShader = replaceOnce(
      shader.vertexShader,
      "varying vec3 vViewPosition;",
      `varying vec3 vViewPosition;
varying float vInkEyeDepth;
varying vec3 vInkWorldPos;
varying vec3 vInkObjPos;
varying vec2 vInkLocalUv;
varying float vInkInstDetSign;`,
      missing,
    );

    shader.vertexShader = replaceOnce(
      shader.vertexShader,
      "vViewPosition = - mvPosition.xyz;",
      `vViewPosition = - mvPosition.xyz;
vInkEyeDepth = max(0.0, -mvPosition.z);
vInkObjPos = position;
vInkInstDetSign = 1.0;
vec4 inkWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  inkWp = instanceMatrix * inkWp;
  vInkInstDetSign = determinant(mat3(instanceMatrix)) < 0.0 ? -1.0 : 1.0;
#endif
inkWp = modelMatrix * inkWp;
vInkWorldPos = inkWp.xyz;
#ifdef USE_UV
  vInkLocalUv = uv;
#else
  vInkLocalUv = vec2(0.5);
#endif`,
      missing,
    );

    // Fragment declarations + explicit shadowmask_pars_fragment include
    const fragDecls = `
uniform vec3 uSunV;
uniform vec3 uKey;
uniform vec3 uFill;
uniform vec3 uShade;
uniform vec3 uHaze;
uniform vec3 uInkPigment;
uniform vec2 uFogRange;
uniform float uHeight;
uniform float uWet;
uniform float uNight;
uniform float uCloud;
uniform float uClock;
uniform float uShadowStrength;
uniform vec2 uViewport;
uniform float uScale;
uniform float uLinePx;
uniform vec3 uEmissionColor;
uniform float uPowered;
uniform float uInkWeight;
uniform float uEmissionStrength;
uniform float uClassId;
${hasMasks ? "uniform sampler2D uMaskMap;" : ""}
varying float vInkEyeDepth;
varying vec3 vInkWorldPos;
varying vec3 vInkObjPos;
varying vec2 vInkLocalUv;
varying float vInkInstDetSign;
`;

    shader.fragmentShader = replaceOnce(
      shader.fragmentShader,
      "#include <shadowmap_pars_fragment>",
      `#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${fragDecls}`,
      missing,
    );

    // Replace lighting accumulation with Kite Press linear-space stepped ramp
    const lightingReplacement = `
  // Kite Press Ink lighting kernel (${INK_SHADER_REVISION})
  vec3 inkAlbedo = diffuseColor.rgb;
  vec4 inkMask = vec4(1.0, 0.0, 0.0, 0.0);
  #if ${hasMasks ? "1" : "0"}
    #ifdef USE_MAP
      inkMask = texture2D(uMaskMap, vMapUv);
    #else
      inkMask = texture2D(uMaskMap, vInkLocalUv);
    #endif
  #endif

  // Clay study mode completely neutralizes albedo AND all mask channels (AO, ink, accent, emission)
  // so geometry, reveals, brackets, and cast shadows are judged honestly in pure untextured gray.
  bool isClay = abs(uClassId - 8.0) < 0.5;
  if (isClay) {
    inkAlbedo = vec3(0.56, 0.54, 0.52);
    inkMask = vec4(1.0, 0.0, 0.0, 0.0);
  }

  vec3 Nv = normalize(normal) * vInkInstDetSign;
  vec3 Vv = normalize(vViewPosition);
  float nl = dot(Nv, normalize(uSunV));

  // Directional shadow visibility (always 1.0 on low tier so walls never go black)
  float shadowVis = 1.0;
  #if ${lowTier ? "0" : "1"}
    #ifdef USE_SHADOWMAP
      shadowVis = getShadowMask();
    #endif
  #endif
  float vis = mix(1.0, shadowVis, uShadowStrength);

  // Aerial perspective factor (03-RENDERING-SPECIFICATION.md)
  float hazeT = ${
    fogEnabled
      ? "smoothstep(uFogRange.x, uFogRange.y + 2.0 * max(uHeight, 0.0), vInkEyeDepth)"
      : "0.0"
  };

  // Fade fine mask ink cleanly at distance before pixel aliasing
  float inkVisibility = uInkWeight * (1.0 - smoothstep(32.0, 140.0, vInkEyeDepth)) * (1.0 - hazeT * 0.85);

  vec3 outgoingLight;

  if (uClassId < 0.5) {
    // Class 0: Unlit calibration patch — exact display sRGB pass-through
    outgoingLight = inkAlbedo;
  } else {
    float k = max(nl, 0.0) * vis * (1.0 - 0.55 * uCloud);
    float w = clamp(fwidth(k) * 0.8, 0.025, 0.12);
    float bandA = smoothstep(0.16 - w, 0.16 + w, k);
    float bandB = smoothstep(0.64 - w, 0.64 + w, k);

    // Cloth (2) and Foliage (3) combine top two bands per 03-RENDERING-SPECIFICATION
    bool twoBand = (abs(uClassId - 2.0) < 0.5) || (abs(uClassId - 3.0) < 0.5);
    float topBand = twoBand ? bandA : bandB;

    // Cool violet-tinted architectural shadow + hand-authored AO (mask.r)
    vec3 dark = mix(inkAlbedo * uFill, uShade, 0.30) * mix(0.62, 1.0, inkMask.r);
    // In clay mode, add gentle directional bounce-fill separation so recessed arch returns,
    // soffits, and bracket undersides distinguish cleanly from the back wall even in cast shadow.
    if (isClay) {
      vec3 bounceDir = normalize(vec3(-uSunV.x * 0.55 + 0.35, 0.42, 0.68));
      float formFill = dot(Nv, bounceDir) * 0.5 + 0.5;
      float upLift = clamp(Nv.y * 0.5 + 0.5, 0.0, 1.0);
      dark *= mix(0.76, 1.18, formFill * 0.65 + upLift * 0.35);
    }
    // Midtone and sunlit key steps
    vec3 midCol = inkAlbedo * (0.48 * uFill + 0.62 * uKey);
    vec3 hiCol = inkAlbedo * (0.24 * uFill + 0.96 * uKey);
    vec3 body = mix(dark, midCol, bandA);
    body = mix(body, hiCol, twoBand ? 0.58 * topBand : bandB);

    // Foliage backlit warm rim on thin sunlit edges
    if (abs(uClassId - 3.0) < 0.5) {
      float back = max(0.0, dot(-Vv, normalize(uSunV))) * (1.0 - max(0.0, dot(Nv, Vv)));
      body += inkAlbedo * uKey * smoothstep(0.28, 0.72, back) * 0.28 * (1.0 - uNight);
    }

    // Clearcoat automotive coupe (class 4): narrow specular lobe at dot(N,H)~0.94 + twin stripes
    if (abs(uClassId - 4.0) < 0.5) {
      #if ${stripeMask ? "1" : "0"}
        float sx = abs(vInkObjPos.x);
        float onTopOrRear = smoothstep(-0.08, 0.14, vInkObjPos.y) + step(1.18, vInkObjPos.z) * step(-0.22, vInkObjPos.y);
        float stripe = step(0.055, sx) * (1.0 - step(0.24, sx)) * clamp(onTopOrRear, 0.0, 1.0);
        body = mix(body, uInkPigment * 1.15, stripe * 0.94);
      #endif
      vec3 H = normalize(normalize(uSunV) + Vv);
      float nh = max(0.0, dot(Nv, H));
      float sw = clamp(fwidth(nh) * 1.5, 0.015, 0.06);
      float shoulder = smoothstep(0.22, 0.62, Nv.y) * vis;
      float spec = smoothstep(0.92 - sw, 0.96 + sw, nh) * shoulder;
      body = mix(body, vec3(1.0, 0.96, 0.84), spec * 0.72 * (1.0 - 0.65 * uNight));
      // Subtle crisp rim glint on fender crest
      float fres = smoothstep(0.65, 0.92, 1.0 - max(0.0, dot(Nv, Vv))) * shoulder;
      body += uKey * fres * 0.14;
    }

    // Automotive / architectural glass (class 5): dark opaque base + two reflected horizon bands
    if (abs(uClassId - 5.0) < 0.5) {
      vec3 R = reflect(-Vv, Nv);
      float band1 = smoothstep(0.08, 0.14, R.y) * (1.0 - smoothstep(0.32, 0.38, R.y));
      float band2 = smoothstep(0.46, 0.52, R.y) * (1.0 - smoothstep(0.62, 0.68, R.y));
      body = mix(vec3(0.035, 0.065, 0.115), uFill * 0.68, band1 * 0.65);
      body = mix(body, uKey * 0.92, band2 * 0.55 * (1.0 - 0.6 * uNight));
    }

    // Chrome bumper / trim (class 6): short warm strip over cool dark base
    if (abs(uClassId - 6.0) < 0.5) {
      vec3 R = reflect(-Vv, Nv);
      float strip = smoothstep(-0.08, 0.04, R.y) * (1.0 - smoothstep(0.14, 0.28, R.y));
      body = mix(uShade * 0.85, mix(uKey, vec3(1.0, 0.96, 0.88), 0.55), strip);
    }

    // Painted teal joinery (class 7): crisp edge accent glints from mask.b
    if (abs(uClassId - 7.0) < 0.5) {
      body += vec3(0.16, 0.38, 0.40) * inkMask.b * (0.45 + 0.55 * bandA);
    } else {
      body += uKey * inkMask.b * 0.16 * bandA;
    }

    // Wet darkening of porous masonry/ground in rain (02-ART-BIBLE)
    if (abs(uClassId - 1.0) < 0.5) {
      body *= (1.0 - 0.22 * uWet);
    }

    // Apply hand-authored ink linework (mask.g)
    body = mix(body, uInkPigment, clamp(inkMask.g * inkVisibility, 0.0, 0.95));

    // Selective night emission (mask.a) kept separate from diffuse ramp.
    // Stable world-space phase keeps a subset of windows lit when Relay is dark.
    float inkPhase = fract(sin(dot(floor(vInkWorldPos.xz * 0.07), vec2(127.1, 311.7))) * 43758.5453);
    float districtOn = step(0.7, uPowered);
    float localOn = mix(step(inkPhase, 0.58), 1.0, districtOn);
    float nightGlow = smoothstep(0.22, 0.72, uNight) * mix(0.38, 1.0, localOn) * uEmissionStrength;
    body += uEmissionColor * inkMask.a * nightGlow * 1.15;

    // Aerial perspective: 35% equal-luma desaturation then blend toward haze
    if (hazeT > 0.001) {
      float lum = dot(body, vec3(0.2126, 0.7152, 0.0722));
      body = mix(body, vec3(lum), 0.35 * hazeT);
      body = mix(body, uHaze, hazeT);
    }

    outgoingLight = body;
  }
`;

    shader.fragmentShader = replaceOnce(
      shader.fragmentShader,
      "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
      lightingReplacement,
      missing,
    );

    const prev = diagnosticsMap.get(cacheKey);
    const diag: InkAnchorDiagnostic = {
      key: cacheKey,
      revision: INK_SHADER_REVISION,
      materialClass,
      anchorsOk: missing.length === 0,
      missingAnchors: missing,
      compileCount: (prev?.compileCount ?? 0) + 1,
    };
    diagnosticsMap.set(cacheKey, diag);

    if (missing.length > 0) {
      console.error(
        `[InkMaterial] Shader anchor mismatch for ${cacheKey}:`,
        missing,
      );
    }
  };

  return mat;
}

/**
 * Illustrated Kite Press sky dome (03-RENDERING-SPECIFICATION.md):
 * - Normalized direction, three color stops (horizon -> mid -> top),
 *   two hand-drawn stepped cloud bands with cooler undersides, no depth writes, no fog.
 */
export function createInkSkyMaterial(bank: InkUniformBank): T.ShaderMaterial {
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: true,
    side: T.BackSide,
    toneMapped: false,
    uniforms: {
      uSkyHorizon: { value: new T.Color("#FFC19B") },
      uSkyTop: { value: new T.Color("#F5B7A4") },
      uKey: bank.uKey,
      uShade: bank.uShade,
      uCloud: bank.uCloud,
      uNight: bank.uNight,
      uClock: bank.uClock,
      uSunWorld: { value: new T.Vector3(0.5, 0.5, -0.7).normalize() },
    },
    vertexShader: `
      varying vec3 vRay;
      void main() {
        vRay = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }
    `,
    fragmentShader: `
      varying vec3 vRay;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSkyTop;
      uniform vec3 uKey;
      uniform vec3 uShade;
      uniform float uCloud;
      uniform float uNight;
      uniform float uClock;
      uniform vec3 uSunWorld;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        return 0.55 * vnoise(p) + 0.30 * vnoise(p * 2.1 + 3.7) + 0.15 * vnoise(p * 4.3 + 7.1);
      }

      void main() {
        vec3 d = normalize(vRay);
        float h = clamp(d.y, 0.0, 1.0);

        // Three-stop Kite Press gradient (horizon -> warm mid -> zenith)
        vec3 mid = mix(uSkyHorizon, uSkyTop, 0.42);
        vec3 col = mix(uSkyHorizon, mid, smoothstep(0.0, 0.24, h));
        col = mix(col, uSkyTop, smoothstep(0.20, 0.78, h));

        // Subtle stepped comic sun halo (no bloom wash)
        float sunDot = max(0.0, dot(d, normalize(uSunWorld)));
        col += uKey * smoothstep(0.92, 0.996, sunDot) * 0.24 * (1.0 - uNight) * (1.0 - uCloud * 0.7);

        // Two hand-drawn stepped cloud bands with distinct angular drift and cooler undersides
        float bandMask = smoothstep(0.05, 0.22, h) * (1.0 - smoothstep(0.55, 0.88, h));
        vec2 cUv1 = d.xz / (h + 0.16) * vec2(1.1, 1.6) + vec2(uClock * 0.004, 0.0);
        vec2 cUv2 = d.xz / (h + 0.24) * vec2(1.8, 2.2) + vec2(-uClock * 0.0025, 1.7);
        float n1 = fbm(cUv1);
        float n2 = fbm(cUv2);
        float thresh = mix(0.60, 0.40, uCloud);
        float c1 = smoothstep(thresh, thresh + 0.045, n1) * bandMask;
        float c2 = smoothstep(thresh + 0.06, thresh + 0.105, n2) * bandMask;

        // Cooler lower lobe, warm top rim
        float lobeSun = smoothstep(0.46, 0.62, n1 - fbm(cUv1 + normalize(uSunWorld).xz * 0.18) + 0.52);
        vec3 cloudCool = mix(uShade * 1.15, uSkyHorizon * 0.82, 0.45);
        vec3 cloudWarm = mix(uSkyHorizon, vec3(1.0, 0.94, 0.85), 0.42) * (1.0 - 0.55 * uNight);
        vec3 cloudCol = mix(cloudCool, cloudWarm, lobeSun);

        col = mix(col, cloudCol, max(c1 * 0.55, c2 * 0.35) * (1.0 - 0.35 * uNight));

        // Match below-horizon gently to horizon haze
        col = mix(col, uSkyHorizon * 0.92, smoothstep(0.0, -0.15, d.y));

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  return mat;
}
