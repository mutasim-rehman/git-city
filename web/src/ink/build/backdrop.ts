import * as T from "three";
import type { CityId } from "@/lib/types";
import { rnd } from "./facade";

/**
 * The painted distance behind a house: a big moon, layers of hills or sea or old
 * roofs, all cut from flat colour like stage scenery. Every shape is placed by the
 * angle at which the reader first sees it, so the page is composed the same way for
 * a small house and a tall one.
 */
export type P2 = [number, number];
export type Eye = { x: number; y: number; z: number; /** Where the middle of the page points. */ turn: number; tilt: number; /** From the roof line, 0, to the top edge of the page, 1. */ rise: (f: number) => number };

export class Scenery {
  pos: number[] = [];
  col: number[] = [];
  constructor(private eye: Eye) {}
  private put(u: number, v: number, far: number) {
    const a = u + this.eye.turn;
    this.pos.push(this.eye.x + far * Math.sin(a), this.eye.y + far * (v + this.eye.tilt), this.eye.z - far * Math.cos(a));
  }
  private ink(c: T.Color) { this.col.push(c.r, c.g, c.b); }
  /** Everything between two lines. */
  strip(top: P2[], foot: (u: number) => number, far: number, paint: string) {
    const c = new T.Color(paint);
    for (let i = 1; i < top.length; i++) {
      const [a, y] = top[i - 1]!, [b, w] = top[i]!;
      for (const [u, v] of [[a, foot(a)], [b, foot(b)], [b, w], [a, foot(a)], [b, w], [a, y]] as P2[]) { this.put(u, v, far); this.ink(c); }
    }
    return this;
  }
  shape(o: P2[], far: number, paint: string) {
    const c = new T.Color(paint), flat = o.map(([x, y]) => new T.Vector2(x, y));
    if (T.ShapeUtils.isClockWise(flat)) flat.reverse();
    for (const t of T.ShapeUtils.triangulateShape(flat, [])) for (const i of t) { this.put(flat[i]!.x, flat[i]!.y, far); this.ink(c); }
    return this;
  }
  dot(u: number, v: number, r: number, far: number, paint: string, sides = 6) { return this.shape(Array.from({ length: sides }, (_, i): P2 => [u + r * Math.cos((i / sides) * Math.PI * 2), v + r * Math.sin((i / sides) * Math.PI * 2)]), far, paint); }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.col, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    return g;
  }
}

/** Sharp crests and round valleys: folded waves of six sizes. */
export function crest(seed: number, wide: number) {
  const r = rnd(seed), waves = ([[1, 0.36], [2.3, 0.26], [5.1, 0.17], [11.3, 0.1], [24.7, 0.06], [53, 0.032]] as P2[]).map(([f, a]) => [(f * (0.88 + 0.24 * r())) / wide, a, r() * 9] as const);
  return (u: number) => waves.reduce((sum, [f, a, p]) => sum + a * (1 - 2 * Math.abs(Math.sin(u * f + p))), 0);
}

/** One ridge with its spurs. The sides turned from the moon are cut in a darker tone. */
export function ridge(s: Scenery, o: { seed: number; at: number; tall: number; wide: number; far: number; lit: string; dark: string; moon: number; pines?: number }) {
  const h = crest(o.seed, o.wide), r = rnd(o.seed + 9), top: P2[] = [], step = 0.0024;
  for (let u = -1.25; u <= 1.25; u += step) top.push([u, o.at + o.tall * h(u) + (o.pines ? o.pines * (0.35 + 0.65 * r()) * (top.length % 2) : 0)]);
  s.strip(top, () => -0.35, o.far, o.lit);
  // Peaks that stand clear of their neighbours each get one shaded side.
  const reach = 9, line = o.pines ? top.map(([u]): P2 => [u, o.at + o.tall * h(u)]) : top;
  for (let i = reach; i < line.length - reach; i++) {
    const [pu, pv] = line[i]!;
    let peak = true;
    for (let k = -reach; k <= reach; k++) if (line[i + k]![1] > pv) peak = false;
    if (!peak) continue;
    const dir = pu < o.moon ? -1 : 1;
    let j = i;
    while (j + dir > 0 && j + dir < line.length - 1 && (line[j + dir]![1] < line[j]![1] + 0.0004 || Math.abs(j - i) < 4) && Math.abs(j - i) < 64) j += dir;
    if (Math.abs(j - i) < 5) continue;
    const [vu, vv] = line[j]!, drop = pv - vv, deep = drop * (1.5 + r()) + o.tall * 0.3, shape: P2[] = [];
    for (let k = i; k !== j + dir; k += dir) shape.push(line[k]!);
    // Down the gully, then back up the spine of the spur in short strokes.
    shape.push([vu + (pu - vu) * 0.22, vv - deep * 0.34], [vu + (pu - vu) * 0.16, vv - deep * 0.55]);
    const foot: P2 = [pu + dir * (Math.abs(vu - pu) * 0.18) - dir * drop * 0.5, pv - drop - deep];
    shape.push(foot);
    const n = 6;
    for (let k = 1; k < n; k++) { const t = k / n, bend = (k % 2 ? 1 : -0.5) * drop * 0.16 * (1 - t * 0.6); shape.push([foot[0] + (pu - foot[0]) * t + dir * bend, foot[1] + (pv - foot[1]) * t]); }
    s.shape(shape, o.far - 1.2, o.dark);
  }
  return line;
}

