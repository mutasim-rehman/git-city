import * as T from "three";
import { CarAssembler, type Vec3 } from "./autoGeometry";
import { MAT, type MatSlot } from "./automotiveMaterials";
import { art } from "./livery";
import { onKestrel, slice, SWEEP, type Rect } from "./kestrelSheet";
import { seen } from "@/ink/palette";

/**
 * The mountain helicopter. A glass bubble in a cage of frames, a bare engine, an open
 * lattice for a tail, and then a truck painter who had a week to spare.
 * Forward is -z. Skids stand at y 0.1, the rotor turns at y 4.15.
 */

/** Materials beyond those of the cars. The cabin of the cars uses 14 to 20 for the same things. */
export const KM = { SLEEVE: 15, SKIN: 16, NEEDLE: 17, WOOD: 18, WOOL: 19, BEAD: 20, STRUT: 21, RED: 22, GREEN: 23, STROBE: 24, BURNT: 25, JUTE: 26, HORIZON: 27, LAMP: 28, BLADE: 29, CLOTH: 30, RING: 31 } as const;
/** What turns or swings. Outside only the first two exist. */
export const TURN = { TAIL: 1, CHAIN: 2, STICK: 3, LEVER: 4, SPEED: 5, LONG: 6, SHORT: 7, CLIMB: 8, CARD: 9, ROTOR: 10, GARLAND: 11, CHARM: 12, FRINGE: 13, LEFT: 14, RIGHT: 15, BALL: 16 } as const;
export const TURNS = 17;

const slot = (n: number) => n as MatSlot, ink = (c: string) => seen(c), D = Math.PI / 180;
const RED = "#b3282b", CREAM = "#ecdcb2", TEAL = "#17706c", GOLD = "#e09a2c", DARK = "#24262f", STEEL = "#a9b0b4", COPPER = "#b9683a", BRASS = "#d8a847";

/** The bubble: middle, and how far it reaches to the side, up, down and forward. */
export const BUBBLE = { y: 2.2, z: -1, side: 1.42, up: 1.18, down: 1.2, ahead: 2.4, back: 1.35, square: 0.86 } as const;
/** Heights of the frames, as angles from the middle, and where the upright frames stand. */
export const ROOF = 38, WAIST = -18, CHIN = -52, POST = 44;
const pow = (v: number) => Math.sign(v) * Math.abs(v) ** BUBBLE.square;
/** A point on the bubble. `turn` runs from -90 (left door post) over 0 (nose) to 90. Beyond that the sides run straight back. */
export function onBubble(turn: number, high: number, out = 0): Vec3 {
  const back = Math.max(0, Math.abs(turn) - 90) / 45, t = Math.max(-90, Math.min(90, turn)) * D, h = high * D, B = BUBBLE, ring = Math.abs(high) >= 90 ? 0 : pow(Math.cos(h));
  return [ring * pow(Math.sin(t)) * (B.side + out), B.y + pow(Math.sin(h)) * ((high > 0 ? B.up : B.down) + out), back ? B.z + back * B.back : B.z - ring * (Math.abs(t) > 1.5707 ? 0 : pow(Math.cos(t))) * (B.ahead + out)];
}
const span = (from: number, to: number, step: number) => { const n = Math.max(1, Math.round(Math.abs(to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); };
const v3 = (p: Vec3) => new T.Vector3(...p);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function tools(a: CarAssembler) {
  const still = () => { a.hub = null; };
  const turnFrom = (p: Vec3, role: number) => { a.hub = [p[0], p[1], p[2], role]; };
  /** A plain round bar. Its ends stay open, they always meet something. */
  const strut = (p: Vec3, q: Vec3, r: number, c: string, sides = 5, m: number = KM.STRUT, tip = r) => {
    const from = v3(p), way = v3(q).sub(from), long = way.length(), g = new T.CylinderGeometry(tip, r, long, sides, 1, true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()));
    a.add(g, ink(c), slot(m), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
    g.dispose();
  };
  const ball = (p: Vec3, r: number, c: string, m: number, wide = 10, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0) => {
    const g = new T.SphereGeometry(r, wide, Math.max(4, Math.round(wide * 0.65)));
    g.scale(sx, sy, sz);
    a.add(g, ink(c), slot(m), ...p, rx, ry);
    g.dispose();
  };
  /** A disc or a short drum. Without turns its face looks back along +z. */
  const drum = (p: Vec3, r: number, deep: number, c: string, m: number, rx = 0, ry = 0, sides = 18, r2 = r) => {
    const g = new T.CylinderGeometry(r2, r, deep, sides);
    g.rotateX(Math.PI / 2);
    a.add(g, ink(c), slot(m), ...p, rx, ry);
    g.dispose();
  };
  const hoop = (p: Vec3, r: number, tube: number, c: string, m: number, rx = 0, ry = 0, sides = 28, round = 8) => {
    const g = new T.TorusGeometry(r, tube, round, sides);
    a.add(g, ink(c), slot(m), ...p, rx, ry);
    g.dispose();
  };
  /** A soft pipe through a row of points, each with its own thickness. */
  const limb = (path: readonly (readonly [Vec3 | T.Vector3, number])[], c: string, m: number, sides = 8, flat = 1) => {
    const rows: Vec3[][] = [], side = new T.Vector3(), up = new T.Vector3(), dir = new T.Vector3(), at = path.map(([p]) => (Array.isArray(p) ? v3(p) : p));
    at.forEach((p, i) => {
      dir.copy(at[Math.min(i + 1, at.length - 1)]!).sub(at[Math.max(i - 1, 0)]!).normalize();
      if (i) side.addScaledVector(dir, -side.dot(dir)).normalize();
      else side.crossVectors(dir, Math.abs(dir.z) > 0.8 ? up.set(0, 1, 0) : up.set(0, 0, 1)).normalize();
      up.crossVectors(side, dir);
      const r = path[i]![1], row: Vec3[] = [];
      for (let k = 0; k <= sides; k++) { const t = (k / sides) * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r * flat; row.push([p.x + side.x * x + up.x * y, p.y + side.y * x + up.y * y, p.z + side.z * x + up.z * y]); }
      rows.push(row);
    });
    a.patch(rows, ink(c), slot(m), { creaseDeg: sides < 9 ? 80 : 50 });
  };
  /** The same thickness all along, with rounded bends. */
  const pipe = (points: Vec3[], r: number, c: string, m: number = KM.STRUT, sides = 6, cuts = 3) => {
    const curve = new T.CatmullRomCurve3(points.map(v3), false, "centripetal"), n = (points.length - 1) * cuts;
    limb(Array.from({ length: n + 1 }, (_, i) => [curve.getPoint(i / n), r] as const), c, m, sides);
  };
  /** The assembler lays its own flat coordinates on whatever it takes in. A drawing keeps the ones it came with. */
  const paste = (g: T.BufferGeometry, m: MatSlot) => { a.add(g, "#ffffff", m); a["buckets"].get(m)!.at(-1)!.uvs = Float32Array.from(g.getAttribute("uv").array); };
  /** A drawing laid over a curved surface. `at` is asked for points from the left foot to the right head of the drawing. */
  const drape = (at: (u: number, v: number) => Vec3, rect: Rect, nu: number, nv: number) => {
    const p: number[] = [], uv: number[] = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) {
      const u = (i + x) / nu, v = (j + y) / nv;
      p.push(...at(u, v));
      uv.push(rect[0] + (rect[2] - rect[0]) * u, rect[1] + (rect[3] - rect[1]) * v);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    paste(g, MAT.ART);
    g.dispose();
  };
  /** A flat drawing on a small board. `lean` tips it back, `yaw` turns it. */
  const picture = (p: Vec3, w: number, h: number, rect: Rect, lean = 0, yaw = 0, roll = 0, m: number = MAT.ART) => {
    const turn = new T.Matrix4().makeRotationFromEuler(new T.Euler(-lean, yaw, roll, "YXZ")), at = (x: number, y: number): Vec3 => { const v = new T.Vector3(x * w * 0.5, y * h * 0.5, 0).applyMatrix4(turn); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; };
    if (m === MAT.ART) return a.picture(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), rect);
    const g = new T.BufferGeometry(), c = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
    g.setAttribute("position", new T.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => c[i]!), 3));
    g.setAttribute("uv", new T.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], 2));
    paste(g, slot(m));
    g.dispose();
  };
  /** A piece of the bubble between two turns and two heights. */
  const shell = (turns: number[], highs: number[], c: string, m: number, out = 0) => a.patch(highs.map((h) => turns.map((t) => onBubble(t, h, out))), ink(c), slot(m), { creaseDeg: 40 });
  return { still, turnFrom, strut, ball, drum, hoop, limb, pipe, drape, picture, shell };
}

