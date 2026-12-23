"use client";

import { approachCue } from "@/game/frequency";
import { Print, type Quality } from "./city/Print";
import type { InkMode } from "./city/ink/Mode";
import { getInkStreetManifest } from "./city/ink/Sites";
import { buildInkSpaceOverride } from "./city/ink/Volumes";
import { resolveInkFront } from "./city/ink/Front";
import { InkStreet } from "./city/ink/Street";
import { PostHUD, usePost } from "./city/Post";
import { PostScene, WalkerRig } from "./city/PostScene";
import { LivingDestinations } from "./city/LivingDestinations";
import { LivingCrowds } from "./city/LivingCrowds";
import { DestinationPrompt } from "./city/DestinationPrompt";
import { route as shuttleRoute, stops } from "@/game/post";
import { airspace, craft, distance, ground, type Ship } from "@/game/airspace";
import { Helicopter, Panel, LookPanel, useAviationKeys } from "./city/Aviation";
import { Ports } from "./city/Kestrel";
import { snapToDrivingLane } from "@/game/world/RoadGraph";
import { Festival, FestivalSky, InkSliceSky, DuskReflections } from "./city/Festival";
import { FlightScene, FlightHUD, session } from "./city/Skyline";
import { makeCourse } from "@/game/skyline";
import { Marina } from "./city/Marina";
import { Fireflies } from "./city/Listening";
import { Arc } from "./city/Frequency";
import { Archipelago, SignalPath } from "./city/Archipelago";
import { useRelay, RelayHUD } from "./city/Relay";
import { land as terrainHeight } from "@/lib/city/relief";
import { shores } from "@/lib/city/sound";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { CityId, CityTheme, PositionedBuilding } from "@/lib/types";
import { createWindowAtlas } from "@/lib/city/windowAtlas";
import {
  InstancedBuildings,
  BuildingSignBoards,
  PulseTargetBuilding,
} from "@/components/city/Buildings";
import WorldBuildings from "./city/WorldBuildings";
import { FieldBuildingProps } from "@/components/city/FieldBuildingProps";
import { fieldDisplayLabel, fieldEmoji } from "@/lib/city/buildingFieldStyles";
import type { CityLayoutResult, LayoutRect } from "@/lib/city/layout";
import { Game } from "@/game/Game";
import { createGridRoadGraph, nearestRoadNode } from "@/game/world/RoadGraph";
import type { RoadGraph } from "@/game/world/RoadGraph";
import { SectorCityTerrain } from "@/components/city/SectorCityTerrain";
import { cityExtentFromBounds } from "@/components/city/cityExtent";
import type { RoadNodeId } from "@/game/world/RoadGraph";
import { aStar } from "@/game/routing/aStar";
import { Air, Almanac, useClimate, type Climate } from "./city/Climate";
import { RoadMap } from "./city/OpenRoad";
import { address, turnInfo, type Place } from "@/game/directions";
import { Radio } from "./city/Radio";
import { Minimap } from "@/game/ui/Minimap";
import { NpcTraffic } from "@/game/ai/NpcTraffic";
import { DEFAULT_CAR_VARIANT, type CarVariant } from "@/game/content/cars";
import { paintOf, savedPaintOf } from "@/game/content/Coachwork";
import { INK_REFERENCE_COUPE_YELLOW } from "./city/ink/Coupe";
import { SkyDome, Stars, SunDisc } from "@/components/city/Sky";
import { GroundPlane } from "@/components/city/Ground";
import { atmosphere } from "@/lib/city/artDirection";
import { inkSliceLook, weatherStateFromClimate } from "./city/ink/Palette";
import { wet } from "./city/Surfaces";
import { Motes } from "./city/Motes";

import {
  EnableMoonLayerOnCamera,
  MoonOnlyAmbient,
  MoonBeamFromCity,
  Moon,
  MOON_LIGHT_LAYER,
} from "@/components/city/Moon";
import { Mountains, BIOMES } from "@/components/city/Mountains";
import { Clouds } from "@/components/city/Clouds";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { OrbitCityCamera } from "@/components/city/CameraView";
import { StreetView, type NetPlayerState } from "@/components/city/StreetView";
import { supabase } from "@/lib/supabaseClient";
import { CityDiscoveries, PhotoCamera } from "./city/WorldExtras";
import { FacadeWorkspaces, WorkspaceCamera, useWorkspace } from "./city/WorldWorkspace";
import { DeferredMount } from "@/components/DeferredMount";
import { gameAnalytics } from "@/lib/analytics/tracker";
import { useGameAnalytics } from "@/lib/analytics/useGameAnalytics";

const PLAYER_COLORS = [
  "#f43f5e",
  "#22d3ee",
  "#facc15",
  "#a78bfa",
  "#34d399",
  "#fb7185",
  "#60a5fa",
  "#f59e0b",
  "#2dd4bf",
  "#e879f9",
];

function pickColor(existingPlayers: { color: string }[]) {
  const used = new Set(existingPlayers.map((p) => p.color));
  const free = PLAYER_COLORS.find((c) => !used.has(c));
  return free ?? PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)];
}

export type { CarVariant };

function lerpAngle(a: number, b: number, t: number): number {
  const twoPi = Math.PI * 2;
  const diff = ((b - a + Math.PI) % twoPi) - Math.PI;
  return a + diff * t;
}

function normalizeAngle(a: number) {
  const twoPi = Math.PI * 2;
  let x = a % twoPi;
  if (x < 0) x += twoPi;
  return x;
}

function sameRoute(a: RoadNodeId[], b: RoadNodeId[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function tryPlayAudio(audio: HTMLAudioElement) {
  void audio.play().catch(() => { });
}

const EMERALD_THEME: CityTheme = {
  // Sunset / dusk palette tuned for the dark emerald UI.
  sky: [
    [0, "#05010f"],
    [0.12, "#120523"],
    [0.28, "#2a0a3d"],
    [0.45, "#5b146a"],
    [0.62, "#a21caf"],
    [0.78, "#ff7a18"],
    [0.9, "#fbbf24"],
    [1, "#ffe4b5"],
  ],
  fogColor: "#2a0f3a",
  fogNear: 520,
  fogFar: 4200,
  ambientColor: "#ffb4c8",
  ambientIntensity: 0.5,
  sunColor: "#ffd08a",
  sunIntensity: 1.45,
  sunPos: [1200, 1600, -900],
  fillColor: "#7dd3fc",
  fillIntensity: 0.28,
  fillPos: [-300, 120, 280],
  hemiSky: "#ff77b7",
  hemiGround: "#2a0f2f",
  hemiIntensity: 0.6,
  groundColor: "#0b1b2a",
  grid1: "#120c1a",
  grid2: "#facc15",
  roadMarkingColor: "#e5e7eb",
  sidewalkColor: "#1e293b",
  building: {
    windowLit: ["#ff7a18", "#ec4899", "#a855f7", "#7dd3fc", "#ffe4b5"],
    windowOff: "#111827",
    face: "#4b5563",
    roof: "#374151",
    accent: "#ec4899",
  },
};
// ─── Performance sampler ──────────────────────────────────────────────────────

type PerfSample = {
  fps: number;
  drawCalls: number;
  triangles: number;
};

function PerfCollector({
  enabled,
  onSample,
}: {
  enabled: boolean;
  onSample: (sample: PerfSample) => void;
}) {
  const { gl } = useThree();
  const frameCount = useRef(0);
  const accTime = useRef(0);

  useFrame((_, delta) => {
    if (!enabled) return;
    frameCount.current += 1;
    accTime.current += delta;
    if (accTime.current >= 0.5) {
      const fps = frameCount.current / accTime.current;
      const info = gl.info;
      onSample({
        fps: Math.round(fps),
        drawCalls: info.render.calls,
        triangles: info.render.triangles,
      });
      frameCount.current = 0;
      accTime.current = 0;
    }
  });

  return null;
}

function CityAmbientAudio({ pose }: { pose: { current: { x: number; z: number; speed: number } } }) {
  useEffect(() => {
    const cityAmbience = new Audio("/audios/distrant_city_noise.mp3");
    const wind = new Audio("/audios/wind.mp3");


    cityAmbience.loop = true;
    cityAmbience.preload = "none";
    cityAmbience.volume = 0.11;

    wind.preload = "none";
    wind.volume = 0.2;

    const unlock = () => {
      tryPlayAudio(cityAmbience);
    };

    let windTimer: number | null = null;
    const queueWind = () => {
      const delay = 18000 + Math.random() * 22000;
      windTimer = window.setTimeout(() => {
        wind.currentTime = 0;
        tryPlayAudio(wind);
        queueWind();
      }, delay);
    };

    unlock();
    queueWind();
    const mix = window.setInterval(() => {
      const { x, z, speed } = pose.current;
      const rural = THREE.MathUtils.smoothstep(Math.max(Math.abs(x) - 1480, Math.abs(z) - 1130), 0, 400);
      cityAmbience.volume += (.125 - .115 * rural - cityAmbience.volume) * .18;
      wind.volume += (.075 + .19 * rural + Math.min(.12, Math.abs(speed) * .003) - wind.volume) * .18;
    }, 200);
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });

    return () => {
      clearInterval(mix);
      if (windTimer !== null) window.clearTimeout(windTimer);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      cityAmbience.pause();
      cityAmbience.currentTime = 0;
      wind.pause();
      wind.currentTime = 0;
    };
  }, [pose]);

  return null;
}

// ─── Street Target Tracker ─────────────────────────────────────────────────────