const GLOW = "#ffcf86";
/** A low line of roofs, domes and minarets. */
export function roofs(s: Scenery, o: { seed: number; at: number; tall: number; far: number; paint: string; lights: number }) {
  const r = rnd(o.seed), top: P2[] = [], lit: P2[] = [];
  for (let u = -1.25; u < 1.25; ) {
    const w = 0.012 + r() * 0.026, h = o.at + o.tall * (0.25 + 0.75 * r()) * (r() < 0.2 ? 1.25 : 0.9), kind = r();
    if (kind < 0.13) { const q = w * 0.42, m = u + w / 2; top.push([u, h * 0.98], [m - q, h * 0.98]); for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); top.push([m + q * Math.cos(a) * (1 + 0.12 * Math.sin(a * 2)), h + q * 1.12 * Math.sin(a)]); if (i === 5) top.push([m, h + q * 1.12 + 0.009]); } top.push([u + w, h * 0.98]); }
    else if (kind < 0.24) { const m = u + w / 2, q = 0.0024, up = h + 0.034 + r() * 0.022; top.push([u, h], [m - q, h], [m - q, up], [m - q * 1.9, up], [m - q * 1.9, up + 0.003], [m - q, up + 0.003], [m, up + 0.012], [m + q, up + 0.003], [m + q * 1.9, up + 0.003], [m + q * 1.9, up], [m + q, up], [m + q, h], [u + w, h]); }
    else { top.push([u, h], [u + w * 0.62, h], [u + w * 0.62, h + 0.006 * r()], [u + w, h - 0.004 * r()]); }
    for (let i = 0; i < 3; i++) if (r() < o.lights) lit.push([u + w * (0.2 + 0.6 * r()), h - 0.012 - 0.03 * r()]);
    u += w;
  }
  s.strip(top, () => -0.35, o.far, o.paint);
  for (const [u, v] of lit) s.shape([[u - 0.0016, v - 0.0022], [u + 0.0016, v - 0.0022], [u + 0.0016, v + 0.0022], [u - 0.0016, v + 0.0022]], o.far - 1, GLOW);
}
/** A fighting kite with its small stiff tail. */
export function kite(s: Scenery, u: number, v: number, k: number, lean: number, a: string, b: string) {
  const at = (x: number, y: number): P2 => [u + k * (x * Math.cos(lean) - y * Math.sin(lean)), v + k * (x * Math.sin(lean) + y * Math.cos(lean))];
  s.shape([at(0, 1), at(-0.86, 0.1), at(0, -0.72), at(0.86, 0.1)], 150, a).shape([at(0, 1), at(-0.86, 0.1), at(0, 0.1)], 149.5, b).shape([at(0, -0.6), at(-0.24, -1), at(0.24, -1)], 149, b);
}