/** Every line of the cage, as rows of points on the bubble. */
function cage(near: boolean, out: number): Vec3[][] {
  const s = near ? 14 : 24, up = (t: number, a: number, b: number) => span(a, b, s).map((h) => onBubble(t, h, out)), along = (h: number, a: number, b: number) => span(a, b, near ? 15 : 22.5).map((t) => onBubble(t, h, out));
  const lines = [up(POST, CHIN, 84), up(-POST, CHIN, 84), up(90, WAIST, 90), up(-90, WAIST, 90), along(ROOF, -135, 135), along(WAIST, -135, 135), along(CHIN, -POST, POST)];
  if (near) lines.push(up(0, ROOF, 84), up(0, CHIN, WAIST), up(135, CHIN, 90), up(-135, CHIN, 90));
  return lines;
}

export type KestrelPlan = { body: T.BufferGeometry; glass: T.BufferGeometry | null };
/** The outside. The plain version is for other players and for far away. */
export function planKestrel(near: boolean): KestrelPlan {
  const a = new CarAssembler(), k = tools(a), pane = new CarAssembler(), kp = tools(pane);
  a.livery = pane.livery = 0;
  const { strut, ball, drum, hoop, limb, pipe, drape, picture, shell } = k, sides = [-1, 1];
  const step = near ? 11.25 : 22.5, g = near ? 11 : 20;

  // ---- The bubble. Glass above the waist, paint below it, one solid panel over the seats' backs.
  const windows: [number[], number[]][] = [[span(-135, 135, step), span(WAIST, ROOF, g)], [span(-90, 90, step), span(ROOF, 90, g)], [span(-POST, POST, step), span(CHIN, WAIST, g)]];
  for (const [t, h] of windows) (near ? kp : k).shell(t, h, near ? "#ffffff" : "#3d6a78", MAT.GLASS_DARK);
  shell(span(-90, 90, step), span(-90, CHIN, g), TEAL, MAT.PAINT_SATIN);
  for (const s of sides) {
    const run = (x: number, y: number, by: number) => (s > 0 ? span(x, y, by) : span(-y, -x, by));
    shell(run(POST, 135, step), span(CHIN, WAIST, g), RED, MAT.PAINT_GLOSS);
    shell(run(90, 135, 45), span(-90, CHIN, g), TEAL, MAT.PAINT_SATIN);
    shell(run(90, 135, 45), span(ROOF, 90, g), RED, MAT.PAINT_GLOSS);
    // The kestrel flies along the door and round to the nose, on both sides.
    drape((u, v) => onBubble(s * (POST + 3 + u * 87), CHIN + 3 + v * 29, 0.008), onKestrel("kestrel"), near ? 9 : 5, near ? 3 : 2);
    drape((u, v) => onBubble(s * (90 + u * 45), ROOF + 3 + v * 9, 0.008), slice(onKestrel("strap"), 0, 0.5), 2, 1);
  }
  a.patch(span(-90, 90, near ? 12 : 30).map((h) => [onBubble(135, h), onBubble(-135, h)]), ink(CREAM), MAT.PAINT_SATIN, { creaseDeg: 20 });
  for (const line of cage(near, 0.01)) limb(line.map((p) => [p, near ? 0.044 : 0.05] as const), CREAM, KM.STRUT, near ? 5 : 3);

  // ---- Belly tank with its band of flowers.
  a.chamferBox(0, 0.86, -0.35, 1.36, 0.32, 2.5, 0.07, ink(TEAL), MAT.PAINT_SATIN);
  for (const s of sides) drape((u, v) => [s * 0.692, 0.73 + v * 0.26, -1.55 + u * 2.4], onKestrel("flowers"), 1, 1);
  picture([0, 0.86, 0.907], 1.2, 0.24, slice(onKestrel("flowers"), 0, 0.5));

  // ---- Skids, their bows, and a plank to step on.
  for (const s of sides) {
    limb([[[s * 1.39, 0.52, -2.78], 0.05], [[s * 1.39, 0.27, -2.6], 0.07], [[s * 1.39, 0.12, -2.28], 0.08], [[s * 1.39, 0.1, 0], 0.08], [[s * 1.39, 0.1, 2.05], 0.08], [[s * 1.39, 0.16, 2.3], 0.06]], DARK, KM.STRUT, near ? 7 : 5);
    for (const z of [-1.5, 0.95]) {
      limb([[[s * 1.39, 0.12, z], 0.062], [[s * 1.3, 0.42, z], 0.06], [[s * 1.0, 0.68, z], 0.06], [[0, 0.76, z], 0.06]], RED, KM.STRUT, near ? 7 : 5);
      if (near) for (const dz of [-0.09, 0.09]) hoop([s * 1.39, 0.1, z + dz], 0.09, 0.018, GOLD, KM.STRUT, 0, 0, 8, 3);
    }
    strut([s * 1.33, 0.3, 0.95], [s * 0.6, 1.02, 0.35], 0.034, CREAM);
    if (!near) continue;
    strut([s * 1.33, 0.3, -1.5], [s * 0.8, 1.12, -0.7], 0.034, CREAM);
    // The step: a plank on two irons, worn pale in the middle.
    a.box(s * 1.36, 0.6, -0.62, 0.3, 0.05, 0.95, ink("#8a5a34"), slot(KM.WOOD));
    for (const z of [-0.98, -0.26]) strut([s * 1.42, 0.57, z], [s * 0.85, 0.72, z], 0.024, DARK, 4);
    // A rail with little chains that end in metal leaves, as under the bumper of any lorry.
    strut([s * 1.24, 0.53, -1.5], [s * 1.24, 0.53, 0.95], 0.02, STEEL, 4);
    for (let i = 0; i < 11; i++) {
      const p: Vec3 = [s * 1.24, 0.53, -1.36 + i * 0.217], long = i % 2 ? 0.09 : 0.14, c = i % 2 ? STEEL : BRASS;
      k.turnFrom(p, TURN.CHAIN);
      strut(p, [p[0], p[1] - long, p[2]], 0.01, c, 3);
      const y = p[1] - long, tip: Vec3 = [p[0], y - 0.17, p[2]], q = (d: number): Vec3 => [p[0], y - 0.075, p[2] + d];
      a.patch([[[p[0], y, p[2]], [p[0], y, p[2]]], [q(-0.055), q(0.055)], [tip, tip]], ink(c), MAT.CHROME, { creaseDeg: null });
      k.still();
    }
  }

  // ---- The fuel tank lies across the back. A chakor looks out of each end, and two eyes watch whoever follows.
  const F: Vec3 = [0, 1.62, 1.03], fr = 0.52, fw = 1.06, around = (t: number, x: number, out = 0): Vec3 => [x, F[1] + Math.sin(t) * (fr + out), F[2] + Math.cos(t) * (fr + out)];
  a.patch(span(0, 360, near ? 20 : 45).map((t) => [around(t * D, -fw), around(t * D, fw)]), ink(RED), MAT.PAINT_GLOSS, { creaseDeg: 50 });
  for (const s of sides) {
    drum([s * fw, F[1], F[2]], fr, 0.03, CREAM, MAT.PAINT_SATIN, 0, Math.PI / 2, near ? 18 : 10);
    picture([s * (fw + 0.022), F[1], F[2]], fr * 1.94, fr * 1.94, onKestrel("chakor"), 0, (s * Math.PI) / 2);
    if (near) for (const x of [0.86, 0.98]) hoop([s * x, F[1], F[2]], fr + 0.008, 0.02, GOLD, KM.STRUT, 0, Math.PI / 2, 18, 3);
  }
  drape((u, v) => around((-46 + v * 92) * D, -0.78 + u * 1.56, 0.009), onKestrel("eyes"), 1, near ? 6 : 3);
  if (near) { drum([0.45, 2.15, 1.03], 0.075, 0.09, BRASS, MAT.CHROME, Math.PI / 2, 0, 12); for (const s of sides) strut([s * 0.62, 1.2, 1.2], [s * 0.55, 0.78, 0.95], 0.034, CREAM); }

  // ---- The engine, bare to the weather.
  const E = 2.8, ring = (z: number, r: number) => [[0, E, z] as Vec3, r] as const, n = near ? 14 : 8;
  limb([ring(0.62, 0.14), ring(0.66, 0.27), ring(0.8, 0.3), ring(0.9, 0.24)], STEEL, MAT.ALUMINUM, n);
  limb([ring(0.88, 0.25), ring(0.92, 0.31), ring(1.34, 0.31), ring(1.4, 0.27)], "#7d8890", MAT.ALUMINUM, n);
  limb([ring(1.38, 0.28), ring(1.46, 0.385), ring(2.02, 0.385), ring(2.14, 0.3)], TEAL, MAT.PAINT_SATIN, n);
  limb([ring(2.1, 0.3), ring(2.2, 0.31), ring(2.46, 0.25), [[0, E + 0.03, 2.74], 0.235], [[0, E + 0.17, 2.98], 0.23], [[0, E + 0.4, 3.16], 0.25], [[0, E + 0.53, 3.24], 0.31]], "#8d7467", KM.BURNT, n);
  limb([[[0, E + 0.53, 3.24], 0.3], [[0, E + 0.4, 3.17], 0.2], [[0, E + 0.3, 3.1], 0.02]], "#17171c", MAT.RUBBER, n);
  strut([0, 3.12, 0.72], [0, 3.36, 0.1], 0.05, STEEL, 6);
  if (near) {
    for (const z of [0.98, 1.08, 1.18, 1.28]) hoop([0, E, z], 0.316, 0.016, DARK, KM.STRUT, 0, 0, 12, 3);
    for (const z of [1.54, 1.94]) hoop([0, E, z], 0.392, 0.02, BRASS, KM.RING, 0, 0, 14, 4);
    // Burners round the hot part, each with its own thin pipe.
    for (let i = 0; i < 6; i++) { const t = (i / 6 + 0.08) * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); strut([x * 0.38, E + y * 0.38, 1.74], [x * 0.47, E + y * 0.47, 1.74], 0.045, STEEL, 6); pipe([[x * 0.45, E + y * 0.45, 1.74], [x * 0.47, E + y * 0.47, 1.52], [x * 0.34, E + y * 0.34, 1.28]], 0.015, COPPER, KM.STRUT, 4, 2); }
    // Gearbox below, oil tank to the right, a filter to the left, and the lines between them.
    a.chamferBox(0, 2.42, 1.1, 0.46, 0.3, 0.62, 0.05, ink("#6f7a80"), MAT.ALUMINUM);
    for (const [x, z, r] of [[-0.15, 1.45, 0.09], [0.14, 1.44, 0.075]] as const) drum([x, 2.42, z], r, 0.16, DARK, MAT.ALUMINUM, 0, 0, 10);
    limb([[[0.6, 2.98, 0.5], 0.05], [[0.6, 2.98, 0.53], 0.17], [[0.6, 2.98, 1.16], 0.17], [[0.6, 2.98, 1.19], 0.05]], GOLD, MAT.PAINT_GLOSS, 12);
    limb([[[-0.58, 2.62, 1.0], 0.02], [[-0.58, 2.63, 1.0], 0.1], [[-0.58, 2.92, 1.0], 0.1], [[-0.58, 2.93, 1.0], 0.04]], RED, MAT.PAINT_GLOSS, 10);
    pipe([[0.6, 2.8, 1.05], [0.58, 2.5, 1.2], [0.3, 2.34, 1.3], [0.14, 2.36, 1.5]], 0.022, COPPER);
    pipe([[0.6, 2.82, 0.62], [0.52, 2.52, 0.62], [0.24, 2.4, 0.78]], 0.026, "#2b2d35");
    pipe([[-0.58, 2.62, 1.0], [-0.5, 2.3, 1.1], [-0.35, 2.12, 1.05]], 0.024, "#2b2d35");
    pipe([[-0.58, 2.94, 1.0], [-0.45, 3.16, 1.25], [-0.2, 3.14, 1.62]], 0.018, COPPER);
    pipe([[-0.2, 2.4, 1.44], [-0.46, 2.42, 1.75], [-0.42, 2.66, 2.05]], 0.018, BRASS);
  }

  // ---- The lattice tail: three long rails, squares between them, one slanting bar in every field.
  const T0 = 0.35, T1 = 7.9, up = (z: number, s: number): Vec3 => { const t = (z - T0) / (T1 - T0); return [s * (0.64 - 0.51 * t), 2.24 + 0.94 * t, z]; }, low = (z: number): Vec3 => { const t = (z - 2.3) / (T1 - 2.3); return [0, 1.78 + 1.02 * t, z]; };
  const bays = near ? 8 : 5, at = (i: number) => 2.3 + (i / bays) * (T1 - 2.3), thick = near ? 1 : 1.25;
  for (const s of sides) {
    strut(up(T0, s), up(T1, s), 0.056 * thick, RED);
    strut([s * 0.55, 1.05, 0.35], [s * 0.55, 0.98, 0.95], 0.045 * thick, RED);
    strut([s * 0.55, 0.98, 0.95], low(2.3), 0.045 * thick, RED);
    strut(up(1.35, s), low(2.3), 0.036 * thick, CREAM);
    if (near) { strut(up(0.95, s), [s * 0.26, E - 0.12, 1.15], 0.028, CREAM); strut(up(2.0, s), [s * 0.27, E - 0.1, 1.95], 0.028, CREAM); strut(up(1.7, s), up(2.3, -s), 0.028, GOLD); strut([s * 0.72, 3.12, 0.35], up(1.35, s), 0.034, CREAM); strut([s * 0.72, 3.12, 0.35], [s * 0.2, 3.06, 1.0], 0.028, CREAM); }
  }
  strut(low(2.3), low(T1), 0.056 * thick, RED);
  for (let i = 0; i <= bays; i++) {
    const z = at(i), c = i % 2 ? GOLD : TEAL;
    strut(up(z, -1), up(z, 1), 0.034 * thick, c, near ? 5 : 3);
    for (const s of sides) strut(up(z, s), low(z), 0.034 * thick, c, near ? 5 : 3);
    if (i === bays) break;
    const next = at(i + 1), f = i % 2 ? 1 : -1;
    strut(up(z, f), up(next, -f), 0.028 * thick, CREAM, near ? 5 : 3);
    for (const s of sides) strut(i % 2 ? low(z) : up(z, s), i % 2 ? up(next, s) : low(next), 0.028 * thick, CREAM, near ? 5 : 3);
  }
  // The shaft to the tail rotor rides on top of it all.
  strut([0, 2.96, 2.2], [0, 3.36, 7.95], 0.034, STEEL, near ? 6 : 4);
  if (near) for (let i = 0; i < 5; i++) { const z = at(i * 1.7 + 0.6), p = mix([0, 2.96, 2.2], [0, 3.36, 7.95], (z - 2.2) / 5.75); drum(p, 0.075, 0.1, BRASS, MAT.CHROME, 0, 0, 8); for (const s of sides) strut(p, up(z, s), 0.018, DARK, 3); }

  // ---- Tail: a flat plane with painted ends, a hoop that keeps the rotor off the snow, and the rotor itself.
  a.chamferBox(0, 3.0, 6.55, 2.7, 0.07, 0.62, 0.03, ink(RED), MAT.PAINT_GLOSS);
  drape((u, v) => [-1.3 + u * 2.6, 3.04, 6.82 - v * 0.24], onKestrel("strap"), 1, 1);
  for (const s of sides) {
    const x = s * 1.37, y0 = 2.5, y1 = 3.62;
    a.box(x, (y0 + y1) / 2, 6.58, 0.05, y1 - y0, 0.6, ink(TEAL), MAT.PAINT_SATIN);
    for (const e of sides) drape((u, v) => [x + e * 0.03, y0 + 0.02 + v * (y1 - y0 - 0.04), 6.86 - u * 0.56], onKestrel("fin"), 1, 1);
    ball([x + s * 0.03, y1 + 0.05, 6.55], 0.07, "#ffffff", s > 0 ? KM.GREEN : KM.RED, 8);
  }
  const R: Vec3 = [-0.48, 3.36, 8.1];
  ball([-0.06, 3.36, 8.06], 0.17, STEEL, MAT.ALUMINUM, near ? 12 : 7);
  strut([-0.1, 3.36, 8.1], R, 0.06, STEEL, 6);
  strut([0, 3.4, 8.1], [0, 3.72, 8.14], 0.02, DARK, 4);
  ball([0, 3.76, 8.14], 0.075, "#ffffff", KM.STROBE, 8);
  pipe([low(7.5), [0, 2.24, 7.86], [0, 2.02, 8.3], [0, 2.12, 8.72]], 0.036, DARK);
  k.turnFrom(R, TURN.TAIL);
  drum([R[0] - 0.02, R[1], R[2]], 0.1, 0.12, DARK, MAT.ALUMINUM, 0, Math.PI / 2, 10);
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * Math.PI * 2;
    for (const [r, l, c] of [[0.56, 0.86, "#2a2c36"], [1.045, 0.11, CREAM], [1.125, 0.05, RED]] as const) a.add(new T.BoxGeometry(0.03, 0.17, l), ink(c), slot(KM.BLADE), R[0], R[1] + Math.sin(t) * r, R[2] + Math.cos(t) * r, -t);
  }
  k.still();

  // ---- Mast and swash plate.
  limb([[[0, 3.32, 0], 0.4], [[0, 3.46, 0], 0.34], [[0, 3.62, 0], 0.2], [[0, 3.7, 0], 0.13]], CREAM, MAT.ALUMINUM, near ? 14 : 7);
  strut([0, 3.6, 0], [0, 4.1, 0], 0.075, STEEL, near ? 8 : 5);
  if (near) {
    drum([0, 3.84, 0], 0.25, 0.05, STEEL, MAT.ALUMINUM, Math.PI / 2, 0, 16);
    drum([0, 3.9, 0], 0.21, 0.04, DARK, MAT.ALUMINUM, Math.PI / 2, 0, 16);
    for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2 + 0.6; strut([Math.sin(t) * 0.23, 3.42, Math.cos(t) * 0.23], [Math.sin(t) * 0.23, 3.83, Math.cos(t) * 0.23], 0.022, BRASS, 4); }
  }
  // ---- Nose: the landing lamp, a probe for the wind and a whip aerial.
  drum([0, 0.93, -2.62], 0.15, 0.16, DARK, MAT.PAINT_SATIN, 0.36, 0, near ? 14 : 8, 0.1);
  drum([0, 0.902, -2.695], 0.13, 0.03, "#ffffff", KM.LAMP, 0.36, 0, near ? 14 : 8);
  strut([0, 0.95, -2.55], [0, 1.12, -2.2], 0.035, DARK, 5);
  if (!near) { a.box(0, 1.9, -0.7, 1.9, 0.8, 0.5, ink("#5a2f2a"), MAT.LEATHER); return { body: a.build(false), glass: null }; }
  strut([0.5, 1.36, -2.92], [0.5, 1.34, -3.38], 0.016, STEEL, 5);
  strut([-0.7, 3.3, 0.2], [-0.95, 4.0, 0.75], 0.012, DARK, 3);
  for (const s of sides) { strut(onBubble(s * 104, -10, 0.03), onBubble(s * 112, -10, 0.03), 0.02, BRASS, 5); for (const h of [-26, 30]) ball(onBubble(s * 91, h, 0.02), 0.04, BRASS, MAT.CHROME, 6); }

  // ---- A stretcher basket on the left, with a blanket strapped in.
  {
    const X = -1.86, Y = 1.2, loop = (y: number, w: number, l: number) => { const row: Vec3[] = []; for (let i = 0; i <= 20; i++) { const t = (i / 20) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t); row.push([X + Math.sign(c) * Math.abs(c) ** 0.5 * w, y, -0.18 + Math.sign(q) * Math.abs(q) ** 0.4 * l]); } return row; };
    const top = loop(Y, 0.33, 1.12), foot = loop(Y - 0.24, 0.25, 1.02);
    limb(top.map((p) => [p, 0.034] as const), GOLD, KM.STRUT, 5);
    limb(foot.map((p) => [p, 0.022] as const), GOLD, KM.STRUT, 4);
    for (let i = 0; i < 20; i += 1) strut(top[i]!, foot[i]!, 0.013, GOLD, 3);
    a.quad([X - 0.24, Y - 0.23, -1.15], [X - 0.24, Y - 0.23, 0.8], [X + 0.24, Y - 0.23, 0.8], [X + 0.24, Y - 0.23, -1.15], ink("#8a5a34"), slot(KM.JUTE));
    limb([[[X, Y - 0.06, -0.62], 0.04], [[X, Y - 0.06, -0.6], 0.2], [[X, Y - 0.05, 0.1], 0.22], [[X, Y - 0.06, 0.72], 0.2], [[X, Y - 0.06, 0.74], 0.04]], "#dc6a2a", KM.CLOTH, 12, 0.72);
    limb([[[X - 0.2, Y - 0.05, -0.92], 0.02], [[X - 0.18, Y - 0.05, -0.92], 0.12], [[X + 0.18, Y - 0.05, -0.92], 0.12], [[X + 0.2, Y - 0.05, -0.92], 0.02]], CREAM, KM.CLOTH, 10);
    for (const z of [-0.36, 0.05, 0.46]) limb(span(-90, 90, 30).map((t) => [[X + Math.sin(t * D) * 0.3, Y - 0.05 + Math.cos(t * D) * 0.175, z] as Vec3, 0.022] as const), DARK, KM.STRUT, 4);
    for (const z of [-0.95, 0.55]) { strut([X + 0.3, Y, z], [-1.3, 1.36, z], 0.026, DARK, 4); strut([X + 0.22, Y - 0.24, z], [-1.0, 0.72, z < 0 ? -1.5 : 0.95], 0.026, DARK, 4); }
  }

  // ---- What you see through the glass: two seats, the dials, and whoever flies it.
  a.quad([-1.0, 1.28, 0.33], [1.0, 1.28, 0.33], [1.0, 1.28, -2.05], [-1.0, 1.28, -2.05], ink("#5c4636"), slot(KM.WOOD));
  for (const x of [-0.45, 0.37]) { a.chamferBox(x, 1.6, -0.98, 0.6, 0.16, 0.6, 0.05, ink("#7a2a2a"), MAT.LEATHER); a.chamferBox(x, 2.0, -0.62, 0.6, 0.86, 0.14, 0.05, ink("#7a2a2a"), MAT.LEATHER, 0.16); }
  a.chamferBox(-0.1, 1.86, -2.36, 0.86, 0.6, 0.18, 0.05, ink(TEAL), MAT.PAINT_SATIN, -0.22);
  a.box(-0.1, 1.5, -2.38, 0.36, 0.5, 0.2, ink(RED), MAT.PAINT_SATIN);
  limb([[[-0.45, 1.68, -0.9], 0.1], [[-0.45, 1.74, -0.9], 0.21], [[-0.45, 2.05, -0.86], 0.22], [[-0.45, 2.2, -0.86], 0.1]], "#7f8432", KM.JUTE, 9);
  {
    const x = 0.37;
    limb([[[x, 1.66, -0.9], 0.2], [[x, 1.95, -0.88], 0.21], [[x, 2.2, -0.9], 0.2], [[x, 2.32, -0.94], 0.09]], "#ffffff", KM.SLEEVE, 9);
    for (const s of sides) { limb([[[x + s * 0.2, 2.24, -0.92], 0.085], [[x + s * 0.32, 1.96, -1.05], 0.075], [[x + (s > 0 ? 0.12 : -0.42), 1.96, s > 0 ? -1.8 : -1.62], 0.05]], "#ffffff", KM.SLEEVE, 7); ball([x + (s > 0 ? 0.1 : -0.44), 1.97, s > 0 ? -1.88 : -1.7], 0.06, "#ffffff", KM.SKIN, 7); limb([[[x + s * 0.12, 1.72, -1.05], 0.1], [[x + s * 0.18, 1.76, -1.72], 0.08], [[x + s * 0.16, 1.36, -2.0], 0.06]], "#d9c7a0", KM.CLOTH, 7); }
    ball([x, 2.52, -1.06], 0.13, "#ffffff", KM.SKIN, 10, 0.9, 1.1, 1);
    // A cream flying helmet with a crimson band and dark goggles.
    ball([x, 2.58, -1.02], 0.165, CREAM, MAT.PAINT_SATIN, 12, 0.95, 0.95, 1.05);
    limb([[[x - 0.13, 2.53, -1.13], 0.02], [[x - 0.07, 2.53, -1.2], 0.045], [[x + 0.07, 2.53, -1.2], 0.045], [[x + 0.13, 2.53, -1.13], 0.02]], DARK, MAT.RUBBER, 7);
    limb(span(0, 180, 30).map((t) => [[x, 2.58 + Math.sin(t * D) * 0.16, -1.02 + Math.cos(t * D) * 0.172] as Vec3, 0.022] as const), RED, KM.STRUT, 4);
  }
  return { body: a.build(), glass: pane.build() };
}

