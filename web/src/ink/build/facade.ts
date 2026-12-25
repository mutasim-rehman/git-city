import { seen } from "../palette";
import type { Look as Clothes } from "./figures";
import { GROUND, STOREY } from "@/lib/city/massing";
import { home, upstairs } from "./homes";
import { M, Press, archLine, hole, hood, reveal, wall, type Arch, type Hole, type Matter, type Pt } from "./press";

export { GROUND, STOREY };

/** A board or poster. `cut` is the number of pieces of the frame behind it, so that both follow the bend of the city together. */
export type Sign = { x: number; y: number; z: number; yaw: number; w: number; h: number; cell: number; cut?: number };
export type Guest = { x: number; y: number; z: number; yaw: number; seed: number; seated: boolean; pose?: number; look?: Exclude<Clothes, "courier" | "courierCap"> };
export type Extras = { signs: Sign[]; people: Guest[] };
export const extras = (): Extras => ({ signs: [], people: [] });

export type Look = {
  wall: string; stuff: Matter; trim: string; band: string; wood: string; dark: string;
  street: Arch; upper: Arch; crown: "merlon" | "rail" | "gable" | "step" | "garden";
  /** Windows come in pairs, alone or in threes. */
  set: 1 | 2 | 3;
  /** After dark: the share of shops that stay open, and the share with coloured lights. */
  open?: number; neon?: number;
  /** The paint at the foot of a family house. A front that has it gets a home at street level, not shops. */
  dado?: string;
};
export type Named = "brick" | "haveli" | "mall" | "saddar" | "deco" | "studio";
const s = seen;
export const PAINTS = {
  brick: ["#cd7c60", "#b96c54", "#d58a68", "#a8604c", "#c98a6a", "#96584a", "#d99a72"].map(s),
  plaster: ["#e0a083", "#e5b56a", "#f0d8ae", "#ddb688", "#d99e4e", "#c9b98a", "#8fae9c", "#d98a72"].map(s),
  stone: ["#e8cfa0", "#dcbc90", "#f0dcb4", "#d3ab84"].map(s),
  deco: ["#f3dfb8", "#e8b896", "#8db5a6", "#e9c47c", "#dfa392"].map(s),
  wood: ["#3e8c82", "#2e7a78", "#4e9a8c", "#3e8c82", "#2e7a78", "#7e8a45", "#4a5f7a", "#7b4a30"].map(s),
  cloth: ["#c93c3e", "#e9ae3c", "#2f8583", "#c93c3e", "#3b5488", "#c2417a", "#d9702f", "#e9ae3c"].map(s),
  goods: ["#e8a13a", "#c8433a", "#8a9a3a", "#d9702f", "#e6c860", "#7a3b5c", "#b56a3a"].map(s),
};
const lime = s("#f5e3bf"), iron = s("#2b2f33"), gloom = s("#5a3a2c"), dust = s("#b48a72"), earth = s("#7b4a30");

export function look(name: Named, seed: number): Look {
  const pick = <A,>(a: readonly A[], k: number) => a[Math.floor(rnd(seed * 5 + k * 131)() * a.length)]!;
  const wood = pick(PAINTS.wood, 1);
  switch (name) {
    case "brick": {
      const w = pick(PAINTS.brick, 2);
      return { wall: w, stuff: M.brick, trim: s("#e39c78"), band: s("#a9543f"), wood, dark: gloom, street: "point", upper: "point", crown: "merlon", set: 2 };
    }
    case "haveli":
      return { wall: pick(PAINTS.plaster, 3), stuff: M.plaster, trim: lime, band: s("#c98a5a"), wood, dark: gloom, street: "cusp", upper: "cusp", crown: "rail", set: 1 };
    case "mall":
      return { wall: pick(PAINTS.brick, 1), stuff: M.brick, trim: s("#ecd2a4"), band: s("#e3bf8e"), wood, dark: gloom, street: "round", upper: "round", crown: "gable", set: 2 };
    case "saddar":
      return { wall: pick(PAINTS.stone, 2), stuff: M.block, trim: lime, band: s("#cfa77c"), wood, dark: gloom, street: "round", upper: "segment", crown: "rail", set: 1 };
    case "deco":
      return { wall: pick(PAINTS.deco, 4), stuff: M.plaster, trim: s("#b0503f"), band: lime, wood, dark: gloom, street: "flat", upper: "flat", crown: "step", set: 3 };
    default:
      return { wall: pick(PAINTS.brick, 3), stuff: M.brick, trim: s("#c9b394"), band: s("#b79f82"), wood, dark: gloom, street: "flat", upper: "flat", crown: "garden", set: 1 };
  }
}

export type Front = {
  look: Look; storeys: number; seed: number;
  /** Street sides get shops. Lane sides stay plain. */
  street: boolean;
  /** 2 near, 0 far away. */
  detail: 0 | 1 | 2;
  /** Leave out the shops, for a front that starts above another roof. */
  ground?: boolean;
  /** The side with the family door, on a house without shops. */
  main?: boolean;
};

const rnd = (seed: number) => {
  let v = (seed * 2654435761) >>> 0 || 1;
  return () => ((v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d) ^ Math.imul(v ^ (v >>> 12), 0x297a2d39)) >>> 0) / 4294967296;
};
export { rnd };

/** Curved wooden bracket under a balcony. */
function bracket(p: Press, x: number, y: number, out: number, drop: number) {
  const curve: Pt[] = [];
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2);
    curve.push([out * (1 - Math.cos(a)) * 0.94 + 0.05, -drop + drop * 0.86 * Math.sin(a)]);
  }
  const t = 0.09;
  for (let i = 1; i < curve.length; i++) {
    const [a, b] = curve[i - 1]!, [c, d] = curve[i]!;
    for (const m of [-t, t]) {
      const f = m > 0 ? 1 : -1;
      // Each side is a web that fills the corner behind the curve.
      if (f > 0) p.quad(x + m, y + b, a, x + m, y + d, c, x + m, y, c, x + m, y, a);
      else p.quad(x + m, y, a, x + m, y, c, x + m, y + d, c, x + m, y + b, a);
    }
    p.quad(x - t, y + b, a, x + t, y + b, a, x + t, y + d, c, x - t, y + d, c);
  }
}

