"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Space } from "@/game/airspace";
import { setGroundOverride } from "@/game/airspace";
import type { PositionedBuilding } from "@/lib/types";
import { getPaintedAtlases } from "@/lib/canvas/paintedTextures";
import { createNPRMaterial, nprTime } from "@/lib/canvas/nprMaterial";
import { canvasGround, canvasWaterSurface } from "@/lib/canvas/canvasTerrain";
import { setSurfaceOverride } from "@/lib/city/relief";
import {
  buildIllustratedWorld,
  type InstPart,
  type IllustratedWorldData,
} from "@/lib/canvas/illustratedWorld";
import { stylizedUniforms } from "@/lib/city/stylizedShader";
import { daylight, grain, sunVector, wet, windStrength } from "./Surfaces";

/**
 * Builds an illustrated 3-plane crossed foliage cluster geometry with
 * spherical outward normals so painted leafCluster/pineFrond cards shade
 * like lush volumetric Studio Ghibli / Moebius brushstrokes from every angle.
 */
function buildFoliageClusterGeo(count = 3, isPine = false): T.BufferGeometry {
  const planes: T.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const p = new T.PlaneGeometry(1.18, isPine ? 1.05 : 1.12);
    p.rotateY((i / count) * Math.PI);
    p.rotateX(isPine ? 0.14 : (i - 1) * 0.18);
    // Outward upward-biased normals for silky unified cel shading across all cards!
    const pos = p.attributes.position;
    const norm = p.attributes.normal;
    const v = new T.Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k);
      v.y += 0.42;
      v.normalize();
      norm.setXYZ(k, v.x, v.y, v.z);
    }
    planes.push(p);
  }
  // Add a subtle horizontal crown cap for aerial/helicopter views!
  const cap = new T.PlaneGeometry(1.08, 1.08);
  cap.rotateX(-Math.PI * 0.5);
  cap.translate(0, isPine ? 0.12 : 0.16, 0);
  planes.push(cap);

  const merged = mergeGeometries(planes, false)!;
  planes.forEach((p) => p.dispose());
  return merged;
}

/** Curved animated-film grass blade tuft (6 arched tapered blades per instance) */
function buildGrassTuftGeo(fern = false): T.BufferGeometry {
  const verts: number[] = [];
  const norms: number[] = [];
  const uvs: number[] = [];
  const blades = fern ? 7 : 8;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + i * 0.43;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const rx = ca * 0.22;
    const rz = sa * 0.22;
    const w = fern ? 0.17 : 0.085;
    const h = fern ? 0.95 + (i % 3) * 0.16 : 0.78 + (i % 3) * 0.2;
    const arch = fern ? 0.68 : 0.28;
    const px = -sa * w;
    const pz = ca * w;

    // 2-segment curved blade/frond
    const mx = rx + ca * arch * 0.45;
    const mz = rz + sa * arch * 0.45;
    const my = h * 0.55;
    const tx = rx + ca * arch;
    const tz = rz + sa * arch;
    const ty = fern ? h * 0.78 : h;

    // Lower quad (2 tris)
    verts.push(
      rx - px, 0, rz - pz,
      rx + px, 0, rz + pz,
      mx + px * 0.65, my, mz + pz * 0.65,
      rx - px, 0, rz - pz,
      mx + px * 0.65, my, mz + pz * 0.65,
      mx - px * 0.65, my, mz - pz * 0.65,
    );
    // Upper tip tri
    verts.push(
      mx - px * 0.65, my, mz - pz * 0.65,
      mx + px * 0.65, my, mz + pz * 0.65,
      tx, ty, tz,
    );
    for (let k = 0; k < 9; k++) {
      norms.push(ca * 0.3, 0.92, sa * 0.3);
      uvs.push(0.5, k >= 6 ? 1 : k >= 2 ? 0.5 : 0);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(norms, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  return g;
}

function InstancedLayer({
  items,
  geometry,
  material,
  castShadow = true,
  receiveShadow = true,
}: {
  items: InstPart[];
  geometry: T.BufferGeometry;
  material: T.Material;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const ref = useRef<T.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m || !items.length) return;
    const o = new T.Object3D();
    const c = new T.Color();
    items.forEach(([x, y, z, w, h, d, col, rx = 0, rz = 0, ry = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz, "YXZ");
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(col));
    });
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);

  if (!items.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      frustumCulled={false}
    />
  );
}

