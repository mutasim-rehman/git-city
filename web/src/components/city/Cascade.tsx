import * as T from "three";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { hash, land } from "@/lib/city/relief";
import { daylight, grain, seconds, sunVector, wet } from "./Surfaces";

const FALLS_X = -898;
const FALLS_Z = -2498;
const _c = new T.Color();

function colorizeSmooth(
  g: T.BufferGeometry,
  topHex: string,
  bottomHex: string,
  yMin: number,
  yMax: number,
): T.BufferGeometry {
  // Compute smooth normals BEFORE toNonIndexed so rocks read as sculptural geological formations, not flat-faceted potatoes!
  g.computeVertexNormals();
  const nonIdx = g.index ? g.toNonIndexed() : g;
  if (nonIdx.attributes.uv) nonIdx.deleteAttribute("uv");
  const pos = nonIdx.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const cTop = new T.Color(topHex);
  const cBot = new T.Color(bottomHex);
  const span = Math.max(1, yMax - yMin);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, (pos.getY(i) - yMin) / span));
    _c.copy(cBot).lerp(cTop, t);
    col[i * 3] = _c.r;
    col[i * 3 + 1] = _c.g;
    col[i * 3 + 2] = _c.b;
  }
  nonIdx.setAttribute("color", new T.BufferAttribute(col, 3));
  return nonIdx;
}

/**
 * Grounded geological rock shelves, wet basalt ledges, and plunge-pool boulders
 * integrated smoothly into the cliff face and anchored below the lakebed (y = 48).
 */
function buildGorgeGeology(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];

  function sculptedRock(
    lx: number,
    ly: number,
    lz: number,
    sx: number,
    sy: number,
    sz: number,
    seed: number,
    topHex: string,
    botHex: string,
    ry = 0,
  ) {
    const g = new T.IcosahedronGeometry(1, 3);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const noiseA = Math.sin(x * 3.4 + seed) * Math.cos(z * 3.8 - seed * 0.7);
      const noiseB = Math.sin(y * 5.2 + x * 2.6 + seed * 1.3) * 0.5;
      const crag = 0.88 + 0.14 * noiseA + 0.08 * noiseB;
      // Stepped natural horizontal bedding terrace on top, broad flared foot at base
      const flare = y < 0 ? 1 - y * 0.28 : 1 - y * 0.18;
      const shelfY = y > 0.22 ? 0.22 + (y - 0.22) * 0.48 : y;
      pos.setXYZ(i, x * sx * crag * flare, shelfY * sy, z * sz * crag * flare);
    }
    g.rotateY(ry);
    g.translate(lx, ly, lz);
    parts.push(colorizeSmooth(g, topHex, botHex, ly - sy, ly + sy * 0.6));
  }

  // 1. Broad terraced rock plinths emerging from BELOW lakebed (y=48) up to mid-cliff ledges
  //    These anchor the waterfall gorge base naturally into Lake Azure without floating or protruding like spheres!
  sculptedRock(-28, 63, 18, 17, 16, 15, 1.3, "#5e5851", "#343a40", 0.35);
  sculptedRock(27, 62, 16, 18, 15, 15, 2.7, "#5b554e", "#32383e", -0.28);
  sculptedRock(-39, 59, 28, 14, 10, 13, 3.9, "#645d55", "#3c4146", 0.5);
  sculptedRock(37, 58, 25, 15, 9, 13, 5.1, "#605a52", "#393f44", -0.45);

  // Subtle wet dark-slate rock deflectors tucked INSIDE the waterfall chute wall (recessed into the cliff)
  sculptedRock(2.5, 114, 2, 8.5, 7.5, 8.0, 6.4, "#474b4e", "#2d343a", 0.2);
  sculptedRock(-13.5, 96, 6, 7.5, 7.0, 8.5, 7.8, "#45494c", "#2b3238", -0.35);
  sculptedRock(12.5, 89, 7, 7.2, 6.8, 8.0, 9.1, "#44494d", "#2c3339", 0.42);

  // 2. Carved upstream rocky gorge banks lining the alpine feeder stream
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const t = i / 11;
    const wz = -2508 - t * 175;
    const center = 13 * Math.sin((wz + 2496) * 0.032);
    const lx = center + side * (17 + hash(i, 41) * 9);
    const lz = wz - FALLS_Z;
    const ground = land(FALLS_X + lx, wz);
    const sx = 5.5 + hash(i, 12) * 5.2;
    const sy = 3.2 + hash(i, 19) * 3.0;
    sculptedRock(
      lx,
      ground - sy * 0.35,
      lz,
      sx,
      sy,
      sx * 0.9,
      i * 1.9,
      "#6b6359",
      "#414448",
      i * 0.6,
    );
  }

  // 3. Natural partially submerged river boulders ringing the plunge pool shoreline (y = 56.2..58.6)
  for (let i = 0; i < 16; i++) {
    const a = -0.2 + (i / 15) * (Math.PI + 0.4);
    const rad = 28 + (i % 3) * 11 + hash(i, 73) * 8;
    const lx = Math.cos(a) * rad * 1.32;
    const lz = 30 + Math.sin(a) * rad * 0.82;
    const sx = 3.8 + hash(i, 29) * 5.2;
    const sy = 2.8 + hash(i, 37) * 2.8;
    sculptedRock(
      lx,
      56.6 + (hash(i, 51) - 0.3) * 1.3,
      lz,
      sx,
      sy,
      sx * 0.86,
      i * 2.3,
      "#5b5853",
      "#2b333a",
      a,
    );
  }

  const merged = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/**
 * Multi-layered world-space waterfall geometry:
 *  - Upstream rocky alpine feeder river
 *  - Broad main cascade + 4 braided stepped secondary chutes deflecting off cliff ledges
 *  - Circular turbulent plunge pool boil & expanding outflow foam apron
 */