/** The wooden balcony of old Lahore: a small room hung on the wall. */
export function jharoka(p: Press, x: number, y: number, w: number, h: number, out: number, wood: string, trim: string, seed: number, fine: boolean) {
  const l = x - w / 2, r = x + w / 2, sill = y + h * 0.3, head = y + h * 0.8, e = 0.75, y0 = y + h * 0.83, y1 = y + h * 0.985, L = l - e, R = r + e, Z = out + e;
  const eave = () => {
    p.quad(L, y0, Z, R, y0, Z, r - 0.1, y1, out * 0.45, l + 0.1, y1, out * 0.45);
    p.quad(R, y0, Z, R, y0, 0, r - 0.1, y1, 0, r - 0.1, y1, out * 0.45);
    p.quad(L, y0, 0, L, y0, Z, l + 0.1, y1, out * 0.45, l + 0.1, y1, 0);
  };
  if (!fine) {
    p.ink(wood, M.plank, { phase: seed }).box(l, r, y, sill, 0, out, "bu");
    p.ink(wood, M.slat).box(l, r, sill, y0, 0, out, "bud");
    p.ink(wood);
    return eave();
  }
  p.ink(wood, M.plank, { phase: seed }).box(l, r, y, sill, 0, out, "bu");
  const n = Math.max(3, Math.round(w / 0.95)), b = w / n, m = Math.max(1, Math.round(out / 0.95)), t = 0.07;
  // Panels in the lower part, then a rail and a base moulding.
  p.ink(wood, M.paint, { line: 1 });
  for (let i = 0; i < n; i++) p.box(l + i * b + 0.14, l + (i + 1) * b - 0.14, y + 0.24, sill - 0.2, out, out + 0.06);
  p.box(l - 0.1, r + 0.1, sill - 0.09, sill + 0.09, 0, out + 0.13);
  p.box(l - 0.12, r + 0.12, y - 0.13, y + 0.1, 0, out + 0.15);
  const bay = (i: number, side: number) => (seed + i * 5 + side * 3) % 4;
  for (let i = 0; i < n; i++) {
    const a = l + i * b + t, c = l + (i + 1) * b - t;
    if (bay(i, 0) === 0) p.ink(wood, M.glass, { phase: (seed * 31 + i * 57) & 255 }).quad(a, sill, out - 0.1, c, sill, out - 0.1, c, head, out - 0.1, a, head, out - 0.1, [0, 0, 1, 0, 1, 3, 0, 3]);
    else p.ink(wood, M.slat).face(a, c, sill, head, out - 0.05);
  }
  for (const side of [-1, 1]) for (let i = 0; i < m; i++) {
    const X = side * (w / 2 - 0.05) + x, a = (i / m) * out + t, c = ((i + 1) / m) * out - t;
    if (bay(i, 1 + side) === 0) p.ink(wood, M.glass, { phase: (seed * 13 + i * 91) & 255 });
    else p.ink(wood, M.slat);
    if (side > 0) p.quad(X, sill, c, X, sill, a, X, head, a, X, head, c, [0, 0, 1, 0, 1, 3, 0, 3]);
    else p.quad(X, sill, a, X, sill, c, X, head, c, X, head, a, [0, 0, 1, 0, 1, 3, 0, 3]);
  }
  // Posts and a rail half way up.
  p.ink(wood);
  for (let i = 0; i <= n; i++) p.box(l + i * b - t, l + i * b + t, sill, head, out - 0.13, out + 0.05, "bud");
  for (const side of [-1, 1]) for (let i = 0; i < m; i++) {
    const X = x + (side * w) / 2, z = (i / m) * out;
    p.box(X - (side > 0 ? 0.13 : 0.04), X + (side > 0 ? 0.04 : 0.13), sill, head, z, z + 2 * t, "ud");
  }
  p.box(l - 0.03, r + 0.03, y + h * 0.56, y + h * 0.56 + 0.1, out - 0.12, out + 0.03);
  // Head beam, then a wide sloping eave with a crest above it.
  p.box(l - 0.06, r + 0.06, head, y + h * 0.86, 0, out + 0.08, "bu");
  p.ink(wood, M.tin);
  eave();
  p.ink(wood, M.paint, { hollow: 0.55 }).slab(L, R, 0, Z, y0 - 0.02, true);
  p.ink(trim).box(L, R, y0 - 0.1, y0 + 0.03, Z - 0.05, Z + 0.02, "bd");
  p.ink(wood).box(l + 0.1, r - 0.1, y1 - 0.06, y1 + 0.28, 0, out * 0.45);
  const legs = Math.max(2, Math.round(w / 1.6));
  for (let i = 0; i < legs; i++) bracket(p, l + 0.25 + ((w - 0.5) * i) / (legs - 1), y - 0.1, out * 0.92, Math.min(1.7, h * 0.38));
}