/** Animated crackling campfire flame & cozy flickering point light (Image 1!) */
function Campfire({ position }: { position: [number, number, number] }) {
  const flameA = useRef<T.Mesh>(null);
  const flameB = useRef<T.Mesh>(null);
  const lightRef = useRef<T.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const flick = 0.88 + 0.22 * Math.sin(t * 11.4) + 0.1 * Math.cos(t * 17.8);
    if (flameA.current) {
      flameA.current.scale.set(0.95 + 0.1 * Math.sin(t * 9), flick * 1.15, 0.95 + 0.1 * Math.cos(t * 8));
      flameA.current.rotation.y = t * 1.2;
    }
    if (flameB.current) {
      flameB.current.scale.set(0.7, flick * 0.95, 0.7);
      flameB.current.rotation.y = -t * 1.6;
    }
    if (lightRef.current) {
      lightRef.current.intensity = (24 + (1 - daylight.value) * 32) * flick;
    }
  });

  return (
    <group position={position}>
      {/* Charred crossed campfire logs */}
      <mesh position={[0, 0.16, 0]} rotation={[0, 0.4, Math.PI * 0.48]}>
        <cylinderGeometry args={[0.14, 0.16, 1.5, 6]} />
        <meshStandardMaterial color="#42281e" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.18, 0]} rotation={[0, -0.7, Math.PI * 0.48]}>
        <cylinderGeometry args={[0.14, 0.16, 1.5, 6]} />
        <meshStandardMaterial color="#38221a" roughness={0.95} />
      </mesh>
      {/* Glowing orange outer flame + golden inner core */}
      <mesh ref={flameA} position={[0, 0.72, 0]}>
        <coneGeometry args={[0.58, 1.35, 6]} />
        <meshBasicMaterial color="#ff7a2b" toneMapped={false} />
      </mesh>
      <mesh ref={flameB} position={[0, 0.56, 0]}>
        <coneGeometry args={[0.36, 0.92, 6]} />
        <meshBasicMaterial color="#ffea8a" toneMapped={false} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 1.8, 0]} color="#ff9f45" distance={34} decay={1.6} />
    </group>
  );
}