/** Three blades on a hinged head. They droop a little when they rest. The middle of the head is the origin. */
export function planRotor(near = true): T.BufferGeometry {
  const a = new CarAssembler(), { strut, drum, still } = tools(a);
  still();
  a.livery = 0;
  drum([0, 0.02, 0], 0.27, 0.12, DARK, MAT.ALUMINUM, Math.PI / 2, 0, near ? 14 : 7, 0.24);
  if (near) { drum([0, 0.12, 0], 0.13, 0.12, RED, MAT.PAINT_GLOSS, Math.PI / 2, 0, 12, 0.06); }
  const drop = (r: number) => -0.3 * Math.max(0, (r - 1) / 6.2) ** 2;
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t), put = (x: number, y: number, r: number): Vec3 => [s * r + c * x, y, c * r - s * x];
    strut(put(0, 0.02, 0.2), put(0, 0.02, 0.92), 0.062, STEEL, near ? 7 : 4);
    if (near) {
      for (const x of [-0.11, 0.11]) strut(put(x, 0.02, 0.36), put(x, 0.02, 0.8), 0.022, BRASS, 4);
      // A steadying bar from each blade to the next, as on the real thing.
      const u = t + (Math.PI * 2) / 3;
      strut(put(-0.06, 0.08, 0.72), [Math.sin(u) * 0.72, 0.08, Math.cos(u) * 0.72], 0.014, STEEL, 4);
      strut([Math.sin(t) * 0.21, -0.25, Math.cos(t) * 0.21], put(0.14, 0.0, 0.55), 0.016, BRASS, 4);
    }
    // The blade: a thin wing with a painted root and tip.
    for (const [r0, r1, colour, cuts] of [[0.86, 1.25, GOLD, 1], [1.25, 6.3, "#2d2f3a", near ? 6 : 3], [6.3, 6.62, CREAM, 1], [6.62, 6.9, RED, 1], [6.9, 7.2, GOLD, 1]] as const) {
      const cut = span(r0, r1, (r1 - r0) / cuts), w = (r: number) => Math.min(0.21, 0.09 + (r - 0.86) * 0.4);
      // Nose of the wing, its back, its tail edge, and underneath.
      a.patch(cut.map((r) => { const y = 0.02 + drop(r), W = w(r); return [put(W, y, r), put(W * 0.5, y + 0.035, r), put(-W, y + 0.004, r), put(W * 0.4, y - 0.022, r), put(W, y, r)]; }), ink(colour), slot(KM.BLADE), { creaseDeg: 25 });
    }
    a.patch([[put(0.21, 0.02 + drop(7.2), 7.2), put(0.1, 0.055 + drop(7.2), 7.2)], [put(0.08, drop(7.2), 7.2), put(-0.21, 0.024 + drop(7.2), 7.2)]], ink(GOLD), slot(KM.BLADE));
  }
  return a.build(near);
}