/** Sloping cloth over a shop, with a scalloped edge. */
export function awning(p: Press, x: number, y: number, w: number, out: number, color: string, striped: boolean, fine: boolean, seed = 0) {
  const l = x - w / 2, r = x + w / 2, drop = 0.95 + (seed % 3) * 0.12, u = Math.round(w / 0.8);
  p.ink(color, M.cloth, { phase: striped ? 1 : 0 });
  p.quad(l, y - drop, out, r, y - drop, out, r, y, 0.05, l, y, 0.05, [0, 0, u, 0, u, 1, 0, 1]);
  p.ink(color, M.cloth, { phase: striped ? 1 : 0, hollow: 0.35 });
  p.quad(l, y - 0.03, 0.05, r, y - 0.03, 0.05, r, y - drop - 0.03, out, l, y - drop - 0.03, out, [0, 0, u, 0, u, 1, 0, 1]);
  p.ink(color, M.cloth, { phase: striped ? 1 : 0 });
  const n = fine ? Math.round(w / 0.42) : 1;
  for (let i = 0; i < n; i++) {
    const a = l + (w * i) / n, b = l + (w * (i + 1)) / n, m = (a + b) / 2, Y = y - drop, k = (i * u) / n, K = ((i + 1) * u) / n;
    if (fine) {
      p.quad(a, Y - 0.27, out, m, Y - 0.40, out, m, Y, out, a, Y, out, [k, 0, (k + K) / 2, 0, (k + K) / 2, 1, k, 1]);
      p.quad(m, Y - 0.40, out, b, Y - 0.27, out, b, Y, out, m, Y, out, [(k + K) / 2, 0, K, 0, K, 1, (k + K) / 2, 1]);
    } else p.quad(a, Y - 0.34, out, b, Y - 0.34, out, b, Y, out, a, Y, out, [0, 0, u, 0, u, 1, 0, 1]);
  }
  if (!fine) return;
  // Ends of the awning, then its two iron arms.
  p.quad(l, y - drop - 0.3, out, l, y - drop, out, l, y, 0.05, l, y - 0.3, 0.05);
  p.quad(r, y - 0.3, 0.05, r, y, 0.05, r, y - drop, out, r, y - drop - 0.3, out);
  p.ink(iron, M.iron);
  for (const X of [l + 0.06, r - 0.06]) p.rod(X, y - drop - 1.1, 0.05, X, y - drop - 0.05, out - 0.05, 0.03);
}

const lanternProfile: Pt[] = [[0.02, 0.62], [0.06, 0.52], [0.16, 0.46], [0.2, 0.3], [0.2, 0.14], [0.12, 0.02], [0.03, -0.08]];
export function lantern(p: Press, x: number, y: number, z: number, size: number, color: string, drop = 0.5) {
  p.ink(iron, M.iron).rod(x, y + 0.62 * size, z, x, y + 0.62 * size + drop, z, 0.018);
  p.ink(color, M.lamp, { phase: 9 }).lathe(lanternProfile.map(([r, h]) => [r * size, h * size]), x, y, z, 7);
  p.ink(iron, M.iron).lathe([[0.21 * size, 0.42 * size], [0.05 * size, 0.6 * size]], x, y, z, 7, false);
}

