"use client";

import { approachCue } from "@/game/frequency";
import { Finish, type Quality } from "@/ink/Finish";
import { firstQuality, keepQuality } from "@/lib/quality";
import { Daylight } from "@/ink/Daylight";
import { InkSky } from "@/ink/Sky";
import type { InkMode } from "./city/ink/Mode";
import { getInkStreetManifest } from "./city/ink/Sites";
import { buildInkSpaceOverride } from "./city/ink/Volumes";
import { InkStreet } from "./city/ink/Street";
import { PostHUD, usePost } from "./city/Post";
import { PostScene, WalkerRig } from "./city/PostScene";
import { PlaceLife } from "./city/PlaceLife";
import { People } from "./city/People";
import { Dressing } from "./city/Dressing";
import { DestinationPrompt } from "./city/DestinationPrompt";
import { route as shuttleRoute, stops } from "@/game/post";
import { airspace, craft, distance, ground, type Ship } from "@/game/airspace";
import { Helicopter, Panel, LookPanel, useAviationKeys } from "./city/Aviation";
import { GarageHouses } from "./city/GarageHouses";
import { garageAt } from "@/lib/city/garages";
import { Ports } from "./city/Kestrel";
import { snapToDrivingLane } from "@/game/world/RoadGraph";
import "./city/worldShader";
import { Bend } from "./city/BendRig";
import { bendWanted } from "./city/bend";
import { Loose } from "@/ink/nature/Turf";
import { lush } from "@/ink/nature/Grove";
import { FlightScene, FlightHUD, session } from "./city/Skyline";
import { makeCourse } from "@/game/skyline";
import { Fireflies } from "./city/Listening";
import { Arc } from "./city/Frequency";
import { Archipelago, SignalPath } from "./city/Archipelago";
import { useRelay, RelayHUD } from "./city/Relay";
import { land as terrainHeight } from "@/lib/city/relief";
import { shores } from "@/lib/city/sound";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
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
import type { CityLayoutResult } from "@/lib/city/layout";
import { createGridRoadGraph, nearestRoadNode } from "@/game/world/RoadGraph";
import { SectorCityTerrain } from "@/components/city/SectorCityTerrain";
import { cityExtentFromBounds } from "@/components/city/cityExtent";
import type { RoadNodeId } from "@/game/world/RoadGraph";
import { aStar } from "@/game/routing/aStar";
import { Air, Almanac, useClimate } from "./city/Climate";
import { RoadMap } from "./city/OpenRoad";
import { address, residents, turnInfo, type Place } from "@/game/directions";
import { HILL, aboutHome, awayFrom, residenceAt } from "@/lib/city/genesis/homes";
import { DistrictName } from "./city/DistrictName";
import { Radio } from "./city/Radio";
import { Minimap } from "@/game/ui/Minimap";
import { DEFAULT_CAR_VARIANT, DIAL, type CarVariant } from "@/game/content/cars";
import { paintOf, savedPaintOf } from "@/game/content/Coachwork";
import { GroundPlane } from "@/components/city/Ground";
import { eyeLine, wet } from "./city/Surfaces";
import { Motes } from "./city/Motes";

import { Mountains } from "@/components/city/Mountains";
import { Clouds } from "@/components/city/Clouds";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { OrbitCityCamera } from "@/components/city/CameraView";
import { StreetView } from "@/components/city/StreetView";
import { Company, Peers, usePeers, useRoom } from "@/components/city/Peers";
import { LeftCars } from "@/components/city/LeftCars";
import { shapeOf, type Ride } from "@/game/content/rides";
import { OWN, pool } from "@/game/world/motorpool";
import { supabase } from "@/lib/supabaseClient";
import { PhotoDesk, PhotoRig } from "./city/PhotoMode";
import { FacadeWorkspaces, WorkspaceCamera, useWorkspace } from "./city/WorldWorkspace";
import { DeferredMount } from "@/components/DeferredMount";
import { gameAnalytics } from "@/lib/analytics/tracker";
import { useGameAnalytics } from "@/lib/analytics/useGameAnalytics";

// Heavy street systems load after first paint so cold entry compiles less JS up front.
import type { EventDrive } from "@/game/racing/Racing";
const Racing = dynamic(() => import("@/game/racing/Racing"), { ssr: false });
const Harbour = dynamic(() => import("./city/Harbour").then((m) => m.Harbour), { ssr: false });
const Festival = dynamic(() => import("./city/Festival").then((m) => m.Festival), { ssr: false });
const Match = dynamic(() => import("./city/Match").then((m) => m.Match), { ssr: false });
const LivingCrowds = dynamic(() => import("./city/LivingCrowds").then((m) => m.LivingCrowds), { ssr: false });
const StreetLife = dynamic(() => import("./city/StreetLife").then((m) => m.StreetLife), { ssr: false });
const CityDiscoveries = dynamic(() => import("./city/WorldExtras").then((m) => m.CityDiscoveries), { ssr: false });
const Interiors = dynamic(() => import("./city/Interiors"), { ssr: false });
const RoomCaption = dynamic(() => import("./city/Interiors").then((m) => ({ default: m.RoomCaption })), { ssr: false });

export type { CarVariant };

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