export type CockpitPlan = {
  geometry: T.BufferGeometry; pane: T.BufferGeometry;
  /** The way the dials look. Needles turn about it. */
  face: Vec3; lamp: Vec3;
};
/** The eye of the camera in the cockpit view, see Aviation.tsx. */
export const EYE: Vec3 = [0.37, 2.51, -1.31];
/** First and last angle of the needles that start at half past seven. */
export const NEEDLE = [0, -SWEEP] as const;

/** Everything round the pilot. */
export function planCockpit(): CockpitPlan {
  const a = new CarAssembler(), k = tools(a), { strut, ball, drum, hoop, limb, pipe, drape, picture, shell, turnFrom, still } = k, sides = [-1, 1];
  a.livery = 0;

  // ---- The cage, seen from inside: teal tubes, the waist rail in mustard, brass clips where they cross.
  const line = (turns: number[], highs: number[], r: number, c: string) => limb((turns.length > 1 ? turns.map((t) => onBubble(t, highs[0]!, -0.04)) : highs.map((h) => onBubble(turns[0]!, h, -0.04))).map((p) => [p, r] as const), c, KM.STRUT, 6);
  for (const s of sides) {
    line([s * POST], span(CHIN, 86, 9), 0.03, TEAL);
    line([s * 90], span(WAIST, 90, 12), 0.036, TEAL);
    line([s * 135], span(CHIN, 90, 16), 0.045, TEAL);
    for (const h of [ROOF, WAIST]) for (const t of [POST, 90]) ball(onBubble(s * t, h, -0.05), 0.05, BRASS, KM.RING, 8, 1, 0.8, 1);
  }
  line([0], span(ROOF, 86, 10), 0.024, TEAL);
  line([0], span(CHIN, WAIST, 9), 0.024, TEAL);
  line(span(-135, 135, 11.25), [ROOF], 0.032, TEAL);
  line(span(-135, 135, 11.25), [WAIST], 0.036, GOLD);
  line(span(-POST, POST, 9), [CHIN], 0.036, TEAL);
  // The rubber lip the glass sits in, a dark line just outside every rail.
  for (const h of [ROOF, WAIST]) limb(span(-135, 135, 11.25).map((t) => [onBubble(t, h, 0.0), 0.022] as const), DARK, KM.STRUT, 4);

  // ---- Below the waist: doors, floor, and the wall behind.
  for (const s of sides) {
    const run = (x: number, y: number, by: number) => (s > 0 ? span(x, y, by) : span(-y, -x, by));
    shell(run(POST, 135, 7.5), span(-90, WAIST, 9), RED, MAT.PAINT_SATIN);
    drape((u, v) => onBubble(s * (92 + u * 41), -44 + v * 20, -0.02), art("border", 1), 2, 2);
    strut(onBubble(s * 100, -23, -0.05), onBubble(s * 112, -23, -0.05), 0.016, BRASS, 12, MAT.CHROME);
    shell(run(90, 135, 9), span(ROOF, 90, 7), "#7a1f3d", MAT.FABRIC, -0.03);
    // The front of the soft roof carries a fringe.
    for (let i = 0; i < 6; i++) { const p = onBubble(s * 91, 40 + i * 8, -0.09), c = ["#c4302b", "#e8a62c", "#1c7a74", "#f1dfb6"][i % 4]!; turnFrom(p, TURN.FRINGE); strut([p[0], p[1] - 0.05, p[2]], p, 0.004, "#f1dfb6", 3, KM.WOOL); ball([p[0], p[1] - 0.075, p[2]], 0.028, c, KM.WOOL, 6); }
    still();
  }
  shell(span(-POST, POST, 11), span(-90, CHIN, 9), "#174a55", MAT.PAINT_SATIN);
  a.quad([-1.05, 1.28, 0.33], [1.05, 1.28, 0.33], [1.05, 1.28, -2.12], [-1.05, 1.28, -2.12], ink("#7a5638"), slot(KM.WOOD));
  for (let i = 0; i < 7; i++) a.box(-0.9 + i * 0.3, 1.287, -0.9, 0.018, 0.012, 2.4, ink(DARK), MAT.RUBBER);
  a.patch(span(-90, 90, 10).map((h) => [onBubble(-135, h, -0.02), onBubble(135, h, -0.02)]), ink(CREAM), MAT.FABRIC, { creaseDeg: 20 });
  for (const x of [-0.52, 0.52]) picture([x, 2.3, 0.33], 1.0, 1.0, onKestrel("quilt"), 0, Math.PI);
  // On the wall: a green tin of bandages, a coil of rope, a flask, a spare headset.
  a.chamferBox(0, 1.72, 0.22, 0.44, 0.3, 0.2, 0.03, ink("#1f6e48"), MAT.PAINT_SATIN);
  picture([0, 1.72, 0.117], 0.2, 0.2, art("tile", 3), 0, Math.PI);
  for (const r of [0.125, 0.16]) hoop([-0.95, 1.95, 0.24], r, 0.019, "#dcc48c", KM.JUTE, 0, 0, 12, 4);
  strut([0.92, 1.5, 0.2], [0.92, 1.8, 0.2], 0.055, RED, 14, MAT.PAINT_GLOSS); drum([0.92, 1.83, 0.2], 0.042, 0.07, STEEL, MAT.ALUMINUM, Math.PI / 2, 0, 8);

  // ---- Seats, with a woven cover on the empty one.
  const seat = (x: number) => {
    a.chamferBox(x, 1.58, -0.98, 0.62, 0.2, 0.66, 0.06, ink("#8c2f2a"), MAT.LEATHER, 0.06);
    a.chamferBox(x, 2.0, -0.55, 0.62, 0.95, 0.16, 0.06, ink("#8c2f2a"), MAT.LEATHER, 0.14);
    for (let i = 1; i < 6; i++) { a.box(x - 0.31 + i * 0.103, 2.0, -0.638, 0.01, 0.8, 0.012, ink("#e3c690"), MAT.LEATHER, 0.14); a.box(x - 0.31 + i * 0.103, 1.683, -0.98, 0.01, 0.01, 0.58, ink("#e3c690"), MAT.LEATHER, 0.06); }
    for (const e of sides) { strut([x + e * 0.26, 1.3, -1.25], [x + e * 0.26, 1.5, -1.2], 0.02, STEEL, 6); pipe([[x + e * 0.2, 2.44, -0.56], [x + e * 0.2, 2.2, -0.68], [x + e * 0.17, 1.72, -0.86]], 0.022, "#d9b35a", KM.STRUT, 5, 2); }
  };
  seat(-0.45); seat(0.37);
  picture([-0.45, 1.7, -1.02], 0.5, 0.5, onKestrel("quilt"), Math.PI / 2 - 0.05);
  // A pack of blankets rides on it, tied with rope.
  limb([[[-0.72, 1.83, -0.92], 0.03], [[-0.7, 1.83, -0.92], 0.12], [[-0.2, 1.83, -0.92], 0.12], [[-0.18, 1.83, -0.92], 0.03]], "#dc6a2a", KM.CLOTH, 10);
  for (const x of [-0.6, -0.3]) hoop([x, 1.83, -0.92], 0.124, 0.012, "#dcc48c", KM.JUTE, 0, Math.PI / 2, 14, 5);

  // ---- The dials: six round ones on a painted board, on a narrow foot, so there is glass on both sides of it.
  const LEAN = 0.3, YAW = 0.11, P: Vec3 = [-0.17, 1.955, -2.27], turned = new T.Matrix4().makeRotationFromEuler(new T.Euler(-LEAN, YAW, 0, "YXZ"));
  const on = (x: number, y: number, out = 0): Vec3 => { const v = new T.Vector3(x, y, out).applyMatrix4(turned); return [P[0] + v.x, P[1] + v.y, P[2] + v.z]; };
  const wide = 0.43, tall = 0.285, corner = 0.13, edge: [number, number][] = [];
  for (const [cx, cy, from] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]] as const) for (let i = 0; i <= 6; i++) { const t = (from + i * 15) * D; edge.push([cx * (wide - corner) + Math.cos(t) * corner, cy * (tall - corner) + Math.sin(t) * corner]); }
  edge.push(edge[0]!);
  const loop = (grow: number, out: number) => edge.map(([x, y]) => on(x * (1 + grow / wide), y * (1 + grow / tall), out));
  a.patch([loop(0, 0), edge.map(() => on(0, 0, 0))], ink("#1f5f5f"), MAT.PAINT_MATTE, { creaseDeg: null });
  a.patch([loop(0.0, 0.0), loop(0.002, 0.03), loop(0.028, 0.03), loop(0.03, 0.0)], ink(GOLD), MAT.PAINT_GLOSS, { creaseDeg: 25 });
  a.patch([loop(0.03, 0.02), loop(0.03, -0.18), loop(-0.1, -0.24)], ink(RED), MAT.PAINT_GLOSS, { creaseDeg: 25 });
  // Roses in the corners, a rivet at each end, a row of small lamps along the foot.
  for (const x of [-1, 1]) for (const y of [-1, 1]) drum(on(x * 0.39, y * 0.01, 0.008), 0.011, 0.012, BRASS, MAT.CHROME, -LEAN, YAW, 14);
  const dial = (x: number, y: number, r: number, name: "speed" | "height" | "rotor" | "climb") => { picture(on(x, y, 0.004), r * 2, r * 2, onKestrel(name, true), LEAN, YAW); hoop(on(x, y, 0.012), r, 0.009, BRASS, KM.RING, -LEAN, YAW, 22, 4); };
  const needle = (x: number, y: number, role: number, r: number, from: number, thick: number, out: number) => {
    turnFrom(on(x, y, out), role);
    const way = (d: number): Vec3 => on(x + Math.cos(from) * d, y + Math.sin(from) * d, out), side = (d: number, w: number): Vec3 => on(x + Math.cos(from) * d - Math.sin(from) * w, y + Math.sin(from) * d + Math.cos(from) * w, out);
    a.patch([[side(-r * 0.24, thick), side(-r * 0.24, -thick)], [side(r * 0.5, thick), side(r * 0.5, -thick)], [way(r), way(r)]], ink("#e2512c"), slot(KM.NEEDLE), { creaseDeg: null });
    drum(on(x, y, out + 0.002), r * 0.15, 0.01, DARK, MAT.PLASTIC, -LEAN, YAW, 14);
    still();
  };
  const C = [-0.268, 0, 0.268], hi = 0.132, lo = -0.132, r = 0.122, start = -Math.PI * 0.75, top = Math.PI / 2;
  dial(C[0]!, hi, r, "speed"); needle(C[0]!, hi, TURN.SPEED, r * 0.8, start, 0.006, 0.014);
  dial(C[2]!, hi, r, "height"); needle(C[2]!, hi, TURN.SHORT, r * 0.5, top, 0.009, 0.012); needle(C[2]!, hi, TURN.LONG, r * 0.84, top, 0.005, 0.018);
  dial(C[0]!, lo, r, "rotor"); needle(C[0]!, lo, TURN.ROTOR, r * 0.8, start, 0.006, 0.014);
  dial(C[2]!, lo, r, "climb"); needle(C[2]!, lo, TURN.CLIMB, r * 0.8, Math.PI, 0.006, 0.014);
  // Sky and earth, which the shader keeps level.
  picture(on(C[1]!, hi, 0.004), r * 2, r * 2, [0, 0, 1, 1], LEAN, YAW, 0, KM.HORIZON); hoop(on(C[1]!, hi, 0.012), r, 0.011, CREAM, KM.STRUT, -LEAN, YAW, 22, 4);
  // The compass card, with a small helicopter painted on the glass over it.
  turnFrom(on(C[1]!, lo, 0.004), TURN.CARD); picture(on(C[1]!, lo, 0.004), r * 1.96, r * 1.96, onKestrel("heading", true), LEAN, YAW); still();
  hoop(on(C[1]!, lo, 0.012), r, 0.011, BRASS, KM.RING, -LEAN, YAW, 22, 4);
  for (const [x, y, w, h] of [[0, 0.004, 0.012, 0.075], [0, 0.012, 0.062, 0.009], [0, -0.03, 0.026, 0.007], [0, r * 0.86, 0.012, 0.03]] as const) { const p = on(C[1]! + x, lo + y, 0.012); a.add(new T.BoxGeometry(w, h, 0.004), ink("#ff8a3a"), slot(KM.NEEDLE), ...p, -LEAN, YAW); }
  // A shade over the board, edged with the painter's teeth and a fringe.
  const brow = (x: number, out: number, y = tall + 0.035): Vec3 => on(x, y - (x / wide) ** 2 * 0.035, out);
  a.patch([-0.18, 0.0, 0.1].map((o) => span(-0.41, 0.41, 0.082).map((x) => brow(x, o))), ink("#7a1f3d"), MAT.LEATHER, { creaseDeg: 30 });
  drape((u, v) => brow(-0.41 + u * 0.82, 0.102, tall + 0.008 + v * 0.034), slice(onKestrel("strap"), 0, 0.75), 8, 1);
  for (let i = 0; i < 17; i++) { const p = brow(-0.4 + i * 0.05, 0.1, tall + 0.01); turnFrom(p, TURN.FRINGE); strut([p[0], p[1] - 0.03, p[2]], p, 0.008, i % 2 ? GOLD : CREAM, 6, KM.WOOL, 0.003); }
  still();
  // The foot of the board, with levers for the engine.
  a.chamferBox(P[0] - 0.02, 1.5, -2.4, 0.38, 0.52, 0.26, 0.04, ink(RED), MAT.PAINT_GLOSS, 0, YAW);
  picture([P[0] + 0.007, 1.5, -2.262], 0.26, 0.26, art("tile", 0), 0, YAW);
  for (const [i, c] of [RED, GOLD, CREAM].entries()) { const p = on(-0.12 + i * 0.12, -tall - 0.05, 0.03); strut([p[0], p[1] - 0.02, p[2] - 0.03], [p[0], p[1] + 0.02, p[2] + 0.06], 0.008, STEEL, 6); ball([p[0], p[1] + 0.025, p[2] + 0.065], 0.02, c, KM.BEAD, 8); }

  // ---- The floating compass on top.
  {
    const c = brow(0, -0.04), y = c[1] + 0.075;
    drum([c[0], c[1] + 0.01, c[2]], 0.05, 0.03, BRASS, MAT.CHROME, Math.PI / 2, 0, 14);
    hoop([c[0], y, c[2]], 0.072, 0.009, DARK, KM.STRUT, 0, 0.35, 20, 5);
    turnFrom([c[0], y, c[2]], TURN.BALL);
    drape((u, v) => { const t = u * Math.PI * 2; return [c[0] + Math.sin(t) * 0.06, y - 0.032 + v * 0.064, c[2] + Math.cos(t) * 0.06]; }, onKestrel("ball", true), 14, 1);
    still();
    ball([c[0], y + 0.03, c[2]], 0.062, DARK, KM.STRUT, 12, 1, 0.45, 1); ball([c[0], y - 0.03, c[2]], 0.062, DARK, KM.STRUT, 12, 1, 0.45, 1);
  }

  // ---- Stick, lever, pedals. Every one is held or stood on by the pilot.
  const white = "#ffffff";
  /** A hand closed round a bar, its sleeve running to the elbow. `along` points from the little finger to the thumb. */
  const hand = (G: T.Vector3, out: T.Vector3, along: T.Vector3, n: T.Vector3, tube: number, elbow: T.Vector3, watch: boolean) => {
    const at = (o: number, l: number, h: number) => G.clone().addScaledVector(out, o).addScaledVector(along, l).addScaledVector(n, h);
    const wrist = at(0.075, -0.1, 0.075), dir = elbow.clone().sub(wrist).normalize();
    limb([[at(0.044, 0.075, tube + 0.004), 0.004], [at(0.044, 0.066, tube + 0.006), 0.026], [at(0.046, 0.03, tube + 0.016), 0.044], [at(0.052, -0.02, tube + 0.022), 0.052], [at(0.062, -0.07, tube + 0.034), 0.047], [wrist, 0.04], [wrist.clone().addScaledVector(dir, 0.1), 0.04]], white, KM.SKIN, 14);
    for (let i = 0; i < 4; i++) {
      const l = 0.072 - i * 0.039, q = (i === 3 ? 0.0175 : 0.0205) * 1.05, e = i === 3 ? 0.008 : 0;
      limb([[at(0.05, l - 0.012, tube + 0.022), q * 0.5], [at(0.083 - e, l, tube + 0.012), q * 1.08], [at(0.082 - e, l + 0.004, -0.008), q * 1.08], [at(0.05, l + 0.008, -tube - 0.02), q], [at(-0.01, l + 0.01, -tube - 0.02), q], [at(-0.044, l + 0.012, -tube + 0.002), q * 0.92], [at(-0.05, l + 0.012, -tube + 0.02), q * 0.55], [at(-0.05, l + 0.012, -tube + 0.026), 0.002]], white, KM.SKIN, 8);
    }
    limb([[at(0.05, -0.05, tube + 0.05), 0.012], [at(0.032, -0.025, tube + 0.044), 0.03], [at(0.006, 0.03, tube + 0.034), 0.0265], [at(-0.006, 0.075, tube + 0.022), 0.0235], [at(-0.002, 0.115, tube + 0.016), 0.019], [at(0.002, 0.134, tube + 0.013), 0.011], [at(0.003, 0.14, tube + 0.012), 0.002]], white, KM.SKIN, 12);
    limb([[at(-0.001, 0.1, tube + 0.031), 0.003], [at(0, 0.106, tube + 0.031), 0.0095], [at(0.001, 0.122, tube + 0.027), 0.0085], [at(0.002, 0.128, tube + 0.025), 0.002]], "#ffe9dc", KM.SKIN, 6);
    const arm = (d: number, r: number): [T.Vector3, number] => [wrist.clone().addScaledVector(dir, d), r];
    limb([arm(0.075, 0.052), arm(0.07, 0.064), arm(0.12, 0.066), arm(0.125, 0.056)], "#e9d9b2", KM.SLEEVE, 14);
    limb([arm(0.118, 0.06), arm(0.15, 0.076), arm(0.2, 0.069), arm(0.25, 0.086), arm(0.31, 0.078), arm(0.42, 0.098), arm(0.7, 0.11)], white, KM.SLEEVE, 14);
    if (watch) limb([arm(0.052, 0.043), arm(0.056, 0.05), arm(0.076, 0.05), arm(0.08, 0.043)], "#c9ccc8", KM.RING, 12);
  };
  const grips: { at: T.Vector3; role: number }[] = [];
  const S: Vec3 = [0.4, 1.3, -1.7], tip: Vec3 = [0.5, 2.09, -2.02], G = v3([0.488, 2.0, -2.03]), axis = v3(tip).sub(v3([0.478, 1.9, -2.045])).normalize();
  strut([S[0], S[1] - 0.02, S[2]], [S[0], S[1] + 0.09, S[2] - 0.03], 0.08, DARK, 16, MAT.RUBBER, 0.035);
  turnFrom(S, TURN.STICK);
  pipe([S, [0.41, 1.5, -1.85], [0.44, 1.72, -2.0], [0.478, 1.9, -2.045]], 0.017, STEEL, KM.STRUT, 7, 4);
  strut([0.478, 1.9, -2.045], tip, 0.03, DARK, 16, MAT.RUBBER, 0.033);
  ball(tip, 0.034, DARK, MAT.RUBBER, 14); drum([tip[0], tip[1] + 0.03, tip[2] + 0.012], 0.013, 0.02, "#e2512c", MAT.PLASTIC, -Math.PI / 2 + 0.3, 0, 12);
  {
    const out = v3([1, 0, 0.1]).addScaledVector(axis, -axis.x).normalize(), n = new T.Vector3().crossVectors(out, axis).normalize();
    grips.push({ at: G, role: TURN.STICK });
    hand(G, out, axis, n, 0.031, v3([0.98, 1.72, -1.16]), false);
  }
  still();
  const Q: Vec3 = [-0.06, 1.42, -0.75], end: Vec3 = [-0.33, 1.955, -1.93], lever = v3(end).sub(v3(Q)).normalize();
  strut([Q[0], 1.29, Q[2]], [Q[0], 1.45, Q[2]], 0.05, DARK, 14, MAT.RUBBER);
  turnFrom(Q, TURN.LEVER);
  strut(Q, end, 0.02, STEEL, 8);
  { const p = v3(end).addScaledVector(lever, -0.24); strut([p.x, p.y, p.z], end, 0.03, "#7a2a2a", 16, MAT.LEATHER); hoop(end, 0.032, 0.008, BRASS, KM.RING, 0.42, 0, 14, 5); }
  {
    const L = v3(end).addScaledVector(lever, -0.13), out = v3([-1, 0, 0]).addScaledVector(lever, lever.x).normalize(), n = new T.Vector3().crossVectors(lever, out).normalize();
    grips.push({ at: L, role: TURN.LEVER });
    hand(L, out, lever, n, 0.03, v3([-0.3, 1.72, -0.95]), true);
  }
  still();
  // Legs in loose cotton, boots on the pedals, and a board with the map strapped to the left knee.
  for (const s of sides) {
    const x = 0.37 + s * 0.15, foot: Vec3 = [x, 1.42, -2.34];
    limb([[[0.37 + s * 0.11, 1.74, -0.95], 0.13], [[x, 1.76, -1.3], 0.12], [[x + s * 0.03, 1.76, -1.66], 0.105], [[x + s * 0.02, 1.68, -1.83], 0.095], [[x, 1.5, -2.02], 0.085], [[x, 1.4, -2.15], 0.08]], "#e9dcc0", KM.CLOTH, 10);
    turnFrom([x, 1.32, -2.3], s < 0 ? TURN.LEFT : TURN.RIGHT);
    limb([[[x, 1.36, -2.1], 0.05], [[x, 1.37, -2.16], 0.066], [[x, 1.42, -2.28], 0.06], [[x, 1.49, -2.38], 0.045], [[x, 1.52, -2.42], 0.015]], "#6b3f28", KM.CLOTH, 9);
    a.box(foot[0], foot[1] + 0.03, foot[2] - 0.1, 0.17, 0.2, 0.025, ink(DARK), MAT.RUBBER, 0.6);
    strut([x, 1.3, -2.5], [x, 1.44, -2.46], 0.016, STEEL, 5);
    still();
  }
  a.box(0.17, 1.885, -1.55, 0.27, 0.014, 0.33, ink("#6b3f28"), slot(KM.WOOD), 0.06);
  picture([0.17, 1.8945, -1.55], 0.24, 0.3, onKestrel("map"), Math.PI / 2 - 0.06);
  strut([0.08, 1.905, -1.41], [0.26, 1.905, -1.41], 0.012, STEEL, 6);
  strut([0.31, 1.9, -1.68], [0.33, 1.9, -1.5], 0.0065, "#e2a532", 5, KM.BEAD);

  // ---- What hangs: jasmine on the left, a blue bead against envy and a brass amulet on the right.
  {
    const h = onBubble(-27, ROOF, -0.085), y = h[1] - 0.035;
    turnFrom([h[0], y, h[2]], TURN.GARLAND);
    const long = 0.26, w = 0.105;
    for (let i = 0; i <= 22; i++) { const t = (i / 22) * Math.PI; ball([h[0] - Math.cos(t) * w * (0.5 + 0.5 * Math.sin(t)), y - Math.sin(t) * long, h[2] + (i % 2) * 0.014], i % 2 ? 0.023 : 0.019, i % 5 === 2 ? "#e9d9a4" : "#fbf3dd", KM.WOOL, 5); }
    for (let i = 0; i < 5; i++) { const t = (i / 5) * 6.283; ball([h[0] + Math.cos(t) * 0.027, y - long - 0.03 + Math.sin(t) * 0.027, h[2] + 0.014], 0.028, "#c22b34", KM.WOOL, 7); }
    ball([h[0], y - long - 0.03, h[2] + 0.036], 0.019, "#e6584f", KM.WOOL, 8);
    strut([h[0], y - long - 0.15, h[2]], [h[0], y - long - 0.05, h[2]], 0.026, "#e2a532", 9, KM.WOOL, 0.008);
    const c = onBubble(58, ROOF, -0.09), d = c[1] - 0.03;
    turnFrom([c[0], d, c[2]], TURN.CHARM);
    strut([c[0], d - 0.13, c[2]], [c[0], d, c[2]], 0.004, RED, 4, KM.WOOL);
    for (const [q, col, rr] of [[0.03, GOLD, 0.011], [0.055, RED, 0.011], [0.08, GOLD, 0.011]] as const) ball([c[0], d - q, c[2]], rr, col, KM.BEAD, 6);
    ball([c[0], d - 0.155, c[2]], 0.042, "#24509c", KM.BEAD, 14, 1, 1, 0.5, 0, -0.5); ball([c[0] - 0.008, d - 0.155, c[2] + 0.014], 0.025, "#fbf3dd", KM.BEAD, 12, 1, 1, 0.45, 0, -0.5); ball([c[0] - 0.013, d - 0.155, c[2] + 0.024], 0.012, "#17181d", KM.BEAD, 9, 1, 1, 0.5, 0, -0.5);
    strut([c[0], d - 0.25, c[2]], [c[0], d - 0.2, c[2]], 0.017, BRASS, 8, KM.RING);
    strut([c[0], d - 0.33, c[2]], [c[0], d - 0.255, c[2]], 0.017, RED, 8, KM.WOOL, 0.006);
    still();
  }
  // The painter's teeth along the roof rail, from door to door.
  for (const s of sides) drape((u, v) => onBubble(s * (POST + 3 + u * 40), ROOF + 1.2 + v * 3.4, -0.03), slice(onKestrel("strap"), 0, 0.6), 5, 1);

  // ---- Outside, just in view through the glass by your feet: the toes of the skids.
  for (const s of sides) limb([[[s * 1.39, 0.56, -2.8], 0.045], [[s * 1.39, 0.27, -2.6], 0.07], [[s * 1.39, 0.12, -2.28], 0.08], [[s * 1.39, 0.1, 0], 0.08]], DARK, KM.STRUT, 7);
  for (const s of sides) limb([[[s * 1.39, 0.12, -1.5], 0.062], [[s * 1.3, 0.42, -1.5], 0.06], [[s * 1.0, 0.68, -1.5], 0.06]], RED, KM.STRUT, 7);

  const geometry = a.build();
  // Sleeves give way towards the elbow, so an arm bends and never tears loose.
  const hub = geometry.getAttribute("hub"), part = geometry.getAttribute("part"), pos = geometry.getAttribute("position"), q = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const m = Math.round(part.getX(i)) % 32, w = Math.round(hub.getW(i));
    if (m !== KM.SLEEVE && m !== KM.SKIN && !(m === MAT.CHROME && w === TURN.LEVER)) continue;
    const grip = grips.find((g) => g.role === w);
    if (!grip) continue;
    const keep = 1 - T.MathUtils.smoothstep(q.fromBufferAttribute(pos, i).distanceTo(grip.at), 0.16, 0.8);
    if (keep < 0.995) hub.setW(i, w + Math.max(0.006, 0.98 * keep));
  }

  // The glass itself, for the rain. Flat coordinates in units of length.
  const p: number[] = [], uv: number[] = [];
  for (const [ts, hs] of [[span(-135, 135, 9), span(WAIST, ROOF, 9)], [span(-90, 90, 9), span(ROOF, 87, 9)], [span(-POST, POST, 9), span(CHIN, WAIST, 9)]] as const)
    for (let j = 0; j + 1 < hs.length; j++) for (let i = 0; i + 1 < ts.length; i++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) { const t = ts[i + x]!, h = hs[j + y]!; p.push(...onBubble(t, h, -0.005)); uv.push(t * 0.034, h * 0.026); }
  const pane = new T.BufferGeometry();
  pane.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  pane.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const face = new T.Vector3(0, 0, 1).applyMatrix4(turned);
  return { geometry, pane, face: [face.x, face.y, face.z], lamp: on(0, 0, 0.1) };
}