/** What a shop sells, laid out behind the arch and on the pavement in front. */
function goods(p: Press, x: number, w: number, z: number, kind: number, seed: number, out: Extras) {
  const r = rnd(seed + kind * 77), l = x - w / 2, pick = (a: readonly string[]) => a[Math.floor(r() * a.length)]!;
  const wood = earth;
  const table = (cx: number, tw: number, h: number, z0: number, z1: number, cloth?: string) => {
    if (cloth) p.ink(cloth, M.cloth, { phase: 0 }).box(cx - tw / 2, cx + tw / 2, 0.25, h, z0, z1, "d");
    else {
      p.ink(wood, M.plank).box(cx - tw / 2, cx + tw / 2, h - 0.14, h, z0, z1, "");
      for (const a of [-1, 1]) for (const zz of [z0 + 0.08, z1 - 0.08]) p.box(cx + a * (tw / 2 - 0.1) - 0.05, cx + a * (tw / 2 - 0.1) + 0.05, 0, h - 0.14, zz - 0.05, zz + 0.05, "ud");
    }
  };
  switch (kind) {
    case 0: { // Fruit: sloping crates.
      const n = Math.max(3, Math.round(w / 0.95)), b = w / n;
      for (let i = 0; i < n; i++) for (let row = 0; row < 2; row++) {
        const a = l + i * b + 0.04, c = l + (i + 1) * b - 0.04, y = 0.55 + row * 0.62, Z = 1.45 - row * 0.72;
        p.ink(wood, M.plank).box(a, c, y - 0.45, y, Z - 0.72, Z, "bud");
        p.ink(pick(PAINTS.goods), M.goods, { phase: (seed + i * 5 + row) & 255 }).quad(a, y, Z, c, y, Z, c, y + 0.46, Z - 0.7, a, y + 0.46, Z - 0.7);
      }
      break;
    }
    case 1: { // Fabric: bolts on end inside, lengths hung from the arch.
      for (let i = 0; i < 9; i++) p.ink(pick(PAINTS.cloth), M.cloth, { phase: 0 }).box(l + 0.2 + i * (w - 0.4) / 9, l + 0.12 + (i + 1) * (w - 0.4) / 9, 0.3, 1.9 + r() * 0.8, z + 0.1, z + 0.45, "bd");
      for (let i = 0; i < 4; i++) {
        const X = l + 0.35 + (i * (w - 0.9)) / 3.4, c = pick(PAINTS.cloth);
        p.ink(c, M.cloth, { phase: i & 1 }).quad(X, 1.5 + r() * 0.5, 0.18, X + 0.62, 1.5 + r() * 0.5, 0.18, X + 0.58, 3.35, 0.1, X + 0.04, 3.35, 0.1, [0, 0, 2, 0, 2, 1, 0, 1]);
      }
      table(x, w * 0.8, 0.95, 0.35, 1.25, pick(PAINTS.cloth));
      for (let i = 0; i < 6; i++) p.ink(pick(PAINTS.cloth), M.cloth).box(x - w * 0.36 + i * w * 0.12, x - w * 0.36 + i * w * 0.12 + w * 0.1, 0.95, 1.12 + r() * 0.3, 0.45, 1.15, "bd");
      break;
    }
    case 2: { // Tea house: counter, urn, kettles and two benches.
      table(x, w * 0.86, 1.15, 0.1, 0.85);
      p.ink(s("#d8a24a"), M.paint).lathe([[0.24, 0], [0.34, 0.12], [0.36, 0.7], [0.22, 0.9], [0.1, 1.0], [0.1, 1.12], [0.02, 1.2]], x - w * 0.22, 1.15, 0.45, 9);
      for (let i = 0; i < 3; i++) p.ink(i % 2 ? s("#3f7fa0") : s("#d8a24a")).lathe([[0.15, 0], [0.2, 0.12], [0.14, 0.28], [0.03, 0.36]], x + 0.1 + i * 0.45, 1.15, 0.5, 8);
      table(x + w * 0.2, 1.7, 0.62, 1.35, 1.75);
      out.people.push(guest(p, x - w * 0.05, 0, -0.55, 0, seed + 3), guest(p, x + w * 0.2, 0.08, 1.55, 0.3, seed + 9, true));
      break;
    }
    case 3: { // Brass and lamps.
      table(x, w * 0.85, 0.9, 0.3, 1.2, s("#8c2f3a"));
      for (let i = 0; i < 6; i++) {
        const X = x - w * 0.36 + i * w * 0.144, k = 0.7 + r() * 0.6;
        p.ink(s("#e0a93f")).lathe([[0.1 * k, 0], [0.2 * k, 0.14 * k], [0.14 * k, 0.34 * k], [0.06 * k, 0.5 * k], [0.11 * k, 0.62 * k]], X, 0.9, 0.75, 8);
      }
      for (let i = 0; i < 4; i++) lantern(p, l + 0.5 + i * (w - 1) / 3, 2.5 + (i % 2) * 0.35, 0.22, 1.05, [s("#f0b24a"), s("#d8574a"), s("#f0c878"), s("#3f9a8e")][i]!, 0.5);
      break;
    }
    case 4: { // Books and prints.
      table(x, w * 0.88, 0.85, 0.3, 1.3);
      for (let i = 0; i < 12; i++) {
        const X = x - w * 0.4 + (i % 6) * w * 0.135, h = 0.12 + r() * 0.34;
        p.ink([s("#b0413b"), s("#e6cf9c"), s("#2f6f72"), s("#d99e4e"), s("#3b5488")][Math.floor(r() * 5)]!).box(X, X + w * 0.11, 0.85, 0.85 + h, i < 6 ? 0.35 : 0.85, i < 6 ? 0.78 : 1.24, "bd");
      }
      break;
    }
    case 5: { // Spice and sweets: round heaps on a tiled counter.
      p.ink(s("#d9b48c"), M.block).box(l + 0.15, l + w - 0.15, 0, 0.95, 0.25, 1.25, "bd");
      for (let i = 0; i < 6; i++) p.ink([s("#e07b2c"), s("#e8b838"), s("#a83a2c"), s("#8a8a3a"), s("#c9945a"), s("#e6d0a0")][i]!, M.goods, { phase: 40 + i }).lathe([[0.3, 0], [0.24, 0.2], [0.1, 0.4], [0.01, 0.46]], l + 0.5 + i * (w - 1) / 5, 0.95, 0.72, 9);
      out.people.push(guest(p, x + 0.4, 0, -0.35, 0, seed + 5));
      break;
    }
    case 6: { // Pots and baskets.
      for (let i = 0; i < 7; i++) {
        const k = 0.8 + r() * 0.7;
        p.ink(i % 3 ? s("#c4704a") : s("#c9a066"), i % 3 ? M.paint : M.goods, { phase: i }).lathe([[0.16 * k, 0], [0.34 * k, 0.26 * k], [0.3 * k, 0.52 * k], [0.16 * k, 0.66 * k], [0.2 * k, 0.76 * k]], l + 0.4 + i * (w - 0.8) / 6, 0, 0.5 + (i % 2) * 0.55, 9);
      }
      break;
    }
    default: { // Kites and paper lamps.
      for (let i = 0; i < 5; i++) {
        const X = l + 0.5 + i * (w - 1) / 4, Y = 2.35 + (i % 2) * 0.6, k = 0.42 + r() * 0.14, c = pick(PAINTS.cloth);
        p.ink(c, M.cloth, { phase: 0 }).plate([[X, Y - k * 1.25], [X + k, Y], [X, Y + k], [X - k, Y]], 0.1, 0.14);
      }
      table(x, w * 0.75, 0.85, 0.35, 1.1, pick(PAINTS.cloth));
    }
  }
}
function guest(p: Press, x: number, y: number, z: number, turn: number, seed: number, seated = false): Guest {
  const [X, Y, Z] = p.spot(x, y, z);
  return { x: X, y: Y, z: Z, yaw: p.yaw + turn, seed, seated };
}

/** Some shops close after dark. The same ones do at every level of detail. */
const closed = (seed: number, k: Look) => rnd(seed * 7 + 5)() > (k.open ?? 0.8);
export const isDoor = (seed: number) => rnd(seed * 3 + 11)() < 0.16;
/** The light a bay throws on the pavement. */
export function glowOf(p: Press, x: number, seed: number, k: Look) {
  if (closed(seed, k)) return;
  const r = rnd(seed * 5 + 23), a = r(), b = r(), c = r();
  if (isDoor(seed)) p.shine(x, 0, 1.1, 5.5, 0.5, 1);
  else p.shine(x, 0, 1.4, 7 + 2.4 * a, 0.7 + 0.4 * b, c < (k.neon ?? 0.04) ? (a < 0.5 ? 3 : 4) : a < 0.55 ? 0 : a < 0.8 ? 1 : 2);
}

