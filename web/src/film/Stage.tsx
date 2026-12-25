"use client";
/* eslint-disable react-hooks/immutability -- the set is changed in place on every frame, as three.js wants it */
import "@/components/city/worldShader";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { Daylight } from "@/ink/Daylight";
import { InkSky } from "@/ink/Sky";
import { RoomLight } from "@/ink/RoomLight";
import { Loose } from "@/ink/nature/Turf";
import { KITS } from "@/ink/build/workshop";
import { ROOMS_BELOW } from "@/ink/build/discoveries";
import { Archipelago } from "@/components/city/Archipelago";
import { Bend } from "@/components/city/BendRig";
import { bentSpot, releaseBend } from "@/components/city/bend";
import { Air, type Climate } from "@/components/city/Climate";
import { Dressing } from "@/components/city/Dressing";
import { Festival } from "@/components/city/Festival";
import { GarageHouses } from "@/components/city/GarageHouses";
import { Harbour } from "@/components/city/Harbour";
import { Ports } from "@/components/city/Kestrel";
import { LivingCrowds } from "@/components/city/LivingCrowds";
import { Match } from "@/components/city/Match";
import { Motes } from "@/components/city/Motes";
import { People } from "@/components/city/People";
import { PlaceLife } from "@/components/city/PlaceLife";
import type { Life } from "@/components/city/Post";
import { PostScene } from "@/components/city/PostScene";
import { StreetLife } from "@/components/city/StreetLife";
import { eyeLine, wet } from "@/components/city/Surfaces";
import WorldBuildings from "@/components/city/WorldBuildings";
import Interiors from "@/components/city/Interiors";
import { cityExtentFromBounds } from "@/components/city/cityExtent";
import { Inside } from "@/components/DiscoveryScreen";
import { Workshop } from "@/components/Workshop";
import { paintOf } from "@/game/content/Coachwork";
import { airspace } from "@/game/airspace";
import { createGridRoadGraph } from "@/game/world/RoadGraph";
import { garageById } from "@/lib/city/garages";
import type { CityLayoutResult } from "@/lib/city/layout";
import { FINDS } from "@/lib/city/park";
import { Cast, RoomCast, type Reel } from "./Actors";
import type { V3 } from "./camera";
import type { Shot } from "./shot";

/**
 * The film set. It mounts the world of the game and nothing else: no dials, no map,
 * no signs over doors, no chevrons on the road, no rings, no names. They are not
 * hidden here. They are never made.
 */

const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The air of a film. Unlike the weather in the game it does exactly what the shot says, at once. */
export function airOf() {
  const a = {
    hour: 12, cloud: 0, rain: 0, mist: 0, snow: 0, sky: 0,
    get sun() { return Math.cos(((this.hour - 12) * Math.PI) / 12); },
    get day() { return step(-0.18, 0.36, this.sun); },
    get high() { return step(0.14, 0.85, this.sun); },
    get night() { return this.sun < -0.045; },
  };
  return a;
}
export type FilmAir = ReturnType<typeof airOf>;

/** Where a spot of the plan is drawn once the bend is pinned at (x, z) for somebody who looks along `yaw`. */
export function pinned(x: number, z: number, yaw: number, amount = 1) {
  const o = { x: 0, y: 0, z: 0 }, p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0 }, fx = -Math.sin(yaw), fz = -Math.cos(yaw), e = 0.05;
  bentSpot(x, z, o); bentSpot(x + fx * e, z + fz * e, p); bentSpot(x - fx * e, z - fz * e, q);
  // The bend moves things sideways and lifts them. Half way between the plan and the full bend everything moves half as far.
  const part = (n: { x: number; y: number; z: number }, X: number, Z: number) => ({ x: X + (n.x - X) * amount, y: n.y * amount, z: Z + (n.z - Z) * amount });
  const O = part(o, x, z), P = part(p, x + fx * e, z + fz * e), Q = part(q, x - fx * e, z - fz * e);
  const turn = Math.atan2(fx, fz) - Math.atan2(P.x - Q.x, P.z - Q.z), c = Math.cos(turn), s = Math.sin(turn), r = { x: 0, y: 0, z: 0 };
  const at = (v: V3): V3 => { const b = part(bentSpot(v[0], v[2], r), v[0], v[2]), dx = b.x - O.x, dz = b.z - O.z; return [x + dx * c + dz * s, v[1] + b.y - O.y, z - dx * s + dz * c]; };
  /** The way something on the plan faces, as drawn. */
  const facing = (X: number, Z: number, way: number) => { const a = at([X - Math.sin(way) * e, 0, Z - Math.cos(way) * e]), b = at([X + Math.sin(way) * e, 0, Z + Math.cos(way) * e]); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
  return { at, facing };
}

