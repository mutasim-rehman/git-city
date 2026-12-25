/** Everything that stands about in the street, drawn with the building kit and stamped many times. */
import * as T from "three";
import type { PropKind } from "@/lib/city/dressing";
import * as P from "@/ink/build/props";
import { seen } from "@/ink/palette";
import { model as cut } from "@/ink/build/stamp";
import type { Press } from "@/ink/build/press";

/** `cast` says whether it throws a shadow. `far` is how far away it is still drawn, as a share of the full reach. */
export interface Shape { draw: (p: Press) => void; cast: boolean; far: number }
type Part = { shape: string; at?: [number, number, number]; yaw?: number; size?: number };
export interface ModelPart { shape: number; matrix: T.Matrix4; piece: number }
export interface Model { parts: ModelPart[]; pieces: T.Vector3[] }

const s = seen;
const SHAPES: Record<string, Shape> = {};
const add = (name: string, draw: (p: Press) => void, cast = false, far = 0.7) => { SHAPES[name] = { draw, cast, far }; };
add("pole", P.pole, true, 1.1);
add("lamp", P.lamppost, true, 1.1);
add("planter", P.planter, true, 0.8);
for (let i = 0; i < 3; i++) { add("pot" + i, (p) => P.pot(p, i), false, 0.5); add("crate" + i, (p) => P.crate(p, i), false, 0.5); }
add("bench", P.bench, true, 0.6);
add("bin", P.bin, false, 0.5);
add("bollard", P.bollard, false, 0.5);
add("kiosk0", (p) => P.kiosk(p), true, 1);
add("kiosk1", (p) => P.kiosk(p, s("#a8483a"), s("#2f8583")), true, 1);
add("kiosk2", (p) => P.kiosk(p, s("#3b5488"), s("#e3a02f")), true, 1);
add("cabinet", P.cabinet, true, 0.6);
add("sign0", (p) => P.roadSign(p), false, 0.7);
add("sign1", (p) => P.roadSign(p, s("#3b5488")), false, 0.7);
add("chalk", P.sign, false, 0.5);
add("cone", P.cone, false, 0.45);
add("bike0", (p) => P.bike(p), false, 0.5);
add("bike1", (p) => P.bike(p, s("#a8483a")), false, 0.5);
add("moto0", (p) => P.motorbike(p), true, 0.7);
add("moto1", (p) => P.motorbike(p, s("#2a2d33")), true, 0.7);
add("moto2", (p) => P.motorbike(p, s("#3b5488")), true, 0.7);
add("shelter", P.shelter, true, 1);
add("barrel0", (p) => P.barrel(p), false, 0.5);
add("barrel1", (p) => P.barrel(p, s("#b8593f")), false, 0.5);
add("barrel2", (p) => P.barrel(p, s("#d9a441")), false, 0.5);
add("tyre", P.tyre, false, 0.4);
add("cart0", (p) => P.cart(p), true, 0.9);
add("cart1", (p) => P.cart(p, [P.teal, P.cream2, P.indigo], 1), true, 0.9);
add("cart2", (p) => P.cart(p, [P.magenta, P.cream2, P.orange], 4), true, 0.9);
add("juice", P.juice, true, 0.9);
add("chai", P.chai, true, 1);
add("kites", P.kites, true, 0.9);
add("dupattas", P.dupattas, true, 0.9);
add("carpets", P.carpets, true, 0.8);
add("matkas", P.matkas, false, 0.6);
add("charpai", P.charpai, true, 0.7);
add("table", P.table, false, 0.5);
add("stool0", (p) => P.stool(p), false, 0.4);
add("stool1", (p) => P.stool(p, s("#2f8583")), false, 0.4);
add("wall", P.dryWall, true, 1.1);
for (let i = 0; i < 3; i++) add("seat" + i, (p) => P.treeSeat(p, 1.7, i), true, 0.9);
add("ring", (p) => P.treeSeat(p, 2.7, 0), true, 0.9);
add("pump", P.handPump, true, 0.7);
for (let i = 0; i < 2; i++) add("goats" + i, (p) => P.goats(p, i * 2 + 1), true, 0.7);
add("stumps", P.stumps, true, 0.6);
add("bat", P.bat, false, 0.4);
add("crease", P.crease, false, 0.5);
add("hopscotch", P.hopscotch, false, 0.5);
const NAMES = Object.keys(SHAPES);
export const propNames = SHAPES;
export const shapes = NAMES.map((n) => SHAPES[n]!);
export const cutShapes = () => shapes.map(({ draw }) => cut(draw));