/** One bay of the street floor: an arch with a real shop behind it. */
export function shop(p: Press, x: number, B: number, k: Look, seed: number, out: Extras, detail: number) {
  const r = rnd(seed * 3 + 11), fine = detail > 1, cusp = k.street === "cusp";
  const flat = k.street === "flat", w = Math.min(B - (flat ? 0.7 : cusp ? 1.5 : 1.15), 4.3), spring = flat ? 4.55 : 3.15, rise = flat ? 0 : k.street === "round" ? w / 2 : Math.min(2.35, w * 0.6);
  const h = hole(k.street, x, w, 0.22, spring, rise, fine ? 6 : 3), door = r() < 0.16;
  const depth = door ? 0.9 : 2.3, kind = Math.floor(r() * 8), l = x - w / 2 - 0.3, q = x + w / 2 + 0.3, top = spring + rise + 0.2;
  if (fine) {
    p.ink(k.trim, k.stuff === M.brick ? M.ring : M.paint, { line: 2 });
    if (cusp) {
      // A cusped opening sits in a flat frame, the way it does on a haveli gate.
      const a = x - w / 2 - 0.34, c = x + w / 2 + 0.34, y1 = Math.min(5.85, top + 0.2);
      p.ink(k.trim);
      wall(p, a, c, 0.22, y1, [h], 0.07);
      p.ink(k.band).box(a - 0.12, a, 0.22, y1 + 0.12, 0, 0.14, "bd").box(c, c + 0.12, 0.22, y1 + 0.12, 0, 0.14, "bd").box(a, c, y1, y1 + 0.12, 0, 0.14, "blr");
    } else if (!flat) hood(p, h, 0.36, 0, 0.12);
    p.ink(k.wall, k.stuff, { hollow: 0.12 });
    reveal(p, h, -0.8, cusp ? 0.07 : 0);
  }
  if (door) {
    p.ink(k.wood, M.plank).face(x - w / 2, x + w / 2, 0.22, spring, -0.7);
    p.ink(k.wood, M.jali, { phase: 90 }).face(x - w / 2, x + w / 2, spring, top, -0.72);
    if (fine) {
      p.ink(k.wood).box(x - 0.09, x + 0.09, 0.22, spring, -0.7, -0.56, "bud").box(x - w / 2, x + w / 2, spring - 0.12, spring + 0.12, -0.7, -0.52, "blr");
      for (const side of [-1, 1]) for (let i = 0; i < 2; i++) p.box(x + side * w * 0.25 - w * 0.17, x + side * w * 0.25 + w * 0.17, 0.5 + i * 1.35, 1.6 + i * 1.35, -0.7, -0.62);
    }
    return h;
  }
  const shut = closed(seed, k) ? 64 : 0;
  if (fine) {
    // Back, sides and ceiling of the shop.
    p.ink(s("#d9973f"), M.room, { phase: (seed & 63) + shut });
    p.quad(l, 0.22, -depth, q, 0.22, -depth, q, top, -depth, l, top, -depth, undefined, [0.5, 0.97]);
    p.ink(s("#c98a42"), M.room, { phase: ((seed + 9) & 63) + shut });
    p.quad(l, 0.22, -0.75, l, 0.22, -depth, l, top, -depth, l, top, -0.75, undefined, [0.55, 0.97]);
    p.quad(q, 0.22, -depth, q, 0.22, -0.75, q, top, -0.75, q, top, -depth, undefined, [0.55, 0.97]);
    p.ink(gloom, M.paint, { hollow: 0.85 }).slab(l, q, -depth, -0.75, top, true);
    p.ink(dust, M.paving, { hollow: 0.2 }).slab(l, q, -depth, 0, 0.21);
    goods(p, x, w, -depth, kind, seed, out);
  } else p.ink(s("#d9973f"), M.room, { phase: (seed & 63) + shut }).quad(l, 0.22, -0.5, q, 0.22, -0.5, q, top, -0.5, l, top, -0.5, undefined, [0.45, 0.95]);
  const sheet = PAINTS.cloth[Math.floor(r() * 8)]!, covered = r() < 0.8;
  if (covered) awning(p, x, flat ? 4.5 : 3.75, Math.min(B * 0.98, w + 0.7), 1.9 + r() * 0.7, sheet, r() < 0.4, fine, seed);
  if (r() < (covered ? 0.55 : 0.9)) {
    const W = Math.min(B * 0.92, w + 0.5), S = 0.95, Y = covered ? (flat ? 4.62 : 3.9) : 4.35;
    p.ink(k.wood).box(x - W / 2 - 0.07, x + W / 2 + 0.07, Y - 0.07, Y + S + 0.07, 0, 0.2);
    const [X, y, Z] = p.spot(x, Y + S / 2, 0.215);
    out.signs.push({ x: X, y, z: Z, yaw: p.yaw, w: W, h: S, cell: Math.floor(r() * 64), cut: p.cuts(W + 0.14) });
  }
  return h;
}

/** Windows of one bay on one floor. Returns the holes to cut. */
export function windows(k: Look, x: number, B: number, y: number, tall: number): Hole[] {
  const n = B < 3 ? 1 : k.set, foot = y + (k.set === 3 ? 1.35 : 0.98);
  const w = k.set === 3 ? Math.min(1.25, B / 3.4) : n === 2 ? Math.min(1.25, B * 0.27) : Math.min(1.75, B * 0.44), gap = k.set === 3 ? w + 0.16 : w + 0.34;
  const rise = k.upper === "flat" ? 0 : k.upper === "round" ? w / 2 : k.upper === "segment" ? w * 0.24 : w * 0.72;
  return Array.from({ length: n }, (_, i) => hole(k.upper, x + (i - (n - 1) / 2) * gap, w, foot, foot + tall - rise, rise, 4));
}