function StreetTargetTracker({
  enabled,
  buildings,
  onChange,
  inkManifest = null,
}: {
  enabled: boolean;
  buildings: PositionedBuilding[];
  onChange: (b: PositionedBuilding | null) => void;
  inkManifest?: import("./city/ink/Sites").InkStreetManifest | null;
}) {
  const { camera } = useThree();
  const ray = useMemo(() => new THREE.Ray(), []);
  const box = useMemo(() => new THREE.Box3(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const last = useRef<PositionedBuilding | null>(null);
  const grid = useMemo(() => {
    const cells = new Map<string, PositionedBuilding[]>();
    for (const b of buildings) {
      const key = Math.floor(b.x / 128) + ":" + Math.floor(b.z / 128);
      const list = cells.get(key) ?? []; list.push(b); cells.set(key, list);
    }
    return cells;
  }, [buildings]);
  useFrame(() => {
    if (!enabled) return;
    ray.origin.copy(camera.position);
    camera.getWorldDirection(ray.direction);
    const cx = Math.floor(camera.position.x / 128), cz = Math.floor(camera.position.z / 128);
    let nearest: PositionedBuilding | null = null, best = 145 ** 2;
    for (let dx = -1; dx <= 1; dx++)for (let dz = -1; dz <= 1; dz++) {
      for (const b of grid.get((cx + dx) + ":" + (cz + dz)) ?? []) {
        const inkSite = inkManifest?.byId.get(b.id);
        const pickH = inkSite ? inkSite.maxPhysicalY : b.height;
        const pickD = inkSite ? b.depth * 0.85 : b.depth;
        box.min.set(b.x - b.width / 2, 0, b.z - pickD / 2);
        box.max.set(b.x + b.width / 2, pickH, b.z + pickD / 2);
        if (ray.intersectBox(box, hit)) {
          const distance = hit.distanceToSquared(ray.origin);
          if (distance < best) { nearest = b; best = distance }
        }
      }
    }
    if (nearest !== last.current) { last.current = nearest; onChange(nearest) }
  });

  return null;
}

// ─── Main Export ──────────────────────────────────────────────────────────────

interface CityCanvasProps {
  city: CityId;
  buildings: PositionedBuilding[];
  layoutResult: CityLayoutResult;
  playerName: string;
  focusUsername?: string | null;
  destinationUsername?: string | null;
  carVariant?: CarVariant;
  startInStreetMode?: boolean;
  /** When true, canvas fills the viewport (for fullscreen gameplay) */
  fullHeight?: boolean;
  initialBiome?: "alpine" | "canyon" | "volcanic" | "tundra" | "cyberpunk";
  /** When true, the player is in the live city (not transition overlay). */
  cityActive?: boolean;
  /** Project Ink preview mode (off | slice; lab never mounts CityCanvas). */
  inkMode?: InkMode;
  onPrepared?: () => void;
  onStream?: (value: number) => void;

}

const BIOME_ENV_THEMES = {
  alpine: {
    sky: [
      [0, "#05152a"],
      [0.4, "#183e65"],
      [0.8, "#3d6e96"],
      [1, "#7bb5e2"],
    ] as [number, string][],
    fogColor: "#6899bb",
    sunColor: "#fff4d8",
    sunIntensity: 1.6,
    ambientColor: "#bbd5f2",
    ambientIntensity: 0.45,
    hemiSky: "#bbd5f2",
    hemiGround: "#3a3628",
    hemiIntensity: 0.55,
  },
  canyon: {
    sky: [
      [0, "#1f0c03"],
      [0.4, "#5a2c1a"],
      [0.8, "#b06838"],
      [1, "#e8b880"],
    ] as [number, string][],
    fogColor: "#c07848",
    sunColor: "#ffd080",
    sunIntensity: 1.8,
    ambientColor: "#e8b880",
    ambientIntensity: 0.5,
    hemiSky: "#e8b880",
    hemiGround: "#5a2c1a",
    hemiIntensity: 0.6,
  },
  volcanic: {
    sky: [
      [0, "#000000"],
      [0.4, "#0f0302"],
      [0.8, "#2e0e06"],
      [1, "#ff3808"],
    ] as [number, string][],
    fogColor: "#1e0a06",
    sunColor: "#ff6020",
    sunIntensity: 1.5,
    ambientColor: "#3a1808",
    ambientIntensity: 0.3,
    hemiSky: "#3a1808",
    hemiGround: "#060200",
    hemiIntensity: 0.35,
  },
  tundra: {
    sky: [
      [0, "#0b121c"],
      [0.4, "#3c4858"],
      [0.8, "#c0d0e0"],
      [1, "#e0ecff"],
    ] as [number, string][],
    fogColor: "#d0e0ee",
    sunColor: "#e0ecff",
    sunIntensity: 1.2,
    ambientColor: "#cce4ff",
    ambientIntensity: 0.45,
    hemiSky: "#cce4ff",
    hemiGround: "#585e50",
    hemiIntensity: 0.5,
  },
  cyberpunk: {
    sky: [
      [0, "#05010f"],
      [0.12, "#120523"],
      [0.28, "#2a0a3d"],
      [0.45, "#5b146a"],
      [0.62, "#a21caf"],
      [0.78, "#ff7a18"],
      [0.9, "#fbbf24"],
      [1, "#ffe4b5"],
    ] as [number, string][],
    fogColor: "#2a0f3a",
    sunColor: "#ffd08a",
    sunIntensity: 1.45,
    ambientColor: "#ffb4c8",
    ambientIntensity: 0.5,
    hemiSky: "#ff77b7",
    hemiGround: "#2a0f2f",
    hemiIntensity: 0.6,
  },
};



// Compiled out unless the visual regression build explicitly enables it.
function CameraFixture({ configure }: { configure: () => void }) {
  useFrame(({ camera, gl }) => {
    const fixture = window as Window & {
      northstarView?: number[];
      northstarRenderer?: THREE.WebGLRenderer;
      __inkThreeCamera?: THREE.Camera;
    };
    configure();
    fixture.northstarRenderer = gl;
    fixture.__inkThreeCamera = camera;
    const view = fixture.northstarView;
    if (!view) return;
    const [x, y, z, u, h, v] = view;
    camera.position.set(x, y, z);
    camera.lookAt(u, h, v);
  });
  return null;
}

// Keep the sun's shadow texels concentrated on the street under the camera.
function AvenueSun({ a, resolution, sun, sunIntensity }: { a: Climate; resolution: number; sun?: string; sunIntensity?: number }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const budget = useRef({ time: 0, frames: 0 });
  useFrame(({ camera, gl }, dt) => {
    const shadow = light.current!.shadow;
    const b = budget.current;
    b.time += Math.min(dt, .1);
    b.frames++;
    // Hold the tier for six seconds. A missed frame or a shader compile
    // alone cannot force a map reallocation.
    if (b.time >= 6 && gl.shadowMap.enabled) {
      const mean = b.time / b.frames;
      const size = mean > .026 ? resolution / 2 : mean < .017 ? resolution : shadow.mapSize.x;
      if (size !== shadow.mapSize.x) {
        shadow.map?.dispose();
        shadow.map = null;
        shadow.mapSize.set(size, size);
        shadow.needsUpdate = true;
      }
      b.time = b.frames = 0;
    }
    const step = 152 / shadow.mapSize.x;
    const x = Math.round(camera.position.x / step) * step, z = Math.round(camera.position.z / step) * step;
    const y = Math.max(0, Math.round((camera.position.y - 16) / step) * step);
    target.position.set(x, y, z);
    light.current?.position.set(x + 570 * Math.sin((a.hour - 12) * Math.PI / 12), y + 245 + 445 * a.high, z - 280);
  });
  return <>
    <primitive object={target} />
    <directionalLight ref={light} target={target} color={sun ?? atmosphere(a).sun}
      intensity={sunIntensity ?? atmosphere(a).sunIntensity} castShadow
      shadow-mapSize-width={resolution} shadow-mapSize-height={resolution}
      shadow-camera-near={250} shadow-camera-far={1050} shadow-normalBias={.055} shadow-bias={-.0002}
      shadow-radius={1.65} shadow-camera-left={-76} shadow-camera-right={76} shadow-camera-top={76} shadow-camera-bottom={-76} />
  </>
}

function SpawnBarrier({ ready }: { ready?: () => void }) {
  const frames = useRef(0);
  useFrame(({ gl }) => {
    if (ready && gl.info.render.calls && ++frames.current === 3) ready();
  });
  return null;
}

export function CityCanvas({
  city,
  buildings,
  layoutResult,
  playerName,
  focusUsername,
  destinationUsername,
  carVariant = DEFAULT_CAR_VARIANT,
  startInStreetMode = false,
  fullHeight = false,
  initialBiome = "alpine",
  cityActive = false,
  inkMode = "off",
  onPrepared, onStream,
}: CityCanvasProps) {
  const [geoGenSettings, setGeoGenSettings] = useState({
    theme: initialBiome,
    snow: true,
    wire: false,
    hScale: 1.0,
    seedOffset: useMemo(() => Math.floor(Math.random() * 100000), []),
  });
  const [showGeoGen, setShowGeoGen] = useState(false);

  const theme = useMemo(() => {
    const env = BIOME_ENV_THEMES[geoGenSettings.theme];
    return {
      ...EMERALD_THEME,
      sky: env.sky,
      fogColor: env.fogColor,
      sunColor: env.sunColor,
      sunIntensity: env.sunIntensity,
      ambientColor: env.ambientColor,
      ambientIntensity: env.ambientIntensity,
      hemiSky: env.hemiSky,
      hemiGround: env.hemiGround,
      hemiIntensity: env.hemiIntensity,
    };
  }, [geoGenSettings.theme]);

  const legacy = !buildings[0]?.workspaces;
  // The connected city uses analytic facade windows and only needs box picking in orbit.
  const atlasTexture = useMemo(() => legacy ? createWindowAtlas(theme.building) : null, [legacy, theme.building]);

  const parkCenter = useMemo((): [number, number, number] => {
    const p = layoutResult.park;
    return [(p.minX + p.maxX) / 2, 0, (p.minZ + p.maxZ) / 2];
  }, [layoutResult.park]);

  const defaultSpawn = useMemo(() => {
    const cx = (layoutResult.cityBounds.minX + layoutResult.cityBounds.maxX) / 2;
    const cz = (layoutResult.cityBounds.minZ + layoutResult.cityBounds.maxZ) / 2;
    if (!legacy) {
      const park = layoutResult.park;
      return { x: 0, z: park.minZ + 115 };
    }
    return { x: cx, z: cz + 80 };
  }, [layoutResult.cityBounds, layoutResult.park, buildings, legacy]);

  const addresses = useMemo(() => buildings.flatMap(b => b.communityMembers?.map(m => ({
    ...b, username: m.username, profileUrl: m.profileUrl, githubId: m.githubId,
    field: m.field, fieldStyle: m.fieldStyle, publicRepos: m.publicRepos, lifetimeCommits: m.lifetimeCommits
  })) ?? [b]), [buildings]);

  const focusBuilding = useMemo(() => {
    if (!focusUsername) return null;
    const needle = focusUsername.trim().toLowerCase();
    return addresses.find(b => b.username?.toLowerCase() === needle) ?? null;
  }, [focusUsername, addresses]);

  const focusPosition: [number, number, number] | null = focusBuilding
    ? [focusBuilding.x, focusBuilding.height + 40, focusBuilding.z]
    : null;

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [hovered, setHovered] = useState<PositionedBuilding | null>(null);
  const [streetMode, setStreetMode] = useState(startInStreetMode);
  const [streetFocused, setStreetFocused] = useState<PositionedBuilding | null>(null);
  const instancedRef = useRef<THREE.InstancedMesh | null>(null);

  const roadGraph = useMemo(() => createGridRoadGraph(layoutResult), [layoutResult]);
  const playerPoseRef = useRef<{ x: number; z: number; yaw: number; speed: number }>({ x: 0, z: 0, yaw: 0, speed: 0 });
  const getPlayerPose = useCallback(
    () => ({
      x: playerPoseRef.current.x,
      z: playerPoseRef.current.z,
      speed: playerPoseRef.current.speed,
    }),
    [],
  );
  useGameAnalytics({
    username: playerName,
    cityId: city,
    vehicle: carVariant,
    theme: geoGenSettings.theme,
    layoutResult,
    getPose: getPlayerPose,
  });
  const [uiPose, setUiPose] = useState<{ x: number; z: number; yaw: number; speed: number } | null>(null);
  const [navQuery, setNavQuery] = useState("");
  const [navTarget, setNavTarget] = useState<PositionedBuilding | null>(() => addresses.find(b => b.username.toLowerCase() === destinationUsername?.toLowerCase()) ?? null);
  const [flight, setFlight] = useState<ReturnType<typeof session> | null>(null);
  const inkManifest = useMemo(
    () => (inkMode === "slice" && !legacy ? getInkStreetManifest({ buildings }, "gate-d") : null),
    [inkMode, legacy, buildings],
  );
  const inkSpaceOverride = useMemo(
    () => (inkManifest ? buildInkSpaceOverride(inkManifest) : undefined),
    [inkManifest],
  );
  const space = useMemo(() => airspace(buildings, inkSpaceOverride), [buildings, inkSpaceOverride]);
  const [pin, setPin] = useState<Place | null>(null)
  const goal = useMemo(() => navTarget ? address(navTarget) : pin, [navTarget, pin])
  const arrival = useMemo(() => goal ? snapToDrivingLane(roadGraph, goal.x, goal.z) : goal, [roadGraph, goal])
  const [ship, setShip] = useState<Ship | null>(null);
  // Sample the mutable flight simulation into immutable HUD frames.
  const [instruments, setInstruments] = useState<Ship | null>(null);
  const [view, setView] = useState(0), [pad, setPad] = useState(1);
  const [light, setLight] = useState<boolean | null>(null), [muted, setMuted] = useState(false);
  const [mailAir, setMailAir] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [clean, setClean] = useState(false);
  const [mouse, setMouse] = useState(false);
  const [navigation, setNavigation] = useState(legacy);
  const climate = useClimate(cityActive && !legacy)
  const { night, weather } = climate
  const [photo, setPhoto] = useState(false);
  const [photoFov, setPhotoFov] = useState(55);
  const [tour, setTour] = useState(false);
  const [capture, setCapture] = useState(0);
  const [inspection, setInspection] = useState<PositionedBuilding | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [project, setProject] = useState<number | null>(null);
  const [showLinks, setShowLinks] = useState(false);
  const workspace = inspection?.workspaces?.find(w => level !== null && w.start <= level && w.end >= level);
  const sheet = useWorkspace(city, workspace?.person.username);
  const repo = project === null ? null : sheet?.value.projects[project];
  const peers = useMemo(() => {
    if (!showLinks || !sheet) return [];
    const names = new Set(sheet.value.links.map(link => link[0]));
    return buildings.filter(b => b.id !== inspection?.id && b.workspaces?.some(w => names.has(w.person.username.toLowerCase())));
  }, [showLinks, sheet, buildings, inspection?.id]);
  const inspect = useCallback((building: PositionedBuilding) => {
    setLevel(building.workspaces?.find(w => w.person.username === building.username)?.start ?? null); setProject(null); setInspection(building);
  }, []);
  const selectLevel = (next: number) => { setLevel(next); setProject(null) };
  useEffect(() => {
    if (!inspection) return;
    const dismiss = (e: KeyboardEvent) => { if (e.key === "Escape") setInspection(null) };
    addEventListener("keydown", dismiss);
    return () => removeEventListener("keydown", dismiss);
  }, [inspection]);
  const [navRoute, setNavRoute] = useState<RoadNodeId[]>([]);
  const [toast, setToast] = useState<string | null>(null);


  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showStatsBox, setShowStatsBox] = useState(false);
  const [statsBuilding, setStatsBuilding] = useState<PositionedBuilding | null>(null);
  const [statsOpenToken, setStatsOpenToken] = useState(0);

  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestions = useMemo(() => {
    const query = navQuery.trim().replace(/^@/, "").toLowerCase();
    if (!query) return [];
    return addresses
      .filter((b) => b.username.toLowerCase().includes(query))
      .sort((a, b) => {
        const aStart = a.username.toLowerCase().startsWith(query);
        const bStart = b.username.toLowerCase().startsWith(query);
        if (aStart && !bStart) return -1;
        if (!aStart && bStart) return 1;
        return a.username.localeCompare(b.username);
      })
      .slice(0, 5);
  }, [addresses, navQuery]);

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const hasPromptedReview = useRef(false);

  useEffect(() => {
    if (!cityActive || !legacy || !supabase) return;

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY < 15 && !hasPromptedReview.current) {
        setShowReviewModal(true);
        hasPromptedReview.current = true;
      }
    };

    const REVIEW_DELAY_MS = 25_000;

    const promptTimer = window.setTimeout(() => {
      if (!hasPromptedReview.current) {
        setShowReviewModal(true);
        hasPromptedReview.current = true;
      }
    }, REVIEW_DELAY_MS);

    // Exit-intent only after the player has been in the city for a while
    const exitIntentTimer = window.setTimeout(() => {
      document.addEventListener("mouseleave", handleMouseLeave);
    }, REVIEW_DELAY_MS);

    return () => {
      window.clearTimeout(promptTimer);
      window.clearTimeout(exitIntentTimer);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [cityActive, legacy]);

  const submitReview = async () => {
    if (!supabase || rating === 0) return;
    setSubmittingReview(true);
    try {
      const { error } = await supabase.from("reviews").insert({
        username: playerName || "Anonymous",
        city_id: city,
        rating,
        review_text: reviewText,
      });
      if (error) throw error;
      setToast("Thank you for your review!");
      window.setTimeout(() => setToast(null), 2000);
      setShowReviewModal(false);
      setRating(0);
      setReviewText("");
    } catch (err) {
      console.error("Error submitting review:", err);
      setToast("Failed to submit review. Try again.");
      window.setTimeout(() => setToast(null), 2000);
    } finally {
      setSubmittingReview(false);
    }
  };

  const isPlayerInFrontOfBuilding = useMemo(() => {
    if (!streetMode || !streetFocused || !uiPose) return false;
    const dx = streetFocused.x - uiPose.x;
    const dz = streetFocused.z - uiPose.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const maxDimension = Math.max(streetFocused.width, streetFocused.depth);
    return dist < maxDimension * 0.75 + 30;
  }, [streetMode, streetFocused, uiPose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (!document.querySelector(".post-cover") && !ship && !flight && (e.key === "z" || e.key === "Z") && isPlayerInFrontOfBuilding && streetFocused && !inspection) {
        if (streetFocused.workspaces) { inspect(streetFocused); return; }
        setStatsBuilding(streetFocused);
        setShowStatsBox(true);
        setStatsOpenToken((t) => t + 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ship, flight, isPlayerInFrontOfBuilding, streetFocused, inspect, inspection]);

  useEffect(() => {
    if (!showStatsBox || statsBuilding?.communityMembers) return;

    const timer = window.setTimeout(() => {
      setShowStatsBox(false);
      setStatsBuilding(null);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [showStatsBox, statsOpenToken, statsBuilding]);

  const [quality, setQuality] = useState<Quality>(() => {
    if (typeof window === "undefined") return "medium";
    const mobile = window.matchMedia("(max-width: 768px)").matches;
    return mobile ? "low" : "medium";
  });

  const qualityConfig = useMemo(() => {
    switch (quality) {
      case "low":
        return {
          npcMaxCars: 6,
          npcViewRadius: 700,
          shadowMapSize: 512,
          cameraFar: 4200,
        };
      case "medium":
        return {
          npcMaxCars: 10,
          npcViewRadius: 950,
          shadowMapSize: 1024,
          cameraFar: 6000,
        };
      case "ultra":
        return { npcMaxCars: 10, npcViewRadius: 1050, shadowMapSize: 3072, cameraFar: 9000 };
      case "high":
      default:
        return {
          npcMaxCars: 10,
          npcViewRadius: 1000,
          shadowMapSize: 2048,
          cameraFar: 8000,
        };
    }
  }, [quality]);

  // Lightweight performance sampling for debug overlay (toggled with F3)
  const [perfSample, setPerfSample] = useState<PerfSample | null>(null);
  const [showPerf, setShowPerf] = useState(false);
  const [allPlayers, setAllPlayers] = useState<NetPlayerState[]>([]);
  const [localPlayerColor, setLocalPlayerColor] = useState<string>("#ec4899");
  const lastPoseSentAtRef = useRef(0);
  const posesRef = useRef<Record<string, { x: number; z: number; yaw: number; speed: number }>>({});
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>["channel"]> | null>(null);

  // Generate a unique persistent ID for this local session
  const myId = useMemo(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`, []);

  const sessionPlayers = useMemo(
    () => allPlayers.filter((p) => p.city === city),
    [allPlayers, city],
  );
  const otherPlayers = useMemo(
    () => sessionPlayers.filter((p) => p.id !== myId && !p.isNpc),
    [sessionPlayers, myId],
  );

  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabase || !supabaseUrl || !supabaseAnonKey) {
      console.log("Supabase credentials not configured. Multiplayer disabled.");
      return;
    }

    const channelName = `city-room-${city}`;
    const client = supabase;
    const channel = client.channel(channelName, {
      config: {
        broadcast: { self: false },
        presence: {
          key: myId,
        },
      },
    });

    channelRef.current = channel;

    // Listen to pose broadcasts from other players
    channel.on("broadcast", { event: "pose" }, ({ payload }) => {
      if (payload && payload.id && payload.id !== myId) {
        const pose = {
          x: payload.x,
          z: payload.z,
          yaw: payload.yaw,
          speed: payload.speed,
        };
        posesRef.current[payload.id] = pose;
        setAllPlayers((prev) => {
          const idx = prev.findIndex((p) => p.id === payload.id);
          if (idx === -1) return prev;
          const p = prev[idx];
          if (p.x === pose.x && p.z === pose.z && p.yaw === pose.yaw && p.speed === pose.speed) return prev;
          const next = [...prev];
          next[idx] = { ...p, ...pose };
          return next;
        });
      }
    });

    // Sync active players in the channel using Realtime Presence
    channel.on("presence", { event: "sync" }, () => {
      const presenceState = channel.presenceState<NetPlayerState>();
      const playersList: NetPlayerState[] = [];
      let colorSelected = "#ec4899";

      Object.keys(presenceState).forEach((key) => {
        const presences = presenceState[key];
        if (presences && presences.length > 0) {
          const state = presences[0];
          playersList.push({
            id: key,
            name: state.name,
            city: state.city,
            carVariant: state.carVariant,
            color: state.color,
            x: state.x ?? 0,
            z: state.z ?? 0,
            yaw: state.yaw ?? 0,
            speed: state.speed ?? 0,
            isNpc: false,
          });

          if (key === myId) {
            colorSelected = state.color;
          }
        }
      });

      setLocalPlayerColor(colorSelected);

      // Sync React state and blend in any known pose history
      setAllPlayers((prev) => {
        return playersList.map((p) => {
          const pose = posesRef.current[p.id];
          return pose ? { ...p, ...pose } : p;
        });
      });
    });

    // Subscribe to the channel
    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        const presenceState = channel.presenceState<NetPlayerState>();
        const existingPlayers: NetPlayerState[] = [];
        Object.keys(presenceState).forEach((key) => {
          const presences = presenceState[key];
          if (presences && presences.length > 0) {
            existingPlayers.push(presences[0]);
          }
        });

        const myColor = pickColor(existingPlayers);

        // Track our presence in the room
        await channel.track({
          name: playerName,
          city,
          carVariant,
          color: myColor,
          x: playerPoseRef.current.x,
          z: playerPoseRef.current.z,
          yaw: playerPoseRef.current.yaw,
          speed: playerPoseRef.current.speed,
        });

        // Backup player registry in database
        supabase?.from("players")
          .upsert({
            id: myId,
            username: playerName,
            x: playerPoseRef.current.x,
            y: 1.5,
            z: playerPoseRef.current.z,
            rotation: playerPoseRef.current.yaw,
            city_id: city,
            last_seen: new Date().toISOString(),
          })
          .then(({ error }) => {
            if (error) console.error("[SUPABASE] Failed to upsert player position:", error.message);
          });
      }
    });

    return () => {
      channel.unsubscribe();
      channelRef.current = null;
      client.from("players")
        .delete()
        .eq("id", myId)
        .then(({ error }) => {
          if (error) console.error("[SUPABASE] Failed to delete player record:", error.message);
        });
    };
  }, [carVariant, city, playerName, myId]);

  // Sync other players' poses locally and batch coordinate state flushes to reduce React layout overhead
  useEffect(() => {
    let tickCount = 0;
    const intervalId = window.setInterval(() => {
      tickCount++;
      const currentPoses = posesRef.current;

      setAllPlayers((prev) => {
        let changed = false;

        const next = prev.map((p) => {
          const pose = currentPoses[p.id];
          if (pose) {
            if (p.x !== pose.x || p.z !== pose.z || p.yaw !== pose.yaw || p.speed !== pose.speed) {
              changed = true;
              return { ...p, ...pose };
            }
          }
          return p;
        });

        return changed ? next : prev;
      });

      // Update player position tracking/heartbeat in database every ~5 seconds
      if (supabase && tickCount % 50 === 0 && channelRef.current && myId) {
        supabase?.from("players")
          .upsert({
            id: myId,
            username: playerName,
            x: playerPoseRef.current.x,
            y: 1.5,
            z: playerPoseRef.current.z,
            rotation: playerPoseRef.current.yaw,
            city_id: city,
            last_seen: new Date().toISOString(),
          })
          .then(({ error }) => {
            if (error) console.error("[SUPABASE] Active player heartbeat update failed:", error.message);
          });
      }
    }, 100);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [city, playerName, myId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F3") {
        setShowPerf((v) => {
          const next = !v;
          gameAnalytics.trackFeature(next ? "perf_overlay_on" : "perf_overlay_off");
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!streetMode) return;
    const id = window.setInterval(() => {
      setUiPose({ ...playerPoseRef.current });
      if (ship) setInstruments({ ...ship });

      if (goal && (!ship || ship.landed) && arrival && (distance(goal, playerPoseRef.current) < (navTarget?.workspaces ? 37 : 16) || (!ship && distance(arrival, playerPoseRef.current) < 14 && distance(arrival, goal) < 50))) {
        if (navTarget) { gameAnalytics.trackBuildingVisit(navTarget.username, navTarget.sectorId); gameAnalytics.trackAction("arrived_at_building") }
        setToast("Arrived at " + goal.name); setPin(null); setNavTarget(null); setNavQuery(""); setNavRoute([])
        window.setTimeout(() => setToast(null), 2200)
      }
    }, 120)
    return () => window.clearInterval(id)
  }, [streetMode, goal, navTarget, ship, arrival])
  const destinationXZ = goal
  const pulseBuildingId = navTarget?.id ?? focusBuilding?.id ?? null;
  const pulseBuilding = navTarget ?? focusBuilding ?? null;
  const signTagBuildingId = !inspection ? navTarget?.id ?? null : null;
  const signTargetBuildings = useMemo(() => {
    if (!signTagBuildingId) return [];
    return buildings.filter((b) => b.id === signTagBuildingId);
  }, [buildings, signTagBuildingId]);
  const navMetrics = useMemo(() => {
    if (!uiPose || !destinationXZ || navRoute.length === 0) return null;

    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < navRoute.length; i++) {
      const n = roadGraph.nodes.get(navRoute[i]);
      if (!n) continue;
      const dx = n.x - uiPose.x;
      const dz = n.z - uiPose.z;
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }

    let remaining = 0;
    const closestNode = roadGraph.nodes.get(navRoute[bestIdx]);
    if (closestNode) {
      remaining += Math.hypot(closestNode.x - uiPose.x, closestNode.z - uiPose.z);
    }

    for (let i = bestIdx; i < navRoute.length - 1; i++) {
      const a = roadGraph.nodes.get(navRoute[i]);
      const b = roadGraph.nodes.get(navRoute[i + 1]);
      if (!a || !b) continue;
      remaining += Math.hypot(a.x - b.x, a.z - b.z);
    }

    const lastNode = roadGraph.nodes.get(navRoute[navRoute.length - 1]);
    if (lastNode) {
      remaining += Math.hypot(lastNode.x - destinationXZ.x, lastNode.z - destinationXZ.z);
    }

    return {
      closestIndex: bestIdx,
      closestNode,
      remaining,
      offRouteDistance: Math.sqrt(bestD),
    };
  }, [destinationXZ, navRoute, roadGraph, uiPose]);

  const navHint = goal && uiPose ? turnInfo(roadGraph, navRoute, uiPose, goal) : null
  const computeRouteTo = useCallback((target: PositionedBuilding) => {
    setNavigation(legacy);
    const start = nearestRoadNode(roadGraph, playerPoseRef.current.x, playerPoseRef.current.z);
    const curb = snapToDrivingLane(roadGraph, target.x, target.z);
    const goal = nearestRoadNode(roadGraph, curb.x, curb.z);
    const path = aStar(roadGraph, start, goal);
    gameAnalytics.trackAction("route_started");
    setPin(null); setNavTarget(target);
    setNavRoute(path);
    setShowSuggestions(false);
  }, [roadGraph, legacy]);

  const runNavSearch = useCallback(() => {
    const needle = navQuery.trim().replace(/^@/, "").toLowerCase();
    if (!needle) return;
    const target = addresses.find((b) => b.username.toLowerCase() === needle);
    gameAnalytics.trackSearch(needle, target ? 1 : 0, !!target);

    searchInputRef.current?.blur();

    if (target) {
      computeRouteTo(target);
    } else {
      setToast(`No user found: @${needle}`);
      window.setTimeout(() => setToast(null), 1800);
    }
  }, [addresses, computeRouteTo, navQuery]);

  useEffect(() => {
    if (!streetMode || !arrival || ship) return;
    const id = window.setInterval(() => {
      const start = nearestRoadNode(roadGraph, playerPoseRef.current.x, playerPoseRef.current.z);
      const end = nearestRoadNode(roadGraph, arrival.x, arrival.z);
      const nextPath = aStar(roadGraph, start, end);

      setNavRoute((prev) => (sameRoute(prev, nextPath) ? prev : nextPath));
    }, 900);
    return () => window.clearInterval(id);
  }, [arrival, roadGraph, streetMode, ship]);

  useEffect(() => {
    if (ship) return;
    const handler = () =>
      setStreetMode((prev) => {
        const next = !prev;
        gameAnalytics.trackFeature(next ? "drive_mode" : "fly_mode");
        return next;
      });
    window.addEventListener("gc-proto-street-toggle", handler);
    return () => window.removeEventListener("gc-proto-street-toggle", handler);
  }, [ship]);

  const cityExtent = useMemo(
    () => cityExtentFromBounds(layoutResult.bounds),
    [layoutResult.bounds],
  );

  const moonPosition = useMemo((): [number, number, number] => {
    const moonR = cityExtent + 3600;
    const moonX = 0;
    const moonZ = -moonR;
    const moonY = 1720;
    return [moonX, moonY, moonZ];
  }, [cityExtent]);

  const [exploring, setExploring] = useState(false);
  const [freeDrive, setFreeDrive] = useState(() => new URLSearchParams(location.search).has('sandbox'));
  const relay = useRelay(city, uiPose, !freeDrive && !ship && !legacy && streetMode && !inspection && !exploring && !flight && cityActive);

  const live = cityActive && !legacy && !flight && streetMode && !inspection && !exploring && !photo && !relay.chart && !showReviewModal && !relay.tour;
  const canStand = useCallback(
    (x: number, z: number) => {
      const h = ground(x, z);
      return !space.hitsInterval(x, z, 0.45, h + 0.2, h + 1.85);
    },
    [space],
  );
  const life = usePost(city, uiPose, live && !navigation && !mouse, !!ship, !!goal, freeDrive, setFreeDrive, canStand);
  const foot = life.foot, paused = !!life.page;
  const mail = live && !ship && !goal ? life.cue?.point ?? stops[life.target] : null;
  const objective = life.sandbox ? 0 : relay.target;
  const deliveries = life.profile.done;
  const previousDeliveries = useRef(deliveries);
  useEffect(() => {
    if (previousDeliveries.current === 0 && deliveries === 1 && climate.sky === 3) climate.change(0);
    previousDeliveries.current = deliveries;
  }, [deliveries, climate.sky, climate.change]);
  const checkpoint = stops[life.j.from];
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current) return;
    resumed.current = true;
    if (life.sandbox || legacy || destinationUsername) return;
    if (life.cue) { if (life.index) relay.setWarp(approachCue(life.index)) }
    else if (life.profile.done || life.profile.carrying) relay.setWarp({ x: checkpoint.x - 11, z: checkpoint.z, yaw: 0 });
  }, [legacy, life.cue, life.index, checkpoint, life.profile, life.sandbox, destinationUsername, relay.setWarp]);
  const relayRoute = useMemo(() => {
    if (mail && uiPose) return aStar(roadGraph, nearestRoadNode(roadGraph, uiPose.x, uiPose.z), nearestRoadNode(roadGraph, mail.x, mail.z));
    if (ship || legacy || !uiPose || (!objective && !relay.tour)) return [];
    const goal = { x: relay.x, z: relay.z };
    return aStar(roadGraph, nearestRoadNode(roadGraph, uiPose.x, uiPose.z), nearestRoadNode(roadGraph, goal.x, goal.z));
  }, [mail, ship, legacy, roadGraph, uiPose, objective, relay.tour, relay.x, relay.z]);
  const canLaunch = cityActive && !paused && !foot && !ship && !mouse && !legacy && !relay.tour && streetMode && !inspection && !exploring && !showReviewModal && !photo;
  const launch = useCallback((target?: PositionedBuilding) => {
    if (document.pointerLockElement) document.exitPointerLock();
    if (!target && objective) {
      const residents = buildings.filter(b => b.sectorId === objective);
      target = residents[Math.floor(Date.now() / 86400000) % residents.length];
    }
    relay.toggle(false);
    const course = makeCourse(layoutResult.park, buildings, Math.floor(Date.now() / 86400000), target);
    if (!legacy) for (let d = -32; d < course.distance; d += 24)for (const offset of [-75, -40, 0, 40, 75]) {
      const x = course.x - d * Math.sin(course.yaw) + offset * Math.cos(course.yaw);
      const z = course.z - d * Math.cos(course.yaw) - offset * Math.sin(course.yaw);
      course.altitude = Math.max(course.altitude, terrainHeight(x, z) + 108);
    }
    setFlight(session(course));
  }, [layoutResult.park, buildings, objective, relay.toggle, legacy]);
  const retryFlight = useCallback(() => { if (flight) setFlight(session(flight.course)) }, [flight]);
  const land = useCallback(() => setFlight(null), []);
  const deliver = () => { if (!freeDrive && flight && relay.frontier.includes(flight.course.target.sectorId)) relay.restore(flight.course.target.sectorId) };
  useEffect(() => () => {
    if (flight?.audio) void flight.audio.close();
  }, [flight]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (ship || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (!canLaunch && !relay.tour) || flight ||
        (e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.code === "KeyK" && canLaunch) launch();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [canLaunch, flight, launch, relay.tour, ship]);
  const delivery = mailAir && life.profile.carrying && !goal ? stops[life.j.to] : null;
  const airGoal = delivery ? { ...delivery, y: 0, base: 0 } : goal ? goal.pad ?? { ...goal, y: Math.max(ground(goal.x, goal.z), space.block(goal.x, goal.z)), base: 0 } : space.pads[pad];
  const airReady = cityActive && !paused && !legacy && !flight && streetMode && !inspection && !exploring && !photo && !relay.chart && !showReviewModal && !relay.tour;
  const choosePad = (i: number) => {
    if (ship) ship.assist = false;
    setMailAir(false); setPad(i); setPin(null); setNavTarget(null); setNavQuery(""); setNavRoute([]); setNavigation(false);
  };
  const airControl = (code: string) => {
    if (code === "Escape") { setClean(false); setMouse(false); setNavigation(false); return }
    if (mouse || foot) return;
    if (code === "KeyH") {
      if (ship) {
        if (!ship.landed) { setToast("Land before switching to a car"); window.setTimeout(() => setToast(null), 2100); return }
        const lane = snapToDrivingLane(roadGraph, ship.x, ship.z);
        relay.setWarp({ x: lane.x, z: lane.z, yaw: Math.atan2(-lane.headingX, -lane.headingZ) });
        setClean(false); setInstruments(null); setShip(null);
      } else {
        const next = craft(playerPoseRef.current);
        next.y = Math.max(next.y, space.block(next.x, next.z, 4) + .08);
        setMailAir(life.profile.carrying); setInstruments({ ...next }); setShip(next); setView(0); setLight(null);
      }
      setNavigation(false); return;
    }
    if (!ship || navigation) return;
    if (code === "KeyC") setClean(v => !v);
    if (code === "KeyV") setView(v => (v + 1) % 3);
    if (code === "KeyB") setLight(!(light ?? night));
    if (code === "KeyU") setMuted(v => !v);
    if (code === "KeyG") choosePad((pad + 1) % space.pads.length);
    if (code === "KeyL" && !delivery && (!goal || goal.pad) && !ship.landed && distance(ship, airGoal) <= 85) ship.assist = !ship.assist;
  };
  useAviationKeys(airReady, airControl);
  useEffect(() => {
    if (!cityActive || paused || legacy || inspection || exploring || photo) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Escape" && clean) {
        setClean(false);
        return;
      }
      // Helicopter C already toggles clean in airControl. Driving C stays rear view.
      if (e.code === "KeyO" || (e.code === "KeyC" && !ship && (!!foot || !streetMode))) {
        setClean((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cityActive, paused, legacy, inspection, exploring, photo, clean, ship, foot, streetMode]);
  const onStreet = !legacy && !flight && streetMode;
  const look = inkMode === "slice" && !legacy
    ? inkSliceLook(climate.hour, weatherStateFromClimate(climate))
    : atmosphere(climate);
  const skyStops: [number, string][] = night ? [[0, "#14243D"], [.72, "#263E59"], [1, "#346A78"]] : theme.sky;
  const extent = Math.max(layoutResult.cityBounds.maxX - layoutResult.cityBounds.minX, layoutResult.cityBounds.maxZ - layoutResult.cityBounds.minZ);
  function navigate(place: Place | null) {
    if (place?.building) { computeRouteTo(place.building); return }
    setNavTarget(null); setPin(place); if (place?.pad) setPad(space.pads.indexOf(place.pad))
    const p = playerPoseRef.current, curb = place && snapToDrivingLane(roadGraph, place.x, place.z)
    setNavRoute(curb ? aStar(roadGraph, nearestRoadNode(roadGraph, p.x, p.z), nearestRoadNode(roadGraph, curb.x, curb.z)) : [])
  }
  const [travelTarget, setTravelTarget] = useState<Place | null>(null);
  const [wear, showWear] = useState(0);
  const [prepared, setPrepared] = useState(false);
  const probeStateRef = useRef({
    ship,
    inspection,
    wear,
    space,
    buildings,
    inkManifest,
    carVariant,
    inkMode,
    inspect,
    foot,
    clock: life.time,
    climateHour: climate.hour,
    climateRain: climate.rain,
    climateSnow: climate.snow,
    quality,
    streetMode,
  });
  const testWarpCountRef = useRef(0);
  probeStateRef.current = {
    ship,
    inspection,
    wear,
    space,
    buildings,
    inkManifest,
    carVariant,
    inkMode,
    inspect,
    foot,
    clock: life.time,
    climateHour: climate.hour,
    climateRain: climate.rain,
    climateSnow: climate.snow,
    quality,
    streetMode,
  };
  function travel(place: Place) {
    if (!legacy) { setTravelTarget(place); return }
    completeTravel(place)
  }
  function completeTravel(place: Place) {
    if (place.yaw !== undefined) {
      relay.setWarp({ x: place.x, z: place.z, yaw: place.yaw });
      navigate(null);
      return;
    }
    const stop = stops.find(s => s.x === place.x && s.z === place.z);
    if (stop) {
      // All nine counters sit eleven metres east of their avenue centreline.
      relay.setWarp({ x: stop.x - 11, z: stop.z, yaw: 0 });
      navigate(null);
      life.choose(stops.indexOf(stop));
      return;
    }
    const lane = snapToDrivingLane(roadGraph, place.x, place.z)
    relay.setWarp({ x: lane.x, z: lane.z, yaw: Math.atan2(-lane.headingX, -lane.headingZ) })
    navigate(null)
  }
  const nearby = streetMode && uiPose ? streetFocused && isPlayerInFrontOfBuilding ? streetFocused :
    buildings.find(b => b.id === navTarget?.id && Math.hypot(b.x - uiPose.x, b.z - uiPose.z) < 65) : hovered;
  return (
    <div
      data-ink-mode={inkMode}
      data-clean={clean ? "true" : "false"}
      className={`${live ? "in-town" : ""} relative w-full overflow-hidden bg-black shadow-[0_0_60px_rgba(2,6,23,0.95)] ${fullHeight ? "border-0 min-h-0 flex-1 rounded-none" : "border border-emerald-950 h-[560px] rounded-3xl"}`}
    >
      <CityAmbientAudio pose={playerPoseRef} />
      <Canvas
        dpr={quality === "low" ? 1 : [1, quality === "ultra" ? 2 : quality === "high" ? 1.5 : 1.25]} gl={{ antialias: quality !== "low" }} shadows={quality !== "low"}
        camera={{ position: [800, 700, 1000], fov: 55, near: ship || flight ? 2 : .35, far: onStreet && !ship && !flight ? 6500 : Math.max(extent * 4, qualityConfig.cameraFar) }}
      >
        <SpawnBarrier ready={legacy || prepared ? onPrepared : undefined} />
        {onStreet && !photo && !inspection && quality !== "low" && <Print tier={quality} night={night} suppressWetTrace={inkMode === "slice"} />}
        <color attach="background" args={[legacy ? (night ? "#14243D" : "#75B9DA") : look.background]} />
        <fog attach="fog" args={[legacy ? theme.fogColor : look.fog, streetMode ? (legacy ? theme.fogNear : look.fogNear) : extent * .95, streetMode ? (legacy ? theme.fogFar : look.fogFar) : extent * 3.1]} />

        {/* Lights */}
        {!onStreet && <ambientLight intensity={theme.ambientIntensity * (night ? .55 : .78)} color={look.ambient} />}
        {onStreet && <ambientLight intensity={look.ambientIntensity} color={look.ambient} />}
        {onStreet ? <AvenueSun key={quality} a={climate} resolution={qualityConfig.shadowMapSize} sun={inkMode === "slice" ? look.sun : undefined} sunIntensity={inkMode === "slice" ? look.sunIntensity : undefined} /> : <directionalLight
          position={theme.sunPos}
          intensity={theme.sunIntensity * (night ? .42 : 1.95)}
          color={look.sun}
          castShadow
          shadow-mapSize-width={qualityConfig.shadowMapSize}
          shadow-mapSize-height={qualityConfig.shadowMapSize}
          shadow-camera-near={50}
          shadow-camera-far={3200}
          shadow-normalBias={.16} shadow-bias={-.00015} shadow-camera-left={-1800}
          shadow-camera-right={1800}
          shadow-camera-top={1800}
          shadow-camera-bottom={-1800}
        />}
        {onStreet ? <>
          <hemisphereLight args={[look.hemiSky, look.hemiGround, look.hemiIntensity]} />
          <directionalLight position={[-420, 180, 260]} intensity={look.fillIntensity} color={look.fill} />
        </> : <>
          <directionalLight position={theme.fillPos} intensity={theme.fillIntensity * (night ? .48 : .85)} color={look.fill} />
          <hemisphereLight args={[look.hemiSky, look.hemiGround, look.hemiIntensity]} />
        </>}

        {/* Sky & atmosphere */}
        {!legacy && <Air a={climate} street={onStreet} inkPreview={inkMode === "slice"} hideVisibleRain={inkMode === "slice"} />}
        {onStreet && <Motes a={climate} />}
        {legacy ? <SkyDome stops={skyStops} radius={extent * 3.5} /> : inkMode === "slice" ? <InkSliceSky climate={climate} radius={extent * 3.5} /> : <FestivalSky climate={climate} radius={extent * 3.5} weather={weather} />}
        {!legacy && <DuskReflections night={night} storm={climate.cloud > .54} />}{!legacy && <Festival park={layoutResult.park} />}
        {flight && <FlightScene flight={flight} onDelivery={deliver} />}
        {night && climate.cloud < .45 && <Stars />}

        {/* Moon-only lighting: camera must see MOON_LIGHT_LAYER; beam runs from city center toward moon
        <EnableMoonLayerOnCamera layer={MOON_LIGHT_LAYER} />
        <MoonOnlyAmbient layer={MOON_LIGHT_LAYER} intensity={0.42} color="#dcd6ff" />
        <MoonBeamFromCity moonPosition={moonPosition} layer={MOON_LIGHT_LAYER} />

        <Moon position={moonPosition} />
        */}

        {night ? <Moon position={moonPosition} /> : legacy && <SunDisc position={theme.sunPos as [number, number, number]} />}

        {/* Ground */}
        {legacy ? <GroundPlane color={theme.groundColor} extent={extent * 6} /> : <Archipelago space={space} layout={layoutResult} stages={relay.stages} mask={relay.mask} target={objective} night={night} inkManifest={inkManifest} />}
        {inkManifest && (
          <InkStreet
            manifest={inkManifest}
            hour={climate.hour}
            rain={climate.rain}
            fog={climate.mist}
            snow={climate.snow}
            cloud={climate.cloud}
            quality={quality}
            powered={!!(relay.mask & 2)}
            pose={uiPose ? { x: uiPose.x, z: uiPose.z, yaw: uiPose.yaw, speed: uiPose.speed } : null}
            air={!!ship}
            buildings={buildings}
          />
        )}

        {!legacy && <Marina space={space} restored={!!(life.echoes & 16)} />}
        {live && life.site >= 0 && <Fireflies index={life.site} solved={!!(life.echoes & (1 << life.site))} />}
        {live && !ship && life.cue && <Arc point={life.cue.point} />}
        {live && !ship && goal && <SignalPath route={navRoute} graph={roadGraph} x={goal.x} z={goal.z} stop={!navTarget} />}
        {(canLaunch || relay.tour && streetMode && !inspection && !exploring) && !flight && !goal && relayRoute.length > 0 && <SignalPath route={relayRoute} graph={roadGraph} x={mail?.x ?? relay.x} z={mail?.z ?? relay.z} stop={!mail && !!relay.task} compact={inkMode === "slice"} />}

        {/* ── City infrastructure (order matters for z-fighting) ── */}

        {legacy && <SectorCityTerrain
          layout={layoutResult}
          wide={!legacy}
          sidewalkColor={theme.sidewalkColor}
          markingColor={theme.roadMarkingColor}
        />}



        {/* Buildings */}
        {(legacy || !streetMode) && <InstancedBuildings
          buildings={buildings}
          atlasTexture={atlasTexture}
          colors={theme.building}
          pulseBuildingId={pulseBuildingId}
          inkManifest={inkManifest}
          onHover={setHovered}
          onSelect={b => { if (!streetMode && b.workspaces && !inspection) inspect(b) }}
          meshRef={instancedRef}
        />}
        {legacy ? <FieldBuildingProps buildings={buildings} /> : <WorldBuildings key={city} city={city} buildings={buildings} night={night} space={space} powered={relay.mask} detailAt={ship ?? inspection ?? uiPose} air={!!ship}
          inkManifest={inkManifest}
          route={(goal ? navRoute : relayRoute).slice(0, 10).map(id => roadGraph.nodes.get(id)!).filter(Boolean)}
          target={travelTarget} arrive={() => { if (travelTarget) { completeTravel(travelTarget); setTravelTarget(null) } }}
          progress={value => { if (value === 100) setPrepared(true); if (!cityActive) onStream?.(value) }} />}
        {!ship && !flight && !legacy && !relay.chart && !paused && (life.sandbox || life.profile.done > 0) && <CityDiscoveries city={city} layout={layoutResult} pose={uiPose} onExplore={setExploring} hidden={clean} />}
        <PulseTargetBuilding building={inspection ? null : pulseBuilding} inkManifest={inkManifest} />
        <BuildingSignBoards buildings={signTargetBuildings} activeBuildingId={signTagBuildingId} inkManifest={inkManifest} />

        {/* Scenery — deferred so roads/buildings/player car appear first */}
        {legacy && <DeferredMount timeoutMs={2000}>
          <Mountains
            buildings={buildings}
            cityBounds={layoutResult.cityBounds}
            theme={geoGenSettings.theme}
            snow={geoGenSettings.snow}
            wire={geoGenSettings.wire}
            hScale={geoGenSettings.hScale}
            seedOffset={geoGenSettings.seedOffset}
          />
          {(legacy || night) && <Clouds extent={cityExtent} />}
        </DeferredMount>}

        {!streetMode && !inspection && !exploring && (
          <OrbitCityCamera focusPosition={focusPosition} controlsRef={controlsRef} overviewExtent={legacy ? undefined : extent} tour={photo && tour} />
        )}

        {(streetMode || !legacy) && (
          <>
            {!legacy && <Ports space={space} />}
            {ship && !inspection && <Helicopter s={ship} view={view} muted={muted} goal={airGoal} clean={clean} light={light ?? night} space={space} active={airReady && !navigation && !mouse} pose={s => { playerPoseRef.current = { x: s.x, z: s.z, yaw: s.yaw, speed: s.speed } }} />}
            {!legacy && <PostScene space={space} l={life} night={night} pose={uiPose} />}
            {!legacy && <LivingDestinations space={space} hour={climate.hour} rain={climate.rain} />}
            {!legacy && <LivingCrowds space={space} pose={uiPose} hour={climate.hour} rain={climate.rain} snow={climate.snow} paused={paused} inkManifest={inkManifest} />}
            {foot && <WalkerRig walker={foot} l={life} space={space} park={life.park} active={live && !navigation && !mouse && !paused} inkMode={inkMode} pose={p => { playerPoseRef.current = p }} />}
            <StreetView onWear={showWear} key={carVariant} time={life.time} paused={paused} walking={!!foot} space={space} airborne={!!ship}
              hour={climate.hour} rain={climate.rain}
              inkMode={inkMode}
              onExit={() => setStreetMode(false)}
              warp={legacy ? null : relay.warp} coastal={!legacy} headlights={!legacy && night} inspecting={!cityActive || paused || !!foot || !!ship || mouse || (!legacy && navigation) || showReviewModal || (!legacy && relay.chart) || !!flight || !!inspection || !streetMode || exploring}
              focusBuilding={focusBuilding}
              carVariant={carVariant}
              onVehiclePose={(pose) => {
                playerPoseRef.current = pose;
                const now = performance.now();
                if (now - lastPoseSentAtRef.current < 45) return;
                lastPoseSentAtRef.current = now;
                const channel = channelRef.current;
                if (!channel) return;
                channel.send({
                  type: "broadcast",
                  event: "pose",
                  payload: {
                    id: myId,
                    x: pose.x,
                    z: pose.z,
                    yaw: pose.yaw,
                    speed: pose.speed,
                  },
                });
              }}
              roadGraph={roadGraph}
              defaultSpawn={defaultSpawn}
              npcMaxCars={qualityConfig.npcMaxCars * 2}
              viewRadius={qualityConfig.npcViewRadius}
              moonPosition={moonPosition}
              remotePlayers={otherPlayers}
              localPlayerName={legacy ? playerName : ""}
              localPlayerColor={localPlayerColor}
            />
            <StreetTargetTracker
              enabled={!ship && !flight && streetMode && !inspection}
              buildings={buildings}
              onChange={setStreetFocused}
              inkManifest={inkManifest}
            />
          </>
        )}

        {inspection && <>
          <WorkspaceCamera building={inspection} level={level} project={project} projectCount={sheet?.value.projects.length ?? 0} inkManifest={inkManifest} />
          <FacadeWorkspaces building={inspection} level={level} projects={sheet?.value.projects ?? []} selected={project} onFloor={selectLevel} onProject={setProject} peers={peers} inkManifest={inkManifest} />
        </>}
        {photo && <PhotoCamera fov={photoFov} capture={capture} />}
        {process.env.NEXT_PUBLIC_RENDER_TEST === "1" && <CameraFixture configure={() => {
          Object.assign(window, {
            northstarResetWarpCount: () => {
              testWarpCountRef.current = 0;
            },
            northstarSet: (x: number, z: number, hour: number, rain: number, tier: Quality, yaw = 0) => {
              testWarpCountRef.current += 1;
              relay.setWarp({ x, z, yaw });
              climate.play(false);
              climate.set(hour);
              climate.change(rain);
              setQuality(tier);
            },
            northstarProbe: () => {
              const st = probeStateRef.current;
              const s = st.ship;
              const pose = playerPoseRef.current;
              const saved = savedPaintOf(st.carVariant);
              const effectivePaint = saved ?? (st.inkMode === "slice" && st.carVariant === "cm1" ? INK_REFERENCE_COUPE_YELLOW : paintOf(st.carVariant));
              const cam = (window as Window & { __inkThreeCamera?: { position: { x: number; y: number; z: number } } }).__inkThreeCamera;
              const traffic = (st.space?.traffic ?? []).slice(0, 48).map((p) => ({
                x: Number(p.x.toFixed(2)),
                z: Number(p.z.toFixed(2)),
              }));
              const bus = shuttleRoute(st.clock?.current ?? 0);
              return {
                pose: { x: pose.x, y: ground(pose.x, pose.z), z: pose.z, yaw: pose.yaw, speed: pose.speed },
                warpCount: testWarpCountRef.current,
                firstPerson: !!life.first,
                walking: !!st.foot,
                mode: s ? "ship" : st.foot ? "walk" : st.streetMode === false ? "aerial" : "drive",
                hour: st.climateHour ?? null,
                rain: st.climateRain ?? null,
                wetness: Number(wet.value.toFixed(3)),
                snow: st.climateSnow ?? null,
                quality: st.quality ?? null,
                inkMode: st.inkMode,
                camera: cam
                  ? { x: Number(cam.position.x.toFixed(3)), y: Number(cam.position.y.toFixed(3)), z: Number(cam.position.z.toFixed(3)) }
                  : null,
                fixtureView: Array.isArray((window as Window & { northstarView?: number[] }).northstarView)
                  ? [...((window as Window & { northstarView?: number[] }).northstarView as number[])]
                  : null,
                traffic,
                shuttle: { x: Number(bus.x.toFixed(2)), z: Number(bus.z.toFixed(2)), open: !!bus.open },
                ship: s ? {
                  x: s.x,
                  y: s.y,
                  z: s.z,
                  vx: s.vx,
                  vy: s.vy,
                  vz: s.vz,
                  speed: s.speed,
                  landed: s.landed,
                  agl: s.y - Math.max(ground(s.x, s.z), st.space.block(s.x, s.z, 3)),
                } : null,
                inspectionId: st.inspection?.id ?? null,
                wear: st.wear,
                savedPaint: saved,
                effectivePaint,
                gateCSiteIds: st.inkManifest ? st.inkManifest.sites.map((site) => site.id) : [],
                firstOutsideBuildingId:
                  st.buildings.find(
                    (b) =>
                      !!b.workspaces?.length &&
                      !(st.inkManifest?.ownedIds.has(b.id) ?? false),
                  )?.id ?? null,
                gateCSites: st.inkManifest ? st.inkManifest.sites.map((site) => ({
                  id: site.id,
                  slotIndex: site.slotIndex,
                  row: site.row,
                  x: site.x,
                  z: site.z,
                  frontZ: site.frontZ,
                  frontSign: site.frontSign,
                  bounds: site.bounds,
                  roofTopY: site.roofTopY,
                  maxPhysicalY: site.maxPhysicalY,
                  originalHeight: site.originalHeight,
                  upperBands: site.upperBands,
                  logicalFloors: site.logicalFloors,
                })) : [],
              };
            },
            northstarInspect: (buildingId: string) => {
              const st = probeStateRef.current;
              const target = st.buildings.find((b) => b.id === buildingId) ?? null;
              if (!target) return false;
              st.inspect(target);
              return true;
            },
          });
        }} />}
        <PerfCollector enabled={showPerf} onSample={setPerfSample} />
      </Canvas>

      {live && !clean && !navigation && !mouse && <PostHUD l={life} navigating={!!goal} ship={!!ship} />}
      {live && !clean && !navigation && !mouse && !ship && !legacy && <DestinationPrompt pose={uiPose} hour={climate.hour} active={!paused && !inspection && !exploring} />}
      {cityActive && !legacy && <Radio l={life} air={!!ship} hour={climate.hour} hidden={clean} />}
      {life.page === "map" && <RoadMap graph={roadGraph} addresses={addresses} buildings={buildings} l={life} pads={space.pads} air={!!ship} airGoal={airGoal} target={goal} route={goal ? navRoute : relayRoute} go={navigate} warp={travel} inspect={inspect} fly={launch} />}
      {live && !clean && !paused && goal && !ship && uiPose && navHint && <div className="roadtip"><strong>{navHint.turn}　{Math.round(navHint.dist)} m</strong><span>{goal.name}　·　{Math.round(navMetrics?.remaining ?? distance(goal, uiPose))} m　·　{Math.ceil((navMetrics?.remaining ?? distance(goal, uiPose)) / (foot ? 4 : 18))} s</span></div>}
      {ship && !clean && !inspection && <Panel s={instruments ?? ship} view={view} muted={muted} goal={airGoal} light={light ?? night} space={space} select={choosePad} handle={airControl} />}
      {cityActive && !clean && !life.sandbox && !foot && !ship && !legacy && streetMode && !flight && !inspection && !exploring && <RelayHUD r={relay} city={city} pose={uiPose} fly={() => launch()} />}
      {(flight ? (!clean && <FlightHUD eligible={relay.frontier.includes(flight.course.target.sectorId) || relay.lit(flight.course.target.sectorId)} flight={flight} retry={retryFlight} exit={land} open={() => { land(); inspect(flight.course.target) }} />) : <>
        {canLaunch && !clean && toolsOpen && !relay.chart && <button className="launch" onClick={() => launch()}>
          <svg width="46" height="58" viewBox="0 0 46 58" aria-hidden="true">
            <path fill="#ff4262" d="M22 1 44 18 22 40 0 18Z" /><path fill="#ffb73a" d="M22 1V40L0 18Z" />
            <path fill="#fff1bd" d="M0 18Q22 8 44 18Q22 14 0 18M22 39 12 45 28 48 15 57 33 47 18 44Z" />
          </svg>
          <small>{objective ? "6 gates · " + shores[objective].name : "Basant · Daily flight"}</small><strong>Fly a kite <kbd>K</kbd></strong>
        </button>}
        {!clean && !legacy && !exploring && !paused && <div className="absolute right-3 top-3 z-40 flex max-w-[95%] flex-wrap justify-end gap-1 text-xs">
          {live && <button className="tools-toggle" onClick={() => setToolsOpen(v => !v)}>{toolsOpen ? "Close ×" : "☰　Scene"}</button>}
          {(!live || toolsOpen || mouse) && <>
            {airReady && <>{!foot && <button className="rounded bg-slate-950/90 px-3 py-2 text-amber-200" onClick={() => airControl("KeyH")}>{ship ? instruments?.landed ? "Drive · H" : "Land to drive" : "Helicopter · H"}</button>}
              <LookPanel open={mouse} toggle={() => setMouse(v => !v)} /></>}
            {!foot && !ship && !inspection && <button className="rounded bg-slate-950/90 px-3 py-2" onClick={() => { setPhoto(false); setStreetMode(v => !v) }}>{streetMode ? "Aerial view" : "Drive"}</button>}
            {!legacy && <>
              <Almanac a={climate} />
              <select aria-label="Graphics quality" className="rounded bg-slate-950/90 px-3 py-2 text-white" value={quality}
                onChange={e => setQuality(e.target.value as Quality)}>
                {["Low", "Medium", "High", "Ultra"].map(q => <option key={q} value={q.toLowerCase()}>{q}</option>)}
              </select>
            </>}
            {!foot && !ship && !inspection && <button className="rounded bg-slate-950/90 px-3 py-2" onClick={() => { setPhoto(v => !v); setStreetMode(false) }}>{photo ? "Exit photo mode" : "Photo mode"}</button>}
            {photo && <><label className="rounded bg-slate-950/90 px-3 py-2">Lens <input aria-label="Field of view" type="range" min="30" max="78" value={photoFov} onChange={e => setPhotoFov(Number(e.target.value))} /></label>
              <button className="rounded bg-slate-950/90 px-3 py-2" aria-pressed={tour} onClick={() => setTour(v => !v)}>{tour ? "Stop orbit" : "Orbit tour"}</button>
              <button className="rounded bg-slate-950/90 px-3 py-2" onClick={() => setCapture(v => v + 1)}>Save image</button></>}
          </>}
        </div>}
        {!clean && !legacy && !paused && !inspection && nearby?.workspaces && !photo && <button className="absolute bottom-24 left-1/2 z-40 -translate-x-1/2 rounded bg-slate-950/95 px-4 py-2 text-sm" onClick={() => inspect(nearby)}>Inspect {nearby.communityName}</button>}
        {inspection && <section aria-label="Building directory" className="absolute right-3 top-16 z-40 max-h-[80%] w-[min(21rem,46vw)] overflow-auto rounded-lg border border-slate-600 bg-slate-950/95 p-4 text-slate-100">
          <button className="mb-3 underline" onClick={() => setInspection(null)}>Back to {ship ? "flight" : streetMode ? "driving" : "city view"}</button>
          <h2 className="text-lg font-semibold">{inspection.communityName}</h2>
          <p className="text-xs text-slate-300">{inspection.workspaces?.length} occupants · {inspection.workspaces?.reduce((sum, w) => sum + w.person.publicRepos, 0).toLocaleString()} public repositories</p>
          {workspace && <div className="mt-3 border-t border-slate-700 pt-2">
            {(() => { const f = resolveInkFront(inkManifest, inspection); const b = f && level !== null ? f.levelToBand(level) : null; return <h3 className="mb-2 font-semibold">F{level}{b ? ` · Band ${b.band + 1} (F${b.minFloor}–F${b.maxFloor})` : ""} · <a className="text-amber-200" href={"https://github.com/" + encodeURIComponent(workspace.person.username)} target="_blank" rel="noreferrer">@{workspace.person.username} ↗</a></h3>; })()}
            <p className="text-xs">{!sheet ? "Loading project records…" : sheet.error ? "Project records could not be loaded." : sheet.value.projects.length ? "Open a lit window to inspect its repository." : "Repository details are unavailable for this developer."}</p>
            {sheet?.value.projects.map((p, i) => <button key={p.name} className="block py-1 text-left text-xs underline" onClick={() => setProject(i)}>{i + 1}. {p.name}</button>)}
            {repo && <article className="mt-3 rounded bg-slate-800 p-3 text-sm">
              <h4 className="font-semibold">{repo.name}</h4><p className="mt-1">{repo.description || "Description unavailable."}</p>
              <p className="my-2 text-xs">{repo.language || "Language unavailable"} · {repo.stars ?? "—"} stars · {repo.forks ?? "—"} forks {repo.updated_at ? ` · Updated ${repo.updated_at.slice(0, 10)}` : ""}</p>
              {!!repo.topics?.length && <p className="my-2 text-xs">{repo.topics.join(" · ")}</p>}
              <a className="text-amber-200 underline" href={`https://github.com/${encodeURIComponent(workspace.person.username)}/${encodeURIComponent(repo.name)}`} rel="noreferrer" target="_blank">Open GitHub repository ↗</a>
            </article>}
            {!!sheet?.value.links.length && <details className="mt-4"><summary>Project similarities</summary>
              <button className="my-2 text-xs underline" aria-pressed={showLinks} onClick={() => setShowLinks(v => !v)}>{showLinks ? "Hide links" : "Show links in city"}</button>
              {sheet.value.links.map(([peer, own, other, topics]) => <p key={peer} className="mb-2 text-xs">@{peer} · {own} ↔ {other} · {topics.join(", ")}</p>)}
            </details>}
          </div>}
          <p className="my-2 text-xs">Select a floor on the facade or in the directory.</p>
          {inspection.workspaces?.map(w => <button key={w.person.id} className="block w-full border-t border-slate-700 py-1.5 text-left text-sm aria-pressed:text-amber-300" aria-pressed={workspace === w} onClick={() => selectLevel(w.start)}>F{w.start}{w.end !== w.start ? `–${w.end}` : ""} · @{w.person.username}</button>)}
        </section>}

        {showPerf && perfSample && (
          <div className="pointer-events-none absolute left-4 top-4 z-40 rounded-xl border border-emerald-400/40 bg-black/80 px-3 py-2 text-[10px] font-mono text-emerald-100 shadow-[0_0_24px_rgba(16,185,129,0.45)] backdrop-blur">
            <div className="flex items-baseline gap-2">
              <span className="text-[9px] uppercase tracking-[0.25em] text-emerald-300/80">
                Perf
              </span>
              <span className="text-xs font-semibold text-emerald-100">
                {perfSample.fps} fps
              </span>
            </div>
            <div className="mt-1 flex gap-3">
              <span>draws {perfSample.drawCalls}</span>
              <span>tris {Math.round(perfSample.triangles / 1000)}k</span>
            </div>
            <div className="mt-1 text-[9px] text-emerald-300/70">
              Toggle with F3
            </div>
          </div>
        )}

        {/* HUD */}
        {!clean && (legacy || !streetMode) && <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
          <div className="w-full max-w-md rounded-2xl border border-emerald-900 bg-black/75 px-4 py-3 text-xs text-slate-100 shadow-[0_0_30px_rgba(6,78,59,0.35)] backdrop-blur-md">
            <div className="flex justify-between gap-3 items-center">
              <div className="min-w-0">
                {/*
                In aerial mode: show hovered building.
                In street mode: prefer the building directly in front; fall back to the focused one.
              */}
                {(() => {
                  const active =
                    streetMode ? streetFocused ?? focusBuilding ?? hovered : hovered;
                  if (active) {
                    return (
                      <>
                        <p className="font-semibold text-emerald-100 truncate">
                          {active.communityName ?? active.username}
                        </p>
                        <p className="mt-0.5 text-[10px] tracking-[0.12em] text-emerald-200/85 truncate">
                          {fieldEmoji(active.fieldStyle)}{" "}
                          {fieldDisplayLabel(active)}
                        </p>
                        <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-emerald-300/70 truncate">
                          Repos: {active.publicRepos.toLocaleString()} · Commits:{" "}
                          {active.lifetimeCommits.toLocaleString()}
                        </p>
                      </>
                    );
                  }
                  return (
                    <>
                      <p className="font-semibold text-emerald-100">
                        {`${city.toUpperCase()} · Git City`}
                      </p>
                      <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-emerald-300/70">
                        {`${addresses.length.toLocaleString()} developers · ${buildings.length.toLocaleString()} buildings`}
                      </p>
                    </>
                  );
                })()}
              </div>

              <div className="pointer-events-auto flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(true)}
                  className="rounded-xl border border-emerald-900 bg-black px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-emerald-300/75 hover:border-emerald-700 hover:text-emerald-100 transition"
                >
                  Review
                </button>
                {legacy && <button
                  type="button"
                  onClick={() => setStreetMode((prev) => !prev)}
                  className="rounded-xl border border-emerald-800 bg-black px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-emerald-300 transition hover:border-emerald-600 hover:text-emerald-100"
                >
                  {streetMode ? "Aerial" : "Drive"}
                </button>}
                <button
                  type="button"
                  onClick={() => setShowGeoGen((prev) => !prev)}
                  className={`rounded-xl border px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-wider transition ${showGeoGen
                    ? "border-emerald-700 bg-black text-emerald-100"
                    : "border-emerald-900 bg-black text-emerald-300/75 hover:border-emerald-700 hover:text-emerald-100"
                    }`}
                >
                  ▲ Terrain
                </button>
              </div>
            </div>
          </div>
        </div>}

        {showGeoGen && (
          <div className="pointer-events-auto absolute right-4 bottom-24 z-40 w-56 rounded-2xl border border-emerald-900 bg-black/85 p-4 text-slate-100 shadow-[0_0_40px_rgba(6,78,59,0.35)] backdrop-blur-md">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-xs font-bold tracking-[0.2em] text-emerald-300">
                ▲ GEOGEN ULTRA
              </span>
              <button
                onClick={() => setShowGeoGen(false)}
                className="text-emerald-500 hover:text-emerald-200 font-mono text-[10px]"
              >
                ✕
              </button>
            </div>
            <p className="text-[9px] leading-relaxed text-emerald-300/60 font-mono mb-4">
              Domain-warped ridges, erosion, 5-layer biome splatting
            </p>

            <div className="space-y-3 text-[11px] font-mono">
              {/* Biome Presets */}
              <div>
                <span className="text-[9px] uppercase tracking-wider text-emerald-400/80 block mb-1.5">
                  Biome Preset
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {(["alpine", "canyon", "volcanic", "tundra", "cyberpunk"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() =>
                        setGeoGenSettings((prev) => ({ ...prev, theme: t }))
                      }
                      className={`rounded-lg py-1 px-1.5 text-center text-[9px] border transition ${geoGenSettings.theme === t
                        ? "border-emerald-700 bg-black text-emerald-100 font-semibold"
                        : "border-emerald-950 bg-black text-emerald-300/70 hover:border-emerald-800 hover:text-emerald-100"
                        }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation + minimap (street mode) */}
        {!clean && streetMode && !inspection && !exploring && (
          <div className="absolute bottom-4 left-4 z-30 flex flex-col-reverse items-start gap-3">
            <div className="rounded-3xl border border-emerald-900 bg-black/50 p-2 shadow-[0_0_35px_rgba(6,78,59,0.25)] backdrop-blur-md">
              <Minimap
                graph={roadGraph}
                playerXZ={uiPose ? { x: uiPose.x, z: uiPose.z } : null}
                speed={uiPose?.speed ?? 0} walking={!!foot} playerYaw={uiPose?.yaw ?? null}
                playerColor={localPlayerColor}
                otherPlayers={otherPlayers.map((p) => ({ id: p.id, x: p.x, z: p.z, color: p.color, name: p.name }))}
                air={!!ship} destinationXZ={ship ? airGoal : destinationXZ ?? mail ?? (relayRoute.length ? { x: relay.x, z: relay.z } : null)}
                route={ship ? [] : goal ? navRoute : relayRoute}
                sectors={layoutResult.sectors.map((s) => ({ id: s.id, rect: s.rect }))}
                park={layoutResult.park}
                lake={legacy ? layoutResult.lake : null}
                mask={legacy ? undefined : relay.mask} size={legacy ? 200 : 178}
              />
            </div>

            {!ship && !legacy && !navigation && <div className="font-mono text-xs text-white drop-shadow-md">{wear > 0 && !foot && <div className="ns-wear">{wear}% damage · Stop + Y</div>}<b className="text-2xl">{Math.round(Math.abs(uiPose?.speed ?? 0))}</b> m/s</div>}
            {legacy && navigation && <div className="pointer-events-auto w-[280px] rounded-2xl border border-emerald-900 bg-black/75 px-3 py-3 backdrop-blur-md shadow-[0_0_30px_rgba(6,78,59,0.3)]">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.28em] text-emerald-300/90">
                Navigation
              </p>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    ref={searchInputRef}
                    value={navQuery}
                    onChange={(e) => {
                      setNavQuery(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => {
                      setTimeout(() => setShowSuggestions(false), 200);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        runNavSearch();
                      } else if (e.key === "Escape") {
                        setShowSuggestions(false); setNavigation(false);
                      }
                    }}
                    placeholder="Type @username and press Enter"
                    className="w-full h-9 rounded-xl border border-emerald-900 bg-black px-3 text-xs text-emerald-100 placeholder:text-emerald-400/45 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-950"
                  />

                  {/* Autocomplete Suggestions Dropdown */}
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-10 z-50 rounded-xl border border-emerald-900 bg-black/95 py-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.85)] max-h-48 overflow-y-auto">
                      {suggestions.map((b) => (
                        <button
                          key={b.username}
                          type="button"
                          onMouseDown={() => {
                            setNavQuery(`@${b.username}`);
                            computeRouteTo(b);
                            setShowSuggestions(false);
                            searchInputRef.current?.blur();
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs font-mono text-emerald-200 hover:bg-emerald-950 hover:text-white transition-colors flex justify-between items-center"
                        >
                          <span>@{b.username}</span>
                          <span className="text-[9px] uppercase tracking-wider text-emerald-500/70">
                            {fieldEmoji(b.fieldStyle)} {b.fieldStyle.replace("_", " ")}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="h-9 rounded-xl border border-emerald-800 bg-black px-3 text-[11px] font-medium text-emerald-100 hover:border-emerald-600"
                  onClick={runNavSearch}
                >
                  Route
                </button>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="rounded-xl border border-emerald-900 bg-black px-2 py-1 text-[10px] font-mono uppercase tracking-[0.22em] text-emerald-200/90 hover:border-emerald-700"
                  onClick={() => {
                    if (!buildings.length) return;
                    const idx = Math.floor((Math.abs(Math.sin(Date.now())) % 1) * buildings.length);
                    const target = buildings[idx];
                    gameAnalytics.trackFeature("random_job");
                    computeRouteTo(target);
                    setNavQuery(`@${target.username}`);
                    setToast(`Job started: deliver to @${target.username}`);
                    window.setTimeout(() => setToast(null), 1600);
                  }}
                >
                  Random job
                </button>
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as typeof quality)}
                  className="h-8 rounded-xl border border-emerald-900 bg-black px-2 text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-200/90"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="ultra">Ultra</option>
                </select>
              </div>

              {uiPose && (
                <div className="mt-2 space-y-1 text-[11px] text-emerald-200/75">
                  <div>
                    Speed: <span className="font-semibold text-sky-100">{Math.round(Math.abs(uiPose.speed))}</span>
                  </div>
                  <div>
                    Position:{" "}
                    <span className="font-semibold text-sky-100">
                      {Math.round(uiPose.x)}, {Math.round(uiPose.z)}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-300/70">
                    W forward · S reverse
                  </div>
                </div>
              )}

              {navTarget && (
                <div className="mt-2 text-[11px] text-emerald-200/90">
                  Destination: <span className="font-semibold text-emerald-100">@{navTarget.username}</span>
                  {!ship && navTarget.workspaces && <button className="mt-2 block text-amber-200 underline" onClick={() => launch(navTarget)}>Fly a kite to this rooftop</button>}
                  {navTarget.workspaces && <button className="underline" onClick={() => inspect(navTarget)}>View address</button>}
                  {!ship && navRoute.length > 0 && (
                    <span className="ml-2 text-sky-300/80">
                      ({navRoute.length - 1} hops)
                    </span>
                  )}
                  {!ship && navHint && (
                    <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.22em] text-emerald-300/80">
                      {navHint.turn} · {Math.round(navHint.dist)}m
                    </div>
                  )}
                  {!ship && navMetrics && (
                    <div className="mt-1 space-y-1 text-[10px] font-mono uppercase tracking-[0.18em] text-sky-200/75">
                      <div>Distance {Math.round(navMetrics.remaining)}m</div>
                      <div>Route drift {Math.round(navMetrics.offRouteDistance)}m</div>
                    </div>
                  )}
                </div>
              )}

            </div>}
          </div>
        )}

        {toast && (
          <div className="pointer-events-none absolute inset-x-4 top-4 z-40 flex justify-center">
            <div className="rounded-full border border-emerald-900 bg-black/75 px-4 py-2 text-[11px] font-mono uppercase tracking-[0.25em] text-emerald-100 shadow-[0_0_25px_rgba(6,78,59,0.4)] backdrop-blur-md">
              {toast}
            </div>
          </div>
        )}

        {/* Stats interaction prompt and box */}
        {isPlayerInFrontOfBuilding && streetFocused && legacy && !showStatsBox && (
          <div className="absolute left-1/2 bottom-24 -translate-x-1/2 z-35 animate-bounce pointer-events-none">
            <div className="rounded-xl border border-emerald-400 bg-black/90 px-4 py-2 text-xs font-mono font-semibold uppercase tracking-widest text-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.5)]">
              Press <span className="text-white px-1.5 py-0.5 bg-emerald-800 rounded border border-emerald-500">Z</span> to view stats
            </div>
          </div>
        )}

        {showStatsBox && statsBuilding && (
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-auto">
            <div className="w-80 rounded-2xl border-2 border-emerald-400 bg-slate-950/95 p-6 text-slate-100 shadow-[0_0_50px_rgba(16,185,129,0.6)] backdrop-blur-lg animate-in fade-in zoom-in duration-200">
              {/* Header / Avatar */}
              <div className="flex items-center gap-4 border-b border-emerald-900/60 pb-4 mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-950 border border-emerald-800 text-2xl">
                  {fieldEmoji(statsBuilding.fieldStyle)}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-emerald-100 text-sm truncate">
                    {statsBuilding.communityMembers ? `Community · ${statsBuilding.communityMembers.length} residents` : `@${statsBuilding.username}`}
                  </h3>
                  <p className="text-[10px] text-emerald-400/80 font-mono tracking-wider uppercase">
                    {fieldDisplayLabel(statsBuilding)}
                  </p>
                </div>
              </div>

              {/* Stats list */}
              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between items-center border-b border-emerald-950 pb-1.5">
                  <span className="text-emerald-500/80 uppercase text-[10px] tracking-wider">Repos</span>
                  <span className="text-emerald-100 font-semibold">{statsBuilding.publicRepos.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center border-b border-emerald-950 pb-1.5">
                  <span className="text-emerald-500/80 uppercase text-[10px] tracking-wider">Commits</span>
                  <span className="text-emerald-100 font-semibold">{statsBuilding.lifetimeCommits.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center border-b border-emerald-950 pb-1.5">
                  <span className="text-emerald-500/80 uppercase text-[10px] tracking-wider">Floors</span>
                  <span className="text-emerald-100 font-semibold">{statsBuilding.floors}</span>
                </div>
                <div className="flex justify-between items-center border-b border-emerald-950 pb-1.5">
                  <span className="text-emerald-500/80 uppercase text-[10px] tracking-wider">Dimensions</span>
                  <span className="text-emerald-100 font-semibold">{statsBuilding.width}x{statsBuilding.depth}x{statsBuilding.height}</span>
                </div>
                {statsBuilding.profileUrl && (
                  <div className="pt-1 text-[10px] text-emerald-400/60 truncate">
                    <span className="text-emerald-500/80 uppercase tracking-wider block mb-0.5">Profile</span>
                    <a
                      href={statsBuilding.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline hover:text-emerald-300"
                    >
                      {statsBuilding.profileUrl}
                    </a>
                  </div>
                )}
              </div>

              <div className="mt-5 text-center text-[9px] uppercase tracking-widest text-emerald-500/50 font-mono">
                {statsBuilding.communityMembers ? <button onClick={() => setShowStatsBox(false)}>Close community directory</button> : "Auto-closes in 3s"}
              </div>
            </div>
          </div>
        )}

        {/* Review Modal */}
        {showReviewModal && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-auto">
            <div className="w-96 rounded-3xl border-2 border-emerald-500 bg-slate-950 p-6 text-slate-100 shadow-[0_0_50px_rgba(16,185,129,0.5)] animate-in fade-in zoom-in duration-200">
              <h3 className="text-sm font-bold font-mono uppercase tracking-[0.25em] text-emerald-300 text-center mb-1">
                Rate your experience
              </h3>
              <p className="text-[10px] text-emerald-500/60 text-center font-mono uppercase tracking-wider mb-6">
                Before you go, leave a quick review!
              </p>

              {/* Star Rating */}
              <div className="flex justify-center gap-2 mb-5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="text-2xl transition hover:scale-110 focus:outline-none"
                  >
                    {star <= (hoverRating || rating) ? "⭐" : "☆"}
                  </button>
                ))}
              </div>

              {/* Review text */}
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Optional: Tell us what you liked or what we can improve..."
                className="w-full h-24 rounded-xl border border-emerald-900 bg-black p-3 text-xs text-emerald-100 placeholder:text-emerald-400/40 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-950 mb-5 resize-none font-sans"
                maxLength={500}
              />

              {/* Buttons */}
              <div className="flex gap-3 font-mono text-[10px] uppercase tracking-wider">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="flex-1 rounded-xl border border-slate-800 bg-black py-2.5 text-slate-400 hover:border-slate-700 hover:text-slate-200 transition"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={submitReview}
                  disabled={rating === 0 || submittingReview}
                  className="flex-1 rounded-xl border border-emerald-500 bg-emerald-950/45 py-2.5 text-emerald-300 hover:bg-emerald-500 hover:text-black transition disabled:border-slate-800 disabled:bg-transparent disabled:text-slate-600"
                >
                  {submittingReview ? "Submitting..." : "Submit"}
                </button>
              </div>
            </div>
          </div>
        )}
      </>)}
    </div>
  );
}