function buildWaterfallStreams(): T.BufferGeometry {
  const vertices: number[] = [];
  const uv: number[] = [];
  const tri: number[] = [];

  function ribbon(
    nx: number,
    ny: number,
    at: (u: number, v: number) => [number, number, number, number],
  ) {
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const k = vertices.length / 3;
        const u = i / nx;
        const v = j / ny;
        const [x, y, z, t] = at(u, v);
        vertices.push(x, y, z);
        uv.push(u, t);
        if (i && j) {
          tri.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
        }
      }
    }
  }

  // 1. Upstream winding alpine river feeding the cliff notch
  ribbon(18, 56, (u, v) => {
    const z = -2720 + 224 * v;
    const meander = 13 * Math.sin((z + 2496) * 0.032);
    const width = 28 + 7 * Math.sin(v * 11) - 4 * v;
    return [
      meander + (u - 0.5) * width,
      144.6 + (1 - v) * 8.2 + 0.25 * Math.sin(u * 24 + v * 46),
      z - FALLS_Z,
      -2 + 2 * v,
    ];
  });

  // 2. Five multi-tier braided waterfall chutes with mid-cliff ledge kicks!
  const chutes: [number, number, number, number, number, number][] = [
    [-7.5, 19.5, 34, 0, 0.44, 4.2], // Primary broad cascade
    [10.5, 11.5, 31, -1.5, 0.36, 5.5], // East stepped twin chute
    [-20.5, 6.2, 28, -3.5, 0.52, 3.8], // West rocky bridal veil
    [2.2, 8.8, 38, -0.8, 0.62, 4.8], // Central aerated deflector plume
    [21.5, 4.8, 25, -4.5, 0.48, 3.2], // Far east rock seep
  ];

  for (const [offset, width, reach, lip, ledgeV, kickZ] of chutes) {
    ribbon(20, 44, (u, v) => {
      const spread = 1 + v * 0.38 + 0.04 * Math.cos(v * 19 + offset);
      const bounce = Math.exp(-Math.pow((v - ledgeV) / 0.14, 2)) * kickZ;
      const arch = Math.sin(u * Math.PI) * 1.45;
      const y = 144.6 + lip - 88.5 * Math.pow(v, 1.88) + bounce * 0.45;
      const z =
        reach * Math.pow(v, 0.92) +
        bounce +
        arch +
        0.65 * Math.sin(u * 11 + v * 17 + offset);
      const x =
        offset +
        (u - 0.5) * width * spread +
        1.25 * Math.sin(v * 5.2 + offset) * v;
      return [x, y, z, v];
    });
  }

  // 3. Turbulent plunge-pool impact ring & downstream outflow into Lake Azure
  ribbon(32, 32, (u, v) => {
    const spreadW = 58 + 92 * Math.pow(v, 0.85);
    const ripple = 0.28 * Math.sin(28 * v + u * 18) * (1 - v);
    return [
      (u - 0.5) * spreadW,
      58.35 + ripple,
      14 + 134 * v,
      1.0 + v,
    ];
  });

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(tri);
  g.computeVertexNormals();
  return g;
}