/** One side of a building, drawn on the plane z = 0 from the street up. */
export function facade(p: Press, W: number, o: Front, out: Extras) {
  const { look: k, storeys, seed, street, detail } = o, r = rnd(seed), fine = detail > 1, ground = o.ground !== false;
  const base = ground ? GROUND : 0, H = base + storeys * STOREY;
  const n = Math.max(1, Math.round(W / (k.set === 3 ? 5.4 : 4.9))), B = W / n, L = -W / 2;
  const at = (i: number) => L + (i + 0.5) * B;
  const homely = !!k.dado && street && ground;
  if (homely) home(p, W, k, seed, o.main !== false, detail, out);
  else if (street && ground) for (let i = 0; i < n; i++) glowOf(p, at(i), seed * 17 + i * 29, k);
  if (!detail) return far(p, W, H, n, o);

  /* street floor */
  if (ground) {
    if (homely) { /* drawn above */ }
    else if (street) {
      const holes: Hole[] = [];
      for (let i = 0; i < n; i++) holes.push(shop(p, at(i), B, k, seed * 17 + i * 29, out, detail));
      p.ink(k.wall, k.stuff);
      wall(p, L, -L, 0, GROUND, holes);
      p.ink(s("#a88a7c"), M.block).box(L, -L, 0, 0.22, 0, 0.3, "blr");
      if (fine) {
        // Piers get a plain base and a capital where the arches spring.
        p.ink(k.trim);
        for (let i = 0; i <= n; i++) {
          const x = L + i * B, a = Math.max(L, x - 0.36), b = Math.min(-L, x + 0.36);
          p.box(a, b, 0.22, 0.95, 0, 0.16, "bd");
          p.box(a, b, 3.0, 3.24, 0, 0.15, "b");
        }
      }
    } else {
      p.ink(k.wall, k.stuff).face(L, -L, 0, GROUND, 0);
      p.ink(s("#8d6f63"), M.block).box(L, -L, 0, 0.7, 0, 0.12, "blr");
      if (fine) lane(p, W, seed, out);
    }
    p.ink(k.trim).box(L, -L, GROUND - 0.42, GROUND - 0.1, 0, 0.34, "blr");
    p.ink(k.band).box(L, -L, GROUND - 0.1, GROUND + 0.06, 0, 0.2, "blrd");
  }

  /* which bays carry a balcony */
  const hang = new Map<number, number>();
  if (street && storeys > 1) {
    const plan = Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const yes = plan === 0 ? i === n >> 1 : plan === 1 ? i % 3 === 1 : plan === 2 ? i === 0 || i === n - 1 : i === Math.floor(n * 0.3) || i === Math.floor(n * 0.75);
      if (yes) hang.set(i, storeys > 3 && r() < 0.4 ? 2 : 1 + (r() < 0.3 ? 1 : 0));
    }
  }
  const boxed = (i: number, f: number) => hang.has(i) && (hang.get(i) === f + 1 || (hang.get(i) === 1 && f === 0) || (storeys > 4 && f === 3 && k.set !== 3));
  const hung = () => { for (let f = 0; f < storeys; f++) for (let i = 0; i < n; i++) if (boxed(i, f)) jharoka(p, at(i), base + f * STOREY + 0.12, Math.min(B * 0.88, 4.6), STOREY * 0.94, 1.75, k.wood, k.trim, seed + i * 3 + f, fine); };

  if (!fine || !street) {
    // Lanes and middle distance: windows are drawn on, ledges are real.
    painted(p, W, base, H, n, o);
    p.ink(k.trim);
    for (let f = 1; f < storeys; f++) p.box(L, -L, base + f * STOREY - 0.12, base + f * STOREY + 0.1, 0, 0.2, "blr");
    hung();
    p.box(L - 0.4, -L + 0.4, H - 0.36, H + 0.04, 0, 0.6, "b");
    if (homely) upstairs(p, W, k, seed, storeys, detail, Array.from({ length: n }, (_, i) => ({ x: at(i), w: B })), boxed);
    return parapet(p, W, H, k, seed, false, street);
  }

  /* floors above */
  for (let f = 0; f < storeys; f++) {
    const y = base + f * STOREY, tall = f === 0 ? 2.75 : f === storeys - 1 ? 2.2 : 2.5, holes: Hole[] = [];
    for (let i = 0; i < n; i++) if (!boxed(i, f)) holes.push(...windows(k, at(i), B, y, tall));
    p.ink(k.wall, k.stuff);
    wall(p, L, -L, y, y + STOREY, holes);
    holes.forEach((h, i) => {
      const id = (seed * 7 + f * 41 + i * 23) & 255, l = h.x - h.w / 2, q = h.x + h.w / 2, top = Math.max(...h.head.map((a) => a[1])), cusp = k.upper === "cusp";
      p.ink(k.wood, M.glass, { phase: id }).quad(l, h.foot, -0.42, q, h.foot, -0.42, q, top, -0.42, l, top, -0.42, [0, 0, 2, 0, 2, 3, 0, 3]);
      p.ink(k.wall, k.stuff, { hollow: 0.2 });
      reveal(p, h, -0.42, cusp ? 0.06 : 0);
      if (cusp) {
        p.ink(k.trim);
        wall(p, l - 0.2, q + 0.2, h.foot, top + 0.24, [h], 0.06);
        p.box(l - 0.3, q + 0.3, top + 0.24, top + 0.44, 0, 0.36, "b");
      } else if (k.upper !== "flat") hood(p.ink(k.trim, k.stuff === M.brick ? M.ring : M.paint), h, 0.17, 0, 0.1, 0.25, f < 2);
      else p.ink(k.trim).box(l - 0.12, q + 0.12, top, top + 0.2, 0, 0.42, "bu");
      p.ink(k.trim).box(l - 0.12, q + 0.12, h.foot - 0.16, h.foot, 0, 0.2, "b");
      // Shutters: some stand open against the wall, some are half closed.
      const state = (id * 13) % 7;
      if (k.set < 3 && state < 4) {
        const sw = h.w / 2, y0 = h.foot + 0.02, y1 = h.head[0]![1];
        p.ink(k.wood, M.slat);
        if (state < 2 && k.set === 1) for (const side of [-1, 1]) p.box(side < 0 ? l - sw : q, side < 0 ? l : q + sw, y0, y1, 0.02, 0.09, "bud");
        else p.at(state % 2 ? l : q, 0, -0.06, state % 2 ? -0.9 : 0.9, () => p.box(state % 2 ? 0 : -sw, state % 2 ? sw : 0, y0, y1, -0.03, 0.03, "ud"));
      }
    });
    // Slim columns between paired windows, a lattice band under the sills.
    if (k.set === 2) for (let i = 0; i < n; i++) if (!boxed(i, f)) p.ink(k.trim).lathe([[0.15, 0], [0.15, 0.16], [0.09, 0.24], [0.08, tall - 1.05], [0.16, tall - 0.86], [0.16, tall - 0.72]], at(i), y + 0.98, 0.04, 6);
    p.ink(k.trim).box(L, -L, y + 0.74, y + 0.84, 0, 0.13, "blr");
    p.ink(k.band, f % 2 || k.set === 3 ? M.paint : M.jali, { phase: 90 }).box(L, -L, y + 0.08, y + 0.74, 0, 0.04, "blrud");
    if (f) p.ink(k.trim).box(L, -L, y - 0.12, y + 0.08, 0, 0.22, "blr");
    // Iron balconies for the plaster and stone houses.
    if (k.set === 1 && f > 0) for (let i = 0; i < n; i++) if (!boxed(i, f) && (seed + i * 5 + f * 11) % 4 === 0) {
      const x = at(i), w = B * 0.72;
      p.ink(k.trim).box(x - w / 2, x + w / 2, y + 0.62, y + 0.8, 0, 1.15);
      p.ink(iron, M.iron);
      for (let j = 0; j <= 8; j++) { const X = x - w / 2 + (w * j) / 8; p.box(X - 0.025, X + 0.025, y + 0.8, y + 1.72, 1.07, 1.12, "ubd"); }
      p.box(x - w / 2, x + w / 2, y + 1.7, y + 1.78, 1.05, 1.14, "");
      for (const e of [-1, 1]) p.box(x + (e * w) / 2 - 0.03, x + (e * w) / 2 + 0.03, y + 1.7, y + 1.78, 0, 1.1);
    }
  }
  hung();
  if (k.set !== 3) {
    // Corner piers tie the floors together.
    p.ink(k.trim === lime ? k.trim : k.wall, k.stuff);
    for (const e of [-1, 1]) p.box(e < 0 ? L : -L - 0.62, e < 0 ? L + 0.62 : -L, base, H - 0.8, 0, 0.2, "bud");
  } else {
    // Deco fins run past the roof.
    p.ink(k.trim);
    for (const x of n > 2 ? [at(n >> 1) - B / 2, at(n >> 1) + B / 2] : [0]) p.box(x - 0.2, x + 0.2, base, H + 3.2, 0, 0.7, "bd");
  }

  /* cornice */
  p.ink(k.band).box(L - 0.12, -L + 0.12, H - 0.95, H - 0.72, 0, 0.22, "bu");
  p.ink(k.trim);
  const m = Math.round(W / 0.72);
  for (let i = 0; i < m; i++) { const x = L + (W * (i + 0.5)) / m; p.box(x - 0.13, x + 0.13, H - 0.72, H - 0.36, 0, 0.5, "bu"); }
  p.box(L - 0.5, -L + 0.5, H - 0.36, H - 0.12, 0, 0.72, "b");
  p.box(L - 0.3, -L + 0.3, H - 0.12, H + 0.04, 0, 0.5, "bd");
  if (homely) upstairs(p, W, k, seed, storeys, detail, Array.from({ length: n }, (_, i) => ({ x: at(i), w: B })), boxed);
  parapet(p, W, H, k, seed, true, street);
}