const NOBODY = { done: 99, credits: 0, daily: 0, posted: 0, coat: 0, skin: 0, hat: true, carrying: false };
const noop = () => {};

/** The city, the hills, the water and everybody in them. */
function World({ layout, shot, air, reel, pin, heart, settled }: { layout: CityLayoutResult; shot: Shot; air: FilmAir; reel: Reel; pin: T.Object3D; heart: { x: number; y: number; z: number; yaw: number; speed: number }; settled: (percent: number) => void }) {
  const buildings = layout.buildings;
  const space = useMemo(() => airspace(buildings), [buildings]), graph = useMemo(() => createGridRoadGraph(layout), [layout]);
  const extent = useMemo(() => cityExtentFromBounds(layout.cityBounds), [layout]);
  const life = useMemo(() => ({ profile: NOBODY, time: { current: 0 }, page: "film", setSeconds: noop, cue: null, target: -1 }) as unknown as Life, []);
  const who = useRef(heart), a = air as unknown as Climate, out = new Set(shot.without ?? []), w = shot.weather ?? {}, hour = typeof shot.hour === "function" ? shot.hour(0) : shot.hour;
  const rain = w.rain ?? 0, snow = w.snow ?? 0, shadow = shot.shadow ?? {}, spot = useMemo(() => ({ x: 0, y: 0, z: 0 }), []);
  useFrame(({ clock, camera }) => {
    life.time.current = clock.elapsedTime;
    const at = typeof shadow.at === "function" ? shadow.at(reel.t) : shadow.at;
    if (at) Object.assign(spot, { x: at[0], y: at[1], z: at[2] });
    else Object.assign(spot, { x: camera.position.x, y: Math.max(0, camera.position.y - 16), z: camera.position.z });
  }, -2);
  const key = shot.id;
  return (
    <>
      <Daylight air={a} wet={wet} shadow={shadow.size ?? 4096} reach={shadow.reach ?? 150} strokes={1} centre={spot} />
      <Air a={a} street />
      {!out.has("motes") && <Motes a={a} />}
      <Bend on={(shot.bend ?? 1) > 0} pin={pin} />
      {!out.has("loose") && <Loose a={a} />}
      <InkSky radius={Math.min(5600, extent * 3)} cover={Math.max((w.cloud ?? 0) * 0.8, rain, snow, w.mist ?? 0)} />
      {!out.has("kites") && <Festival park={layout.park} />}
      <Archipelago cinematic space={space} layout={layout} stages={[9, 9, 9, 9, 9, 9, 9]} mask={127} target={-1} />
      <Harbour mended who={who} />
      <Interiors fine={2.2} />
      <WorldBuildings city="islamabad" buildings={buildings} space={space} detailAt={heart} air={false} route={[]} target={null} arrive={noop} progress={settled} fine={2.2} />
      {!out.has("ports") && <Ports space={space} />}
      {!out.has("post") && <PostScene space={space} l={life} />}
      <PlaceLife hour={hour} rain={rain} />
      {!out.has("match") && <Match key={"m" + key} hour={hour} rain={rain} snow={snow} paused={false} />}
      {!out.has("dressing") && <Dressing space={space} reach={420} />}
      <GarageHouses space={space} />
      {!out.has("crowds") && <LivingCrowds key={"l" + key} space={space} pose={heart} hour={hour} rain={rain} snow={snow} />}
      {!out.has("street") && <StreetLife key={"s" + key} space={space} hour={hour} rain={rain} snow={snow} reach={230} most={520} />}
      <Cast key={"c" + key} shot={shot} reel={reel} graph={graph} space={space} park={layout.park} buildings={buildings} />
      <People />
    </>
  );
}