const waterfallVert = `
  varying vec2 q;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    q = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const waterfallFrag = `
  varying vec2 q;
  varying vec3 vNormal;
  varying vec3 vWorld;
  uniform sampler2D grain;
  uniform float seconds, wet, daylight;
  uniform vec3 sunVector;

  void main() {
    float s = seconds * (1.0 + wet * 0.14);
    float isFalls = smoothstep(-0.08, 0.06, q.y) * (1.0 - smoothstep(0.98, 1.04, q.y));
    float isPool = smoothstep(0.98, 1.05, q.y);
    float isRiver = 1.0 - smoothstep(-0.1, 0.02, q.y);

    float flowSpeed = mix(0.28, 0.62, isFalls);
    float run = q.y - s * flowSpeed;

    float streakA = texture2D(grain, vec2(q.x * 3.1, run * 0.72)).a;
    float streakB = texture2D(grain, vec2(q.x * 1.15 + 0.12 * sin(q.y * 5.0), run * 0.24)).a;
    float fineSpray = texture2D(grain, vec2(q.x * 6.5, run * 1.45)).b;

    float edgeMask = smoothstep(0.0, 0.19, min(q.x, 1.0 - q.x) + 0.24 * (streakB - 0.5));

    // Concentric expanding plunge-pool boil foam rings
    float poolU = (q.x - 0.5) * 2.0;
    float poolV = max(0.0, q.y - 1.0);
    float boilDist = length(vec2(poolU * 1.15, poolV * 2.2));
    float boilRings = sin(boilDist * 22.0 - s * 4.2) * 0.5 + 0.5;
    float poolBoil = isPool * exp(-boilDist * 2.4) * (0.58 + 0.42 * boilRings * streakA);

    float crestFoam = exp(-pow((q.y - 0.02) / 0.09, 2.0)) * 0.52;
    float impactFoam = smoothstep(0.68, 0.99, q.y) * (1.0 - smoothstep(1.06, 1.44, q.y)) * 0.72;
    float riverRiffle = isRiver * smoothstep(0.56, 0.84, streakA * 0.6 + streakB * 0.4) * 0.36;

    float chuteStreaks = isFalls * smoothstep(0.32, 0.76, streakA * 0.52 + streakB * 0.32 + fineSpray * 0.24);
    float foam = clamp(chuteStreaks * 0.78 + crestFoam + impactFoam + poolBoil + riverRiffle, 0.0, 1.0);

    vec3 N = normalize(vNormal + vec3(streakA - 0.5, 0.0, streakB - 0.5) * 0.35);
    vec3 L = normalize(sunVector);
    vec3 V = normalize(cameraPosition - vWorld);
    float wrapLight = clamp(dot(N, L) * 0.55 + 0.45, 0.15, 1.0);
    float fresnel = pow(1.0 - clamp(abs(dot(V, N)), 0.0, 1.0), 3.0);
    float spec = pow(max(0.0, dot(reflect(-L, N), V)), 48.0) * 0.35;

    vec3 deepWater = vec3(0.045, 0.165, 0.195);
    vec3 midWater = vec3(0.11, 0.28, 0.30);
    vec3 foamShade = vec3(0.46, 0.56, 0.64);
    vec3 foamLit = vec3(0.86, 0.89, 0.90);

    vec3 waterBody = mix(deepWater, midWater, 0.35 + 0.65 * wrapLight + fresnel * 0.3);
    vec3 foamCol = mix(foamShade, foamLit, 0.28 + 0.72 * wrapLight);
    vec3 col = mix(waterBody, foamCol, foam) + vec3(0.95, 0.88, 0.78) * spec * daylight;

    vec3 nightTint = vec3(0.14, 0.21, 0.32);
    col *= mix(nightTint, vec3(1.0), 0.18 + 0.82 * daylight);

    float poolFade = 1.0 - smoothstep(1.12, 1.98, q.y);
    float upstreamFade = 0.45 + 0.55 * smoothstep(-2.0, -1.68, q.y);
    float alpha = edgeMask * (0.52 + foam * 0.44) * poolFade * upstreamFade;
    if (alpha < 0.025) discard;

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function Cascade() {
  const group = useRef<T.Group>(null);
  const rocks = useMemo(buildGorgeGeology, []);
  const streams = useMemo(buildWaterfallStreams, []);
  const uniforms = useMemo(
    () => ({ grain, wet, daylight, seconds, sunVector }),
    [],
  );
  const seeds = useMemo(
    () => Float32Array.from({ length: 480 * 3 }, (_, i) => hash(i, 922)),
    [],
  );

  // Distance-attenuated spatial waterfall roar (Web Audio API, guarded for headless/autoplay)
  const audioGain = useRef<GainNode | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    let ctx: AudioContext | null = null;
    let started = false;
    const startAudio = () => {
      if (started) return;
      started = true;
      try {
        ctx = new AudioCtx();
        const len = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0,
          b1 = 0,
          b2 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.06) * 0.35;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 920;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        src.connect(lp).connect(gain).connect(ctx.destination);
        src.start();
        audioGain.current = gain;
      } catch {
        // Ignore autoplay restrictions
      }
    };
    window.addEventListener("pointerdown", startAudio, { once: true });
    window.addEventListener("keydown", startAudio, { once: true });
    return () => {
      window.removeEventListener("pointerdown", startAudio);
      window.removeEventListener("keydown", startAudio);
      audioGain.current = null;
      if (ctx) ctx.close().catch(() => {});
    };
  }, []);

  useFrame(({ camera }) => {
    const dist = Math.hypot(
      camera.position.x - FALLS_X,
      camera.position.z - FALLS_Z,
    );
    group.current!.visible = dist < 2450;
    if (audioGain.current) {
      const vol = Math.max(0, 1 - dist / 460);
      audioGain.current.gain.value = vol * vol * 0.16;
    }
  });

  return (
    <group ref={group} position={[FALLS_X, 0, FALLS_Z]}>
      {/* Smooth-shaded grounded gorge ledges, rock plinths & plunge-pool shoreline boulders */}
      <mesh geometry={rocks} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.78}
          metalness={0.04}
        />
      </mesh>

      {/* Multi-stream directional-lit waterfall chutes & turbulent plunge pool */}
      <mesh geometry={streams} renderOrder={2}>
        <shaderMaterial
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={T.DoubleSide}
          vertexShader={waterfallVert}
          fragmentShader={waterfallFrag}
        />
      </mesh>

      {/* Volumetric sunlit rising mist & spray plumes around impact boil & mid-cliff ledges */}
      <points frustumCulled={false} renderOrder={3}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[seeds, 3]} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`
            uniform float seconds;
            varying float opacity;
            void main() {
              float t = fract(position.z + seconds * (0.20 + position.y * 0.34));
              float isLedge = step(0.78, position.y);
              vec3 poolP = vec3(
                (position.x - 0.5) * (52.0 + t * 50.0),
                58.8 + (13.0 + position.y * 22.0) * sin(3.14159 * t),
                24.0 + t * (26.0 + position.y * 30.0)
              );
              vec3 ledgeP = vec3(
                (position.x - 0.5) * (32.0 + t * 18.0),
                96.0 + (position.y - 0.78) * 90.0 + t * 12.0,
                14.0 + t * 16.0
              );
              vec3 p = mix(poolP, ledgeP, isLedge);
              opacity = sin(3.14159 * t) * mix(1.0, 0.65, isLedge);
              vec4 mv = modelViewMatrix * vec4(p, 1.0);
              gl_PointSize = clamp((2100.0 + position.y * 5200.0) / -mv.z, 2.0, 195.0);
              gl_Position = projectionMatrix * mv;
            }
          `}
          fragmentShader={`
            uniform float daylight;
            varying float opacity;
            void main() {
              float r = length(gl_PointCoord - 0.5);
              float soft = exp(-r * r * 9.5) * (1.0 - smoothstep(0.32, 0.5, r));
              vec3 mistCol = mix(vec3(0.45, 0.54, 0.66), vec3(0.90, 0.92, 0.91), daylight);
              gl_FragColor = vec4(mistCol, soft * opacity * 0.25);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }
          `}
        />
      </points>
    </group>
  );
}