/** The drawn-window version of a wall material. */
export const panesOn = (stuff: Matter): Matter => (stuff === M.plaster ? M.panesPlaster : stuff === M.block ? M.panesBlock : M.panes);
/** Upper floors as one sheet with the windows drawn on by the shader. */
function painted(p: Press, W: number, y0: number, y1: number, n: number, o: Front) {
  const { look: k, storeys, seed } = o, kind = k.upper === "flat" ? 3 : k.upper === "round" || k.upper === "segment" ? 1 : 0, m = n * (k.set === 2 ? 2 : 1), L = -W / 2;
  p.ink(k.wall, panesOn(k.stuff), { phase: kind + ((seed % 30) << 3) });
  const c = Math.ceil(W / 17);
  for (let i = 0; i < c; i++) {
    const a = i / c, b = (i + 1) / c;
    p.quad(L + W * a, y0, 0, L + W * b, y0, 0, L + W * b, y1, 0, L + W * a, y1, 0, [m * a, 0, m * b, 0, m * b, storeys, m * a, storeys]);
  }
}

/** The line where a house meets the sky. */
function parapet(p: Press, W: number, H: number, k: Look, seed: number, fine: boolean, street: boolean) {
  const L = -W / 2;
  if (k.crown === "merlon" || !street) {
    p.ink(k.wall, k.stuff).box(L, -L, H, H + 0.85, -0.35, 0.05, "");
    p.ink(k.trim).box(L, -L, H + 0.85, H + 0.98, -0.42, 0.12, "");
    if (street) {
      const n = Math.round(W / 1.15);
      p.ink(k.wall, fine ? k.stuff : M.paint);
      for (let i = 0; i < n; i++) {
        const x = L + (W * (i + 0.5)) / n;
        if (fine) p.plate([[x - 0.36, H + 0.98], [x + 0.36, H + 0.98], [x + 0.36, H + 1.45], [x, H + 1.92], [x - 0.36, H + 1.45]], -0.28, 0, true);
        else p.box(x - 0.34, x + 0.34, H + 0.98, H + 1.7, -0.28, 0, "bd");
      }
    }
  } else if (k.crown === "rail") {
    p.ink(k.trim).box(L, -L, H, H + 0.2, -0.35, 0.08, "").box(L, -L, H + 1.05, H + 1.25, -0.35, 0.1, "");
    p.ink(k.trim, M.jali, { phase: 90 }).box(L, -L, H + 0.2, H + 1.05, -0.2, 0, "ud");
    const n = Math.max(2, Math.round(W / 4.9));
    p.ink(k.trim);
    for (let i = 0; i <= n; i++) {
      const x = L + (W * i) / n + (i ? (i === n ? -0.3 : 0) : 0.3);
      p.box(x - 0.3, x + 0.3, H, H + 1.45, -0.42, 0.16, "");
      if (fine) p.lathe([[0.2, 0], [0.26, 0.16], [0.16, 0.42], [0.05, 0.62], [0.01, 0.85]], x, H + 1.45, -0.13, 8);
    }
  } else if (k.crown === "gable") {
    p.ink(k.wall, k.stuff).box(L, -L, H, H + 1.0, -0.4, 0.05, "");
    p.ink(k.trim).box(L, -L, H + 1.0, H + 1.18, -0.48, 0.14, "");
    const w = Math.min(W * 0.42, 8.5), top = H + 1.18 + w * 0.5;
    p.ink(k.wall, k.stuff).plate([[-w / 2, H + 0.9], [w / 2, H + 0.9], [w / 2, H + 1.7], [w * 0.36, H + 2.0], [w * 0.2, top - 0.5], [0, top], [-w * 0.2, top - 0.5], [-w * 0.36, H + 2.0], [-w / 2, H + 1.7]], -0.4, 0.14, true, 0, H + 1.6);
    if (fine) {
      p.ink(k.trim);
      const ring: Pt[] = [], n = 14;
      for (let i = 0; i < n; i++) ring.push([Math.cos((i / n) * 6.2832) * w * 0.13, H + 2.0 + w * 0.1 + Math.sin((i / n) * 6.2832) * w * 0.13]);
      p.plate(ring, 0.1, 0.26);
      p.ink(k.dark, M.paint, { hollow: 0.8 }).plate(ring.map(([x, y]) => [x * 0.72, H + 2.0 + w * 0.1 + (y - H - 2.0 - w * 0.1) * 0.72]), 0.2, 0.28);
      for (const e of [-1, 0, 1]) p.ink(k.trim).lathe([[0.16, 0], [0.26, 0.2], [0.12, 0.5], [0.2, 0.62], [0.02, 1.15]], e * w * 0.5 * (e ? 1 : 0), e ? H + 1.7 : top - 0.1, -0.12, 8);
    }
    for (const e of [-1, 1]) p.ink(k.wall, k.stuff).box(e < 0 ? L : -L - 0.9, e < 0 ? L + 0.9 : -L, H, H + 2.1, -0.75, 0.15, "");
  } else if (k.crown === "step") {
    for (let i = 0; i < 3; i++) {
      const w = W * (1 - i * 0.28);
      p.ink(i % 2 ? k.trim : k.wall, i % 2 ? M.paint : k.stuff).box(-w / 2, w / 2, H + i * 0.75, H + (i + 1) * 0.75, -0.4, 0.08 + i * 0.05, "");
    }
  } else {
    p.ink(k.trim, M.block).box(L, -L, H, H + 1.05, -0.45, 0.1, "");
    if (fine) garden(p, W, H + 1.05, seed);
  }
}