function Garage({ shot, reel }: { shot: Shot; reel: Reel }) {
  const g = shot.garage!, garage = garageById(g.id)!, kit = KITS[g.id]!, mood = { ...kit.air, ...g.air }, turn = useRef(0), shown = useRef(0);
  useEffect(() => releaseBend(), []);
  const lights = useMemo(() => { const l = g.lights; return typeof l === "function" ? () => l(reel.t) : (l ?? true); }, [g, reel]);
  useFrame(() => { turn.current = shown.current = g.turn?.(reel.t) ?? 2.32; }, -1);
  return (
    <>
      <InkSky radius={640} cover={0.12 + 0.6 * mood.cloud} />
      <RoomLight air={mood} dry at={[1, 3, 6]} from={[1 + kit.from[0], 3 + kit.from[1], 6 + kit.from[2]]} reach={26} near={4} far={90} size={4096} />
      <Workshop garage={garage} near slot={g.slot ?? 0} colorOf={paintOf} finish="gloss" lights={lights} empty={g.empty} alone={g.alone} turn={turn} shown={shown} pick={noop} />
      <People />
    </>
  );
}

/** Nothing but the sky at this hour, with its stars, clouds and sun. */
function OpenSky({ shot, air }: { shot: Shot; air: FilmAir }) {
  const spot = useMemo(() => ({ x: 0, y: 0, z: 0 }), []);
  useEffect(() => releaseBend(), []);
  return (
    <>
      <Daylight air={air as unknown as Climate} wet={wet} shadow={2048} reach={shot.shadow?.reach ?? 60} strokes={1} centre={spot} />
      <InkSky radius={2400} cover={(shot.weather?.cloud ?? 0) * 0.8} />
    </>
  );
}

function Observatory({ layout }: { layout: CityLayoutResult }) {
  const place = useMemo(() => {
    const p = layout.park, ox = (p.minX + p.maxX) / 2 + FINDS[0]!.x, oz = (p.minZ + p.maxZ) / 2 + FINDS[0]!.z;
    return ROOMS_BELOW[0]!("islamabad", layout.buildings.map((b) => ({ x: b.x - ox, z: b.z - oz, w: b.width, d: b.depth, h: b.height })));
  }, [layout]);
  useEffect(() => releaseBend(), []);
  return (
    <>
      <InkSky radius={1200} cover={place.air.cloud} />
      <RoomLight air={place.air} dry at={place.middle} from={[place.middle[0] + place.sun[0], place.middle[1] + place.sun[1], place.middle[2] + place.sun[2]]} reach={place.reach} near={2} far={80} size={4096} />
      <Inside place={place} />
    </>
  );
}

export function Stage(props: { layout: CityLayoutResult; shot: Shot; air: FilmAir; reel: Reel; pin: T.Object3D; heart: { x: number; y: number; z: number; yaw: number; speed: number }; settled: (percent: number) => void }) {
  const { shot } = props, set = shot.set ?? "world", scene = useThree((s) => s.scene);
  useEffect(() => { eyeLine.value = 0; });
  useEffect(() => {
    scene.background = new T.Color("#fbc4a8");
    scene.fog = set === "world" ? new T.Fog("#fbc4a8", 118, 3100) : set === "garage" ? new T.Fog("#d9b9a0", 95, 430) : set === "observatory" ? new T.Fog("#445a80", 160, 900) : new T.Fog("#22304f", 900, 9000);
    // The first frame waits for the caller, so this only has to be in place before it.
  }, [scene, set]);
  return (
    <>
      {set === "world" && <World {...props} />}
      {set === "garage" && <Garage shot={shot} reel={props.reel} />}
      {set === "observatory" && <Observatory layout={props.layout} />}
      {set === "sky" && <OpenSky shot={shot} air={props.air} />}
      {set === "observatory" && shot.cast?.some((a) => a.kind === "people") && <People />}
      {set !== "world" && <RoomCast key={shot.id} shot={shot} reel={props.reel} />}
    </>
  );
}
