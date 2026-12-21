"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Space } from "@/game/airspace";
import { setGroundOverride } from "@/game/airspace";
import type { PositionedBuilding } from "@/lib/types";
import { getPaintedAtlases } from "@/lib/canvas/paintedTextures";
import { createNPRMaterial, nprTime } from "@/lib/canvas/nprMaterial";
import { canvasGround, canvasWaterSurface } from "@/lib/canvas/canvasTerrain";
import {
  buildBotanicalTuftGeo,
  buildBroadleafBouquetGeo,
  buildDeodarShelfGeo,
} from "@/lib/canvas/foliageFamily";
import type { InstPart } from "@/lib/canvas/geoBatch";
import {
  buildIllustratedWorld,
  type IllustratedWorldData,
} from "@/lib/canvas/illustratedWorld";
import { setPavementOverride, setSurfaceOverride } from "@/lib/city/relief";
import { stylizedUniforms } from "@/lib/city/stylizedShader";
import { daylight, grain, sunVector, windStrength } from "./Surfaces";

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

/** Turning wooden millwheel attached to the Nullah Stone Watermill */
function TurningWaterwheel({
  anchor,
  material,
}: {
  anchor: [number, number, number, number];
  material: T.Material;
}) {
  const wheelRef = useRef<T.Group>(null);
  const [wx, wy, wz, yaw] = anchor;

  useFrame((_, dt) => {
    if (wheelRef.current) {
      wheelRef.current.rotation.z -= dt * 0.72;
    }
  });

  const spokes = 8;
  const radius = 1.95;

  return (
    <group position={[wx, wy + 1.55, wz]} rotation={[0, yaw, 0]}>
      <group ref={wheelRef}>
        {/* Iron-bound wooden axle hub */}
        <mesh rotation={[Math.PI * 0.5, 0, 0]} material={material} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.92, 10]} />
        </mesh>
        {/* Twin outer wooden rim rings */}
        {[-0.32, 0.32].map((zOff, idx) => (
          <mesh key={idx} position={[0, 0, zOff]} material={material} castShadow>
            <torusGeometry args={[radius, 0.09, 8, 24]} />
          </mesh>
        ))}
        {/* Radial spokes & wooden mill paddles */}
        {Array.from({ length: spokes }, (_, i) => {
          const a = (i / spokes) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, 0, a]}>
              <mesh position={[0, 0, -0.3]} material={material} castShadow>
                <boxGeometry args={[0.1, radius * 2, 0.08]} />
              </mesh>
              <mesh position={[0, 0, 0.3]} material={material} castShadow>
                <boxGeometry args={[0.1, radius * 2, 0.08]} />
              </mesh>
              <mesh position={[0, radius, 0]} material={material} castShadow>
                <boxGeometry args={[0.42, 0.09, 0.74]} />
              </mesh>
              <mesh position={[radius * 0.71, radius * 0.71, 0]} rotation={[0, 0, -Math.PI * 0.25]} material={material} castShadow>
                <boxGeometry args={[0.42, 0.09, 0.74]} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/**
 * Stylized Ghibli / Makoto Shinkai mountain stream & millpond shader:
 *  - Downstream animated flow ripples aligned with `vUv.y`
 *  - Shallow amber-pebble bed clarity grading into deep mineral jade-teal
 *  - Hand-drawn whitewater cascade ribbons on steep rocky drops & shoreline foam
 *  - Soft sky Fresnel & warm bridge/watermill lantern reflections at dusk/night
 */
function IllustratedStreamWater({ geometry }: { geometry: T.BufferGeometry }) {
  const mat = useMemo(
    () =>
      new T.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          grain,
          sunVector,
          daylight,
          windStrength,
          uShadowTint: stylizedUniforms.uShadowTint,
          uRimColor: stylizedUniforms.uRimColor,
          uHazeMid: stylizedUniforms.uHazeMid,
          uSunsetFactor: stylizedUniforms.uSunsetFactor,
          uRainMood: stylizedUniforms.uRainMood,
          uFogColor: { value: new T.Color("#9ac2c9") },
          uFogRange: { value: new T.Vector2(140, 1600) },
        },
        transparent: true,
        depthWrite: false,
        vertexShader: `
          attribute float aDepth;
          attribute float aSlope;
          uniform float uTime;
          varying float vDepth;
          varying float vSlope;
          varying vec2 vUv;
          varying vec3 vWorld;
          void main() {
            vDepth = aDepth;
            vSlope = aSlope;
            vUv = uv;
            vec3 p = position;
            p.y += smoothstep(0.05, 0.65, aDepth) * (0.025 * sin(uv.y * 8.0 - uTime * 2.4) + 0.018 * cos(uv.x * 14.0 + uTime * 1.9));
            vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
            gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime, daylight, windStrength, uSunsetFactor, uRainMood;
          uniform sampler2D grain;
          uniform vec3 sunVector, uShadowTint, uRimColor, uHazeMid, uFogColor;
          uniform vec2 uFogRange;
          varying float vDepth;
          varying float vSlope;
          varying vec2 vUv;
          varying vec3 vWorld;

          void main() {
            if (vDepth <= 0.012) discard;
            float dist = distance(cameraPosition, vWorld);
            vec3 V = normalize(cameraPosition - vWorld);

            // Downstream flowing watercolor ripples
            vec2 flowUv1 = vec2(vUv.x * 2.4, vUv.y * 1.4 - uTime * 0.16);
            vec2 flowUv2 = vec2(vUv.x * 3.8 + 0.31, vUv.y * 2.3 - uTime * 0.24);
            vec4 g1 = texture2D(grain, flowUv1);
            vec4 g2 = texture2D(grain, flowUv2);
            vec2 rip = (g1.rg - 0.5) + (g2.gr - 0.5) * 0.7;

            // Luminous Studio Ghibli / Makoto Shinkai crystalline turquoise-jade mountain stream
            float dNorm = clamp(1.0 - exp(-vDepth * 1.45), 0.0, 1.0);
            float band = 0.45 * smoothstep(0.08, 0.32, dNorm) + 0.55 * smoothstep(0.44, 0.78, dNorm);
            vec3 shallow = vec3(0.28, 0.62, 0.60);
            vec3 deep = vec3(0.11, 0.40, 0.54);
            vec3 waterCol = mix(shallow, deep, mix(dNorm, band, 0.58));

            // Evening/night twilight mood shift
            vec3 nightCol = mix(vec3(0.09, 0.23, 0.32), vec3(0.05, 0.14, 0.24), band);
            waterCol = mix(nightCol, waterCol, smoothstep(0.05, 0.68, daylight));

            // Painted sky & golden-sunset reflection
            vec3 N = normalize(vec3(rip.x * 0.11, 1.0, rip.y * 0.11));
            float fres = 0.16 + 0.72 * pow(1.0 - clamp(dot(V, N), 0.0, 1.0), 2.7);
            vec3 skyRef = mix(uHazeMid, uRimColor * 1.08, uSunsetFactor * 0.68);
            waterCol = mix(waterCol, skyRef, fres * (0.48 + 0.28 * daylight));

            // Downstream painted ripple highlights & sun glints
            float streak = smoothstep(0.54, 0.76, g1.a * 0.58 + g2.b * 0.42);
            float sunDot = max(0.0, dot(reflect(-V, N), normalize(sunVector)));
            float glint = smoothstep(0.94, 0.99, sunDot);
            waterCol += uRimColor * (glint * 0.85 + streak * 0.18) * (0.25 + 0.75 * daylight) * (1.0 - uRainMood * 0.7);

            float bridgeGlow = 1.0 - smoothstep(4.0, 24.0, length(vWorld.xz - vec2(66.5, 20.0)));
            float millGlow = 1.0 - smoothstep(4.0, 22.0, length(vWorld.xz - vec2(22.0, 14.5)));
            waterCol += vec3(0.98, 0.70, 0.34) * (bridgeGlow + millGlow) * (0.14 + 0.28 * streak) * (0.35 + 0.65 * (1.0 - daylight));

            // Crisp hand-drawn shoreline foam ribbons, waterwheel churn & cascade whitewater!
            float foamField = g1.a * 0.55 + g2.a * 0.45;
            float shoreFoam = (1.0 - smoothstep(0.04, 0.38, vDepth + rip.x * 0.10)) * smoothstep(0.28, 0.58, foamField);
            float rippleLine = (1.0 - smoothstep(0.03, 0.11, abs(fract(vUv.y * 2.2 - uTime * 0.28 + rip.x * 0.35) - 0.5))) * 0.32;
            float rapidMask = clamp(vSlope * 7.5, 0.0, 1.0) + (1.0 - smoothstep(2.0, 8.5, length(vWorld.xz - vec2(22.0, 16.5)))) * 0.72;
            float rapidFoam = rapidMask * smoothstep(0.32, 0.62, foamField);

            vec3 foamCol = mix(vec3(0.72, 0.84, 0.88), vec3(0.96, 0.95, 0.90), daylight);
            float foamAmt = clamp(shoreFoam * 0.80 + rapidFoam * 0.72 + rippleLine * smoothstep(0.42, 0.72, foamField), 0.0, 0.90);
            waterCol = mix(waterCol, foamCol, foamAmt);

            waterCol = mix(waterCol, uFogColor, smoothstep(uFogRange.x, uFogRange.y, dist));
            float alpha = clamp(smoothstep(0.012, 0.14, vDepth) * 0.92 + foamAmt * 0.40, 0.0, 0.97);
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
  // Bind vertical-slice terrain heightfield, pavement warp datum & stream water surface
  useLayoutEffect(() => {
    setGroundOverride(canvasGround);
    setPavementOverride(canvasGround);
    setSurfaceOverride(canvasWaterSurface);
    return () => {
      setGroundOverride(null);
      setPavementOverride(null);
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

  // Register vertical-slice building, tree trunk, bridge parapet & helipad colliders
  useLayoutEffect(() => {
    const pad = world.helipad;
    space.pads.unshift(pad);
    const cleanPad = space.add(pad.x, pad.z, 7, 7, pad.y);
    const clean = world.colliders.map((c) =>
      space.add(c.x, c.z, c.hw, c.hd, c.h, c.kind, c.label, c.y, c.yaw),
    );
    return () => {
      const idx = space.pads.indexOf(pad);
      if (idx >= 0) space.pads.splice(idx, 1);
      cleanPad();
      clean.forEach((fn) => fn());
    };
  }, [space, world]);

  const mats = useMemo(() => {
    const plasterMat = createNPRMaterial({
      map: atlases.plaster,
      celCrispness: 0.74,
      shadowStrength: 0.76,
      rimStrength: 0.22,
      brushMix: 0.16,
      brushScale: 0.18,
      groundWeathering: 0.42,
      cacheKey: "plaster",
    });
    const timberMat = createNPRMaterial({
      map: atlases.timber,
      celCrispness: 0.74,
      shadowStrength: 0.75,
      rimStrength: 0.20,
      brushMix: 0.14,
      brushScale: 0.22,
      cacheKey: "timber",
    });
    const shingleMat = createNPRMaterial({
      map: atlases.shingles,
      celCrispness: 0.78,
      shadowStrength: 0.78,
      rimStrength: 0.26,
      brushMix: 0.15,
      brushScale: 0.20,
      mossCap: 0.22,
      cacheKey: "shingles",
    });
    const stoneMat = createNPRMaterial({
      map: atlases.stone,
      celCrispness: 0.76,
      shadowStrength: 0.78,
      rimStrength: 0.22,
      brushMix: 0.16,
      brushScale: 0.15,
      mossCap: 0.54,
      cacheKey: "stone-moss",
    });
    const cobbleMat = createNPRMaterial({
      map: atlases.cobble,
      celCrispness: 0.68,
      shadowStrength: 0.74,
      rimStrength: 0.12,
      brushMix: 0.14,
      brushScale: 0.12,
      roughness: 0.92,
      cacheKey: "cobble",
    });
    const barkMat = createNPRMaterial({
      map: atlases.bark,
      celCrispness: 0.76,
      shadowStrength: 0.80,
      rimStrength: 0.22,
      brushMix: 0.14,
      brushScale: 0.24,
      mossCap: 0.24,
      cacheKey: "bark",
    });
    const accentMat = createNPRMaterial({
      map: atlases.plaster,
      celCrispness: 0.76,
      shadowStrength: 0.72,
      rimStrength: 0.24,
      brushMix: 0.12,
      brushScale: 0.26,
      cacheKey: "accent",
    });
    const terrainMat = createNPRMaterial({
      map: atlases.meadow,
      celCrispness: 0.66,
      shadowStrength: 0.74,
      rimStrength: 0.10,
      brushMix: 0.18,
      brushScale: 0.055,
      cacheKey: "terrain",
    });
    const mountainMat = createNPRMaterial({
      map: atlases.meadow,
      celCrispness: 0.82,
      shadowStrength: 0.78,
      rimStrength: 0.18,
      brushMix: 0.16,
      brushScale: 0.018,
      cacheKey: "mountains",
    });
    const foliageMat = createNPRMaterial({
      map: atlases.foliageAtlas,
      alphaTest: 0.36,
      side: T.DoubleSide,
      celCrispness: 0.78,
      shadowStrength: 0.78,
      rimStrength: 0.32,
      brushMix: 0.12,
      brushScale: 0.14,
      windSway: 0.14,
      vertexColors: true,
      cacheKey: "foliage-bouquet",
    });
    const tuftMat = createNPRMaterial({
      side: T.DoubleSide,
      celCrispness: 0.72,
      shadowStrength: 0.72,
      rimStrength: 0.28,
      brushMix: 0.08,
      windSway: 0.20,
      vertexColors: true,
      cacheKey: "botanical-tuft",
    });
    const villagerMat = createNPRMaterial({
      celCrispness: 0.80,
      shadowStrength: 0.74,
      rimStrength: 0.28,
      inkEdge: 0.14,
      brushMix: 0.08,
      vertexColors: false,
      cacheKey: "villager",
    });
    const windowMat = new T.MeshStandardMaterial({
      map: atlases.windowAtlas,
      emissiveMap: atlases.windowAtlas,
      emissive: new T.Color("#ffcf87"),
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.05,
    });
    const lanternMat = new T.MeshBasicMaterial({ toneMapped: false });
    const signMat = createNPRMaterial({
      map: atlases.shopSigns,
      side: T.DoubleSide,
      celCrispness: 0.65,
      shadowStrength: 0.55,
      rimStrength: 0.15,
      brushMix: 0.06,
      vertexColors: false,
      emissive: "#2e2015",
      emissiveIntensity: 0.15,
      cacheKey: "heritage-signs",
    });

    return {
      plasterMat,
      timberMat,
      shingleMat,
      stoneMat,
      cobbleMat,
      barkMat,
      accentMat,
      terrainMat,
      mountainMat,
      foliageMat,
      tuftMat,
      villagerMat,
      windowMat,
      lanternMat,
      signMat,
    };
  }, [atlases]);

  const geos = useMemo(
    () => ({
      chinarBouquet: buildBroadleafBouquetGeo(0, 0, 0),
      willowBouquet: buildBroadleafBouquetGeo(1, 0, 0.35),
      deodarShelf: buildDeodarShelfGeo(),
      shrubBouquet: buildBroadleafBouquetGeo(1, 1, 0),
      grassTuft: buildBotanicalTuftGeo("grass"),
      fernTuft: buildBotanicalTuftGeo("fern"),
      reedTuft: buildBotanicalTuftGeo("reed"),
      lanternOrb: new T.SphereGeometry(0.5, 10, 8),
      villagerPart: new T.CylinderGeometry(0.46, 0.5, 1, 8),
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
      world.windowGeo.dispose();
      world.signGeo.dispose();
      world.terrainGeo.dispose();
      world.mountainGeo.dispose();
      world.waterGeo.dispose();
    },
    [mats, geos, world],
  );

  // Smooth daytime-to-night balance for painted windows & brass lanterns
  useFrame(({ clock }) => {
    nprTime.value = clock.elapsedTime;
    const dusk = 1 - daylight.value;
    mats.windowMat.emissiveIntensity = 0.22 + dusk * 1.45 + stylizedUniforms.uSunsetFactor.value * 0.32;
    mats.lanternMat.color.setScalar(0.82 + dusk * 1.45);
    mats.signMat.emissiveIntensity = 0.08 + dusk * 0.38;
  });

  return (
    <group>
      {/* High-precision valley terrain & 3-layer sculpted Margalla/Karakoram mountain ridges */}
      <mesh geometry={world.terrainGeo} material={mats.terrainMat} receiveShadow />
      <mesh geometry={world.mountainGeo} material={mats.mountainMat} />

      {/* Winding connected road, flagstone sidewalks & Village Chinar Chowk */}
      <mesh geometry={world.cobbleGeo} material={mats.cobbleMat} receiveShadow />

      {/* Flowing Chinar Nullah stream & reflective Millpond */}
      <IllustratedStreamWater geometry={world.waterGeo} />

      {/* Merged heritage architecture, 3-arch stone bridge, dry-stone walls & organic tree limbs */}
      <mesh geometry={world.plasterGeo} material={mats.plasterMat} castShadow receiveShadow />
      <mesh geometry={world.timberGeo} material={mats.timberMat} castShadow receiveShadow />
      <mesh geometry={world.shingleGeo} material={mats.shingleMat} castShadow receiveShadow />
      <mesh geometry={world.stoneGeo} material={mats.stoneMat} castShadow receiveShadow />
      <mesh geometry={world.barkGeo} material={mats.barkMat} castShadow receiveShadow />
      <mesh geometry={world.accentGeo} material={mats.accentMat} castShadow receiveShadow />
      <mesh geometry={world.windowGeo} material={mats.windowMat} />
      <mesh geometry={world.signGeo} material={mats.signMat} castShadow />

      {/* Animated wooden waterwheel on the Nullah Stone Watermill */}
      <TurningWaterwheel anchor={world.waterwheelAnchor} material={mats.timberMat} />

      {/* GPU-instanced organic gouache foliage bouquets, Deodar shelves, undergrowth & villagers */}
      <InstancedLayer items={world.chinarLeafs} geometry={geos.chinarBouquet} material={mats.foliageMat} />
      <InstancedLayer items={world.willowLeafs} geometry={geos.willowBouquet} material={mats.foliageMat} />
      <InstancedLayer items={world.deodarShelves} geometry={geos.deodarShelf} material={mats.foliageMat} />
      <InstancedLayer items={world.shrubClusters} geometry={geos.shrubBouquet} material={mats.foliageMat} />
      <InstancedLayer items={world.grassTufts} geometry={geos.grassTuft} material={mats.tuftMat} castShadow={false} />
      <InstancedLayer items={world.fernTufts} geometry={geos.fernTuft} material={mats.tuftMat} castShadow={false} />
      <InstancedLayer items={world.reedTufts} geometry={geos.reedTuft} material={mats.tuftMat} castShadow={false} />
      <InstancedLayer items={world.lanternOrbs} geometry={geos.lanternOrb} material={mats.lanternMat} castShadow={false} receiveShadow={false} />
      <InstancedLayer items={world.villagerParts} geometry={geos.villagerPart} material={mats.villagerMat} />

      {/* Warm atmospheric light pools at Chai Khana, Post Guild, Bazaar & Stone Bridge */}
      {world.warmLightPos.map(([lx, ly, lz, col, dist], i) => (
        <pointLight
          key={i}
          position={[lx, ly, lz]}
          color={col}
          intensity={14}
          distance={dist}
          decay={1.75}
        />
      ))}
    </group>
  );
}