/** Floating luminous fireflies / golden forest pollen motes (Image 3 & 4!) */
function ForestMotes() {
  const count = 260;
  const ref = useRef<T.Points>(null);
  const { geo, basePos } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    let s = 424242;
    const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    const c = new T.Color();
    for (let i = 0; i < count; i++) {
      // Cluster motes in the ancient forest, village green, and lighthouse cove
      const zone = i % 3;
      const x = zone === 0 ? -190 + r() * 240 : zone === 1 ? -235 + r() * 95 : 155 + r() * 85;
      const z = zone === 0 ? -265 + r() * 145 : zone === 1 ? -10 + r() * 120 : -110 + r() * 110;
      const y = canvasGround(x, z) + 1.1 + r() * 9.5;
      p[i * 3] = x;
      p[i * 3 + 1] = y;
      p[i * 3 + 2] = z;
      c.set(zone === 0 && i % 2 === 0 ? "#8ef2e8" : "#ffe799");
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(p.slice(), 3));
    g.setAttribute("color", new T.BufferAttribute(col, 3));
    return { geo: g, basePos: p };
  }, []);

  const glowTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.38, "rgba(255,248,220,0.65)");
    g.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }, []);

  useEffect(() => () => { geo.dispose(); glowTex.dispose(); }, [geo, glowTex]);

  useFrame(({ clock }) => {
    const pts = ref.current;
    if (!pts) return;
    const t = clock.elapsedTime;
    const attr = pts.geometry.attributes.position as T.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      arr[ix] = basePos[ix] + Math.sin(t * 0.55 + i * 1.7) * 1.4;
      arr[ix + 1] = basePos[ix + 1] + Math.cos(t * 0.72 + i * 2.3) * 0.85;
      arr[ix + 2] = basePos[ix + 2] + Math.sin(t * 0.48 + i * 1.1) * 1.4;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial
        size={0.95}
        map={glowTex}
        vertexColors
        transparent
        opacity={0.85}
        blending={T.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

/** Stylized Ghibli/Zelda illustrated bay water with crisp foam ribbons & warm twilight reflections */
function IllustratedWater({ geometry }: { geometry: T.BufferGeometry }) {
  const mat = useMemo(
    () =>
      new T.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          grain,
          sunVector,
          daylight,
          wet,
          windStrength,
          uShadowTint: stylizedUniforms.uShadowTint,
          uRimColor: stylizedUniforms.uRimColor,
          uHazeMid: stylizedUniforms.uHazeMid,
          uSunsetFactor: stylizedUniforms.uSunsetFactor,
          uRainMood: stylizedUniforms.uRainMood,
          uFogColor: { value: new T.Color("#8ec5cc") },
          uFogRange: { value: new T.Vector2(180, 1900) },
        },
        transparent: true,
        depthWrite: false,
        vertexShader: `
          attribute float aDepth;
          uniform float uTime;
          varying float vDepth;
          varying vec3 vWorld;
          void main() {
            vDepth = aDepth;
            vec3 p = position;
            p.y += smoothstep(0.0, 2.5, aDepth) * (0.10 * sin(p.x * 0.12 + uTime * 1.2) + 0.07 * cos(p.z * 0.16 - uTime * 1.4));
            vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
            gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime, daylight, wet, windStrength, uSunsetFactor, uRainMood;
          uniform sampler2D grain;
          uniform vec3 sunVector, uShadowTint, uRimColor, uHazeMid, uFogColor;
          uniform vec2 uFogRange;
          varying float vDepth;
          varying vec3 vWorld;

          void main() {
            vec2 q = vWorld.xz;
            float dist = distance(cameraPosition, vWorld);
            vec3 V = normalize(cameraPosition - vWorld);

            // Soft painted watercolor ripples
            vec2 r1 = texture2D(grain, q * 0.025 + vec2(uTime * 0.008, uTime * 0.004)).rg - 0.5;
            vec2 r2 = texture2D(grain, q * 0.015 + vec2(-uTime * 0.005, uTime * 0.007)).gr - 0.5;
            vec2 rip = r1 + r2 * 0.7;

            // Banded Ghibli mineral turquoise -> deep sapphire depth ramp (Image 5!)
            float dNorm = clamp(1.0 - exp(-vDepth * 0.24), 0.0, 1.0);
            float band = 0.35 * smoothstep(0.08, 0.22, dNorm) + 0.35 * smoothstep(0.36, 0.54, dNorm) + 0.30 * smoothstep(0.68, 0.86, dNorm);
            vec3 shallow = vec3(0.14, 0.62, 0.68);
            vec3 deep = vec3(0.06, 0.28, 0.44);
            vec3 waterCol = mix(shallow, deep, mix(dNorm, band, 0.65));

            // Atmospheric mood tinting (Image 1 twilight deep teal-indigo, sunset coral reflection)
            vec3 nightWater = mix(vec3(0.07, 0.20, 0.29), vec3(0.04, 0.11, 0.20), band);
            waterCol = mix(nightWater, waterCol, daylight);
            waterCol = mix(waterCol, uShadowTint * 0.68, uRainMood * 0.38);

            // Stylized Fresnel sky reflection
            vec3 N = normalize(vec3(rip.x * 0.08, 1.0, rip.y * 0.08));
            float fres = 0.08 + 0.76 * pow(1.0 - clamp(dot(V, N), 0.0, 1.0), 3.4);
            vec3 skyRef = mix(uHazeMid, uRimColor, uSunsetFactor * 0.55);
            waterCol = mix(waterCol, skyRef, fres * (0.45 + 0.25 * daylight));

            // Illustrated painted sparkle streaks & warm golden campfire/lighthouse cove glow!
            float shimmer = smoothstep(0.58, 0.76, texture2D(grain, vec2(q.x * 0.04 + uTime * 0.01, q.y * 0.16)).a);
            float sunDot = max(0.0, dot(reflect(-V, N), normalize(sunVector)));
            float glint = smoothstep(0.955, 0.99, sunDot);
            waterCol += uRimColor * (glint * 0.9 + shimmer * 0.14) * daylight * (1.0 - uRainMood * 0.7);

            // Warm lantern & campfire water shimmer in Saffron Cove (Image 1!)
            float coveGlow = 1.0 - smoothstep(14.0, 68.0, length(q - vec2(204.0, -82.0)));
            waterCol += vec3(0.95, 0.62, 0.26) * coveGlow * (0.14 + 0.26 * shimmer) * (0.35 + 0.65 * (1.0 - daylight));

            // Crisp hand-drawn white shoreline & dock foam ribbons!
            float foamTex = texture2D(grain, q * 0.09 + vec2(uTime * 0.012, -uTime * 0.008)).a;
            float shoreFoam = (1.0 - smoothstep(0.08, 1.35, vDepth + rip.x * 0.9)) * smoothstep(0.24, 0.56, foamTex);
            float rippleRing = (1.0 - smoothstep(0.06, 0.28, abs(vDepth - 1.9 + 0.38 * sin(q.y * 0.26 + uTime * 1.2)))) * smoothstep(0.32, 0.62, foamTex) * 0.52;
            vec3 foamCol = mix(vec3(0.75, 0.88, 0.90), vec3(0.96, 0.95, 0.90), daylight);
            waterCol = mix(waterCol, foamCol, clamp(shoreFoam * 0.82 + rippleRing, 0.0, 0.88));

            // Fog blend
            waterCol = mix(waterCol, uFogColor, smoothstep(uFogRange.x, uFogRange.y, dist));
            float alpha = min(1.0, mix(0.78, 1.0, smoothstep(0.0, 2.8, vDepth)) + shoreFoam * 0.25);
            gl_FragColor = vec4(waterCol, alpha);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  useEffect(() => () => mat.dispose(), [mat]);

  useFrame(({ clock, scene }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
    if (scene.fog instanceof T.Fog) {
      mat.uniforms.uFogColor.value.copy(scene.fog.color);
      mat.uniforms.uFogRange.value.set(scene.fog.near, scene.fog.far);
    }
  });

  return <mesh geometry={geometry} material={mat} />;
}

export function CanvasPrototypeWorld({
  space,
  sourceBuildings,
  onWorldReady,
}: {
  space: Space;
  sourceBuildings: PositionedBuilding[];
  onWorldReady?: (devBuildings: PositionedBuilding[]) => void;
}) {
  // Activate Canvas terrain heightfield & bay water datum for physics, wheels, walking, and flight!
  useLayoutEffect(() => {
    setGroundOverride(canvasGround);
    setSurfaceOverride(canvasWaterSurface);
    return () => {
      setGroundOverride(null);
      setSurfaceOverride(null);
    };
  }, []);

  const atlases = useMemo(() => getPaintedAtlases(), []);
  const world: IllustratedWorldData = useMemo(
    () => buildIllustratedWorld(sourceBuildings),
    [sourceBuildings],
  );

  useEffect(() => {
    onWorldReady?.(world.developerBuildings);
  }, [world.developerBuildings, onWorldReady]);

  // Register every illustrated building, tree trunk & stone wall collider into `space`
  useLayoutEffect(() => {
    const clean = world.colliders.map((c) =>
      space.add(c.x, c.z, c.hw, c.hd, c.h, c.kind, c.label, c.y, c.yaw),
    );
    return () => clean.forEach((fn) => fn());
  }, [space, world]);

  // Shared NPR illustrated materials backed by our hand-painted 2D Canvas atlases!
  const mats = useMemo(() => {
    const plasterMat = createNPRMaterial({
      map: atlases.plaster,
      celCrispness: 0.9,
      shadowStrength: 0.82,
      rimStrength: 0.34,
      inkEdge: 0.22,
      brushMix: 0.16,
      brushScale: 0.18,
      cacheKey: "plaster",
    });
    const timberMat = createNPRMaterial({
      map: atlases.timber,
      celCrispness: 0.9,
      shadowStrength: 0.8,
      rimStrength: 0.3,
      inkEdge: 0.26,
      brushMix: 0.14,
      brushScale: 0.24,
      cacheKey: "timber",
    });
    const shingleMat = createNPRMaterial({
      map: atlases.shingles,
      celCrispness: 0.92,
      shadowStrength: 0.84,
      rimStrength: 0.36,
      inkEdge: 0.28,
      brushMix: 0.14,
      brushScale: 0.22,
      cacheKey: "shingles",
    });
    const stoneMat = createNPRMaterial({
      map: atlases.stone,
      celCrispness: 0.9,
      shadowStrength: 0.82,
      rimStrength: 0.3,
      inkEdge: 0.28,
      brushMix: 0.16,
      brushScale: 0.15,
      mossCap: 0.72,
      cacheKey: "stone-moss",
    });
    const cobbleMat = createNPRMaterial({
      map: atlases.cobble,
      side: T.DoubleSide,
      celCrispness: 0.82,
      shadowStrength: 0.78,
      rimStrength: 0.18,
      inkEdge: 0.0,
      brushMix: 0.14,
      brushScale: 0.12,
      roughness: 0.9,
      cacheKey: "cobble",
    });
    const barkMat = createNPRMaterial({
      map: atlases.bark,
      celCrispness: 0.92,
      shadowStrength: 0.86,
      rimStrength: 0.32,
      inkEdge: 0.32,
      brushMix: 0.15,
      brushScale: 0.22,
      cacheKey: "bark",
    });
    const accentMat = createNPRMaterial({
      map: atlases.plaster,
      celCrispness: 0.92,
      shadowStrength: 0.76,
      rimStrength: 0.36,
      inkEdge: 0.24,
      brushMix: 0.12,
      brushScale: 0.25,
      cacheKey: "accent",
    });
    const terrainMat = createNPRMaterial({
      map: atlases.meadow,
      celCrispness: 0.86,
      shadowStrength: 0.8,
      rimStrength: 0.22,
      inkEdge: 0.0,
      brushMix: 0.2,
      brushScale: 0.055,
      cacheKey: "terrain",
    });
    const leafMat = createNPRMaterial({
      map: atlases.leafCluster,
      alphaTest: 0.42,
      side: T.DoubleSide,
      celCrispness: 0.92,
      shadowStrength: 0.82,
      rimStrength: 0.42,
      inkEdge: 0.12,
      brushMix: 0.12,
      windSway: 0.18,
      vertexColors: false,
      cacheKey: "leaf-cluster",
    });
    const pineMat = createNPRMaterial({
      map: atlases.pineFrond,
      alphaTest: 0.42,
      side: T.DoubleSide,
      celCrispness: 0.92,
      shadowStrength: 0.86,
      rimStrength: 0.38,
      inkEdge: 0.14,
      brushMix: 0.12,
      windSway: 0.14,
      vertexColors: false,
      cacheKey: "pine-frond",
    });
    const grassMat = createNPRMaterial({
      side: T.DoubleSide,
      celCrispness: 0.88,
      shadowStrength: 0.74,
      rimStrength: 0.45,
      inkEdge: 0.0,
      brushMix: 0.08,
      windSway: 0.26,
      vertexColors: false,
      cacheKey: "grass-tuft",
    });
    const flowerMat = createNPRMaterial({
      celCrispness: 0.9,
      shadowStrength: 0.65,
      rimStrength: 0.42,
      inkEdge: 0.15,
      brushMix: 0.06,
      windSway: 0.16,
      vertexColors: false,
      cacheKey: "flower-puff",
    });
    const mossMat = createNPRMaterial({
      side: T.DoubleSide,
      celCrispness: 0.88,
      shadowStrength: 0.78,
      rimStrength: 0.4,
      inkEdge: 0.15,
      brushMix: 0.18,
      windSway: 0.28,
      cacheKey: "moss-curtain",
    });
    const glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const lanternMat = new T.MeshBasicMaterial({ toneMapped: false });
    const signMat = new T.MeshBasicMaterial({ map: atlases.shopSigns, side: T.DoubleSide, toneMapped: false });
    // Soft volumetric sunbeam shader: fades smoothly at top, bottom & grazing cylinder silhouette edges (ZERO solid tubes!)
    const makeBeamShader = (nightOnly: boolean) =>
      new T.ShaderMaterial({
        uniforms: {
          uOpacity: { value: 0.14 },
          uTint: { value: new T.Color(nightOnly ? "#fff2c2" : "#ffe6a6") },
        },
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormalV;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalV = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uOpacity;
          uniform vec3 uTint;
          varying vec2 vUv;
          varying vec3 vNormalV;
          varying vec3 vViewPos;
          void main() {
            vec3 N = normalize(vNormalV);
            vec3 V = normalize(vViewPos);
            // Soft radial silhouette falloff eliminates all hard cone edges!
            float edge = pow(abs(dot(N, V)), 2.1);
            // Smooth top & bottom longitudinal feathering
            float ends = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
            float a = edge * ends * uOpacity;
            if (a < 0.002) discard;
            gl_FragColor = vec4(uTint, a);
          }
        `,
      });
    const sunbeamMat = makeBeamShader(false);
    const lighthouseBeamMat = makeBeamShader(true);

    return {
      plasterMat,
      timberMat,
      shingleMat,
      stoneMat,
      cobbleMat,
      barkMat,
      accentMat,
      terrainMat,
      leafMat,
      pineMat,
      grassMat,
      flowerMat,
      mossMat,
      glowMat,
      lanternMat,
      signMat,
      sunbeamMat,
      lighthouseBeamMat,
    };
  }, [atlases]);

  const geos = useMemo(
    () => ({
      leafCluster: buildFoliageClusterGeo(3, false),
      pineCluster: buildFoliageClusterGeo(3, true),
      grassTuft: buildGrassTuftGeo(false),
      fernTuft: buildGrassTuftGeo(true),
      flowerCluster: new T.IcosahedronGeometry(0.45, 0),
      lanternOrb: new T.SphereGeometry(0.5, 10, 8),
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose());
      Object.values(geos).forEach((g) => g.dispose());
      world.plasterGeo.dispose();
      world.timberGeo.dispose();
      world.shingleGeo.dispose();
      world.stoneGeo.dispose();
      world.cobbleGeo.dispose();
      world.barkGeo.dispose();
      world.accentGeo.dispose();
      world.glowGeo.dispose();
      world.signGeo.dispose();
      world.terrainGeo.dispose();
      world.waterGeo.dispose();
      world.sunbeamGeo.dispose();
      world.lighthouseBeamGeo.dispose();
      world.mossCurtainGeo.dispose();
    },
    [mats, geos, world],
  );

  // Live mood animation: wind sway clock, warm lantern/window radiance at dusk/night, sunbeam intensity
  useFrame(({ clock }) => {
    nprTime.value = clock.elapsedTime;
    const nightBoost = 1.05 + (1 - daylight.value) * 1.35 + stylizedUniforms.uRainMood.value * 0.35;
    mats.glowMat.color.setScalar(nightBoost);
    mats.lanternMat.color.setScalar(nightBoost * 1.15);
    mats.signMat.color.setScalar(0.95 + (1 - daylight.value) * 0.75);
    // Soft daylight/sunset god rays hide cleanly at night; lighthouse mist beam glows gently at dusk/night!
    mats.sunbeamMat.uniforms.uOpacity.value =
      Math.max(0, daylight.value * 0.16 + stylizedUniforms.uSunsetFactor.value * 0.12) *
      (1 - stylizedUniforms.uRainMood.value * 0.78);
    mats.lighthouseBeamMat.uniforms.uOpacity.value = (1 - daylight.value) * 0.22 + stylizedUniforms.uSunsetFactor.value * 0.08;
  });

  return (
    <group>
      {/* Continuous illustrated terrain & Firewatch mountain amphitheater */}
      <mesh geometry={world.terrainGeo} material={mats.terrainMat} receiveShadow />

      {/* Organic curved warm cobblestone / woodland road ribbon */}
      <mesh geometry={world.cobbleGeo} material={mats.cobbleMat} receiveShadow />

      {/* Stylized emerald-teal bay & lakeside water */}
      <IllustratedWater geometry={world.waterGeo} />

      {/* Sculptural hand-painted architectural & environmental batches */}
      <mesh geometry={world.plasterGeo} material={mats.plasterMat} castShadow receiveShadow />
      <mesh geometry={world.timberGeo} material={mats.timberMat} castShadow receiveShadow />
      <mesh geometry={world.shingleGeo} material={mats.shingleMat} castShadow receiveShadow />
      <mesh geometry={world.stoneGeo} material={mats.stoneMat} castShadow receiveShadow />
      <mesh geometry={world.barkGeo} material={mats.barkMat} castShadow receiveShadow />
      <mesh geometry={world.accentGeo} material={mats.accentMat} castShadow receiveShadow />
      <mesh geometry={world.glowGeo} material={mats.glowMat} />
      <mesh geometry={world.signGeo} material={mats.signMat} />
      <mesh geometry={world.mossCurtainGeo} material={mats.mossMat} castShadow />
      <mesh geometry={world.sunbeamGeo} material={mats.sunbeamMat} />
      <mesh geometry={world.lighthouseBeamGeo} material={mats.lighthouseBeamMat} />

      {/* GPU-instanced billowing Ghibli leaf clusters, cathedral pines, grass, scarlet ferns, wildflowers & lanterns */}
      <InstancedLayer items={world.leafClusters} geometry={geos.leafCluster} material={mats.leafMat} />
      <InstancedLayer items={world.pineClusters} geometry={geos.pineCluster} material={mats.pineMat} />
      <InstancedLayer items={world.grassTufts} geometry={geos.grassTuft} material={mats.grassMat} castShadow={false} />
      <InstancedLayer items={world.fernTufts} geometry={geos.fernTuft} material={mats.grassMat} castShadow={false} />
      <InstancedLayer items={world.flowers} geometry={geos.flowerCluster} material={mats.flowerMat} castShadow={false} />
      <InstancedLayer items={world.lanternOrbs} geometry={geos.lanternOrb} material={mats.lanternMat} castShadow={false} receiveShadow={false} />

      {/* Animated crackling lighthouse cove campfire & floating golden fireflies */}
      <Campfire position={world.campfirePos} />
      <ForestMotes />

      {/* Selective warm pools of light in bazaar, village & lighthouse lantern */}
      {world.warmLightPos.map(([lx, ly, lz, col, dist], i) => (
        <pointLight key={i} position={[lx, ly, lz]} color={col} intensity={16} distance={dist} decay={1.7} />
      ))}
    </group>
  );
}
