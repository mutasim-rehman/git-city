import * as T from "three";
import { seen } from "@/ink/palette";
import { MAT, type MatSlot } from "../automotiveMaterials";
import { CarAssembler, lerp, type Vec3 } from "../autoGeometry";
import { art } from "../livery";

/**
 * The vehicles that belong to these streets: the auto rickshaw, the painted lorry,
 * the painted bus and the little motorbike. Front is -z, like every other car here.
 */
const INK = "#15171c", RUBBER = "#1a1c20", STEEL = "#aeb6be", CHROME = "#dfe4e8", GLASS = "#16242c", LAMP = "#e9dfc6", TAIL = "#c02a22", AMBER = "#d98a22";
type UV = [number, number, number, number];
/** Part of a picture: a and b run from 0 to 1 across it. */
const cut = ([u0, v0, u1, v1]: UV, a0: number, a1: number, b0 = 0, b1 = 1): UV => [lerp(u0, u1, a0), lerp(v0, v1, b0), lerp(u0, u1, a1), lerp(v0, v1, b1)];

function flank(p: CarAssembler, s: number, x: number, z0: number, z1: number, y0: number, y1: number, uv: UV) {
  const [a, b] = s > 0 ? [z1, z0] : [z0, z1];
  p.picture([s * x, y0, a], [s * x, y0, b], [s * x, y1, b], [s * x, y1, a], uv);
}
function face(p: CarAssembler, front: boolean, z: number, x0: number, x1: number, y0: number, y1: number, uv: UV) {
  const [a, b] = front ? [x1, x0] : [x0, x1];
  p.picture([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], uv);
}
/** A plain steel or spoked wheel with a chrome cap. */
function wheel(p: CarAssembler, x: number, z: number, r: number, width: number, role: 1 | 2, rim: string, out: number) {
  p.hub = [x, r, z, role];
  const tyre = new T.CylinderGeometry(r, r, width, 18);
  tyre.rotateZ(Math.PI / 2);
  p.add(tyre, RUBBER, MAT.RUBBER, x, r, z, 0, 0, 0, 40);
  tyre.dispose();
  const dish = new T.CylinderGeometry(r * 0.62, r * 0.62, 0.05, 14);
  dish.rotateZ(Math.PI / 2);
  p.add(dish, rim, MAT.PAINT_SATIN, x + out * (width / 2 + 0.012), r, z);
  dish.dispose();
  const cap = new T.CylinderGeometry(r * 0.2, r * 0.28, 0.13, 10);
  cap.rotateZ(Math.PI / 2 * out);
  p.add(cap, CHROME, MAT.CHROME, x + out * (width / 2 + 0.08), r, z);
  cap.dispose();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    p.box(x + out * (width / 2 + 0.045), r + Math.sin(a) * r * 0.42, z + Math.cos(a) * r * 0.42, 0.04, r * 0.13, r * 0.13, INK, MAT.PANEL_GAP, a);
  }
  p.hub = null;
}
/** A box with softened edges that is exactly as big as it says. */
function tub(p: CarAssembler, x: number, y: number, z: number, w: number, h: number, l: number, b: number, color: string, slot: MatSlot, rx = 0, ry = 0, rz = 0) {
  p.chamferBox(x, y, z, w - b * 2, h - b * 2, l, b, color, slot, rx, ry, rz);
}
function lamp(p: CarAssembler, x: number, y: number, z: number, r: number, color: string, ring = true) {
  if (ring) { const g = new T.CylinderGeometry(r * 1.28, r * 1.1, 0.1, 12); g.rotateX(Math.PI / 2); p.add(g, CHROME, MAT.CHROME, x, y, z - Math.sign(z) * 0.02); g.dispose(); }
  const g = new T.CylinderGeometry(r, r, 0.05, 12);
  g.rotateX(Math.PI / 2);
  p.add(g, color, MAT.LAMP_LENS, x, y, z + Math.sign(z) * 0.05);
  g.dispose();
}