/** Creepers and pots along a roof edge. */
export function garden(p: Press, W: number, y: number, seed: number) {
  const r = rnd(seed + 5), n = Math.round(W / 0.9);
  for (let i = 0; i < n; i++) {
    if (r() < 0.25) continue;
    const x = -W / 2 + (W * (i + 0.5)) / n, a = 0.45 + r() * 0.5;
    p.ink([s("#6f8a3a"), s("#4c6e35"), s("#93994a")][i % 3]!, M.leaf, { hollow: 0.1 });
    p.lathe([[0.02, -0.3 - r() * 1.4], [a * 0.8, 0], [a, a * 0.5], [a * 0.6, a], [0.02, a * 1.15]], x, y, -0.05, 6, false);
  }
}

/** Side of a house on a lane: pipes, wires, coolers and old posters. */
function lane(p: Press, W: number, seed: number, out: Extras) {
  const r = rnd(seed + 71), L = -W / 2;
  p.ink(iron, M.iron);
  for (let i = 0; i < 2; i++) { const x = L + 1 + r() * (W - 2); p.box(x - 0.07, x + 0.07, 0, GROUND + STOREY * 2, 0, 0.16); }
  for (let i = 0; i < Math.round(W / 6); i++) {
    const x = L + 1.4 + r() * (W - 2.8), y = GROUND + 1.2 + Math.floor(r() * 2) * STOREY;
    p.ink(s("#d9cdb4"), M.slat).box(x - 0.55, x + 0.55, y, y + 0.8, 0.05, 0.6, "b");
  }
  if (r() < 0.7) {
    const x = r() * (W - 7) - (W - 7) / 2, [X, Y, Z] = p.spot(x, 2.4, 0.06);
    out.signs.push({ x: X, y: Y, z: Z, yaw: p.yaw, w: 5.4, h: 3.2, cell: 64 + (seed & 7) });
  }
}

/** A distant front: flat wall with drawn windows, a true cornice and the odd balcony. */
function far(p: Press, W: number, H: number, n: number, o: Front) {
  const { look: k, storeys, street, seed } = o, L = -W / 2, ground = o.ground !== false, base = ground ? GROUND : 0;
  if (ground && !(k.dado && street)) {
    if (street) {
      const shut = (i: number) => closed(seed * 17 + i * 29, k);
      for (let i = 0, j = 0; i < n; i = j) {
        const dark = shut(i);
        while (j < n && shut(j) === dark) j++;
        p.ink(k.wall, M.room, { hollow: 0.4, phase: dark ? 64 : 0 }).face(L + (i * W) / n, L + (j * W) / n, 0, 3.6, 0);
      }
    } else p.ink(k.wall, k.stuff).face(L, -L, 0, 3.6, 0);
    p.ink(k.wall, M.paint).face(L, -L, 3.6, GROUND, 0);
    if (street) p.ink(PAINTS.cloth[seed % 8]!, M.cloth, { phase: 1 }).quad(L, 3.0, 1.9, -L, 3.0, 1.9, -L, 4.0, 0.05, L, 4.0, 0.05, [0, 0, W / 1.6, 0, W / 1.6, 1, 0, 1]);
  }
  painted(p, W, base, H, n, o);
  if (street && storeys > 1) for (let i = 1; i < n; i += 3) jharoka(p, L + (i + 0.5) * (W / n), base + 0.12, 3.8, STOREY * 0.94, 1.6, k.wood, k.trim, seed, false);
  p.ink(k.trim).box(L, -L, H - 0.36, H + 0.04, 0, 0.6, "blr");
  p.ink(k.wall, M.paint).box(L, -L, H, H + 1.1, -0.35, 0.05, "dlr");
}
export { archLine, iron, lime, gloom, dust };