export function backdrop(city: CityId, eye: Eye, seed: number) {
  const s = new Scenery(eye), /* measured from the roof line, in the same units as everything else */ up = (f: number) => eye.rise(0) + f * 0.133, high = eye.rise(1), moon = { u: 0.226, v: Math.max(up(0.5), high - 0.089), r: 0.041 }, r = rnd(seed + 3);
  // The moon has a face, drawn in one darker tone.
  s.dot(moon.u, moon.v, moon.r, 420, "#f7e6bd", 44);
  for (const [x, y, w, h, a] of [[-0.42, 0.34, 0.3, 0.2, 0.5], [0.02, 0.52, 0.24, 0.13, 0.1], [-0.1, 0.06, 0.2, 0.16, -0.4], [0.4, 0.3, 0.2, 0.15, 0.9], [0.24, -0.42, 0.13, 0.1, 0.2], [-0.42, -0.4, 0.1, 0.08, 0]] as const)
    s.shape(Array.from({ length: 13 }, (_, i): P2 => { const t = (i / 13) * Math.PI * 2, k = 1 + 0.16 * Math.sin(i * 2.6 + x * 9), px = w * k * Math.cos(t), py = h * k * Math.sin(t); return [moon.u + moon.r * (x + px * Math.cos(a) - py * Math.sin(a)), moon.v + moon.r * (y + px * Math.sin(a) + py * Math.cos(a))]; }), 419, "#e6cb98");
  if (city === "islamabad") {
    ridge(s, { seed: 11, at: up(0.36), tall: 0.046, wide: 0.24, far: 390, lit: "#6f6a90", dark: "#625f88", moon: moon.u });
    ridge(s, { seed: 27, at: up(0.17), tall: 0.04, wide: 0.17, far: 330, lit: "#54608c", dark: "#475282", moon: moon.u });
    const near = ridge(s, { seed: 43, at: up(0), tall: 0.034, wide: 0.15, far: 270, lit: "#36486c", dark: "#2b3b5c", moon: moon.u, pines: 0.005 });
    // The road up the hill, one lamp at a time, and the restaurant at the top of it.
    const high = near.filter(([u]) => u > 0.12 && u < 0.21).reduce((a, b) => (b[1] > a[1] ? b : a)), way: P2[] = [[-0.09, -0.07], [0.055, -0.052], [-0.05, -0.036], [0.034, -0.023], [-0.018, -0.012], [0, -0.004]];
    for (let i = 1; i < way.length; i++) for (let k = 0; k < 9; k++) { const t = k / 9, [a, b] = way[i - 1]!, [c, d] = way[i]!; s.dot(high[0] + a + (c - a) * t, high[1] + b + (d - b) * t + 0.002 * Math.sin(k * 1.9), 0.0013, 266, GLOW, 5); }
    for (let i = 0; i < 9; i++) s.dot(high[0] - 0.012 + i * 0.003, high[1] + 0.0005 + 0.002 * (i % 3), 0.0017, 265, "#ffe0a0", 5);
  } else if (city === "lahore") {
    roofs(s, { seed: 5, at: up(0.02), tall: 0.05, far: 390, paint: "#6b6388", lights: 0.05 });
    roofs(s, { seed: 8, at: up(-0.16), tall: 0.044, far: 330, paint: "#4d5580", lights: 0.12 });
    roofs(s, { seed: 13, at: up(-0.4), tall: 0.04, far: 270, paint: "#354668", lights: 0.2 });
    ([[-0.235, 0.82, 0.012, 0.3, "#d8432f", "#ffe3ae"], [-0.15, 0.6, 0.008, -0.4, "#e8a53a", "#2f7f86"], [-0.285, 0.5, 0.0075, 0.5, "#2f8f8a", "#ffe3ae"], [0.145, 0.88, 0.008, -0.2, "#e8742f", "#4a5fae"], [0.3, 0.8, 0.0065, 0.35, "#ffe3ae", "#d8432f"]] as const).forEach(([u, v, k, lean, a, b]) => kite(s, u, eye.rise(v), k, lean, a, b));
  } else {
    // Sea to the horizon, a path of moonlight, ships waiting for the tide.
    s.strip(Array.from({ length: 60 }, (_, k): P2 => [-1.25 + (2.5 * k) / 59, up(0.2)]), () => -0.35, 400, "#3d5d80");
    s.strip(Array.from({ length: 160 }, (_, k): P2 => [-1.25 + (2.5 * k) / 159, up(-0.02) + 0.0022 * Math.sin(k * 1.3)]), () => -0.35, 380, "#33527a");
    for (let i = 0; i < 46; i++) { const t = i / 45, v = up(0.19) - t * 0.075, w = (0.005 + 0.02 * t) * (0.4 + 0.9 * r()), u = moon.u + (r() - 0.5) * (0.018 + 0.05 * t); s.shape([[u - w, v], [u, v - 0.0009 - 0.0012 * t], [u + w, v], [u, v + 0.0009 + 0.0012 * t]], 370, i % 4 ? "#f1d9a6" : "#cdb48e"); }
    for (const [u, k, c] of [[-0.18, 1, "#2a3854"], [0.07, 0.7, "#34456a"], [0.315, 0.85, "#2a3854"]] as const) { const v = up(0.15), o = (list: P2[]) => list.map(([x, y]): P2 => [u + x * 0.026 * k, v + y * 0.026 * k]); s.shape(o([[-1.1, 0.24], [-0.96, -0.08], [0.9, -0.08], [1.1, 0.26], [0.7, 0.2], [-0.5, 0.2], [-0.5, 0.62], [-0.82, 0.62], [-0.84, 0.24]]), 360, c); for (let i = 0; i < 5; i++) s.shape(o([[-0.36 + i * 0.22, 0.2], [-0.18 + i * 0.22, 0.2], [-0.18 + i * 0.22, 0.34 + 0.1 * (i % 2)], [-0.36 + i * 0.22, 0.34 + 0.1 * (i % 2)]]), 359, ["#a5473f", "#3f7f86", "#c18a3a"][i % 3]!); s.dot(u - 0.017 * k, v + 0.019 * k, 0.0016, 358, GLOW, 5); }
    roofs(s, { seed: 21, at: up(-0.42), tall: 0.034, far: 270, paint: "#33466a", lights: 0.2 });
  }
  // Evening haze between the last roofs and whatever is behind them.
  s.strip(Array.from({ length: 220 }, (_, k): P2 => { const u = -1.25 + (2.5 * k) / 219; return [u, up(-0.36) + 0.01 * Math.sin(u * 9 + seed) + 0.005 * Math.sin(u * 23 + 1)]; }), () => -0.35, 260, city === "karachi" ? "#5f6f92" : "#6a6789");
  return { geometry: s.geometry(), moon, eye };
}