export function buildRickshaw(kind = 0): T.BufferGeometry {
  const p = new CarAssembler(), body = seen(["#1f6b47", "#23558a", "#a8322c"][kind % 3]!), band = seen("#e9ac2f"), dark = "#23262c";
  // Floor and running gear: one wheel in front, two behind.
  tub(p, 0, 0.56, 0.35, 2.3, 0.14, 4.1, 0.04, dark, MAT.PLASTIC);
  wheel(p, 0, -2.05, 0.48, 0.26, 1, CHROME, 1);
  for (const s of [-1, 1]) wheel(p, s * 1.12, 1.55, 0.48, 0.28, 2, CHROME, s);
  // The rounded nose, built as rings that widen towards the windscreen.
  const rings: [number, number, number, number][] = [[-2.62, 0.30, 0.74, 1.30], [-2.52, 0.52, 0.60, 1.56], [-2.2, 0.78, 0.56, 1.78], [-1.7, 1.02, 0.56, 1.92], [-1.18, 1.16, 0.56, 1.98]];
  const shell: Vec3[][] = [];
  for (let k = 0; k <= 8; k++) {
    const a = (k / 8) * Math.PI;
    shell.push(rings.map(([z, w, y0, y1]): Vec3 => [Math.cos(a) * w * (Math.abs(Math.cos(a)) > 0.99 ? 1 : 1.04), k === 0 || k === 8 ? y0 : lerp(y0, y1, Math.pow(Math.sin(a), 0.55)), z]));
  }
  p.patch(shell, body, MAT.PAINT_GLOSS, { creaseDeg: 34 });
  // Waist band and front mudguard.
  const guard = new T.TorusGeometry(0.62, 0.12, 6, 12, Math.PI * 0.8);
  guard.scale(1, 1, 2.0);
  guard.rotateY(Math.PI / 2);
  p.add(guard, band, MAT.PAINT_GLOSS, 0, 0.52, -2.05, -0.32, 0, 0, 40);
  guard.dispose();
  lamp(p, 0, 1.34, -2.62, 0.2, LAMP);
  for (const s of [-1, 1]) lamp(p, s * 0.62, 1.2, -2.4, 0.09, AMBER);
  // Windscreen: a leaning frame with one wiper.
  const w0 = 1.1, w1 = 1.12, y0 = 1.92, y1 = 3.04, z0 = -1.42, z1 = -1.02;
  p.quad([w0, y0, z0], [-w0, y0, z0], [-w1, y1, z1], [w1, y1, z1], GLASS, MAT.GLASS_DARK);
  for (const s of [-1, 1]) p.pillar([s * w0, y0 - 0.05, z0 - 0.02], [s * w1, y1, z1 - 0.02], 0.1, 0.1, band, MAT.PAINT_SATIN);
  p.pillar([-w0, y0, z0 - 0.02], [w0, y0, z0 - 0.02], 0.09, 0.09, band, MAT.PAINT_SATIN);
  p.pillar([0.1, y0 + 0.04, z0 - 0.03], [0.62, 2.62, -1.21], 0.025, 0.03, INK, MAT.PLASTIC);
  // Canopy: a stretched hood over hoops, scalloped along the edge.
  const zs = [-1.12, -0.3, 0.6, 1.5, 2.28], hood: Vec3[][] = [];
  const span = (z: number) => 1.2 + 0.08 * Math.sin(((z + 1.1) / 3.4) * Math.PI), crown = (z: number) => 3.62 - 0.1 * Math.pow((z - 0.4) / 1.7, 2);
  for (let k = 0; k <= 8; k++) {
    const a = (k / 8) * Math.PI;
    hood.push(zs.map((z): Vec3 => [Math.cos(a) * span(z), lerp(2.98, crown(z), Math.pow(Math.sin(a), 0.7)), z]));
  }
  p.patch(hood, kind % 3 === 2 ? "#26282e" : body, MAT.PAINT_SATIN, { creaseDeg: 36 });
  for (const s of [-1, 1]) flank(p, s, 1.235, -1.12, 2.28, 2.78, 3.02, cut(art("border", kind % 2 ? 1 : 0), 0, 0.8));
  // Back of the cab: painted panel, small window, slogan.
  const zb = 2.3;
  tub(p, 0, 1.86, zb - 0.04, 2.36, 2.3, 0.08, 0.03, body, MAT.PAINT_GLOSS);
  face(p, false, zb + 0.012, -1.12, 1.12, 0.78, 1.72, cut(art("lake"), 0.02, 0.98, 0.06, 0.94));
  face(p, false, zb + 0.014, -1.1, 1.1, 1.78, 2.06, art("board", [1, 4, 3][kind % 3]!));
  p.quad([-0.72, 2.2, zb + 0.014], [0.72, 2.2, zb + 0.014], [0.66, 2.74, zb + 0.014], [-0.66, 2.74, zb + 0.014], GLASS, MAT.GLASS_DARK);
  face(p, false, zb + 0.016, -1.18, 1.18, 2.8, 3.02, cut(art("border", 3), 0, 0.6));
  const cap: Vec3[] = []; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; cap.push([Math.cos(a) * span(zb), lerp(2.98, crown(zb), Math.pow(Math.sin(a), 0.7)), zb]); }
  p.patch([cap.map(([x]): Vec3 => [x, 2.96, zb]), cap], body, MAT.PAINT_SATIN, { creaseDeg: null, flip: false });
  // The brow over the windscreen closes the hood at the front.
  const brow: Vec3[] = []; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; brow.push([Math.cos(a) * span(-1.12), lerp(2.98, crown(-1.12), Math.pow(Math.sin(a), 0.7)), -1.13]); }
  p.patch([brow.map(([x]): Vec3 => [x, 2.94, -1.13]), brow], band, MAT.PAINT_SATIN, { creaseDeg: null, flip: true });
  face(p, true, -1.145, -0.82, 0.82, 3.02, 3.3, art("board", [6, 6, 6][kind % 3]!));
  // Sides: a half door painted with a flower, the seat behind it.
  for (const s of [-1, 1]) {
    tub(p, s * 1.17, 1.16, 1.24, 0.07, 1.16, 2.1, 0.02, body, MAT.PAINT_GLOSS);
    flank(p, s, 1.212, 0.36, 1.16, 0.84, 1.62, art("tile", kind * 3 + 2));
    flank(p, s, 1.212, 0.2, 2.26, 1.66, 1.76, cut(art("border", 2), 0, 0.7, 0.2, 0.8));
    p.pillar([s * 1.17, 1.7, 0.26], [s * 1.19, 3.0, 0.2], 0.07, 0.07, band, MAT.PAINT_SATIN);
    p.pillar([s * 1.17, 1.7, 2.2], [s * 1.19, 3.0, 2.24], 0.09, 0.09, band, MAT.PAINT_SATIN);
    const arch = new T.TorusGeometry(0.6, 0.1, 6, 12, Math.PI);
    arch.scale(1, 1, 1.8);
    arch.rotateY(Math.PI / 2);
    p.add(arch, band, MAT.PAINT_GLOSS, s * 1.22, 0.5, 1.55, 0, 0, 0, 40);
    arch.dispose();
    lamp(p, s * 0.98, 0.72, zb + 0.06, 0.1, TAIL);
    // Mirrors on long chrome arms.
    p.tube([s * 1.1, 2.2, -1.32], [s * 1.52, 2.42, -1.5], 0.02, 0.02, 6, CHROME, MAT.CHROME);
    tub(p, s * 1.56, 2.46, -1.5, 0.22, 0.32, 0.06, 0.02, INK, MAT.PLASTIC);
  }
  tub(p, 0, 1.02, 1.6, 2.1, 0.2, 1.0, 0.06, seen("#7d2a30"), MAT.LEATHER);
  tub(p, 0, 1.7, 2.1, 2.1, 1.1, 0.16, 0.05, seen("#7d2a30"), MAT.LEATHER);
  tub(p, 0, 1.0, -0.42, 1.2, 0.2, 0.62, 0.05, seen("#7d2a30"), MAT.LEATHER);
  p.tube([0, 1.2, -1.5], [0, 1.86, -1.2], 0.04, 0.04, 6, STEEL, MAT.ALUMINUM);
  p.tube([-0.5, 1.86, -1.2], [0.5, 1.86, -1.2], 0.035, 0.035, 6, INK, MAT.PLASTIC);
  p.box(0, 0.62, zb + 0.1, 2.2, 0.1, 0.08, CHROME, MAT.CHROME);
  face(p, false, zb + 0.15, -0.3, 0.3, 0.44, 0.62, art("plate", (kind + 1) % 3));
  return p.build();
}

