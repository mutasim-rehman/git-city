import type * as T from "three";
import type { Framing, Ride, V3 } from "./camera";
import type { Grade, Shutter } from "./stock";
import type { CarVariant } from "@/game/content/cars";
import type { TrafficRole } from "@/game/ai/NpcTraffic";
import type { Pose } from "@/components/city/People";

/** Weather from 0 to 1. */
export type Weather = { cloud?: number; rain?: number; mist?: number; snow?: number };

/** Somebody the film places by hand. */
export type Extra = { x: number; y?: number; z: number; yaw: number; size?: number; seed: number; look?: string; pose?: number; speed?: number; phase?: number; umbrella?: boolean;
  /** Light on them, as a colour to multiply with. The game gives everybody some street light, and out in the hills there is none. */
  tone?: V3 };
/** Somebody in a car. `lift` moves them up and down while the shot runs, and `pose` may change with time. */
export type Rider = { at: V3; seed: number; look?: string; pose?: number | ((t: number) => number); size?: number; phase?: number; turn?: number; lift?: (t: number) => number };
export type Flight = { x: number; y: number; z: number; yaw: number; pitch?: number; roll?: number; speed?: number; vx?: number; vy?: number; vz?: number };

/** What a shot brings to the set besides the world that is already there. Times are seconds from the first frame. */
export type Actor =
  | { kind: "car"; id?: CarVariant; color?: string; ride: (t: number) => Ride; lights?: number | ((t: number) => number);
      /** The engine needle of a car that stands still: 0 idles, 1 is a hard rev. */
      revs?: (t: number) => number; brake?: (t: number) => boolean; seat?: boolean; lift?: number;
      /** Evens out the road over this many units, for a camera inside the car. */
      soft?: number;
      /** Spray on a wet road, dust on a dry one. As a function it says how hard the tyres slide, 0 to 1. */
      trail?: boolean | ((t: number) => number);
      /** Who sits inside. Places are in the car's own coordinates: x right, y up, -z ahead. */
      crew?: Rider[] }
  | { kind: "cars"; list: { role: TrafficRole; id: number; ride: (t: number) => Ride }[] }
  | { kind: "traffic"; most: number; near: [number, number]; seed?: number }
  | { kind: "people"; list: (t: number) => Extra[] }
  | { kind: "helicopter"; fly: (t: number) => Flight; light?: number; seat?: boolean }
  | { kind: "kite"; seed: number; from: [number, number]; to: [number, number]; height: number; steer: (t: number) => [number, number] }
  | { kind: "object"; make: (three: typeof T) => T.Object3D; every?: (o: T.Object3D, t: number) => void };

export type Shot = {
  id: string;
  /** Seconds. */
  length: number;
  /** `sky` is the night or day sky and nothing under it. */
  set?: "world" | "garage" | "observatory" | "sky";
  /** Time of day, fixed or moving. */
  hour: number | ((t: number) => number);
  weather?: Weather;
  /** How wet the ground is, 0 to 1. Follows the rain when left out. */
  wet?: number;
  /** Second of the world's own clock at the first frame. Boats, trains and kites follow it. */
  clock?: number;
  camera: (t: number) => Framing;
  /** The bend of the streets is pinned here: x, z and the way the reader looks. The default is the camera in the middle of the shot. */
  pin?: [number, number, number] | "eye" | "at";
  /** 0 draws the streets straight. */
  bend?: number;
  /** The spot round which people live and houses are drawn finely. The default is what the camera looks at. */
  heart?: [number, number] | ((t: number) => [number, number]);
  /** Where shadows fall, and how far: half the width of that patch. */
  shadow?: { at?: V3 | ((t: number) => V3); reach?: number; size?: number };
  cast?: Actor[];
  /** Leaves out parts of the world that would disturb this shot. */
  without?: ("crowds" | "street" | "kites" | "match" | "motes" | "loose" | "post" | "dressing" | "bus" | "ports")[];
  /** `lights`: the headlamps of the car on the disc. `empty`: no car on the disc, the shot brings its own. `alone`: the people who work there have gone home. */
  garage?: { id: string; slot?: number; turn?: (t: number) => number; lights?: boolean | ((t: number) => number); empty?: boolean; alone?: boolean; /** Another hour or weather outside its windows. */ air?: { hour?: number } & Weather };
  /** The file this shot comes from and its version, filled in by the shot list. */
  from?: string;
  grade?: Partial<Grade> | ((t: number) => Partial<Grade>);
  shutter?: Partial<Shutter> & { angle?: number };
  near?: number;
  far?: number;
  /** Called for every moment, after the world has moved. */
  every?: (t: number, tools: { scene: T.Scene; camera: T.PerspectiveCamera; uniforms: Record<string, T.IUniform> }) => void;
  /** Seconds the world runs before the first frame, so that nothing starts from nothing. */
  warm?: number;
};
export type { Pose };