/** Which shapes make up each thing. Every entry of the list is a piece that can fly off on its own. */
const MADE: Record<PropKind, (v: number, r: (k: number) => number) => Part[]> = {
  pole: () => [{ shape: "pole" }],
  lamp: () => [{ shape: "lamp" }],
  planter: () => [{ shape: "planter" }],
  pots: (v, r) => [-0.75, 0.1, 0.9].map((x, i) => ({ shape: "pot" + ((v + i) % 3), at: [x, 0, 0.5 * (r(i) - 0.5)], yaw: r(i + 3) * 6, size: 0.95 + 0.6 * r(i + 6) })),
  bench: () => [{ shape: "bench" }],
  bin: () => [{ shape: "bin" }],
  bollards: () => [-1.1, 0, 1.1].map((x) => ({ shape: "bollard", at: [x, 0, 0] })),
  kiosk: (v) => [{ shape: "kiosk" + (v % 3) }],
  crates: (v, r) => ([[-0.6, 0, 0], [0.55, 0, 0.1], [-0.05, 0.62, 0.04], [1.55, 0, -0.25]] as const).map(([x, y, z], i) => ({ shape: "crate" + ((v + i) % 3), at: [x, y, z], yaw: 0.5 * (r(i) - 0.5) })),
  cabinet: () => [{ shape: "cabinet" }],
  sign: (v) => [{ shape: v % 3 ? (v % 2 ? "sign0" : "sign1") : "chalk" }],
  cones: (v, r) => [-0.95, 0, 0.95].map((x, i) => ({ shape: "cone", at: [x, 0, 0.5 * (r(i) - 0.5)] })),
  bikes: (v, r) => [-0.5, 0.45].map((x, i) => ({ shape: "bike" + ((v + i) % 2), at: [x, 0, 0], yaw: 0.2 * (r(i) - 0.5) })),
  motorbike: (v, r) => (v % 2 ? [0] : [-0.6, 0.6]).map((x, i) => ({ shape: "moto" + ((v + i) % 3), at: [x, 0, 0], yaw: 0.3 * (r(i) - 0.5) + Math.PI })),
  shelter: () => [{ shape: "shelter" }],
  barrels: (v) => ([[-0.55, 0.05], [0.5, 0.15], [0, -0.75]] as const).map(([x, z], i) => ({ shape: "barrel" + ((v + i) % 3), at: [x, 0, z] })),
  tyres: (v, r) => [0, 1, 2, 3].map((i) => ({ shape: "tyre", at: i < 3 ? [0.05 * r(i), i * 0.32, 0.05 * r(i + 4)] : [1.1, 0, 0.1], yaw: r(i) * 3 })),
  cart: (v) => [{ shape: v % 4 === 3 ? "juice" : "cart" + (v % 3) }],
  chai: () => [{ shape: "chai" }],
  kites: () => [{ shape: "kites" }],
  cloth: (v) => [{ shape: v % 2 ? "carpets" : "dupattas" }],
  matkas: () => [{ shape: "matkas" }],
  charpai: () => [{ shape: "charpai" }],
  tables: (v, r) => [{ shape: "table" }, ...[0, 1, 2].map((i): Part => ({ shape: "stool" + ((v + i) % 2), at: [Math.sin(i * 2.1 + v) * (1.05 + 0.2 * r(i)), 0, Math.cos(i * 2.1 + v) * (1.05 + 0.2 * r(i))] }))],
  seat: (v) => [{ shape: "seat" + (v % 3) }],
  ring: () => [{ shape: "ring" }],
  pump: () => [{ shape: "pump" }],
  goats: (v) => [{ shape: "goats" + (v % 2) }],
  wicket: () => [{ shape: "stumps" }, { shape: "bat", at: [1.3, 0, 0.28] }, { shape: "crease", at: [1.55, 0, 0.1] }],
  hopscotch: () => [{ shape: "hopscotch" }],
  wall: (v) => [{ shape: "wall", size: 0.96 + (v % 5) * 0.02 }],
};

const cache = new Map<string, Model>();
export function model(kind: PropKind, seed: number): Model {
  const v = seed % 12, key = kind + v;
  let m = cache.get(key);
  if (m) return m;
  const r = (k: number) => {
    const n = Math.sin(v * 57.3 + k * 12.9898 + kind.length * 7.1) * 43758.5453;
    return n - Math.floor(n);
  };
  const o = new T.Object3D(), raw = MADE[kind](v, r);
  const parts = raw.map(({ shape, at = [0, 0, 0], yaw = 0, size = 1 }, piece): ModelPart => {
    o.position.set(...at);
    o.scale.setScalar(size);
    o.rotation.set(0, yaw, 0);
    o.updateMatrix();
    return { shape: NAMES.indexOf(shape), matrix: o.matrix.clone(), piece };
  });
  // Each piece turns about a point near its middle when it is knocked over.
  const pieces = raw.map(({ at = [0, 0, 0] }) => new T.Vector3(at[0], at[1] + 0.55, at[2]));
  cache.set(key, (m = { parts, pieces }));
  return m;
}