/** Bells and tassels that hang from a bumper. */
function chains(p: CarAssembler, z: number, half: number, y: number, long: number) {
  for (let x = -half; x <= half + 0.01; x += 0.24) {
    p.box(x, y - long * 0.4, z, 0.03, long * 0.8, 0.03, "#c8a04a", MAT.CHROME);
    p.box(x, y - long * 0.86, z, 0.09, long * 0.2, 0.05, "#c8a04a", MAT.CHROME);
  }
}
function painted(p: CarAssembler, s: number, x: number, z0: number, z1: number, y0: number, y1: number, kind: number) {
  // A frame of borders, a row of tiles low down, one great landscape above.
  const b = 0.24, long = (z1 - z0) / 7;
  flank(p, s, x, z0, z1, y1 - b, y1, cut(art("border", 0), 0, Math.min(1, long)));
  flank(p, s, x, z0, z1, y0, y0 + b, cut(art("border", 2), 0, Math.min(1, long)));
  const low = y0 + b, tall = Math.min(1.25, (y1 - y0) * 0.33), n = Math.max(2, Math.round((z1 - z0) / tall));
  for (let i = 0; i < n; i++) flank(p, s, x, lerp(z0, z1, i / n), lerp(z0, z1, (i + 1) / n), low, low + tall, art("tile", i * 3 + kind));
  const mid = low + tall;
  flank(p, s, x, z0, z1, mid, mid + 0.2, cut(art("border", 3), 0, Math.min(1, long)));
  const top = y1 - b, h = top - mid - 0.2, wide = Math.min((z1 - z0) * 0.62, h * 2.3), c = (z0 + z1) / 2, side = (z1 - z0 - wide) / 2;
  flank(p, s, x, c - wide / 2, c + wide / 2, mid + 0.2, top, art("lake"));
  for (const [a, e] of [[z0, z0 + side], [z1 - side, z1]] as const) flank(p, s, x, a, e, mid + 0.2, top, cut(art("medallion"), Math.max(0, 0.5 - side / h / 2), Math.min(1, 0.5 + side / h / 2)));
}