const UP = new THREE.Vector3(0, 1, 0);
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
  const own = useMemo(() => new THREE.Ray(), []);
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
        // Look at it from its own side, so a turned house on the hill is still a plain box.
        own.origin.set(ray.origin.x - b.x, ray.origin.y, ray.origin.z - b.z); own.direction.copy(ray.direction);
        if (b.rotationY) { own.origin.applyAxisAngle(UP, -b.rotationY); own.direction.applyAxisAngle(UP, -b.rotationY); }
        box.min.set(-b.width / 2, b.y ?? 0, -pickD / 2);
        box.max.set(b.width / 2, (b.y ?? 0) + pickH, pickD / 2);
        if (own.intersectBox(box, hit)) {
          const distance = hit.distanceToSquared(own.origin);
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
  /** Where the drive starts: just outside the chosen garage. */
  start?: { x: number; z: number; yaw: number } | null;
  /** Goes up each time a car leaves a garage, so it comes out fresh. */
  outing?: number;
  /** Stop drawing while a full-screen page covers the world. */
  asleep?: boolean;
  /** A garage id, or nothing for the list of all of them. */
  onGarage?: (id?: string) => void;
  /** Step into someone's flat, or into one of its rooms. */
  onVisit?: (person: string, project?: number | null) => void;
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

function SpawnBarrier({ ready }: { ready?: () => void }) {
  const frames = useRef(0);
  useFrame(({ gl }) => {
    if (ready && gl.info.render.calls && ++frames.current === 3) ready();
  });
  return null;
}

const NONE: PositionedBuilding[] = [];
export function CityCanvas({
  city,
  buildings,
  layoutResult,
  playerName,
  focusUsername,
  destinationUsername,
  carVariant: garageCar = DEFAULT_CAR_VARIANT,
  startInStreetMode = false,
  fullHeight = false,
  initialBiome = "alpine",
  cityActive = false,
  start = null,
  outing = 0,
  asleep = false,
  onGarage,
  onVisit,
  inkMode = "off",
  onPrepared, onStream,
}: CityCanvasProps) {
  const [racing, setRacing] = useState(false);
  const [eventDrive, setEventDrive] = useState<EventDrive | null>(null);
  const closeRace = useCallback(() => { setRacing(false); setEventDrive(null) }, []);
  const carVariant = eventDrive?.car ?? garageCar;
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

  const defaultSpawn = useMemo(() => {
    const cx = (layoutResult.cityBounds.minX + layoutResult.cityBounds.maxX) / 2;
    const cz = (layoutResult.cityBounds.minZ + layoutResult.cityBounds.maxZ) / 2;
    if (!legacy) {
      const park = layoutResult.park;
      return { x: 0, z: park.minZ + 115 };
    }
    return { x: cx, z: cz + 80 };
  }, [layoutResult.cityBounds, layoutResult.park, buildings, legacy]);

  // Homes on Genesis Heights are places to live like any other, but they are not city blocks: only `buildings` is built and flown over.
  const homes = layoutResult.homes ?? NONE;
  const everyone = useMemo(() => homes.length ? [...buildings, ...homes] : buildings, [buildings, homes]);
  const addresses = useMemo(() => residents(everyone), [everyone]);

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
  const playerPoseRef = useRef<{ x: number; z: number; yaw: number; speed: number; y?: number }>({ x: 0, z: 0, yaw: 0, speed: 0 });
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
  const [photo, setPhoto] = useState(false);
  // Photo mode can leave out your car, and hold traffic and people still.
  const [stage, setStage] = useState({ car: true, still: true });
  const [drawnPlain, setDrawnPlain] = useState<boolean | null>(null);
  const [tidy, setClean] = useState(false);
  const clean = tidy || photo;
  const [mouse, setMouse] = useState(false);
  const [navigation, setNavigation] = useState(legacy);
  const localClimate = useClimate(cityActive && !legacy && !eventDrive)
  const rules = eventDrive?.rules
  const climate = useMemo(() => rules ? { ...localClimate, hour:rules.hour, displayHour:rules.hour, night:rules.hour===22, dim:rules.hour===22||rules.rain, rain:Number(rules.rain), cloud:Number(rules.rain), sky:rules.rain?3:0, snow:0, mist:0, day:rules.hour===22?0:1, high:rules.hour===22?0:1 } : localClimate, [rules,localClimate])
  const { night, dim } = climate
  const [inspection, setInspection] = useState<PositionedBuilding | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [showLinks, setShowLinks] = useState(false);
  const workspace = inspection?.workspaces?.find(w => level !== null && w.start <= level && w.end >= level);
  const sheet = useWorkspace(city, workspace?.person.guest ? undefined : workspace?.person.username);
  const residence = residenceAt(inspection);
  const peers = useMemo(() => {
    if (!showLinks || !sheet) return [];
    const names = new Set(sheet.value.links.map(link => link[0]));
    return everyone.filter(b => b.id !== inspection?.id && b.workspaces?.some(w => names.has(w.person.username.toLowerCase())));
  }, [showLinks, sheet, everyone, inspection?.id]);
  const inspect = useCallback((building: PositionedBuilding) => {
    setLevel(building.workspaces?.find(w => w.person.username === building.username)?.start ?? null); setInspection(building);
  }, []);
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
    if (streetFocused.home) return awayFrom(streetFocused, uiPose.x, uiPose.z) < 30;
    const dx = streetFocused.x - uiPose.x;
    const dz = streetFocused.z - uiPose.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const maxDimension = Math.max(streetFocused.width, streetFocused.depth);
    return dist < maxDimension * 0.75 + 30;
  }, [streetMode, streetFocused, uiPose]);

  /** Stopped at the kerb: the home right beside the car or walker. */
  const px = uiPose?.x, pz = uiPose?.z, halted = !!uiPose && Math.abs(uiPose.speed) < 5;
  const beside = useMemo(() => {
    if (!streetMode || !halted || px === undefined || pz === undefined) return null;
    let found: PositionedBuilding | null = null, best = 26;
    for (const b of everyone) {
      if (!b.workspaces?.length) continue;
      const away = awayFrom(b, px, pz);
      if (away < best) { best = away; found = b }
    }
    return found;
  }, [streetMode, halted, px, pz, everyone]);
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (!document.querySelector(".post-cover") && !ship && !flight && (e.key === "z" || e.key === "Z") && !inspection) {
        if (!isPlayerInFrontOfBuilding || !streetFocused) { if (beside) inspect(beside); return; }
        if (streetFocused.workspaces) { inspect(streetFocused); return; }
        setStatsBuilding(streetFocused);
        setShowStatsBox(true);
        setStatsOpenToken((t) => t + 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ship, flight, isPlayerInFrontOfBuilding, streetFocused, beside, inspect, inspection]);

  useEffect(() => {
    if (!showStatsBox || statsBuilding?.communityMembers) return;

    const timer = window.setTimeout(() => {
      setShowStatsBox(false);
      setStatsBuilding(null);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [showStatsBox, statsOpenToken, statsBuilding]);

  const [quality, setQuality] = useState<Quality>(firstQuality);
  // Leaf shadows only on high/ultra — Grove reads this each frame.
  lush.shadows = quality === "high" || quality === "ultra";
  const pickQuality = (q: Quality) => { keepQuality(q); setQuality(q); };

  // Going to Low or back builds every shader again. The game waits for it.
  const redrawing = drawnPlain !== null && drawnPlain !== (quality === "low");
  const held = redrawing || (photo && stage.still);
  const qualityConfig = useMemo(() => {
    switch (quality) {
      case "low":
        return {
          npcMaxCars: 6,
          npcViewRadius: 700,
          shadowMapSize: 0,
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
        return { npcMaxCars: 10, npcViewRadius: 1050, shadowMapSize: 2048, cameraFar: 9000 };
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
  // What you sit in: your own car, or something you found in the street. Every outing from a garage starts in your own.
  useState(() => pool.open());
  const [wear, showWear] = useState(0);
  const [seated, sit] = useState<{ key: string; ride: Ride | null; wear: number; trip: string }>({ key: OWN, ride: null, wear: 0, trip: "" });
  const trip = carVariant + outing, borrowed = seated.trip === trip && seated.key !== OWN ? seated : null;
  useEffect(() => pool.remove(OWN), [trip]);
  const room = useRoom(eventDrive ? city + "-race-" + eventDrive.code : city, cityActive, playerName, carVariant, outing, borrowed?.ride, eventDrive?.feed.open);
  const { peers: drivers } = usePeers(room);
  const [dots, setDots] = useState<{ id: string; x: number; z: number; yaw: number; mode: number; color: string; name: string }[]>([]);
  // Say who arrived and who left.
  const company = useRef(new Map<string, string>()), bell = useRef(0);
  useEffect(() => {
    const now = new Map(drivers.map((p) => [p.id, p.name])), before = company.current;
    if (now.size === before.size && [...now.keys()].every((id) => before.has(id))) return;
    const came = [...now].filter(([id]) => !before.has(id)), went = [...before].filter(([id]) => !now.has(id));
    company.current = now;
    setToast(came.length ? came.map((c) => c[1]).join(" and ") + (came.length > 1 ? " are" : " is") + " in the city too" : went.map((c) => c[1]).join(" and ") + " left the city");
    window.clearTimeout(bell.current);
    bell.current = window.setTimeout(() => setToast(null), 3200);
  }, [drivers]);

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
    if (!cityActive && !streetMode) return;
    // HUD pose ~4 Hz; 3D systems read playerPoseRef directly where possible.
    const id = window.setInterval(() => {
      const p = playerPoseRef.current;
      if (streetMode) {
        setUiPose((old) =>
          old &&
          Math.abs(old.x - p.x) < 0.35 &&
          Math.abs(old.z - p.z) < 0.35 &&
          Math.abs(old.yaw - p.yaw) < 0.04 &&
          Math.abs(old.speed - p.speed) < 0.4
            ? old
            : { x: p.x, z: p.z, yaw: p.yaw, speed: p.speed },
        );
        if (ship) setInstruments({ ...ship });
      }
      setDots((old) => drivers.length ? drivers.filter((p) => p.track.shown.ready).map((p) => ({ id: p.id, x: p.track.shown.x, z: p.track.shown.z, yaw: p.track.shown.yaw, mode: p.track.shown.mode, color: p.paint, name: p.name })) : old.length ? [] : old);

      if (streetMode && goal && (!ship || ship.landed) && arrival && (distance(goal, playerPoseRef.current) < (navTarget?.workspaces && !navTarget.home ? 37 : 16) || (!ship && distance(arrival, playerPoseRef.current) < 14 && distance(arrival, goal) < 50))) {
        if (navTarget && !navTarget.guest) { gameAnalytics.trackBuildingVisit(navTarget.username, navTarget.sectorId); gameAnalytics.trackAction("arrived_at_building") }
        setToast("Arrived at " + (residenceAt(navTarget)?.title ?? goal.name)); setPin(null); setNavTarget(null); setNavQuery(""); setNavRoute([])
        window.setTimeout(() => setToast(null), 2200)
      }
    }, 250)
    return () => window.clearInterval(id)
  }, [cityActive, streetMode, goal, navTarget, ship, arrival, drivers])
  const destinationXZ = goal
  const pulseBuildingId = navTarget?.id ?? focusBuilding?.id ?? null;
  // A home on the hill has a kite and a chalk ring at its gate instead of a glowing box.
  const pulseBuilding = (navTarget?.home ? null : navTarget) ?? focusBuilding ?? null;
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
    const door = address(target), curb = snapToDrivingLane(roadGraph, door.x, door.z);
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
      return !space.hitsInterval(x, z, 0.45, h + 0.2, h + 1.85) && !pool.blocks(x, z);
    },
    [space],
  );
  const life = usePost(city, uiPose, !racing && live && !navigation && !mouse, !!ship, !!goal, freeDrive, setFreeDrive, canStand, {
    size: shapeOf(borrowed?.ride ?? null, carVariant).size,
    borrowed: !!borrowed,
    own: () => pool.find(OWN),
    enter: (car, from) => {
      pool.leave({ key: borrowed?.key ?? OWN, ride: borrowed?.ride ?? { body: carVariant }, x: from.x, z: from.z, yaw: from.yaw, wear });
      pool.take(car);
      sit({ key: car.key, ride: car.key === OWN ? null : car.ride, wear: car.wear, trip });
      relay.setWarp({ x: car.x, z: car.z, yaw: car.yaw });
    },
  });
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
    if (legacy || destinationUsername) return;
    if (start) return relay.setWarp({ ...start });
    if (life.sandbox) return;
    if (life.cue) { if (life.index) relay.setWarp(approachCue(life.index)) }
    else if (life.profile.done || life.profile.carrying) relay.setWarp({ x: checkpoint.x - 11, z: checkpoint.z, yaw: 0 });
  }, [legacy, life.cue, life.index, checkpoint, life.profile, life.sandbox, destinationUsername, relay.setWarp, start]);
  // Out of the garage again: back on its forecourt in whichever car was picked.
  const outings = useRef(outing);
  useEffect(() => {
    if (outings.current === outing || !start) return;
    outings.current = outing;
    relay.setWarp({ ...start });
  }, [outing, start, relay.setWarp]);
  const doorway = live && !paused && !foot && !ship && uiPose && uiPose.speed < 5 ? garageAt(uiPose.x, uiPose.z) : null;
  const doorId = doorway?.id;
  useEffect(() => {
    if (!doorId || !onGarage) return;
    const open = (e: KeyboardEvent) => {
      if (e.code !== "KeyG" || e.repeat || (e.target as HTMLElement)?.closest?.("input,textarea,select")) return;
      e.stopPropagation();
      onGarage(doorId);
    };
    window.addEventListener("keydown", open, true);
    return () => window.removeEventListener("keydown", open, true);
  }, [doorId, onGarage]);
  // Nearest road node for relay/mail paths — updated only when the node itself changes.
  const [relayFrom, setRelayFrom] = useState<RoadNodeId | null>(null);
  useEffect(() => {
    if (!streetMode || ship || legacy) return;
    if (!mail && !relay.tour && !objective) return;
    const id = window.setInterval(() => {
      const p = playerPoseRef.current;
      const node = nearestRoadNode(roadGraph, p.x, p.z);
      setRelayFrom((prev) => (prev === node ? prev : node));
    }, 250);
    return () => window.clearInterval(id);
  }, [streetMode, ship, legacy, mail, relay.tour, objective, roadGraph]);
  const relayRoute = useMemo(() => {
    if (!relayFrom) return [];
    if (mail) return aStar(roadGraph, relayFrom, nearestRoadNode(roadGraph, mail.x, mail.z));
    if (ship || legacy || (!objective && !relay.tour)) return [];
    return aStar(roadGraph, relayFrom, nearestRoadNode(roadGraph, relay.x, relay.z));
  }, [mail, ship, legacy, roadGraph, relayFrom, objective, relay.tour, relay.x, relay.z]);
  const canLaunch = !racing && cityActive && !paused && !foot && !ship && !mouse && !legacy && !relay.tour && streetMode && !inspection && !exploring && !showReviewModal && !photo;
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
        // Your car waits at the gate of the home you landed at, or else on the nearest road.
        const lane = snapToDrivingLane(roadGraph, ship.x, ship.z), below = homes.find(h => awayFrom(h, ship.x, ship.z) < 1);
        relay.setWarp(below?.gate ?? { x: lane.x, z: lane.z, yaw: Math.atan2(-lane.headingX, -lane.headingZ) });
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
    if (code === "KeyB") setLight(!(light ?? dim));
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
  const openPhoto = useCallback(() => {
    if (document.pointerLockElement) document.exitPointerLock();
    setToolsOpen(false); setMouse(false); setStreetMode(true); setStage({ car: true, still: true }); setPhoto(true);
  }, []);
  const closePhoto = useCallback(() => setPhoto(false), []);
  const canPhoto = live && !paused && !ship && !navigation && !mouse;
  useEffect(() => {
    if (!canPhoto) return;
    const key = (e: KeyboardEvent) => {
      if (e.code !== "KeyN" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.("input,textarea,select")) return;
      openPhoto();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [canPhoto, openPhoto]);
  const onStreet = !legacy && !flight && streetMode;
  const extent = Math.max(layoutResult.cityBounds.maxX - layoutResult.cityBounds.minX, layoutResult.cityBounds.maxZ - layoutResult.cityBounds.minZ);
  function navigate(place: Place | null) {
    if (place?.building) { computeRouteTo(place.building); return }
    setNavTarget(null); setPin(place); if (place?.pad) setPad(space.pads.indexOf(place.pad))
    const p = playerPoseRef.current, curb = place && snapToDrivingLane(roadGraph, place.x, place.z)
    setNavRoute(curb ? aStar(roadGraph, nearestRoadNode(roadGraph, p.x, p.z), nearestRoadNode(roadGraph, curb.x, curb.z)) : [])
  }
  const [travelTarget, setTravelTarget] = useState<Place | null>(null);
  const [prepared, setPrepared] = useState(false);
  const probeStateRef = useRef({
    ship,
    inspection,
    wear,
    space,
    buildings: everyone,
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
    buildings: everyone,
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
    everyone.find(b => b.id === navTarget?.id && (b.home ? awayFrom(b, uiPose.x, uiPose.z) < 30 : Math.hypot(b.x - uiPose.x, b.z - uiPose.z) < 65)) ?? (ship || doorway ? null : beside) : hovered;
  return (
    <div
      data-ink-mode={inkMode}
      data-clean={clean ? "true" : "false"}
      className={`${live ? "in-town" : ""} relative w-full overflow-hidden bg-black shadow-[0_0_60px_rgba(2,6,23,0.95)] ${fullHeight ? "border-0 min-h-0 flex-1 rounded-none" : "border border-emerald-950 h-[560px] rounded-3xl"}`}
    >
      <CityAmbientAudio pose={playerPoseRef} />
      {racing ? <Racing city={city} car={garageCar} name={playerName} pose={playerPoseRef} drive={setEventDrive} close={closeRace} /> :
        live && !clean && !foot && !ship && !borrowed && !paused && !navigation && <button style={{position:"absolute",right:"3%",top:"24%",zIndex:35,background:"#112936",color:"#ffc461",padding:"9px 16px",borderLeft:"4px solid #ffc461",fontWeight:750}} onClick={()=>setRacing(true)}>&#9873; Racing</button>}
      <Canvas
        frameloop={asleep ? "never" : "always"}
        dpr={quality === "low" ? 1 : [1, quality === "ultra" || quality === "high" ? 1.5 : 1.25]} gl={{ antialias: quality !== "low", alpha: false }} shadows="percentage"
        camera={{ position: [800, 700, 1000], fov: 55, near: ship || flight ? 2 : .35, far: onStreet && !ship && !flight ? 6500 : Math.max(extent * 4, qualityConfig.cameraFar) }}
      >
        <SpawnBarrier ready={legacy || prepared ? onPrepared : undefined} />
        <Finish tier={quality} ready={legacy || prepared} onView={() => { eyeLine.value = 0; }} onDrawn={() => setDrawnPlain(quality === "low")} />
        <color attach="background" args={["#fbc4a8"]} />
        {/* Air steers the haze every frame, so these stay fixed to avoid rebuilding it. */}
        <fog attach="fog" args={["#fbc4a8", streetMode ? (legacy ? theme.fogNear : 118) : extent * .95, streetMode ? (legacy ? theme.fogFar : 3100) : extent * 3.1]} />

        {/* One light. The colours of sun and shade come from the hour. */}
        <Daylight air={climate} wet={wet} shadow={qualityConfig.shadowMapSize} reach={onStreet ? 76 : 420} strokes={quality === "low" ? .6 : 1} />

        {/* Sky & atmosphere */}
        {!legacy && <Air a={climate} street={onStreet} />}
        {onStreet && <Motes a={climate} />}
        {!legacy && inkMode === "off" && <Bend on={(streetMode || !!flight) && !inspection && bendWanted()} />}
        {onStreet && !legacy && inkMode === "off" && <Loose a={climate} />}
        <InkSky radius={Math.min(5600, extent * 3)} cover={Math.max(climate.cloud * .8, climate.rain, climate.snow, climate.mist)} />
        {!legacy && <Festival park={layoutResult.park} />}
        {flight && <FlightScene flight={flight} onDelivery={deliver} />}

        {/* Ground */}
        {legacy ? <GroundPlane color={theme.groundColor} extent={extent * 6} /> : <Archipelago space={space} layout={layoutResult} stages={relay.stages} mask={relay.mask} target={objective} />}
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

        {!legacy && <Harbour mended={!!(life.echoes & 16)} still={held} who={playerPoseRef} />}
        {live && life.site >= 0 && <Fireflies index={life.site} solved={!!(life.echoes & (1 << life.site))} />}
        {live && !ship && life.cue && <Arc point={life.cue.point} />}
        {eventDrive?.gate && <group position={[eventDrive.gate.x,ground(eventDrive.gate.x,eventDrive.gate.z)+5,eventDrive.gate.z]}>
          <mesh><cylinderGeometry args={[9,9,10,32,1,true]}/><meshBasicMaterial transparent opacity={.23} color="#62ffff" depthWrite={false} /></mesh>
          <mesh position={[0,7,0]} rotation={[Math.PI,0,0]}><coneGeometry args={[2,4,4]}/><meshBasicMaterial color="#ffc461"/></mesh>
        </group>}
        {live && !eventDrive && !ship && goal && <SignalPath route={navRoute} graph={roadGraph} x={goal.x} z={goal.z} stop={!navTarget || !!navTarget.home} compact={!!navTarget?.home} />}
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
          buildings={everyone}
          atlasTexture={atlasTexture}
          colors={theme.building}
          pulseBuildingId={pulseBuildingId}
          inkManifest={inkManifest}
          onHover={setHovered}
          onSelect={b => { if (!streetMode && b.workspaces && !inspection) inspect(b) }}
          meshRef={instancedRef}
        />}
        {!legacy && <Interiors quality={quality} />}
        {legacy ? <FieldBuildingProps buildings={buildings} /> : <WorldBuildings key={city} city={city} buildings={buildings} space={space} detailAt={ship ?? inspection ?? uiPose} air={!!ship}
          route={(goal ? navRoute : relayRoute).slice(0, 10).map(id => roadGraph.nodes.get(id)!).filter(Boolean)}
          target={travelTarget} arrive={() => { if (travelTarget) { completeTravel(travelTarget); setTravelTarget(null) } }}
          progress={value => { if (value === 100) setPrepared(true); if (!cityActive) onStream?.(value) }} />}
        {!ship && !photo && !flight && !legacy && !relay.chart && !paused && (life.sandbox || life.profile.done > 0) && <CityDiscoveries city={city} layout={layoutResult} pose={uiPose} onExplore={setExploring} hidden={clean || !!inspection} />}
        <PulseTargetBuilding building={inspection || photo ? null : pulseBuilding} inkManifest={inkManifest} />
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
          <OrbitCityCamera focusPosition={focusPosition} controlsRef={controlsRef} overviewExtent={legacy ? undefined : extent} />
        )}

        {(streetMode || !legacy) && (
          <>
            {!legacy && <Ports space={space} />}
            {ship && !inspection && <Helicopter s={ship} view={view} muted={muted} goal={airGoal} clean={clean} light={light ?? night} space={space} active={airReady && !navigation && !mouse} pose={s => { playerPoseRef.current = { x: s.x, y: s.y, z: s.z, yaw: s.yaw, speed: s.speed } }} />}
            {!legacy && <PostScene space={space} l={life} />}
            {!legacy && <PlaceLife hour={climate.hour} rain={climate.rain} />}
            {!legacy && <Match hour={climate.hour} rain={climate.rain} snow={climate.snow} paused={paused || held} />}
            {!legacy && <Dressing space={space} reach={quality === "low" ? 120 : quality === "medium" ? 190 : quality === "high" ? 260 : 330} />}
            {!legacy && <LeftCars space={space} />}
            {!legacy && <GarageHouses space={space} />}
            {!legacy && <LivingCrowds space={space} pose={playerPoseRef} hour={climate.hour} rain={climate.rain} snow={climate.snow} paused={paused || held} />}
            {!legacy && <StreetLife space={space} hour={climate.hour} rain={climate.rain} snow={climate.snow} paused={paused || held} reach={quality === "low" ? 70 : quality === "medium" ? 100 : 135} most={quality === "low" ? 90 : quality === "medium" ? 170 : 280} />}
            <People />
            {foot && <WalkerRig walker={foot} l={life} space={space} park={life.park} active={live && !navigation && !mouse && !paused} pose={p => { playerPoseRef.current = p }} />}
            {room && <Peers room={room} night={!legacy && night} place={() => {
              const p = playerPoseRef.current;
              return { x: p.x, y: p.y ?? 0, z: p.z, yaw: p.yaw, mode: ship ? 2 : foot ? 1 : 0 };
            }} />}
            <StreetView onWear={showWear} key={carVariant + outing} time={life.time} paused={paused || held} walking={!!foot} space={space} airborne={!!ship || (photo && !stage.car)}
              hour={climate.hour} rain={climate.rain}
              inkMode={inkMode}
              onExit={() => { if (!racing) setStreetMode(false) }}
              warp={eventDrive?.warp ?? (legacy ? null : relay.warp)} coastal={!legacy} headlights={!legacy && dim} inspecting={(racing && (!eventDrive || eventDrive.locked)) || !cityActive || paused || !!foot || !!ship || mouse || (!legacy && navigation) || showReviewModal || (!legacy && relay.chart) || !!flight || !!inspection || !streetMode || exploring || photo}
              focusBuilding={focusBuilding}
              carVariant={carVariant} ride={borrowed?.ride ?? null} rideKey={borrowed?.key ?? OWN} rideWear={borrowed?.wear ?? 0}
              onVehiclePose={(pose) => { playerPoseRef.current = pose }}
              roadGraph={roadGraph}
              defaultSpawn={defaultSpawn}
              npcMaxCars={rules && !rules.traffic ? 0 : qualityConfig.npcMaxCars * 2}
              viewRadius={qualityConfig.npcViewRadius}
              moonPosition={moonPosition}
              room={rules && !rules.contact ? null : room}
            />
            <StreetTargetTracker
              enabled={!ship && !flight && streetMode && !inspection}
              buildings={everyone}
              onChange={setStreetFocused}
              inkManifest={inkManifest}
            />
          </>
        )}

        {inspection && <>
          <WorkspaceCamera building={inspection} level={level} inkManifest={inkManifest} />
          <FacadeWorkspaces building={inspection} level={level} projects={sheet?.value.projects ?? []} onFloor={setLevel} onProject={i => workspace && onVisit?.(workspace.person.username, i)} peers={peers} inkManifest={inkManifest} />
        </>}
        {photo && <PhotoRig space={space} car={playerPoseRef} solid={stage.car} />}
        {process.env.NEXT_PUBLIC_RENDER_TEST === "1" && <CameraFixture configure={() => {
          Object.assign(window, {
            northstarPool: pool,
            northstarResetWarpCount: () => {
              testWarpCountRef.current = 0;
            },
            northstarHour: (hour: number) => climate.set(hour),
            northstarSet: (x: number, z: number, hour: number, rain: number, tier: Quality, yaw = 0) => {
              testWarpCountRef.current += 1;
              relay.setWarp({ x, z, yaw });
              climate.play(false);
              climate.set(hour);
              climate.cycle(false);
              climate.change(rain);
              setQuality(tier);
            },
            northstarProbe: () => {
              const st = probeStateRef.current;
              const s = st.ship;
              const pose = playerPoseRef.current;
              const saved = savedPaintOf(st.carVariant);
              const effectivePaint = saved ?? paintOf(st.carVariant);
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
                ride: borrowed?.ride ?? null,
                beside: life.other,
                left: pool.left,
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

      {redrawing && <p className="pp repaint" role="status">Drawing the city again</p>}
      {live && !racing && !clean && !navigation && !mouse && <PostHUD l={life} navigating={!!goal} ship={!!ship} garages={onGarage && (() => onGarage())} flats={onVisit && (() => onVisit(""))} company={<Company room={room} join={(p) => {
        // Pull up a few lengths behind them.
        const lane = snapToDrivingLane(roadGraph, p.x + 13 * Math.sin(p.yaw), p.z + 13 * Math.cos(p.yaw));
        relay.setWarp({ x: lane.x, z: lane.z, yaw: p.yaw });
        life.menu("");
      }} />} />}
      {live && !clean && !navigation && !ship && !legacy && <RoomCaption />}
      {live && !clean && !navigation && !mouse && !ship && !legacy && <DestinationPrompt pose={uiPose} hour={climate.hour} active={!paused && !inspection && !exploring} />}
      {photo && <PhotoDesk climate={climate} city={city} pose={uiPose} scene={stage} onScene={setStage} onLeave={closePhoto} />}
      {doorway && onGarage && !clean && <button className="pp garage-door" onClick={() => onGarage(doorway.id)}>
        <kbd>G</kbd><span><strong>{doorway.name}</strong><small>Swap, repair or repaint your car</small></span>
      </button>}
      {cityActive && !legacy && <Radio l={life} air={!!ship} hour={climate.hour} hidden={clean} />}
      {life.page === "map" && <RoadMap graph={roadGraph} addresses={addresses} buildings={buildings} homes={homes} l={life} pads={space.pads} air={!!ship} airGoal={airGoal} target={goal} route={goal ? navRoute : relayRoute} otherPlayers={dots} go={navigate} warp={travel} inspect={inspect} fly={launch} />}
      {live && !clean && !paused && goal && !ship && uiPose && navHint && <div className="roadtip"><strong>{navHint.turn} in {Math.round(navHint.dist)} m</strong><span>{goal.name}, {Math.round(navMetrics?.remaining ?? distance(goal, uiPose))} m to go</span></div>}
      {!legacy && <DistrictName pose={streetMode ? uiPose : null} hidden={!live || clean || paused || !!inspection || exploring || !!life.page} />}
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
        {!clean && !legacy && !exploring && !paused && <div className="tools">
          {live && <button className="pp-btn small" onClick={() => setToolsOpen(v => !v)}>{toolsOpen ? "Close" : "View"}</button>}
          {(!live || toolsOpen || mouse) && <>
            {airReady && <>{!foot && <button className="pp-btn small" onClick={() => airControl("KeyH")}>{ship ? instruments?.landed ? "Drive" : "Land to drive" : "Helicopter"}</button>}
              <LookPanel open={mouse} toggle={() => setMouse(v => !v)} /></>}
            {!foot && !ship && !inspection && <button className="pp-btn small" onClick={() => setStreetMode(v => !v)}>{streetMode ? "Aerial view" : "Drive"}</button>}
            {!legacy && <>
              <Almanac a={climate} />
              <select aria-label="Graphics quality" value={quality}
                onChange={e => pickQuality(e.target.value as Quality)}>
                {["Low", "Medium", "High", "Ultra"].map(q => <option key={q} value={q.toLowerCase()}>{q}</option>)}
              </select>
            </>}
            {!ship && !inspection && <button className="pp-btn small" onClick={openPhoto}>Photo mode {live && <kbd>N</kbd>}</button>}
          </>}
        </div>}
        {!clean && !legacy && !paused && !inspection && !!nearby?.workspaces?.length && !photo && <button className="pp-btn look-in" onClick={() => inspect(nearby)}>Who lives here? {streetMode && !ship && <kbd>Z</kbd>}</button>}
        {inspection && <section aria-label="Building directory" className="pp lobby">
          <button className="pp-btn small" onClick={() => setInspection(null)}>← Back to {ship ? "flying" : streetMode ? "the road" : "the city"}</button>
          {residence && <span className="pp-tag">{HILL.name}</span>}
          <h2>{residence?.title ?? inspection.communityName}</h2>
          <p>{residence ? aboutHome(residence) : !inspection.workspaces?.length ? "Nobody lives here now." : <>{inspection.workspaces.length} people live here. They share {inspection.workspaces.reduce((sum, w) => sum + w.person.publicRepos, 0).toLocaleString()} public projects.</>}</p>
          {workspace && <div className="who">
            {residence && <small>Home of</small>}
            <h3>{workspace.person.guest ?? "@" + workspace.person.username}</h3>
            {!workspace.person.guest && <><p>{!sheet ? "Looking up the projects…" : sheet.error ? "The project list did not load." : (residence ? "" : `Floor ${level}. `) + (sheet.value.projects.length ? `${sheet.value.projects.length} ${sheet.value.projects.length === 1 ? "room" : "rooms"}, one for each project.` : "No project details yet.")}</p>
            {onVisit && <button className="pp-btn go" onClick={() => onVisit(workspace.person.username)}>Step inside →</button>}
            <a className="pp-btn small" href={"https://github.com/" + encodeURIComponent(workspace.person.username)} target="_blank" rel="noreferrer">GitHub page ↗</a></>}
            {!!sheet?.value.links.length && <details><summary>Similar projects nearby</summary>
              <button className="pp-btn small" aria-pressed={showLinks} onClick={() => setShowLinks(v => !v)}>{showLinks ? "Hide the lines" : "Show them in the city"}</button>
              {sheet.value.links.map(([peer, own, other, topics]) => <p key={peer}>@{peer}: {own} and {other} ({topics.join(", ")})</p>)}
            </details>}
          </div>}
          {!residence && <div className="floors">
            {inspection.workspaces?.map(w => <button key={w.person.id} aria-pressed={workspace === w} onClick={() => setLevel(w.start)}><b>F{w.start}{w.end !== w.start ? `–${w.end}` : ""}</b> @{w.person.username}</button>)}
          </div>}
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
        {!clean && (legacy || !streetMode) && (() => {
          const active = streetMode ? streetFocused ?? focusBuilding ?? hovered : hovered;
          return <div className="pp from-above">
            <div>
              <strong>{active ? active.communityName ?? "@" + active.username : city[0].toUpperCase() + city.slice(1)}</strong>
              <small>{active?.home ? "Home of " + address(active).name + (active.guest ? "." : `. ${active.publicRepos.toLocaleString()} projects, ${active.lifetimeCommits.toLocaleString()} commits.`) : active ? `${fieldDisplayLabel(active)}. ${active.publicRepos.toLocaleString()} projects, ${active.lifetimeCommits.toLocaleString()} commits.` : `${addresses.length.toLocaleString()} people live in ${everyone.length.toLocaleString()} buildings.`}</small>
            </div>
            <button type="button" className="pp-btn small" onClick={() => setShowReviewModal(true)}>Send feedback</button>
            {legacy && <button type="button" className="pp-btn small" onClick={() => setStreetMode((prev) => !prev)}>{streetMode ? "Aerial" : "Drive"}</button>}
            {legacy && <button type="button" className="pp-btn small" aria-pressed={showGeoGen} onClick={() => setShowGeoGen((prev) => !prev)}>Terrain</button>}
          </div>;
        })()}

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
          <div className="corner-map">
            <div className="relative"><b className="north">N</b><div className="disc">
              <Minimap
                graph={roadGraph}
                playerXZ={uiPose ? { x: uiPose.x, z: uiPose.z } : null}
                speed={uiPose?.speed ?? 0} walking={!!foot} playerYaw={uiPose?.yaw ?? null}
                otherPlayers={dots}
                raceLine={eventDrive?.line}
                air={!!ship} destinationXZ={eventDrive?.gate ?? (ship ? airGoal : destinationXZ ?? mail ?? (relayRoute.length ? { x: relay.x, z: relay.z } : null))}
                route={ship ? [] : goal ? navRoute : relayRoute}
                sectors={layoutResult.sectors.map((s) => ({ id: s.id, rect: s.rect }))}
                park={layoutResult.park}
                lake={legacy ? layoutResult.lake : null}
                mask={legacy ? undefined : relay.mask} size={legacy ? 200 : 178}
              />
            </div></div>

            {!racing && !ship && !legacy && !navigation && <div>{wear > 0 && !foot && <div className="worn">{wear}% damaged. Stop and press Y, or find a garage.</div>}<div className="speedo">{Math.round(Math.abs(uiPose?.speed ?? 0) * DIAL)}<small>km/h</small></div></div>}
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
                  onChange={(e) => pickQuality(e.target.value as Quality)}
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
            <div className="pp-tag">{toast}</div>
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
            <div className="pp review">
              <h2>How is it so far?</h2>
              <div className="stars">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" aria-label={star + (star > 1 ? " stars" : " star")} onClick={() => setRating(star)} onMouseEnter={() => setHoverRating(star)} onMouseLeave={() => setHoverRating(0)}>
                    {star <= (hoverRating || rating) ? "★" : "☆"}
                  </button>
                ))}
              </div>
              <textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="What did you like? What should we fix? (optional)" maxLength={500} />
              <div className="row">
                <button type="button" className="pp-btn" onClick={() => setShowReviewModal(false)}>Close</button>
                <button type="button" className="pp-btn go" onClick={submitReview} disabled={rating === 0 || submittingReview}>{submittingReview ? "Sending…" : "Send"}</button>
              </div>
            </div>
          </div>
        )}
      </>)}
    </div>
  );
}