/** `load` 0 is a covered body, 1 carries sand. */
export function buildLorry(kind = 0, load: 0 | 1 = 0): T.BufferGeometry {
  const p = new CarAssembler(), cab = seen(["#a8322c", "#1d6f6c", "#d8922a"][kind % 3]!), trim = seen("#e9ac2f"), frame = "#22252b";
  const back = 6.0, front = -2.55, high = load ? 3.7 : 5.5;
  for (const s of [-1, 1]) p.box(s * 0.8, 1.02, 0.3, 0.28, 0.34, 11, frame, MAT.PLASTIC);
  for (const s of [-1, 1]) { wheel(p, s * 1.72, -4.1, 0.92, 0.5, 1, trim, s); wheel(p, s * 1.62, 3.5, 0.92, 0.95, 2, trim, s); }
  // The round bonnet of an old Bedford.
  const nose: Vec3[][] = [];
  const sec: [number, number, number][] = [[-6.05, 0.84, 2.1], [-5.85, 1.08, 2.36], [-5.2, 1.24, 2.5], [-4.5, 1.36, 2.6]];
  for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; nose.push(sec.map(([z, w, h]): Vec3 => [Math.cos(a) * w, k === 0 || k === 10 ? 1.12 : lerp(1.12, h, Math.pow(Math.sin(a), 0.5)), z])); }
  p.patch(nose, cab, MAT.PAINT_GLOSS, { creaseDeg: 34 });
  const grille = nose.map((r) => r[0]!);
  p.patch([grille.map(([x]): Vec3 => [x, 1.12, -6.05]), grille], CHROME, MAT.CHROME, { creaseDeg: null, flip: true });
  for (let i = 0; i < 6; i++) p.box(0, 1.24 + i * 0.13, -6.08, 1.45 - i * 0.05, 0.05, 0.05, INK, MAT.PANEL_GAP);
  for (const s of [-1, 1]) {
    const wing = new T.TorusGeometry(1.08, 0.2, 7, 14, Math.PI);
    wing.scale(1, 1, 1.9);
    wing.rotateY(Math.PI / 2);
    p.add(wing, trim, MAT.PAINT_GLOSS, s * 1.72, 0.96, -4.1, 0, 0, 0, 40);
    wing.dispose();
    lamp(p, s * 1.42, 1.72, -5.36, 0.24, LAMP);
    lamp(p, s * 1.72, 1.24, -5.62, 0.1, AMBER);
  }
  tub(p, 0, 0.98, -6.0, 4.3, 0.36, 0.26, 0.06, trim, MAT.PAINT_GLOSS);
  face(p, true, -6.14, -2.1, 2.1, 0.84, 1.12, cut(art("border", 1), 0, 0.9));
  chains(p, -6.06, 2.0, 0.8, 0.42);
  face(p, true, -6.17, -0.36, 0.36, 0.86, 1.1, art("plate", kind % 3));
  // Cab: small panes in a wooden frame.
  tub(p, 0, 2.05, -3.55, 4.0, 1.86, 1.96, 0.1, cab, MAT.PAINT_GLOSS);
  tub(p, 0, 3.42, -3.42, 3.86, 1.05, 1.7, 0.08, trim, MAT.PAINT_GLOSS);
  for (const s of [-1, 1]) {
    p.quad([s > 0 ? 1.76 : -0.1, 3.02, -4.29], [s > 0 ? 0.1 : -1.76, 3.02, -4.29], [s > 0 ? 0.1 : -1.68, 3.8, -4.285], [s > 0 ? 1.68 : -0.1, 3.8, -4.285], GLASS, MAT.GLASS_DARK);
    flank(p, s, 2.012, -4.4, -2.7, 1.3, 2.86, cut(art("peacock"), 0, 1, 0, 0.92));
    const [a, b] = s > 0 ? [-2.72, -4.08] : [-4.08, -2.72];
    p.quad([s * 1.942, 3.02, a], [s * 1.942, 3.02, b], [s * 1.942, 3.8, b], [s * 1.942, 3.8, a], GLASS, MAT.GLASS_DARK);
    p.tube([s * 1.95, 3.0, -4.4], [s * 2.42, 3.2, -4.66], 0.03, 0.03, 6, CHROME, MAT.CHROME);
    tub(p, s * 2.46, 3.1, -4.68, 0.24, 0.7, 0.07, 0.02, trim, MAT.PAINT_SATIN);
  }
  // The crown leans out over the cab like the bow of a ship.
  const at = (t: number, y: number): Vec3 => [t * lerp(2.0, 2.42, (y - 3.95) / 2.6), y, lerp(-4.2, -5.25, (y - 3.95) / 2.6)];
  const crownTop = (t: number) => 5.6 + 0.95 * Math.pow(1 - Math.abs(t), 0.6) + 0.16 * Math.abs(Math.sin(t * Math.PI * 3.5));
  const N = 12, low: Vec3[] = [], rise: Vec3[] = [];
  for (let i = 0; i <= N; i++) { const t = 1 - (i / N) * 2; low.push(at(t, 3.95)); rise.push(at(t, crownTop(t))); }
  p.patch([low, rise], cab, MAT.PAINT_GLOSS, { creaseDeg: null, flip: true });
  p.patch([low.map(([x, y, z]): Vec3 => [x, y, z + 0.14]), rise.map(([x, y, z]): Vec3 => [x, y, z + 0.14])], trim, MAT.PAINT_SATIN, { creaseDeg: null });
  p.patch([rise, rise.map(([x, y, z]): Vec3 => [x, y, z + 0.14])], trim, MAT.PAINT_SATIN, { creaseDeg: null, flip: true });
  const lay = (a: number, b: number, y0: number, y1: number, uv: UV) => { const q = (t: number, y: number): Vec3 => { const v = at(t, y); return [v[0], v[1] - 0.004, v[2] - 0.02]; }; p.picture(q(b, y0), q(a, y0), q(a, y1), q(b, y1), uv); };
  lay(-0.98, 0.98, 4.0, 4.3, art("board", [0, 3, 2][kind % 3]!));
  lay(-0.36, 0.36, 4.36, 6.1, art("peacock"));
  lay(-0.94, -0.38, 4.36, 5.56, cut(art("medallion"), 0.04, 0.96));
  lay(0.38, 0.94, 4.36, 5.56, cut(art("medallion"), 0.04, 0.96));
  for (const s of [-1, 1]) p.pillar([s * 2.0, 3.98, -4.1], [s * 2.05, 4.4, front + 0.1], 0.12, 0.12, trim, MAT.PAINT_SATIN);
  p.box(0, 4.02, -3.4, 3.9, 0.12, 1.9, cab, MAT.PAINT_SATIN);
  // Body: timber walls that lean out a little at the top.
  const mid = (front + back) / 2, deep = back - front;
  tub(p, 0, 1.3, mid, 4.3, 0.26, deep, 0.05, trim, MAT.PAINT_SATIN);
  for (const s of [-1, 1]) {
    p.box(s * 2.12, (1.42 + high) / 2, mid, 0.14, high - 1.42, deep, cab, MAT.PAINT_SATIN);
    painted(p, s, 2.2, front, back, 1.44, high, kind);
    for (let i = 0; i <= 4; i++) p.box(s * 2.2, (1.42 + high) / 2, lerp(front + 0.05, back - 0.05, i / 4), 0.09, high - 1.3, 0.09, trim, MAT.PAINT_SATIN);
    p.box(s * 2.14, high + 0.06, mid, 0.26, 0.14, deep + 0.1, trim, MAT.PAINT_SATIN);
    tub(p, s * 1.86, 0.84, 0.6, 0.5, 0.6, 1.5, 0.06, cab, MAT.PAINT_SATIN);
    flank(p, s, 2.115, -0.1, 1.3, 0.58, 1.1, cut(art("border", 1), 0, 0.17));
  }
  p.box(0, (1.42 + high) / 2, front + 0.06, 4.3, high - 1.42, 0.12, cab, MAT.PAINT_SATIN);
  p.box(0, (1.42 + high) / 2, back - 0.05, 4.3, high - 1.42, 0.12, cab, MAT.PAINT_SATIN);
  if (load) {
    const sand = new T.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
    sand.scale(2.0, 1.1, deep / 2 - 0.15);
    p.add(sand, seen("#d8a868"), MAT.FABRIC, 0, high - 0.35, mid, 0, 0, 0, 40);
    sand.dispose();
    face(p, false, back + 0.03, -2.1, 2.1, 1.5, 2.55, cut(art("lake"), 0, 1, 0.1, 0.9));
    face(p, false, back + 0.03, -2.1, 2.1, 2.62, 3.1, art("board", 4));
    face(p, false, back + 0.03, -2.1, 2.1, 3.14, 3.64, cut(art("border", 0), 0, 0.7));
  } else {
    // Bundles under a tarpaulin.
    tub(p, 0, high + 0.34, mid, 4.0, 0.84, deep - 0.4, 0.16, seen("#8a7a55"), MAT.FABRIC);
    for (let i = -2; i <= 2; i++) tub(p, 0, high + 0.34, mid + i * 1.6, 4.04, 0.88, 0.07, 0.02, "#3a3226", MAT.FABRIC);
    for (const s of [-1, 1]) face(p, false, back + 0.03, s > 0 ? 0.04 : -2.1, s > 0 ? 2.1 : -0.04, 2.3, 4.3, art(s > 0 ? "medallion" : "peacock"));
    face(p, false, back + 0.03, -2.1, 2.1, 1.5, 2.24, cut(art("lake"), 0, 1, 0.2, 0.75));
    face(p, false, back + 0.03, -2.1, 2.1, 4.36, 4.86, art("board", 2));
    face(p, false, back + 0.03, -2.1, 2.1, 4.9, 5.44, cut(art("border", 0), 0, 0.6));
    p.box(0, 3.3, back + 0.06, 0.08, 2.1, 0.08, trim, MAT.PAINT_SATIN);
  }
  tub(p, 0, 0.92, back + 0.02, 4.2, 0.3, 0.2, 0.05, trim, MAT.PAINT_GLOSS);
  face(p, false, back + 0.13, -2.05, 2.05, 0.8, 1.05, cut(art("border", 3), 0, 0.9));
  chains(p, back + 0.04, 1.9, 0.78, 0.36);
  for (const s of [-1, 1]) { lamp(p, s * 1.86, 1.28, back + 0.1, 0.13, TAIL); lamp(p, s * 1.5, 1.28, back + 0.1, 0.09, AMBER); }
  face(p, false, back + 0.16, -0.36, 0.36, 0.8, 1.04, art("plate", (kind + 1) % 3));
  return p.build();
}

/** The city bus. Same footprint as the line it runs: 3.2 wide and 10.4 long. */
export function buildBus(): T.BufferGeometry {
  const p = new CarAssembler(), red = seen("#a8322c"), teal = seen("#1d6f6c"), gold = seen("#e9ac2f"), W = 1.6, F = -5.15, B = 5.15;
  for (const s of [-1, 1]) for (const z of [-3.3, 3.2]) {
    wheel(p, s * 1.34, z, 0.74, 0.46, z < 0 ? 1 : 2, gold, s);
    const arch = new T.TorusGeometry(0.86, 0.09, 6, 14, Math.PI);
    arch.rotateY(Math.PI / 2);
    p.add(arch, gold, MAT.PAINT_GLOSS, s * (W + 0.01), 0.76, z, 0, 0, 0, 40);
    arch.dispose();
  }
  p.box(0, 0.72, 0, 2.6, 0.3, 9.6, "#22252b", MAT.PLASTIC);
  // Shell: rounded over the front, cut away for the wheels.
  tub(p, 0, 1.52, 0, W * 2, 1.24, B - F, 0.12, red, MAT.PAINT_GLOSS);
  tub(p, 0, 2.68, 0.05, W * 2 - 0.1, 1.2, B - F - 0.3, 0.1, "#2a2d33", MAT.PLASTIC);
  tub(p, 0, 3.42, 0.02, W * 2 + 0.02, 0.42, B - F, 0.16, teal, MAT.PAINT_GLOSS);
  for (const s of [-1, 1]) {
    for (const z of [-3.3, 3.2]) { const g = new T.CylinderGeometry(0.84, 0.84, 0.03, 18); g.rotateZ(Math.PI / 2); p.add(g, INK, MAT.PANEL_GAP, s * (W - 0.004), 0.78, z); g.dispose(); }
    flank(p, s, W + 0.012, F + 0.2, B - 0.2, 1.92, 2.12, cut(art("border", 0), 0, 1));
    for (let i = 0; i < 4; i++) flank(p, s, W + 0.012, -2.28 + i * 1.16, -1.16 + i * 1.16, 1.0, 1.88, art("tile", i * 3 + 1));
    flank(p, s, W + 0.012, F + 0.2, -4.32, 1.0, 1.88, cut(art("peacock"), 0.2, 0.8));
    flank(p, s, W + 0.012, 4.24, B - 0.16, 1.0, 1.88, cut(art("medallion"), 0.1, 0.9));
    flank(p, s, W + 0.02, F + 0.2, B - 0.2, 3.24, 3.6, cut(art("border", 1), 0, 1));
    // Windows in a chrome ladder of frames.
    for (let i = 0; i < 7; i++) {
      const a = lerp(F + 0.42, B - 0.42, i / 7) + 0.07, b = lerp(F + 0.42, B - 0.42, (i + 1) / 7) - 0.07, x = s * (W - 0.03), [c, d] = s > 0 ? [b, a] : [a, b];
      p.quad([x, 2.22, c], [x, 2.22, d], [x, 3.1, d], [x, 3.1, c], GLASS, MAT.GLASS_DARK);
      p.box(s * (W - 0.02), 2.66, a - 0.07, 0.07, 1.0, 0.1, i % 2 ? gold : red, MAT.PAINT_SATIN);
    }
    p.box(s * (W - 0.02), 2.66, B - 0.42, 0.07, 1.0, 0.1, gold, MAT.PAINT_SATIN);
    p.tube([s * 1.5, 2.9, F + 0.1], [s * 2.0, 3.1, F - 0.24], 0.03, 0.03, 6, CHROME, MAT.CHROME);
    tub(p, s * 2.03, 2.9, F - 0.26, 0.24, 0.52, 0.08, 0.02, gold, MAT.PAINT_SATIN);
  }
  // Face: two panes, a grille, a painted visor and the line number.
  for (const s of [-1, 1]) {
    p.quad([s > 0 ? 1.44 : -0.05, 2.16, F - 0.02], [s > 0 ? 0.05 : -1.44, 2.16, F - 0.02], [s > 0 ? 0.05 : -1.38, 3.12, F + 0.02], [s > 0 ? 1.38 : -0.05, 3.12, F + 0.02], GLASS, MAT.GLASS_DARK);
    lamp(p, s * 1.12, 1.36, F - 0.03, 0.21, LAMP);
    lamp(p, s * 1.12, 0.98, F - 0.03, 0.1, AMBER);
    lamp(p, s * 1.24, 1.3, B + 0.02, 0.14, TAIL);
    lamp(p, s * 1.24, 1.66, B + 0.02, 0.1, AMBER);
  }
  for (let i = 0; i < 5; i++) p.box(0, 1.12 + i * 0.12, F - 0.02, 1.5, 0.05, 0.06, CHROME, MAT.CHROME);
  face(p, true, F - 0.04, -1.5, 1.5, 1.8, 2.06, cut(art("border", 3), 0, 0.75));
  const N = 8, low: Vec3[] = [], rise: Vec3[] = [];
  for (let i = 0; i <= N; i++) { const t = 1 - (i / N) * 2; low.push([t * 1.62, 3.3, F - 0.05]); rise.push([t * 1.86, 3.92 + 0.5 * Math.pow(1 - Math.abs(t), 0.6), F - 0.5]); }
  p.patch([low, rise], red, MAT.PAINT_GLOSS, { creaseDeg: null, flip: true });
  p.patch([low.map(([x, y, z]): Vec3 => [x, y, z + 0.1]), rise.map(([x, y, z]): Vec3 => [x, y, z + 0.1])], gold, MAT.PAINT_SATIN, { creaseDeg: null });
  const q = (x: number, y: number): Vec3 => [x, y, lerp(F - 0.05, F - 0.5, (y - 3.3) / 0.62) - 0.015];
  p.picture(q(1.5, 3.34), q(-1.5, 3.34), q(-1.6, 3.72), q(1.6, 3.72), art("board", 5));
  p.picture(q(0.34, 3.76), q(-0.34, 3.76), q(-0.34, 4.3), q(0.34, 4.3), art("tile", 3));
  tub(p, 0, 0.72, F - 0.02, 3.3, 0.26, 0.26, 0.05, CHROME, MAT.CHROME);
  chains(p, F - 0.12, 1.5, 0.6, 0.3);
  // Back: ladder, painted doors and a slogan.
  face(p, false, B + 0.012, -1.45, 1.45, 1.0, 1.9, cut(art("lake"), 0, 1, 0.12, 0.74));
  p.quad([-1.3, 2.2, B - 0.08], [1.3, 2.2, B - 0.08], [1.24, 3.08, B - 0.08], [-1.24, 3.08, B - 0.08], GLASS, MAT.GLASS_DARK);
  face(p, false, B + 0.02, -1.5, 1.5, 3.24, 3.6, art("board", 2));
  for (const s of [-1, 1]) p.tube([0.9 + s * 0.24, 1.0, B + 0.12], [0.9 + s * 0.24, 3.9, B + 0.12], 0.035, 0.035, 6, CHROME, MAT.CHROME);
  for (let i = 0; i < 7; i++) p.tube([0.66, 1.2 + i * 0.4, B + 0.12], [1.14, 1.2 + i * 0.4, B + 0.12], 0.025, 0.025, 5, CHROME, MAT.CHROME);
  tub(p, 0, 0.72, B + 0.02, 3.3, 0.24, 0.2, 0.05, CHROME, MAT.CHROME);
  face(p, false, B + 0.14, -0.4, 0.4, 0.62, 0.84, art("plate", 1));
  // Roof rack with somebody's whole life on it.
  for (const s of [-1, 1]) { p.tube([s * 1.36, 3.98, -3.2], [s * 1.36, 3.98, 4.6], 0.035, 0.035, 6, gold, MAT.PAINT_SATIN); for (let i = 0; i < 6; i++) p.tube([s * 1.36, 3.6, -3.1 + i * 1.5], [s * 1.36, 3.98, -3.1 + i * 1.5], 0.025, 0.025, 5, gold, MAT.PAINT_SATIN); }
  const loads: [number, number, number, number, number, string][] = [[-0.6, -2.2, 1.2, 0.55, 1.0, "#7d4a2c"], [0.55, -1.9, 0.9, 0.7, 1.3, "#2f5c86"], [-0.5, -0.4, 1.1, 0.6, 1.5, "#8a7a55"], [0.7, 0.4, 0.8, 0.5, 1.1, "#a8322c"], [-0.3, 1.7, 1.6, 0.66, 1.3, "#4c6a3a"], [0.5, 3.3, 1.2, 0.5, 1.2, "#d8a868"]];
  for (const [x, z, w, h, d, c] of loads) { tub(p, x, 3.64 + h / 2, z, w, h, d, 0.1, seen(c), MAT.FABRIC); p.box(x, 3.65 + h / 2, z, w + 0.02, h + 0.02, 0.05, "#2a241c", MAT.FABRIC); }
  return p.build();
}

/** The seventy cc motorbike everyone rides. Riders are placed separately, so they are real people. */
export function buildMotorbike(kind = 0): T.BufferGeometry {
  const p = new CarAssembler(), paint = seen(["#a8322c", "#23262c", "#23558a"][kind % 3]!), R = 0.56;
  for (const [z, role] of [[-1.24, 1], [1.12, 2]] as const) {
    p.hub = [0, R, z, role];
    const tyre = new T.TorusGeometry(R - 0.07, 0.075, 7, 22);
    tyre.rotateY(Math.PI / 2);
    p.add(tyre, RUBBER, MAT.RUBBER, 0, R, z);
    tyre.dispose();
    const rim = new T.TorusGeometry(R - 0.15, 0.025, 5, 20);
    rim.rotateY(Math.PI / 2);
    p.add(rim, CHROME, MAT.CHROME, 0, R, z);
    rim.dispose();
    for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5; p.pillar([0, R, z], [0, R + Math.sin(a) * 0.4, z + Math.cos(a) * 0.4], 0.012, 0.014, STEEL, MAT.ALUMINUM); }
    p.tube([-0.12, R, z], [0.12, R, z], 0.08, 0.08, 8, STEEL, MAT.ALUMINUM);
    p.hub = null;
    const guard = new T.TorusGeometry(R + 0.07, 0.05, 5, 12, Math.PI * 0.72);
    guard.scale(1, 1, 2.4);
    guard.rotateY(Math.PI / 2);
    p.add(guard, CHROME, MAT.CHROME, 0, R, z, z < 0 ? -0.24 : 0.5, 0, 0, 40);
    guard.dispose();
  }
  const s2 = (f: (s: number) => void) => { f(-1); f(1); };
  s2((s) => { p.tube([s * 0.12, R, -1.24], [s * 0.13, 1.5, -0.8], 0.04, 0.045, 7, CHROME, MAT.CHROME); p.tube([s * 0.14, R, 1.12], [s * 0.15, 1.24, 0.92], 0.045, 0.045, 7, CHROME, MAT.CHROME); });
  // Frame, tank, seat, side covers.
  p.tube([0, 1.42, -0.72], [0, 0.56, -0.34], 0.05, 0.05, 7, "#23262c", MAT.PLASTIC);
  p.tube([0, 1.34, -0.6], [0, 1.1, 0.9], 0.05, 0.05, 7, "#23262c", MAT.PLASTIC);
  p.tube([0, 0.5, -0.3], [0, 0.56, 1.1], 0.05, 0.05, 7, "#23262c", MAT.PLASTIC);
  const tank = new T.SphereGeometry(0.5, 12, 8);
  tank.scale(0.44, 0.36, 1.02);
  p.add(tank, paint, MAT.PAINT_GLOSS, 0, 1.42, -0.32, 0.08, 0, 0, 60);
  tank.dispose();
  s2((s) => { p.box(s * 0.215, 1.44, -0.34, 0.02, 0.07, 0.5, seen("#e9ac2f"), MAT.PAINT_SATIN, 0.08); tub(p, s * 0.16, 1.04, 0.46, 0.06, 0.34, 0.5, 0.03, paint, MAT.PAINT_GLOSS); });
  tub(p, 0, 1.42, 0.56, 0.34, 0.16, 1.3, 0.06, "#23262c", MAT.LEATHER);
  tub(p, 0, 0.72, -0.02, 0.3, 0.4, 0.46, 0.05, STEEL, MAT.ALUMINUM);
  for (let i = 0; i < 4; i++) p.box(0, 0.86 + i * 0.07, -0.22, 0.36, 0.03, 0.34, STEEL, MAT.ALUMINUM, -0.5);
  p.tube([0.2, 0.62, -0.3], [0.22, 0.5, 0.2], 0.045, 0.045, 7, CHROME, MAT.CHROME);
  p.tube([0.22, 0.5, 0.2], [0.24, 0.62, 1.5], 0.07, 0.075, 8, CHROME, MAT.CHROME);
  // Bars, lamp, mirrors, carrier.
  p.tube([-0.46, 1.74, -0.66], [0.46, 1.74, -0.66], 0.03, 0.03, 6, CHROME, MAT.CHROME);
  s2((s) => { p.tube([s * 0.34, 1.74, -0.66], [s * 0.5, 1.74, -0.6], 0.045, 0.045, 7, INK, MAT.RUBBER); p.tube([s * 0.3, 1.76, -0.66], [s * 0.44, 2.06, -0.7], 0.015, 0.015, 5, CHROME, MAT.CHROME); tub(p, s * 0.46, 2.1, -0.7, 0.18, 0.14, 0.04, 0.015, INK, MAT.PLASTIC); });
  lamp(p, 0, 1.54, -1.0, 0.15, LAMP);
  lamp(p, 0, 1.26, 1.36, 0.08, TAIL);
  p.box(0, 1.52, 1.34, 0.42, 0.04, 0.42, CHROME, MAT.CHROME);
  face(p, false, 1.44, -0.17, 0.17, 0.96, 1.12, art("plate", kind % 3));
  return p.build();
}
