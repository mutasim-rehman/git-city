import type { CityId } from "@/lib/types";
import { seen } from "../palette";
import { rnd } from "./facade";
import { MIXED, W, ball, box, cable, chair, cup, cyl, disc, hoop, jar, pile, plant, rug, sack, stool, table, tube, tv, type Stand, type V3 } from "./fittings";
import { AIM, SHOWN, abacus, star8, steelDoor, telescope } from "./finds";
import { M, Press, archLine, hole, hood, reveal, wall, type Printed, type Pt } from "./press";
import { ladder, rackUnit, samovar } from "./rooms";
import { FIGURES } from "./sheets";

/**
 * Inside the three places in Crown Park: a dome with its shutters open, a village
 * house that tells the story of counting, and a brick vault under the lawn.
 * One unit is about 65 cm. A room runs along x, z grows from its back wall to its
 * front wall, and all four walls are drawn because the visitor walks about in it.
 */
const s = seen, { sin, cos, PI, asin, floor, hypot, min } = Math;
type RGB = [number, number, number];
/** One stretch of the room with lamps of its own. */
export type LampRoom = { from: number; to: number; at: V3; reach: number; hue: RGB; shade: RGB; at2: V3; reach2: number; hue2: RGB };
export type Story = { x: number; y: number; z: number; title: string; text: string };
/** A sheet that is lettered in the browser. */
export type Board = { kind: "digits" | "stars"; x: number; y: number; z: number; yaw: number; w: number; h: number };
export type Place = {
  shell: Printed; things: Printed; outside: Printed | null;
  people: Stand[]; boards: Board[]; stories: Story[]; lamps: LampRoom[];
  /** Things the visitor walks round: x0, x1, z0, z1. */
  solid: [number, number, number, number][];
  /** How far the visitor may go. */
  walk: [number, number, number, number];
  /** A round room with a straight terrace in front of it, for the observatory. */
  round?: { x: number; z: number; r: number; half: number; from: number };
  start: { x: number; z: number; yaw: number };
  left: number; width: number; deep: number; high: number;
  air: { hour: number; cloud: number; rain: number; mist: number; snow: number };
  sun: V3; middle: V3; reach: number;
  /** Colour of the sun that falls in, or black. */
  inlet: RGB;
};

/** A building of the city, as far as you can see it from up here. */
export type Tower = { x: number; z: number; w: number; d: number; h: number };

const stone = s("#e2cda6"), brick = s("#b9634a"), brick2 = s("#9c4d3b"), lime = s("#dcbd90"), gold = s("#e6b04f"), film = s("#3b2620"), tin = s("#9fb0b0"), ink = s("#241d24"), cedar = s("#7b4a2c"), cedar2 = s("#9a6540"), page = s("#f3e6c8");
const ring = (r: number, n: number, x = 0, y = 0): Pt[] => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);
/** Length along a line, counted in the stones of an arch. */
const paces = (o: Pt[]) => { const out = [0]; for (let i = 1; i < o.length; i++) out.push(out[i - 1]! + hypot(o[i]![0] - o[i - 1]![0], o[i]![1] - o[i - 1]![1]) / 0.42); return out; };
const clear = (hour: number) => ({ hour, cloud: 0.15, rain: 0, mist: 0, snow: 0 });

/* ---- things for more than one room ---- */
/** A reel of tape or film that stands on its edge and faces the reader. */
function reel(p: Press, x: number, y: number, z: number, r: number, paint: string) {
  p.ink(W.steel, M.iron, { line: 1 }).plate(ring(r, 14, x, y), z, z + 0.05);
  p.ink(film).plate(ring(r * 0.84, 14, x, y), z + 0.05, z + 0.1);
  p.ink(W.cream).plate(ring(r * 0.42, 10, x, y), z + 0.1, z + 0.14).ink(paint).plate(ring(r * 0.27, 8, x, y), z + 0.14, z + 0.18);
}
/** A square plinth of pale stone. */
function plinth(p: Press, x: number, z: number, w: number, d: number, h: number, paint = stone) {
  p.ink(paint, M.block).box(x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2, "d");
  p.ink(W.dark).box(x - w / 2 - 0.05, x + w / 2 + 0.05, 0, 0.16, z - d / 2 - 0.05, z + d / 2 + 0.05, "d").ink(W.cream).box(x - w / 2 - 0.08, x + w / 2 + 0.08, h, h + 0.1, z - d / 2 - 0.08, z + d / 2 + 0.08, "");
}
/** An open book, a little curved, with lines of writing. */
function book(p: Press, x: number, y: number, z: number, yaw: number, k: number, cover: string, seed: number) {
  p.at(x, y, z, yaw, () => {
    p.ink(cover); box(p, 0, 0, 0, 1.5 * k, 0.05 * k, 1.0 * k);
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 0.72 * k, b = ((i + 1) / 3) * 0.72 * k, h = (t: number) => (0.06 + 0.13 * sin(PI * (0.16 + 0.84 * (1 - t / (0.72 * k))))) * k, u0 = i / 3, u1 = (i + 1) / 3, l = e < 0 ? -b : a, r = e < 0 ? -a : b, U = e < 0 ? [1 - u1, 1 - u0] : [u0, u1];
      p.ink(page, M.paper, { phase: 5 * seed + (e < 0 ? 0 : 1), line: 1 }).quad(l, h(e < 0 ? b : a), 0.46 * k, r, h(e < 0 ? a : b), 0.46 * k, r, h(e < 0 ? a : b), -0.46 * k, l, h(e < 0 ? b : a), -0.46 * k, [U[0]!, 0, U[1]!, 0, U[1]!, 1, U[0]!, 1]);
      p.ink(W.cream, M.paint, { line: 1 }).quad(l, 0.05 * k, 0.46 * k, r, 0.05 * k, 0.46 * k, r, h(e < 0 ? a : b), 0.46 * k, l, h(e < 0 ? b : a), 0.46 * k);
    }
  });
}
/** The green lamp of every library, round enough to stand next to. */
function readingLamp(p: Press, x: number, y: number, z: number, yaw: number) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.brass, M.iron).lathe([[0.27, 0], [0.26, 0.05], [0.12, 0.1], [0.05, 0.16], [0.045, 0.7], [0.09, 0.74], [0.02, 0.8]], 0, 0, 0, 16, true).rod(-0.34, 0.72, 0, 0.34, 0.72, 0, 0.025);
    // Half a tube of green glass over a warm bulb.
    const n = 9, at = (i: number, r: number): [number, number] => { const a = -0.25 + (i / n) * (PI + 0.5); return [0.62 + r * sin(a), 0.04 + r * cos(a)]; };
    for (let i = 0; i < n; i++) { const [a, b] = at(i, 0.2), [c, d] = at(i + 1, 0.2); p.ink(s("#4f9a62"), M.lamp, { phase: 8 }).quad(-0.46, c, d, -0.46, a, b, 0.46, a, b, 0.46, c, d); p.ink(s("#e9f3d2"), M.lamp, { phase: 8, line: 1 }).quad(-0.45, a, b - 0.004, -0.45, c, d - 0.004, 0.45, c, d - 0.004, 0.45, a, b - 0.004); }
    p.ink(W.brass, M.iron); for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const [a, b] = at(i, 0.2), [c, d] = at(i + 1, 0.2); p.rod(e * 0.46, a, b, e * 0.46, c, d, 0.016); }
    p.ink(W.glow, M.lamp, { phase: 9 }); ball(p, 0, 0.62, 0.02, 0.09, 0.09, 8);
  });
}
/** A lamp on a long chain. `top` is where the ceiling is. */
function pendant(p: Press, x: number, y: number, z: number, top: number, paint: string, light = W.glow, k = 1) {
  p.ink(W.iron, M.iron, { line: 1 }).rod(x, y + 0.5 * k, z, x, top, z, 0.022);
  p.ink(light, M.lamp, { phase: 9 }); ball(p, x, y - 0.02, z, 0.2 * k, 0.2 * k, 12);
  p.ink(paint).lathe([[0.78 * k, 0], [0.7 * k, 0.13 * k], [0.3 * k, 0.42 * k], [0.14 * k, 0.5 * k], [0.12 * k, 0.66 * k], [0.02, 0.68 * k]], x, y, z, 14, true).ink(W.cream).lathe([[0.76 * k, 0.01], [0.24 * k, 0.4 * k]], x, y - 0.015, z, 14, true);
  // The white inside of the shade, seen from below.
  p.ink(W.cream); for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI, b = ((i + 1) / 14) * 2 * PI; p.quad(x + 0.74 * k * sin(b), y + 0.02, z + 0.74 * k * cos(b), x + 0.74 * k * sin(a), y + 0.02, z + 0.74 * k * cos(a), x + 0.22 * k * sin(a), y + 0.36 * k, z + 0.22 * k * cos(a), x + 0.22 * k * sin(b), y + 0.36 * k, z + 0.22 * k * cos(b)); }
}

/* ---- the vault ---- */
/** A cabinet as tall as a person that winds two reels of tape. */
function tapeDrive(p: Press, x: number, z: number, seed: number) {
  p.at(x, 0, z, 0, () => {
    p.ink(W.iron).box(-0.8, 0.8, 0, 0.14, 0, 0.9, "b").ink(seed % 2 ? s("#3f7f84") : s("#d8c39a")).box(-0.88, 0.88, 0.14, 3.24, 0, 0.96, "bd");
    p.ink(ink).face(-0.76, 0.76, 1.24, 3.08, 0.97); p.ink(W.steel, M.iron, { line: 1 }); for (const y of [1.24, 3.08]) p.box(-0.78, 0.78, y - 0.03, y + 0.03, 0.96, 1.02, "b"); for (const e of [-1, 1]) p.box(e * 0.77 - 0.025, e * 0.77 + 0.025, 1.24, 3.08, 0.96, 1.02, "b");
    const paint = MIXED[(seed * 3) % 8]!; reel(p, -0.38, 2.58, 0.98, 0.34, paint); reel(p, 0.38, 2.58, 0.98, 0.34, W.red);
    // The tape hangs down into two columns of air.
    for (const e of [-1, 1]) { p.ink(W.steel, M.iron, { line: 1 }).box(e * 0.42 - 0.2, e * 0.42 + 0.2, 1.3, 1.98, 0.98, 1.02, "b"); p.ink(s("#8fd6d8"), M.lamp, { phase: 8, line: 1 }).face(e * 0.42 - 0.15, e * 0.42 + 0.15, 1.34, 1.94, 1.03); p.ink(film, M.paint, { line: 1 }).box(e * 0.42 - 0.13, e * 0.42 - 0.1, 1.5 + 0.1 * e, 2.24, 1.03, 1.05, "b").box(e * 0.42 + 0.1, e * 0.42 + 0.13, 1.5 + 0.1 * e, 2.24, 1.03, 1.05, "b"); }
    p.ink(W.brass, M.iron, { line: 1 }).box(-0.16, 0.16, 2.05, 2.26, 0.98, 1.1, "b");
    for (let i = 0; i < 6; i++) p.ink([W.mint, W.amber, W.mint, W.ice, W.amber, W.mint][(i + seed) % 6]!, M.lamp, { phase: 8, line: 1 }).box(-0.62 + i * 0.16, -0.54 + i * 0.16, 1.06, 1.12, 0.96, 0.99, "b");
    p.ink(W.dark, M.slat).face(-0.6, 0.6, 0.34, 0.82, 0.97);
  });
}
/** Old papers tied up in cloth, as every record room here keeps them. */
function bundle(p: Press, x: number, y: number, z: number, w: number, h: number, d: number, paint: string) {
  p.ink(paint, M.cloth).box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, "bd");
  p.ink(W.cream, M.paint, { line: 1 }).box(x - 0.035, x + 0.035, y, y + h + 0.012, z - d / 2, z + d / 2 + 0.014, "bd").box(x - w / 2, x + w / 2, y + h * 0.48, y + h * 0.48 + 0.06, z + d / 2, z + d / 2 + 0.014, "b");
  p.ink(paint, M.paint, { line: 1 }).plate([[x, y + h * 0.5], [x + 0.17, y + h * 0.4], [x + 0.15, y + h * 0.72]], z + d / 2 + 0.014, z + d / 2 + 0.05).plate([[x, y + h * 0.5], [x - 0.15, y + h * 0.72], [x - 0.17, y + h * 0.4]], z + d / 2 + 0.014, z + d / 2 + 0.05);
}
/** Brass scales with two pans. */
function scales(p: Press, x: number, y: number, z: number, k = 1) {
  p.at(x, y, z, 0.2, () => {
    p.ink(W.brass).lathe([[0.3 * k, 0], [0.26 * k, 0.08 * k], [0.06 * k, 0.16 * k], [0.04 * k, 1.1 * k], [0.09 * k, 1.16 * k], [0.02, 1.26 * k]], 0, 0, 0, 10, true).ink(W.brass, M.iron).rod(-0.62 * k, 1.13 * k, 0, 0.62 * k, 1.03 * k, 0, 0.03 * k);
    for (const e of [-1, 1]) { const Y = (e < 0 ? 0.46 : 0.36) * k, T = (e < 0 ? 1.13 : 1.03) * k; for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI; p.ink(W.dark, M.iron, { line: 1 }).rod(e * 0.62 * k, T, 0, e * 0.62 * k + 0.24 * k * sin(a), Y, 0.24 * k * cos(a), 0.01); } p.ink(W.brass).lathe([[0.08 * k, -0.08 * k], [0.25 * k, 0], [0.27 * k, 0.02 * k], [0.02, -0.03 * k]], e * 0.62 * k, Y, 0, 12, true); if (e > 0) { p.ink(s("#d8a24a"), M.goods); ball(p, e * 0.62 * k, Y + 0.02, 0, 0.17 * k, 0.08 * k, 8); } }
  });
}
/** Five brick bays in a row, shelves in the walls, and at the end a reel of film under glass. */
export function vaultRoom(): Place {
  const p = new Press(), q = new Press(), people: Stand[] = [], r = rnd(41);
  const A = 1.1, B = 8.1, C = 4.6, R = 3.5, S = 3.3, K = 2.6, TOP = S + K, X = (i: number) => -12 + i * 6, arc = (a: number, k: number) => archLine("round", 0, S, 2 * a, k, 12);
  q.ink(s("#a9694d"), M.paving, { line: 1 }).slab(-15, 15, A, B, 0);
  q.ink(s("#2e6f74"), M.tile, { line: 1 }).slab(-14.6, 14.2, C - 1.06, C + 1.06, 0.02); q.ink(stone, M.kerb, { line: 1 }).slab(-14.6, 14.2, C - 1.24, C - 1.06, 0.024).slab(-14.6, 14.2, C + 1.06, C + 1.24, 0.024);
  const front = (i: number, make: () => void, on: Press) => on.at(X(i), 0, B, PI, make), back = (i: number, make: () => void, on: Press) => on.at(X(i), 0, A, 0, make);
  for (let i = 0; i < 5; i++) {
    // Limewashed ceiling, with the brick showing where it has come away.
    q.at(X(i), 0, C, PI / 2, () => q.ink(lime, M.plaster, { phase: 34 }).sleeve(arc(R, K), -3, 3));
    for (const side of [back, front]) side(i, () => {
      const niche = !(side === back && i <= 1), h = hole("segment", 0, 4.7, 0.34, 2.12, 0.86, 6);
      wall(q.ink(brick, M.brick), -3, 3, 0, S, niche ? [h] : [], 0);
      if (niche) {
        reveal(q.ink(brick2, M.brick, { hollow: 0.06 }), h, -1.06, 0); hood(q.ink(stone, M.ring), h, 0.34, 0, 0.07, 0);
        q.ink(s("#7c3f33"), M.brick, { hollow: 0.1 }).face(-2.4, 2.4, 0.3, 3, -1.06);
      }
      q.ink(stone).box(-3, 3, S - 0.16, S + 0.05, 0, 0.16, "blr").ink(s("#5b3a30")).box(-3, 3, 0, 0.24, 0, 0.07, "blr");
    }, q);
  }
  // The ribs that carry the vault, one behind the other.
  for (let i = 0; i < 6; i++) q.at(-15 + i * 6, 0, C, PI / 2, () => {
    const inner = arc(R - 0.46, K - 0.46), outer = arc(R + 0.02, K + 0.02), run = paces(outer);
    for (const t of [0, PI]) q.at(0, 0, 0, t, () => q.ink(s("#cf8a63"), M.ring).ribbon(inner, outer, 0.46, run));
    q.ink(brick2, M.brick, { hollow: 0.05 }).sleeve(inner, -0.46, 0.46);
    for (const e of [-1, 1]) {
      const u = e * (R - 0.23); q.ink(brick, M.brick).box(u - 0.25, u + 0.25, 0, S, -0.46, 0.46, "ud");
      q.ink(stone).box(u - 0.34, u + 0.34, S - 0.24, S + 0.08, -0.55, 0.55, "").box(u - 0.33, u + 0.33, 0, 0.36, -0.54, 0.54, "d");
    }
  });
  const gable: Pt[] = [[-R, 0], [R, 0], ...[...arc(R, K)].reverse()];
  // The way in: a round steel door, with daylight on the steps behind it.
  q.at(-15, 0, C, PI / 2, () => q.ink(brick, M.brick).flat(gable, 0.02));
  p.at(-14.98, 2.35, C, PI / 2, () => {
    steelDoor(p, 1.95, 2.05, false);
    for (let i = 0; i < 6; i++) { const y = -1.55 + i * 0.36, w = Math.sqrt(1.72 ** 2 - y * y); p.ink(i % 2 ? stone : s("#cdb288"), M.paint, { line: 1 }).face(-w, w, y - 0.16, y + 0.06, 0.29 + 0.001 * i); }
  });
  q.at(15, 0, C, -PI / 2, () => q.ink(s("#8a4636"), M.brick, { hollow: 0.06 }).flat(gable, 0.02));
  // The reel of film that is meant to outlast us all.
  p.at(14.9, 2.7, C, -PI / 2, () => {
    p.ink(W.steel, M.iron).plate(ring(2.14, 32), 0, 0.5); p.ink(s("#35525c"), M.iron).plate(ring(1.96, 32), 0.3, 0.54); p.ink(s("#a9e4f2"), M.lamp, { phase: 8 }).plate(ring(1.8, 32), 0.5, 0.56);
    for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 2 * PI; p.ink(W.brass, M.iron, { line: 1 }).plate(ring(0.07, 6, 2.05 * cos(a), 2.05 * sin(a)), 0.48, 0.56); }
    p.ink(film).plate(ring(1.18, 28), 0.6, 0.78);
    const rim = ring(1.42, 30), inside = ring(1.2, 30); p.ink(s("#dfe8e6"), M.iron); for (let i = 0; i < 30; i++) { const j = (i + 1) % 30; p.quad(inside[i]![0], inside[i]![1], 0.9, rim[i]![0], rim[i]![1], 0.9, rim[j]![0], rim[j]![1], 0.9, inside[j]![0], inside[j]![1], 0.9).quad(rim[i]![0], rim[i]![1], 0.6, rim[j]![0], rim[j]![1], 0.6, rim[j]![0], rim[j]![1], 0.9, rim[i]![0], rim[i]![1], 0.9); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + 0.3, u = cos(a), v = sin(a); p.ink(s("#dfe8e6"), M.iron).quad(0.3 * u + 0.16 * v, 0.3 * v - 0.16 * u, 0.88, 1.24 * u + 0.24 * v, 1.24 * v - 0.24 * u, 0.88, 1.24 * u - 0.24 * v, 1.24 * v + 0.24 * u, 0.88, 0.3 * u - 0.16 * v, 0.3 * v + 0.16 * u, 0.88); }
    p.ink(s("#dfe8e6"), M.iron).plate(ring(0.42, 16), 0.8, 0.94).ink(W.crimson).plate(ring(0.2, 12), 0.94, 1.0);
    // A loose end of film with its pictures.
    const at = (t: number, o: number): V3 => { const u = 1.2 + 0.17 * sin(t * 5.4) * (0.35 + t), v = 0.35 - 2.35 * t, m = 0.92 * (0.35 + t) * cos(t * 5.4) / 2.35, l = hypot(1, m); return [u + o / l, v + (o * m) / l, 0.96 + 0.1 * t]; };
    for (let i = 0; i < 18; i++) { const a = i / 18, b = (i + 1) / 18; p.ink(film, M.paint, { line: i % 18 ? 1 : 2 }).quad(...at(b, -0.17), ...at(b, 0.17), ...at(a, 0.17), ...at(a, -0.17)); if (i % 2) { const c = a + 0.004, d = b + 0.03, f = (t: number, o: number): V3 => { const q = at(t, o); return [q[0], q[1], q[2] + 0.02]; }; p.ink(s("#f0c070"), M.lamp, { phase: 8, line: 1 }).quad(...f(d, -0.1), ...f(d, 0.1), ...f(c, 0.1), ...f(c, -0.1)); } }
  });
  p.at(13.8, 0, C, -PI / 2, () => { p.ink(W.brass, M.iron); for (const e of [-1, 0, 1]) p.lathe([[0.2, 0], [0.18, 0.06], [0.05, 0.12], [0.05, 1.3], [0.1, 1.38], [0.02, 1.46]], e * 2.3, 0, 0.6, 9, true); for (const e of [-1, 1]) { const pts = Array.from({ length: 7 }, (_, i): V3 => { const t = i / 6; return [e * 2.3 * t, 1.28 - 1.2 * t * (1 - t), 0.6]; }); cable(p.ink(W.crimson, M.paint), pts, 0.05); } });

  const board = (on: Press, y: number, w: number) => on.ink(W.dark).box(-w / 2, w / 2, y - 0.08, y, -1.05, -0.06, "blr").ink(W.brass, M.iron, { line: 0 }).box(-w / 2, w / 2, y - 0.055, y - 0.03, -0.06, -0.05, "b");
  const rows = [0.36, 1.26, 2.16] as const, wide = [4.6, 4.6, 3.9] as const;
  for (let i = 0; i < 5; i++) for (const side of [back, front]) if (!(side === back && i <= 1)) side(i, () => { for (const k of [1, 2]) board(p, rows[k]!, k === 2 ? 4.7 : 4.7); }, p);
  const books = (y: number, x0: number, x1: number, seed: number) => p.ink("#ffffff", M.books, { phase: seed & 255, line: 1 }).quad(x0, y, -0.34, x1, y, -0.34, x1, y + 0.8, -0.34, x0, y + 0.8, -0.34, [x0 + 9, seed + 0.1, x1 + 9, seed + 0.1, x1 + 9, seed + 1, x0 + 9, seed + 1]);
  const shelfOf = (kind: "tape" | "box" | "jar" | "cloth" | "book" | "tin", k: number, seed: number) => {
    const y = rows[k]!, w = wide[k]! - 0.3, d = rnd(seed * 7 + k);
    if (kind === "tape") for (let j = 0, n = floor(w / 0.76); j < n; j++) reel(p, -w / 2 + (j + 0.5) * (w / n), y + 0.36, -0.42, 0.35, MIXED[(j * 3 + seed + k) % 8]!);
    else if (kind === "box") for (let x = -w / 2; x < w / 2 - 0.1; ) { const t = 0.11 + d() * 0.07, h = k === 2 ? 0.5 : 0.62 + d() * 0.1; if (d() > 0.07) { p.ink(MIXED[floor(d() * 8)]!, M.paint, { line: 1 }).box(x, x + t - 0.015, y, y + h, -0.8, -0.24, "bd"); p.ink(W.cream, M.tin, { line: 0 }).face(x + 0.02, x + t - 0.035, y + h * 0.52, y + h * 0.86, -0.236); } x += t; }
    else if (kind === "jar") for (let j = 0, n = floor(w / 0.58); j < n; j++) { const x = -w / 2 + (j + 0.5) * (w / n); jar(p, x, y, -0.42, [s("#d8a24a"), s("#8a4a2a"), s("#5f8438"), s("#b5452f"), s("#efe0b8"), s("#3f3a2c"), s("#c98a3a")][(j * 2 + seed + k) % 7]!, k === 2 ? 1.2 : 1.45); p.ink(page, M.tin, { line: 0 }).box(x - 0.11, x + 0.11, y + 0.2, y + 0.38, -0.2, -0.135, "b"); }
    else if (kind === "cloth") for (let j = 0, n = 5; j < n; j++) { const x = -w / 2 + (j + 0.5) * (w / n); let h = y; for (let m = 0; m < (k === 2 ? 1 : 2); m++) { const t = 0.3 + d() * 0.08; bundle(p, x + (d() - 0.5) * 0.06, h, -0.5, w / n - 0.12, t, 0.7, [W.crimson, s("#c9793a"), W.cream, W.deep, W.crimson, W.mustard][floor(d() * 6)]!); h += t; } }
    else if (kind === "tin") for (let j = 0, n = floor(w / 0.84); j < n; j++) { const x = -w / 2 + (j + 0.5) * (w / n), m = 2 + floor(d() * (k === 2 ? 1 : 3)); for (let a = 0; a < m; a++) p.ink((a + j) % 4 === 1 ? W.brass : tin, M.iron, { line: 1 }).lathe([[0.36, 0], [0.36, 0.15], [0.33, 0.165], [0.02, 0.165]], x, y + a * 0.17, -0.48, 14, false); }
    else { books(y, -w / 2, w / 2, seed + k); }
  };
  // Bay one: the index of everything, and a table to read at.
  back(0, () => {
    p.ink(W.wood).box(-2.3, 2.3, 0, 2.96, 0, 0.62, "bd").ink(W.dark).box(-2.42, 2.42, 2.96, 3.12, 0, 0.76, "b").box(-2.36, 2.36, 0, 0.3, 0, 0.7, "b");
    for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { const x = -2.12 + i * 0.53, y = 0.44 + j * 0.41, out = r() < 0.05 ? 0.42 : 0.05; p.ink(j % 2 === i % 2 ? cedar2 : s("#a87048"), M.paint, { line: 1 }).box(x - 0.235, x + 0.235, y - 0.175, y + 0.175, 0.62, 0.62 + out, "b"); p.ink(page, M.tin, { line: 0 }).face(x - 0.13, x + 0.13, y + 0.02, y + 0.12, 0.626 + out); p.ink(W.brass, M.iron, { line: 0 }).box(x - 0.05, x + 0.05, y - 0.1, y - 0.05, 0.62 + out, 0.68 + out, "b"); }
    pile(p, -1.5, 3.12, 0.36, 4, 7); p.ink(W.brass); ball(p, 0.9, 3.46, 0.36, 0.3, 0.3, 12); hoop(p.ink(W.dark, M.iron), 0.9, 3.46, 0.36, 0.36, 1.2, 0.3, 0.02, 16);
  }, p);
  front(0, () => { for (const k of [0, 1, 2]) shelfOf("book", k, 3); }, p);
  rug(p, -11.7, 3.0, 2.25, 1.25, W.crimson, 0.034); table(p, -11.7, 3.0, 3.3, 1.35, 1.2, W.wood); stool(p, -11.9, 2.02, 0.7);
  book(p, -11.9, 1.2, 3.05, 0, 0.86, W.crimson, 7); readingLamp(p, -10.62, 1.2, 2.86, 0.2); cup(p, -12.95, 1.2, 3.3); bundle(p, -12.95, 1.2, 2.72, 0.66, 0.3, 0.5, W.crimson); hoop(p.ink(W.brass, M.iron), -11.15, 1.25, 3.36, 0.13, 0, 0, 0.02, 12); p.rod(-11.03, 1.25, 3.42, -10.84, 1.25, 3.52, 0.022);
  people.push({ x: -11.9, y: 0, z: 1.98, yaw: 0, pose: 1, who: 0, look: "elder" });
  // Bay two: tape and disks.
  back(1, () => { for (let i = 0; i < 3; i++) tapeDrive(p, -1.86 + i * 1.86, 0.02, i + 1); }, p);
  front(1, () => { shelfOf("box", 0, 5); shelfOf("tape", 1, 6); shelfOf("tape", 2, 9); }, p);
  p.at(-6.1, 0, 6.72, PI, () => {
    table(p, 0, 0, 2.9, 1.1, 1.16, s("#8a5a38"));
    // Three sizes of floppy disk, and a stack of platters.
    for (const [x, k, c, a] of [[-0.92, 0.72, ink, 0.12], [-0.5, 0.52, W.navy, -0.2], [-0.16, 0.38, W.red, 0.15]] as const) p.at(x, 1.17, 0.12 - k * 0.1, a, () => { p.ink(c); box(p, 0, 0, 0, k, 0.03, k); p.ink(W.cream, M.tin, { line: 0 }).slab(-k * 0.32, k * 0.32, -k * 0.42, -k * 0.08, 0.034); p.ink(W.steel, M.tin, { line: 0 }).lathe([[k * 0.13, 0.034], [0.01, 0.036]], 0, 0, k * 0.16, 10, false); });
    p.ink(W.steel).lathe([[0.44, 0], [0.44, 0.05], [0.02, 0.05]], 0.82, 1.16, 0, 16, false); for (let i = 0; i < 6; i++) p.ink(s("#9a5a34"), M.iron, { line: 1 }).lathe([[0.4, 0], [0.4, 0.025], [0.02, 0.025]], 0.82, 1.24 + i * 0.085, 0, 18, false); p.ink(W.steel, M.iron).lathe([[0.09, 0], [0.09, 0.54], [0.02, 0.58]], 0.82, 1.2, 0, 9, true);
  });
  // Bay three: seeds.
  for (const [side, n] of [[back, 2], [front, 5]] as const) side(2, () => { for (const k of [0, 1, 2]) shelfOf("jar", k, n + k); }, p);
  for (const [x, z, c, k] of [[-2.1, 1.75, s("#d8a24a"), 1.0], [-1.1, 1.62, s("#b5452f"), 0.86], [1.9, 1.7, s("#efe0b8"), 1.05], [2.2, 7.45, s("#5f8438"), 0.95], [-2.15, 7.5, s("#c98a3a"), 0.9]] as const) sack(p, x, z, c, k);
  p.at(0.1, 0, 6.62, PI, () => {
    table(p, 0, 0, 2.7, 1.1, 1.16, W.wood); scales(p, 0.05, 1.16, -0.1, 0.92);
    for (let i = 0; i < 4; i++) { const x = i < 2 ? -1.02 : 0.98, z = i % 2 ? 0.26 : -0.22; p.ink(W.pale).box(x - 0.3, x + 0.3, 1.16, 1.24, z - 0.2, z + 0.2, "d"); p.ink([s("#d8a24a"), s("#8a4a2a"), s("#5f8438"), s("#b5452f")][i]!, M.paint, { line: 1 }); for (let k = 0; k < 15; k++) ball(p, x - 0.2 + (k % 5) * 0.1 + (k > 9 ? 0.03 : 0), 1.26 + (k % 3 === 1 ? 0.03 : 0), z - 0.11 + floor(k / 5) * 0.11, 0.06, 0.05, 5); }
  });
  // Maize, garlic and chillies hang from the rib to dry.
  for (const [x, z, c, n] of [[-2.9, 2.0, s("#e0a53c"), 9], [-2.9, 7.2, s("#c2363a"), 11], [2.9, 2.0, s("#efe0c4"), 8]] as const) { p.ink(W.dark, M.iron, { line: 1 }).rod(x, 1.9, z, x, 3.3, z, 0.02); for (let i = 0; i < n; i++) { const a = i * 2.4; p.ink(c, M.paint, { line: 1 }); ball(p, x + 0.13 * sin(a), 2.0 + i * 0.12, z + 0.13 * cos(a), 0.09, 0.15, 6); } }
  people.push({ x: 0.55, y: 0, z: 5.55, yaw: 0.15, pose: 7, who: 1, look: "dupatta" });
  // Bay four: paper.
  for (const side of [back, front]) side(3, () => { shelfOf("cloth", 0, side === back ? 11 : 12); shelfOf(side === back ? "book" : "cloth", 1, 13); shelfOf("book", 2, side === back ? 14 : 17); }, p);
  ladder(p, [7.0, 0, 2.05], [7.0, 3.2, 1.2], 0.62, W.pale, 0); p.ink(W.brass, M.iron).rod(3.6, 3.12, 1.24, 8.4, 3.12, 1.24, 0.04);
  p.at(4.6, 0, 7.05, 0.1, () => { p.ink(W.wood); box(p, 0, 0.62, 0, 1.5, 0.1, 0.82); box(p, 0, 0.24, 0, 1.5, 0.08, 0.82); p.ink(W.iron, M.iron); for (const e of [-1, 1]) for (const f of [-1, 1]) { p.rod(e * 0.68, 0.1, f * 0.36, e * 0.68, 1.3, f * 0.36, 0.035); p.at(e * 0.68, 0.12, f * 0.36, PI / 2, () => disc(p, 0, 0, -0.03, 0.12, 0.06, 10)); } for (const e of [-1, 1]) p.rod(e * 0.68, 1.3, -0.36, e * 0.68, 1.3, 0.36, 0.035); bundle(p, -0.32, 0.72, 0, 0.7, 0.34, 0.66, W.crimson); bundle(p, 0.38, 0.72, 0, 0.6, 0.3, 0.62, W.mustard); bundle(p, 0.0, 1.05, 0, 0.7, 0.28, 0.6, W.cream); bundle(p, 0, 0.32, 0, 0.9, 0.24, 0.62, W.deep); });
  // Bay five: film in its tins.
  for (const side of [back, front]) side(4, () => { for (const k of [0, 1, 2]) shelfOf("tin", k, side === back ? 21 + k : 31 + k); }, p);
  people.push({ x: 11.4, y: 0, z: 6.35, yaw: PI / 2 - 0.35, pose: 5, who: 2, look: "sadri" });
  for (let i = 0; i < 5; i++) pendant(p, X(i), i === 4 ? 4.0 : 3.75, C, TOP, i % 2 ? W.crimson : W.deep, W.glow, 0.92);

  const lamp = (i: number, hue: RGB, shade: RGB, at2: V3, reach2: number, hue2: RGB, reach = 7.4): LampRoom => ({ from: X(i) - 3, to: X(i) + 3, at: [X(i), 3.55, C], reach, hue, shade, at2, reach2, hue2 });
  return {
    shell: q.done(), things: p.done(), outside: null, people,
    boards: [],
    lamps: [
      lamp(0, [1.24, 0.82, 0.42], [0.16, 0.075, 0.08], [-10.62, 1.95, 2.9], 3.6, [0.5, 0.86, 0.4]),
      lamp(1, [1.0, 0.82, 0.56], [0.075, 0.115, 0.135], [-6, 1.8, 2.6], 4.6, [0.16, 0.66, 0.62]),
      lamp(2, [1.26, 0.86, 0.38], [0.13, 0.1, 0.06], [0.1, 1.9, 6.4], 4.2, [0.8, 0.52, 0.2]),
      lamp(3, [1.3, 0.66, 0.27], [0.165, 0.065, 0.075], [6, 1.6, 7.0], 4.4, [0.7, 0.34, 0.16]),
      lamp(4, [0.86, 0.78, 0.7], [0.07, 0.085, 0.16], [13.6, 2.9, C], 6.8, [0.42, 0.82, 1.0]),
    ],
    stories: [
      { x: -11.7, y: 2.3, z: 3.2, title: "The index", text: "Every item in this vault has a card that says what it is and who left it. Without the card, nobody could find it again." },
      { x: -7.2, y: 3.0, z: 2.3, title: "Tape", text: "A large reel held about 150 megabytes, the size of some fifty phone photos. Kept cool and dry, tape lasts about thirty years, so big archives still use it." },
      { x: -5.6, y: 1.9, z: 6.6, title: "Disks", text: "The small floppy disk of the late 1980s held 1.44 megabytes. That is about half of one phone photo." },
      { x: 0.1, y: 2.7, z: 6.6, title: "Seeds", text: "Dry, cold seeds sleep, and many still grow after decades. Seed banks keep them in case a crop is lost." },
      { x: 5.0, y: 1.9, z: 7.0, title: "Paper in cloth", text: "Record rooms here tie their old papers in cloth. The bundle is called a basta. The cloth keeps the dust out." },
      { x: 8.2, y: 2.5, z: 2.2, title: "Three copies", text: "To keep something safe, make three copies, on two kinds of storage, and put one of them somewhere else." },
      { x: 13.9, y: 4.6, z: C, title: "Code in the ice", text: "In 2020 GitHub put a copy of its public code on film and stored it in an old coal mine in the Arctic. The film is made to last a thousand years." },
    ],
    solid: [[-13.6, -9.8, 1.1, 3.95], [-9, -3, 1.1, 2.3], [-7.7, -4.5, 6.0, 8.1], [-3, -0.5, 1.1, 2.3], [1.3, 2.6, 1.1, 2.3], [-1.4, 1.6, 5.2, 8.1], [1.6, 2.8, 6.9, 8.1], [-2.8, -1.5, 6.9, 8.1], [6.6, 7.4, 1.1, 2.4], [3.7, 5.5, 6.5, 8.1], [11.0, 11.8, 5.9, 6.8]],
    walk: [-14.0, 12.7, A + 0.6, B - 0.6], start: { x: -13.7, z: 4.9, yaw: -PI / 2 - 0.03 },
    left: -15, width: 30, deep: 9.3, high: TOP, air: clear(20.4), sun: [6, 30, 12], middle: [0, 2, C], reach: 18, inlet: [0, 0, 0],
  };
}

/* ---- the museum ---- */
/** A brass astrolabe, r wide from its middle, that faces +z. */
function astrolabe(p: Press, x: number, y: number, z: number, r: number, turn: number) {
  p.at(x, y, z, 0, () => {
    p.ink(gold, M.iron).plate(ring(r, 28), -0.09 * r, 0.02 * r, true).ink(s("#6d4320")).plate(ring(r * 0.86, 28), 0.02 * r, 0.03 * r);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * 2 * PI, k = i % 3 ? 0.93 : 0.89; p.ink(s("#5a3418"), M.paint, { line: 1 }).rod(r * k * cos(a), r * k * sin(a), 0.025 * r, r * 0.985 * cos(a), r * 0.985 * sin(a), 0.025 * r, 0.008 * r); }
    const loop = (cx: number, cy: number, q: number, t: number, n: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; p.rod(cx + q * cos(a), cy + q * sin(a), 0.07 * r, cx + q * cos(b), cy + q * sin(b), 0.07 * r, t); } };
    p.ink(W.brass, M.iron, { line: 1 }); loop(0, 0, r * 0.8, 0.028 * r, 28); loop(0, 0, r * 0.34, 0.02 * r, 16); loop(0.1 * r, 0.26 * r, r * 0.5, 0.034 * r, 24);
    // The pointers that mark the bright stars, curled like leaves.
    for (let i = 0; i < 11; i++) { const a = i * 0.571 + turn, q = r * (0.42 + 0.3 * ((i * 7) % 5) / 5), u = cos(a), v = sin(a); p.plate([[q * u - 0.05 * r * v, q * v + 0.05 * r * u], [(q + 0.2 * r) * u, (q + 0.2 * r) * v], [q * u + 0.05 * r * v, q * v - 0.05 * r * u]].reverse() as Pt[], 0.06 * r, 0.085 * r); }
    p.ink(s("#f3cc74"), M.iron); const u = cos(turn), v = sin(turn), n = 0.045 * r; p.quad(-u * r * 0.95 + v * n, -v * r * 0.95 - u * n, 0.12 * r, u * r * 0.95 + v * n, v * r * 0.95 - u * n, 0.12 * r, u * r * 0.95 - v * n, v * r * 0.95 + u * n, 0.12 * r, -u * r * 0.95 - v * n, -v * r * 0.95 + u * n, 0.12 * r);
    p.ink(W.dark, M.iron).plate(ring(0.08 * r, 9), 0.1 * r, 0.17 * r);
    p.ink(gold, M.iron).plate([[-0.34 * r, 0.96 * r], [0.34 * r, 0.96 * r], [0.2 * r, 1.14 * r], [0.12 * r, 1.12 * r], [0, 1.3 * r], [-0.12 * r, 1.12 * r], [-0.2 * r, 1.14 * r]], -0.06 * r, 0.02 * r, true); loop(0, 1.4 * r, 0.11 * r, 0.024 * r, 12);
  });
}
/** A loom that reads its pattern from a chain of cards. */
function loom(p: Press, x: number, z: number, yaw: number) {
  p.at(x, 0, z, yaw, () => {
    p.ink(cedar, M.paint);
    for (const e of [-1, 1]) { for (const f of [-1.15, 0.95]) p.box(e * 1.7 - 0.13, e * 1.7 + 0.13, 0, f < 0 ? 4.1 : 1.5, f - 0.13, f + 0.13, "d"); p.box(e * 1.7 - 0.1, e * 1.7 + 0.1, 0.95, 1.15, -1.15, 0.95, "").box(e * 1.7 - 0.1, e * 1.7 + 0.1, 3.85, 4.1, -1.15, 0.5, ""); p.rod(e * 1.7, 3.85, 0.4, e * 1.7, 1.15, 0.72, 0.09); }
    p.ink(cedar2).box(-1.86, 1.86, 3.5, 3.72, -1.24, -1.06, "").box(-1.86, 1.86, 3.9, 4.12, 0.34, 0.54, "");
    tube(p.ink(s("#f0dcb4"), M.cloth), [-1.55, 1.24, -1.0], [1.55, 1.24, -1.0], 0.24, 0.24, 12); tube(p.ink(W.crimson, M.cloth), [-1.55, 1.1, 0.95], [1.55, 1.1, 0.95], 0.2, 0.2, 12);
    // Warp threads, and the cords that lift them.
    for (let i = 0; i < 26; i++) { const u = -1.35 + i * 0.108; p.ink(i % 4 ? W.cream : s("#d8a24a"), M.paint, { line: 1 }).rod(u, 1.44, -0.98, u, 1.42 + (i % 2) * 0.12, -0.12, 0.011).rod(u, 1.42 + (i % 2) * 0.12, -0.12, u, 1.3, 0.62, 0.011); if (i % 2) p.ink(W.dark, M.paint, { line: 1 }).rod(u, 1.4, -0.12, u * 0.62, 3.32, -0.12, 0.011); }
    p.ink(s("#8a5a38")).box(-1.62, 1.62, 1.5, 1.72, 0.18, 0.28, ""); p.ink(W.wood).box(-1.62, 1.62, 1.08, 1.2, 0.18, 0.3, "");
    p.ink(W.crimson, M.rug, { phase: 5 + 16 * 5, line: 1 }).quad(-1.3, 0.24, 1.12, 1.3, 0.24, 1.12, 1.3, 1.16, 1.14, -1.3, 1.16, 1.14, [-1.25, -0.44, 1.25, -0.44, 1.25, 0.48, -1.25, 0.48]).quad(-1.3, 1.3, 0.94, 1.3, 1.3, 0.94, 1.3, 1.34, 0.3, -1.3, 1.34, 0.3, [-1.25, 0.6, 1.25, 0.6, 1.25, 1.2, -1.25, 1.2]);
    // The head on top reads the cards, one line of holes at a time.
    p.ink(W.deep).box(-1.05, 1.05, 3.32, 4.3, -0.62, 0.24, "").ink(W.brass, M.iron).box(-1.1, 1.1, 4.3, 4.4, -0.68, 0.3, "").box(-1.1, 1.1, 3.3, 3.38, -0.68, 0.3, ""); for (let i = 0; i < 9; i++) disc(p, -0.84 + i * 0.21, 3.6, 0.24, 0.05, 0.05, 7);
    p.ink(W.wood).rod(0.9, 4.0, 0.3, 2.35, 4.0, 0.3, 0.07); tube(p.ink(W.wood), [1.98, 4.0, 0.3], [2.98, 4.0, 0.3], 0.2, 0.2, 8);
    const card = (y: number, zz: number, lean: number, k: number) => { p.ink(k % 2 ? s("#ecd2a0") : s("#e2bf85"), M.paint, { line: 1 }).quad(1.98, y - 0.15, zz - lean, 2.98, y - 0.15, zz - lean, 2.98, y + 0.15, zz + lean, 1.98, y + 0.15, zz + lean).quad(2.98, y - 0.15, zz - lean - 0.012, 1.98, y - 0.15, zz - lean - 0.012, 1.98, y + 0.15, zz + lean - 0.012, 2.98, y + 0.15, zz + lean - 0.012); p.ink(ink, M.tin, { line: 0 }); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i * 5 + j * 3 + k * 7) % 4) { const u = 2.06 + i * 0.105, v = y - 0.06 + j * 0.12, q = zz + (v - y) * (lean / 0.15) + 0.012; p.quad(u - 0.028, v - 0.028, q, u + 0.028, v - 0.028, q, u + 0.028, v + 0.028, q, u - 0.028, v + 0.028, q); } };
    for (let i = 0; i < 9; i++) { const y = 3.72 - i * 0.33; card(y, 0.52 + 0.05 * sin(i * 0.9), 0.02 * cos(i), i); if (i < 8) card(y - 0.1, 0.1, 0, i + 3); }
    p.ink(W.wood).box(-1.1, 1.1, 0.72, 0.82, 1.62, 2.12, ""); for (const e of [-1, 1]) p.box(e * 0.95 - 0.06, e * 0.95 + 0.06, 0, 0.72, 1.66, 2.08, "ud");
  });
}
/** A desk typewriter with four rows of keys. */
function typewriter(p: Press, x: number, y: number, z: number, yaw: number) {
  p.at(x, y, z, yaw, () => {
    const body = s("#234a43"); p.ink(body); box(p, 0, 0, 0.05, 1.24, 0.14, 1.2, "d"); box(p, 0, 0.14, -0.28, 1.2, 0.36, 0.5, "d");
    for (const e of [-1, 1]) p.quad(e * 0.62, 0.14, 0.62 * e, e * 0.62, 0.14, -0.62 * e, e * 0.62, e > 0 ? 0.5 : 0.22, -0.3 * e + (e > 0 ? 0 : -0.1), e * 0.62, e > 0 ? 0.22 : 0.5, 0.4 * e);
    for (let j = 0; j < 4; j++) { const h = 0.17 + j * 0.065, w = 0.55 - j * 0.05; p.ink(ink); box(p, 0, 0.12, 0.5 - j * 0.145, 1.1, h - 0.12, 0.13, "d"); for (let i = 0; i < 11 - (j % 2); i++) { const u = -w + (i * 2 * w) / (10 - (j % 2)); p.ink((i * 3 + j) % 11 === 0 ? W.red : W.cream, M.paint, { line: 1 }).lathe([[0.04, 0], [0.04, 0.03], [0.01, 0.034]], u, h + 0.02, 0.5 - j * 0.145, 7, false); } }
    p.ink(ink, M.iron).lathe([[0.34, 0], [0.3, 0.1], [0.1, 0.02]], 0, 0.44, -0.12, 14, true, -PI / 2, PI);
    p.ink(ink); tube(p, [-0.62, 0.66, -0.34], [0.62, 0.66, -0.34], 0.1, 0.1, 12); p.ink(W.steel, M.iron); for (const e of [-1, 1]) tube(p, [e * 0.62, 0.66, -0.34], [e * 0.78, 0.66, -0.34], 0.12, 0.12, 10); p.rod(-0.66, 0.7, -0.28, -0.86, 0.86, -0.06, 0.02).box(-0.6, 0.6, 0.5, 0.56, -0.46, -0.24, "");
    p.ink(page, M.paper, { phase: 41, line: 1 }).quad(-0.42, 0.72, -0.25, 0.42, 0.72, -0.25, 0.42, 1.42, -0.56, -0.42, 1.42, -0.56, [0, 0, 1, 0, 1, 1, 0, 1]).ink(page).quad(0.42, 0.72, -0.27, -0.42, 0.72, -0.27, -0.42, 1.42, -0.58, 0.42, 1.42, -0.58);
    p.ink(gold, M.paint, { line: 0 }).box(-0.4, 0.4, 0.36, 0.4, -0.03, -0.02, "b");
  });
}
/** A pinwheel calculator: set the levers, then turn the handle. */
function calculator(p: Press, x: number, y: number, z: number, yaw: number) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.dark); box(p, 0, 0, 0, 1.1, 0.12, 0.66, "d"); p.ink(s("#3c3f4a"), M.iron); tube(p, [-0.44, 0.36, -0.08], [0.44, 0.36, -0.08], 0.262, 0.262, 28);
    for (let i = 0; i < 9; i++) { const u = -0.34 + i * 0.085, a = 0.25 + ((i * 5) % 7) * 0.16; p.ink(W.cream, M.tin, { line: 0 }); for (let k = 0; k < 6; k++) { const b = 0.1 + k * 0.22, c = b + 0.22, R = 0.268; p.quad(u - 0.013, 0.36 + R * sin(b), -0.08 + R * cos(b), u + 0.013, 0.36 + R * sin(b), -0.08 + R * cos(b), u + 0.013, 0.36 + R * sin(c), -0.08 + R * cos(c), u - 0.013, 0.36 + R * sin(c), -0.08 + R * cos(c)); } p.ink(W.brass, M.iron, { line: 1 }).rod(u, 0.36 + 0.24 * sin(a), -0.08 + 0.24 * cos(a), u, 0.36 + 0.35 * sin(a), -0.08 + 0.35 * cos(a), 0.02); }
    p.ink(W.steel, M.iron); box(p, 0, 0.12, 0.25, 0.94, 0.12, 0.14, "d"); p.ink(page, M.tin, { line: 0 }); for (let i = 0; i < 10; i++) p.face(-0.42 + i * 0.086, -0.355 + i * 0.086, 0.145, 0.215, 0.327); p.ink(ink, M.tin, { line: 0 }); for (let i = 0; i < 10; i++) { const u = -0.402 + i * 0.086; p.face(u, u + 0.013, 0.157, 0.203, 0.331); if (i % 3) p.face(u + 0.013, u + 0.03, 0.157 + (i % 2) * 0.034, 0.169 + (i % 2) * 0.034, 0.331); }
    p.ink(W.steel, M.iron).rod(0.44, 0.36, -0.08, 0.62, 0.36, -0.08, 0.04).rod(0.62, 0.36, -0.08, 0.62, 0.68, 0.06, 0.035).rod(0.62, 0.68, 0.06, 0.8, 0.68, 0.06, 0.03); p.ink(W.wood); ball(p, 0.84, 0.68, 0.06, 0.075, 0.075, 8);
  });
}
/** A keyboard with a computer inside it, and the tape player that fed it. */
function homeComputer(p: Press, x: number, y: number, z: number, yaw: number, paint: string, keys: string, seed: number) {
  p.at(x, y, z, yaw, () => {
    const w = 0.64, top = (t: number) => 0.1 + 0.15 * t, back = (t: number) => 0.36 - 0.72 * t;
    p.ink(paint).quad(-w, 0, 0.36, w, 0, 0.36, w, 0.1, 0.36, -w, 0.1, 0.36).quad(-w, 0.1, 0.36, w, 0.1, 0.36, w, 0.25, -0.36, -w, 0.25, -0.36).quad(w, 0, -0.36, -w, 0, -0.36, -w, 0.25, -0.36, w, 0.25, -0.36).quad(w, 0, 0.36, w, 0, -0.36, w, 0.25, -0.36, w, 0.1, 0.36).quad(-w, 0, -0.36, -w, 0, 0.36, -w, 0.1, 0.36, -w, 0.25, -0.36);
    p.ink(keys, M.paint, { line: 1 }); for (let j = 0; j < 4; j++) { const t = 0.14 + j * 0.16; for (let i = 0; i < 10; i++) p.box(-0.55 + i * 0.105 + j * 0.014, -0.463 + i * 0.105 + j * 0.014, top(t), top(t) + 0.045, back(t) - 0.045, back(t) + 0.045, "bd"); }
    [W.red, W.mustard, s("#5f9a48"), W.sky].forEach((c, i) => p.ink(c, M.tin, { line: 0 }).quad(0.3 + i * 0.07, top(0.86) + 0.004, back(0.86), 0.36 + i * 0.07, top(0.86) + 0.004, back(0.86), 0.42 + i * 0.07, top(0.99) + 0.004, back(0.99), 0.36 + i * 0.07, top(0.99) + 0.004, back(0.99)));
    p.at(1.08, 0, 0.06, -0.15, () => { p.ink(W.iron); box(p, 0, 0, 0, 0.62, 0.15, 0.46, "d"); p.ink(s("#c9d6d4"), M.tin, { line: 0 }).slab(-0.24, 0.24, -0.16, 0.06, 0.154); p.ink(ink); for (const e of [-1, 1]) p.lathe([[0.06, 0.155], [0.01, 0.165]], e * 0.12, 0, -0.05, 9, false); for (let i = 0; i < 5; i++) p.ink(i ? W.cream : W.red, M.paint, { line: 1 }).box(-0.24 + i * 0.1, -0.16 + i * 0.1, 0.15, 0.18, 0.12, 0.2, "bd"); });
    cable(p.ink(ink, M.paint, { line: 1 }), [[0.4, 0.06, -0.36], [0.5, 0.03, -0.6], [0.8, 0.03, -0.56], [1.0, 0.06, -0.2]], 0.018);
    p.at(0, 0, -1.0, 0, () => tv(p, 0, 0.04, 0, 0, seed === 1 ? 2 : seed === 2 ? 0 : 1, [W.mint, W.mint, W.ice, W.amber][seed]!, seed * 7 + 1));
  });
}
/** Three rooms in a row: counting, machines that follow orders, computers. */
export function museumRoom(): Place {
  const p = new Press(), q = new Press(), out = new Press(), people: Stand[] = [], D = 9.4, H = 5.4, C = D / 2, X = (i: number) => -10 + i * 10;
  const walls = [s("#dba14e"), s("#3f8480"), s("#52639f")];
  q.ink(s("#b8613f"), M.tile, { line: 1 }).slab(-15, -5, 0, D, 0).ink(s("#a06a3e"), M.plank, { line: 1 }).slab(-5, 5, 0, D, 0).ink(s("#2f6f74"), M.tile, { line: 1 }).slab(5, 15, 0, D, 0);
  q.ink(s("#c08a58"), M.plank).slab(-15.8, 15.8, -0.8, D + 0.8, H, true).slab(-15.8, 15.8, -0.8, D + 0.8, H + 0.34, true); q.ink(cedar2); for (const x of [-15, -5.25, -4.75, 4.75, 5.25, 15]) for (const z of [0, D]) { const e = x < -9 || Math.abs(x + 4.75) < 0.01 || Math.abs(x - 5.25) < 0.01 ? 1 : -1; q.box(e > 0 ? x : x - 0.16, e > 0 ? x + 0.16 : x, 0, H, z ? z - 0.16 : z, z ? z : z + 0.16, "ud"); } q.ink(cedar); for (let i = 0; i < 25; i++) q.box(-14.52 + i * 1.21, -14.28 + i * 1.21, H - 0.34, H, 0, D, "bfu");
  q.ink(cedar2).box(-15, 15, H - 0.62, H - 0.34, 0, 0.26, "lrb").box(-15, 15, H - 0.62, H - 0.34, D - 0.26, D, "lrf");
  const skirt = (a: number, b: number) => { q.ink(cedar, M.plank).box(a, b, 0, 1.08, 0, 0.06, "blr").ink(cedar2).box(a, b, 1.08, 1.2, 0, 0.14, "blr").box(a, b, 0, 0.2, 0, 0.12, "blr"); };
  const win = hole("ogee", 0, 2.9, 1.5, 3.1, 1.55, 7), door = hole("ogee", 0, 3.5, 0, 2.3, 1.95, 7), over = (u: number) => { const h = win.head; for (let i = 1; i < h.length; i++) if (h[i]![0] >= u) { const [a, b] = h[i - 1]!, [c, d] = h[i]!; return b + ((d - b) * (u - a)) / (c - a || 1); } return 3.1; };
  for (let i = 0; i < 3; i++) {
    q.at(X(i), 0, 0, 0, () => {
      wall(q.ink(walls[i]!, M.plaster, { phase: 120 }), -5, 5, 0, H, [win], 0); skirt(-5, 5);
      reveal(q.ink(stone, M.paint, { hollow: 0.05 }), win, -0.46, 0); hood(q.ink(cedar2, M.paint), win, 0.24, 0, 0.1, 1.6); q.ink(cedar2).box(-1.86, 1.86, 1.34, 1.5, 0, 0.34, "b");
      // Star lattice in cedar. The low sun prints it on the floor.
      q.ink(cedar, M.paint, { line: 1 }); for (const u of [-0.483, 0.483]) q.box(u - 0.045, u + 0.045, 1.5, over(u), -0.3, -0.2, "ud"); for (const y of [2.467, 3.434]) q.box(-1.4, 1.4, y - 0.045, y + 0.045, -0.3, -0.2, "lr");
      for (let a = -1; a <= 1; a++) for (let b = 0; b < 3; b++) { if (a && b === 2) continue; const o = star8(a * 0.967, 1.983 + b * 0.967, 0.47, 0.6); for (let k = 0; k < 16; k++) { const [u, v] = o[k]!, [m, n] = o[(k + 1) % 16]!; q.rod(u, v, -0.25, m, n, -0.25, 0.03); } }
    });
    q.at(X(i), 0, D, PI, () => { q.ink(walls[i]!, M.plaster, { phase: 120 }).face(-5, 5, 0, H, 0); skirt(-5, 5); });
  }
  for (const [x, yaw, i] of [[-15, PI / 2, 0], [15, -PI / 2, 2]] as const) q.at(x, 0, C, yaw, () => { q.ink(walls[i]!, M.plaster, { phase: 120 }).face(-C, C, 0, H, 0); skirt(-C, C); });
  for (const [k, x] of [[0, -5], [1, 5]] as const) {
    for (const [side, yaw, i] of [[-0.25, -PI / 2, k], [0.25, PI / 2, k + 1]] as const) q.at(x + side, 0, C, yaw, () => { wall(q.ink(walls[i]!, M.plaster, { phase: 120 }), -C, C, 0, H, [door], 0); skirt(-C, -1.99); skirt(1.99, C); hood(q.ink(cedar2, M.paint), door, 0.3, 0, 0.12, 2.3); for (const e of [-1, 1]) q.ink(cedar).box(e * 1.9 - 0.24, e * 1.9 + 0.24, 0, 0.5, 0, 0.2, "bd").box(e * 1.9 - 0.24, e * 1.9 + 0.24, 2.16, 2.44, 0, 0.2, "b"); q.ink(gold).flat(star8(0, 4.86, 0.26), 0.02); });
    q.at(x, 0, C, PI / 2, () => reveal(q.ink(cedar, M.paint, { hollow: 0.04 }), door, -0.25, 0.25, false));
  }
  // Seen through the windows: a hedge, poplars and the hills.
  out.ink(s("#7f9a4a"), M.lawn).quad(-60, -0.3, -0.5, 60, -0.3, -0.5, 60, -0.3, -46, -60, -0.3, -46); out.ink(s("#5d8238"), M.leaf); for (let i = 0; i < 9; i++) out.box(-17 + i * 4, -13.2 + i * 4, -0.3, 1.5 + (i % 3) * 0.2, -7.6, -6.4, "bd");
  for (let i = 0; i < 9; i++) { const x = -19 + i * 5.1, h = 6.5 + ((i * 7) % 5); out.ink(s("#7b4a2c")).rod(x, -0.3, -15, x, 1.6, -15, 0.16); out.ink(i % 2 ? s("#6d8f3c") : s("#567a35"), M.leaf).lathe([[0.5, 1], [1.25, 2.4], [1.1, h * 0.7], [0.1, h]], x, 0, -15, 8, true); }

  // One: counting.
  const label = (x: number, z: number, yaw: number, y: number) => p.at(x, y, z, yaw, () => { p.ink(W.brass, M.iron).box(-0.34, 0.34, -0.14, 0.14, 0, 0.03, "b"); p.ink(page, M.paper, { phase: 5, line: 0 }).quad(-0.3, -0.11, 0.035, 0.3, -0.11, 0.035, 0.3, 0.11, 0.035, -0.3, 0.11, 0.035, [0, 0, 1, 0, 1, 1, 0, 1]); });
  p.at(-7.3, 0, 1.75, -0.5, () => { plinth(p, 0, 0, 3.0, 1.0, 0.72); label(0, 0.5, 0, 0.44); p.at(0, 0.82, 0, 0, () => abacus(p, 2.7, 2.25, SHOWN, s("#8a4f2e"), 11)); });
  p.at(-6.9, 0, 7.75, -2.3, () => { plinth(p, 0, 0, 1.7, 1.1, 0.95, s("#d9c096")); label(0, 0.55, 0, 0.55); p.ink(W.dark).lathe([[0.5, 1.05], [0.46, 1.15], [0.12, 1.3], [0.1, 1.42]], 0, 0, 0, 12, true); astrolabe(p, 0, 2.42, 0, 1.0, 0.7); });
  // The shopkeeper's low desk, with the long red ledger.
  rug(p, -12.7, 1.95, 1.75, 1.25, W.teal, 0.03); p.at(-12.7, 0, 1.75, 0.25, () => {
    p.ink(W.wood).box(-0.85, 0.85, 0.1, 0.62, -0.45, 0.45, "d").ink(cedar2).quad(-0.92, 0.62, 0.52, 0.92, 0.62, 0.52, 0.92, 0.9, -0.5, -0.92, 0.9, -0.5).ink(W.brass, M.iron); for (const e of [-1, 1]) p.box(e * 0.6 - 0.06, e * 0.6 + 0.06, 0.3, 0.42, 0.45, 0.48, "b");
    p.at(-0.12, 0.74, 0.04, 0.06, () => book(p, 0, 0.02, 0, 0, 0.72, W.red, 9)); for (let i = 0; i < 4; i++) p.ink(i % 2 ? gold : W.steel, M.iron, { line: 1 }).lathe([[0.075, 0], [0.075, 0.05 + ((i * 3) % 4) * 0.05], [0.01, 0.052 + ((i * 3) % 4) * 0.05]], 0.56 + (i % 2) * 0.17, 0.72 + 0.04 * (i > 1 ? 1 : 0), 0.2 - (i >> 1) * 0.2, 10, false);
    p.ink(W.deep).lathe([[0.08, 0], [0.1, 0.1], [0.04, 0.16]], -0.74, 0.82, -0.26, 8, true); p.ink(W.dark, M.paint, { line: 1 }).rod(-0.74, 0.9, -0.26, -0.56, 1.36, -0.34, 0.014);
    p.ink(W.crimson, M.cloth, { phase: 1 }); tube(p, [-0.8, 0.3, -1.05], [0.8, 0.3, -1.05], 0.27, 0.27, 11); });
  pile(p, -14.1, 0.02, 1.0, 5, 23); plant(p, -14.2, 0, 8.4, 2.1, "palm", W.teal, 3);
  p.ink(cedar).box(-12.9, -8.9, 1.62, 1.72, D - 0.24, D, "f"); p.ink(W.brass, M.iron); for (const u of [-12.6, -9.2]) p.rod(u, 4.02, D - 0.16, u, 4.8, D - 0.05, 0.02);
  people.push({ x: -5.95, y: 0, z: 3.45, yaw: -2.45, pose: 2, who: 1, look: "sadri" }, { x: -7.95, y: 0, z: 3.4, yaw: PI - 0.35, pose: 8, who: 2, look: "child", size: 0.98 });
  // Two: machines that follow orders.
  loom(p, -0.4, 2.35, 0.16); people.push({ x: -0.1, y: 0, z: 4.25, yaw: PI + 0.16, pose: 10, who: 3, look: "dupatta" });
  p.at(-1.1, 0, 8.05, PI, () => { table(p, 0, 0, 3.5, 1.25, 1.2, W.wood); typewriter(p, 0.72, 1.2, -0.02, -0.12); calculator(p, -0.95, 1.2, 0.08, 0.15); cup(p, -0.1, 1.2, 0.4); }); chair(p, -1.8, 6.75, 0.12, W.dark);
  p.at(2.9, 0, 9.3, PI, () => { p.ink(W.dark).box(-1.15, 1.15, 1.75, 4.15, 0, 0.08, "b").ink(s("#e8d2a4")).face(-1.05, 1.05, 1.85, 4.05, 0.085); for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) if ((i * i + j * 3 + i * j) % 5 < 2) p.ink([W.crimson, W.deep, W.mustard][(i + j) % 3]!, M.paint, { line: 1 }).flat(star8(-0.84 + i * 0.21, 2.02 + j * 0.31, 0.095, 0.55), 0.1); });
  plant(p, 4.1, 0, 0.95, 2.4, "broad", W.clay, 5); plant(p, -4.1, 0, 8.5, 1.5, "fern", W.clay, 8); p.ink(W.wood); box(p, 3.0, 0.52, 7.7, 2.1, 0.12, 0.66); for (const e of [-1, 1]) box(p, 3.0 + e * 0.85, 0, 7.7, 0.12, 0.52, 0.6, "ud");
  people.push({ x: 2.3, y: 0, z: 5.75, yaw: PI + 0.45, pose: 4, who: 4, look: "office" });
  // Three: computers.
  table(p, 8.7, 1.6, 6.0, 1.9, 1.16, s("#8a5a38")); homeComputer(p, 6.6, 1.17, 2.12, 0.08, s("#2b2c34"), s("#8d9296"), 1); homeComputer(p, 8.7, 1.17, 2.12, 0, s("#d9c69c"), s("#6b4a34"), 2); homeComputer(p, 10.7, 1.17, 2.12, -0.08, s("#c9b48c"), s("#eee2c2"), 3);
  stool(p, 6.7, 3.25, 0.66, W.crimson); stool(p, 8.8, 3.3, 0.66, W.mustard); people.push({ x: 6.7, y: 0, z: 3.3, yaw: PI, pose: 10, who: 5, look: "youth" });
  p.at(8.6, 0, 8.72, PI, () => { for (let i = 0; i < 4; i++) rackUnit(p, -1.74 + i * 1.16, 0, 31 + i * 13, 3.7, i % 2 ? s("#2c4348") : s("#31474c")); p.ink(W.iron, M.iron).box(-2.4, 2.4, 3.86, 3.94, -0.3, 0.4, ""); for (let i = 0; i < 9; i++) p.ink([W.orange, W.teal, W.mustard][i % 3]!, M.paint, { line: 1 }).rod(-2.1 + i * 0.5, 3.96, -0.1 + (i % 3) * 0.12, -1.9 + i * 0.5, 3.7, 0.3, 0.035); });
  p.at(12.0, 0, 7.55, PI + 0.75, () => { plinth(p, 0, 0, 1.1, 0.9, 1.25, s("#d9c096")); label(0, 0.45, 0, 0.8); p.ink(W.iron).quad(-0.3, 1.38, 0.18, 0.3, 1.38, 0.18, 0.3, 2.46, -0.14, -0.3, 2.46, -0.14); const at = (u: number, v: number): V3 => [u, 1.38 + v * 1.08, 0.2 - v * 0.32]; p.ink(W.iron).box(-0.32, 0.32, 1.34, 1.4, 0.1, 0.24, "").quad(0.3, 1.38, 0.1, -0.3, 1.38, 0.1, -0.3, 2.46, -0.22, 0.3, 2.46, -0.22); for (const e of [-1, 1]) p.quad(e * 0.3, 1.38, e > 0 ? 0.18 : 0.1, e * 0.3, 1.38, e > 0 ? 0.1 : 0.18, e * 0.3, 2.46, e > 0 ? -0.22 : -0.14, e * 0.3, 2.46, e > 0 ? -0.14 : -0.22);
    p.ink(s("#20407a"), M.lamp, { phase: 8, line: 1 }).quad(...at(-0.26, 0.05), ...at(0.26, 0.05), ...at(0.26, 0.95), ...at(-0.26, 0.95)); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const u = -0.2 + i * 0.133, v = 0.14 + j * 0.13, [a, b, c] = at(u, v); p.ink([W.red, W.mint, W.amber, W.ice, W.pink][(i * 3 + j * 2) % 5]!, M.lamp, { phase: 8, line: 0 }).quad(a - 0.045, b - 0.045, c + 0.024, a + 0.045, b - 0.045, c + 0.024, a + 0.045, b + 0.045, c - 0.002, a - 0.045, b + 0.045, c - 0.002); } });
  // A model of the city, with one tower opened up floor by floor.
  p.at(13.35, 0, C, -PI / 2, () => {
    p.ink(cedar).box(-2.9, 2.9, 0, 0.82, -1.35, 1.2, "bd").ink(cedar2).box(-3, 3, 0.82, 0.95, -1.4, 1.3, "").ink(s("#8a9a55")).slab(-2.86, 2.86, -1.3, 1.16, 0.965); p.ink(s("#d9c096"), M.paint, { line: 1 }); p.slab(-2.86, 2.86, 0.42, 0.62, 0.975).slab(-1.5, -1.3, -1.3, 1.16, 0.978).slab(1.3, 1.5, -1.3, 1.16, 0.978);
    const block = (x: number, z: number, w: number, d: number, floors: number, paint: string, own: string[] | null, lit: number) => {
      const y0 = 0.97, f = 0.34, top = y0 + floors * f; p.ink(paint).box(x - w / 2, x + w / 2, y0, top, z - d / 2, z + d / 2, "bd").ink(W.cream).box(x - w / 2 - 0.05, x + w / 2 + 0.05, top, top + 0.07, z - d / 2 - 0.05, z + d / 2 + 0.05, "d");
      const n = own ? 4 : Math.max(2, floor(w / 0.24)); for (let j = 0; j < floors; j++) { if (own) p.ink(own[floor(j / 3) % own.length]!).box(x - w / 2 - 0.03, x + w / 2 + 0.03, y0 + j * f, y0 + j * f + 0.07, z - d / 2 - 0.03, z + d / 2 + 0.03, "bd"); for (const [yaw, half, out_] of [[0, w, d], [PI / 2, d, w], [-PI / 2, d, w]] as const) p.at(x, 0, z, yaw, () => { for (let i = 0; i < n; i++) { const on = (i * 7 + j * 5 + floors * 3 + (yaw ? 1 : 0)) % 9 < lit, u = -half / 2 + ((i + 0.5) * half) / n, g = (half / n) * 0.32; p.ink(on ? (own ? [W.glow, W.mint, W.amber, W.pink][(i + j) % 4]! : W.glow) : s("#23304c"), on ? M.lamp : M.paint, { phase: 8, line: 1 }).face(u - g, u + g, y0 + j * f + 0.11, y0 + j * f + 0.29, out_ / 2 + 0.006); } }); }
    };
    block(0, -0.35, 1.25, 1.1, 9, s("#c8743f"), [W.crimson, W.teal, W.mustard], 7); block(-2.15, -0.6, 0.8, 0.7, 5, s("#3f7f84"), null, 4); block(2.15, -0.62, 0.86, 0.7, 6, s("#a6483c"), null, 4); block(-2.25, 0.86, 0.5, 0.36, 2, s("#dba14e"), null, 5); block(-0.9, 0.88, 0.56, 0.34, 2, s("#52639f"), null, 3); block(0.8, 0.88, 0.6, 0.34, 3, s("#7a8038"), null, 4); block(2.2, 0.86, 0.6, 0.34, 2, s("#c07a55"), null, 5);
    for (const [x, z] of [[-1.75, 0.2], [1.75, 0.2], [-1.05, -1.0], [1.05, -1.0], [-0.2, 0.9], [1.6, 0.92], [-1.65, 0.9]] as const) { p.ink(W.leafDark, M.paint, { line: 1 }); ball(p, x, 1.2, z, 0.15, 0.2, 6); }
  });
  // Behind it a gilded sun on the wall.
  p.at(14.93, 3.35, C, -PI / 2, () => { p.ink(gold); for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, w = 0.075, r1 = i % 2 ? 2.05 : 1.72; p.plate([[1.3 * cos(a - w), 1.3 * sin(a - w)], [r1 * cos(a), r1 * sin(a)], [1.3 * cos(a + w), 1.3 * sin(a + w)]], 0, 0.04); } p.ink(s("#d9803a")).plate(ring(1.24, 32), 0, 0.05).ink(gold).plate(ring(1.02, 32), 0.05, 0.08); });
  people.push({ x: 11.05, y: 0, z: 5.75, yaw: 1.25, pose: 5, who: 6, look: "braid" });
  for (let i = 0; i < 3; i++) for (const e of [-1, 1]) pendant(p, X(i) + (i === 2 ? -0.6 : e * 2.5), 3.85, C + (i === 1 ? 0.6 : i === 2 ? e * 2.3 : 0), H - 0.3, [W.crimson, W.mustard, W.orange][i]!, W.glow, 0.72);
  const lamp = (i: number, hue: RGB, shade: RGB, at2: V3, reach2: number, hue2: RGB): LampRoom => ({ from: X(i) - 5, to: X(i) + 5, at: [X(i), 3.9, C + 0.4], reach: 8.6, hue, shade, at2, reach2, hue2 });
  return {
    shell: q.done(), things: p.done(), outside: out.done(), people,
    boards: [{ kind: "digits", x: -10.9, y: 2.87, z: D - 0.07, yaw: PI, w: 3.7, h: 2.3 }],
    lamps: [lamp(0, [0.62, 0.48, 0.34], [0.31, 0.245, 0.24], [-6.9, 3.4, 6.2], 4.4, [0.5, 0.36, 0.2]), lamp(1, [0.62, 0.5, 0.37], [0.24, 0.255, 0.28], [-1.1, 3.0, 6.6], 4.6, [0.52, 0.38, 0.22]), lamp(2, [0.58, 0.48, 0.38], [0.21, 0.205, 0.3], [12.2, 3.0, C], 5.8, [0.72, 0.5, 0.28])],
    stories: [
      { x: -7.3, y: 3.5, z: 1.9, title: "Abacus", text: "Beads on rods. Each rod is one place: ones, tens, hundreds. A bead above the bar counts five. This one shows 1947, like the giant one outside." },
      { x: -12.7, y: 1.7, z: 1.9, title: "The shopkeeper's ledger", text: "Shops kept their sums in long red books. Every sale is one line, so a mistake can be found years later." },
      { x: -10.9, y: 4.3, z: 9.0, title: "Ten digits", text: "The ten digits the world counts with began in South Asia. The zero made it easy to write any number, however large." },
      { x: -6.9, y: 4.1, z: 7.6, title: "Astrolabe", text: "A star map you can turn. Measure how high a star stands and it tells you the hour. In the 1600s, makers in Lahore were famous for them." },
      { x: -0.2, y: 3.0, z: 3.4, title: "The loom that reads", text: "From 1804, holes in a chain of cards told this kind of loom which threads to lift. The first computers read their orders from cards in the same way." },
      { x: -1.8, y: 2.9, z: 7.9, title: "Urdu typewriter", text: "Urdu letters change shape when they join, so one letter can need several keys." },
      { x: -0.1, y: 2.2, z: 7.9, title: "Hand calculator", text: "Set the levers, then turn the handle once to add. Turn it back to subtract. Offices used these until the early 1970s." },
      { x: 7.7, y: 3.3, z: 1.9, title: "Home computers", text: "In the 1980s a computer was a keyboard you plugged into the family television. It loaded its games from cassette tape." },
      { x: 8.6, y: 3.0, z: 8.2, title: "Servers", text: "Every web page you open is sent to you by a machine like one of these. The lights blink when it is talking." },
      { x: 12.0, y: 3.0, z: 7.5, title: "Phone", text: "A phone does more sums in one second than a home computer of the 1980s did in a whole day." },
      { x: 13.0, y: 4.45, z: 4.7, title: "Your city: shared buildings", text: "Neighbours share a building only when there is proof that they work on the same project. Similar work alone is a guess, so it does not count." },
      { x: 12.6, y: 3.15, z: 3.5, title: "Your city: floors", text: "Each person has one to three floors. Search for a name in the navigation panel to find their address." },
      { x: 12.6, y: 1.95, z: 5.9, title: "Your city: windows", text: "Click a lit window on someone's floor to see one of their projects, what it is about, and a link to the code." },
    ],
    solid: [[-9.0, -5.6, 0.8, 2.7], [-13.9, -11.5, 0, 2.6], [-7.9, -5.9, 7.0, 9.4], [-5.25, -4.75, 0, 2.95], [-5.25, -4.75, 6.45, 9.4], [4.75, 5.25, 0, 2.95], [4.75, 5.25, 6.45, 9.4], [-2.5, 3.1, 0.6, 3.7], [-0.7, 0.6, 3.6, 4.6], [-2.9, 0.7, 7.3, 9.4], [1.9, 4.1, 7.2, 9.4], [5.6, 11.8, 0, 2.6], [6.3, 7.1, 2.9, 3.6], [8.4, 9.2, 2.9, 3.6], [6.0, 11.2, 8.0, 9.4], [11.3, 12.7, 6.9, 8.2], [12.0, 15, 1.5, 7.9]],
    walk: [-14.4, 14.4, 0.6, D - 0.6], start: { x: -14.0, z: 5.1, yaw: -PI / 2 + 0.05 },
    left: -15, width: 30, deep: D + 0.02, high: H, air: clear(16.4), sun: [-8, 13, -19], middle: [0, 1.6, C], reach: 17, inlet: [1.95, 1.42, 0.86],
  };
}

/* ---- the observatory ---- */
/** How far above the city the terrace stands, and how much smaller the city is built here. Seen from the terrace nobody can tell. */
const ABOVE = 27, SMALL = 6;
/** Rings inside rings: the sky as brass hoops round a small earth. */
function armillary(p: Press, x: number, y: number, z: number, r: number) {
  p.at(x, y, z, 0.4, () => {
    p.ink(cedar).lathe([[0.62, 0], [0.56, 0.12], [0.16, 0.3], [0.12, 0.9], [0.2, 1.02], [0.1, 1.14]], 0, 0, 0, 12, true); const Y = 1.2 + r;
    p.ink(gold, M.iron); hoop(p, 0, Y, 0, r, PI / 2, 0, 0.045, 28); hoop(p, 0, Y, 0, r * 1.04, 0, 0, 0.055, 28); hoop(p, 0, Y, 0, r * 0.94, PI / 2, PI / 2, 0.03, 26); hoop(p, 0, Y, 0, r * 0.88, 0.58, 0.3, 0.05, 26); hoop(p, 0, Y, 0, r * 0.8, -0.4, 0.9, 0.026, 24);
    p.rod(-r * 0.6, Y - r * 0.8, 0, r * 0.6, Y + r * 0.8, 0, 0.022); p.ink(s("#2f6f9a")); ball(p, 0, Y, 0, r * 0.24, r * 0.24, 12); p.ink(s("#d9803a")); ball(p, r * 0.72, Y + r * 0.42, r * 0.2, r * 0.1, r * 0.1, 9);
  });
}
/** A round room under a dome that stands open to the south, with a terrace in front and the city below. */
export function observatoryRoom(towers: Tower[]): Place {
  const p = new Press(), q = new Press(), out = new Press(), people: Stand[] = [], C = 15, R = 9, HW = 4.6, OPEN = 3.6, DH = 7.6, r = rnd(77);
  const a0 = asin(OPEN / R), N = 21, each = (2 * PI - 2 * a0) / N, wide = 2 * R * sin(each / 2), Ra = R * cos(each / 2);
  // The floor: tiles, a brass ring, and a compass rose round the pier.
  q.ink(s("#b5613f"), M.tile, { line: 1 }).lathe([[R + 0.1, 0], [0.02, 0]], 0, 0, C, 42, false); q.ink(s("#2c3f74"), M.tile, { line: 1 }).lathe([[6.1, 0.012], [0.02, 0.012]], 0, 0, C, 42, false); q.ink(gold, M.kerb, { line: 1 }).lathe([[6.32, 0.02], [6.1, 0.02]], 0, 0, C, 42, false);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, l = i % 4 === 0 ? 5.9 : i % 2 ? 4.4 : 5.1, w = 0.12; for (const e of [-1, 1]) q.ink(e > 0 ? gold : s("#f0dcb4"), M.paint, { line: 1 }).quad(...(e > 0 ? [[3.0 * sin(a), 0.03, C - 3.0 * cos(a)], [3.5 * sin(a + w), 0.03, C - 3.5 * cos(a + w)]] : [[3.5 * sin(a - w), 0.03, C - 3.5 * cos(a - w)], [3.0 * sin(a), 0.03, C - 3.0 * cos(a)]]).flat() as [number, number, number, number, number, number], l * sin(a), 0.03, C - l * cos(a), l * sin(a), 0.03, C - l * cos(a)); }
  const facet = (i: number, make: () => void, on: Press) => { const t = a0 + (i + 0.5) * each; on.at(Ra * sin(t), 0, C - Ra * cos(t), -t, make); };
  const plaster = s("#33457c"), window_ = hole("ogee", 0, 1.3, 1.45, 2.85, 0.95, 6), glazed = [1, 2, 18, 19], shelves = [4, 5, 15, 16], maps = [7, 13], brassy = [8, 12];
  for (let i = 0; i < N; i++) facet(i, () => {
    const o = glazed.includes(i) ? [window_] : [], h = wide / 2 + 0.01;
    wall(q.ink(plaster, M.plaster, { phase: 120 }), -h, h, 0, HW, o, 0); if (o.length) { reveal(q.ink(stone), window_, -0.4, 0); hood(q.ink(gold, M.paint), window_, 0.13, 0, 0.07, 1.4); q.ink(cedar).box(-0.03, 0.03, 1.45, 3.6, -0.24, -0.18, "ud").box(-0.65, 0.65, 2.8, 2.88, -0.24, -0.18, "lr"); }
    q.ink(cedar, M.plank).box(-h, h, 0, 1.0, 0, 0.06, "blrd").ink(cedar2).box(-h, h, 1.0, 1.12, 0, 0.13, "blr"); q.ink(stone).box(-h, h, HW - 0.24, HW + 0.05, 0, 0.3, "blr"); q.ink(s("#8f3b30")).box(-h, h, HW - 0.62, HW - 0.24, 0, 0.1, "blr"); q.ink(gold); for (const u of [-0.58, 0.58]) q.flat(star8(u, HW - 0.43, 0.15), 0.12);
    // Outside: brick, for the moment you step onto the terrace and look back.
    q.at(0, 0, -0.42, PI, () => q.ink(s("#b9634a"), M.brick).face(-h - 0.06, h + 0.06, 0, HW + 0.2, 0));
  }, q);
  for (let i = 1; i < N; i++) { const t = a0 + i * each; p.at((R - 0.08) * sin(t), 0, C - (R - 0.08) * cos(t), -t, () => p.ink(cedar2, M.paint).lathe([[0.16, 0], [0.16, 0.3], [0.1, 0.38], [0.1, HW - 0.9], [0.18, HW - 0.7], [0.12, HW - 0.62]], 0, 0, 0, 7, true, -PI / 2, PI)); }
  // The dome. Its shutters are rolled back, so the sky comes right up to the brass edge.
  const J = 10, K = 24, ringAt = (j: number, k = 0): { r: number; y: number; a: number } => { const f = (PI / 2) * (j / J), rr = (R + k) * cos(f); return { r: rr, y: HW + (DH + k) * sin(f), a: rr > OPEN ? asin(OPEN / rr) : PI / 2 }; };
  const P = (j: number, i: number, k = 0): V3 => { const g = ringAt(j, k), t = g.a + ((2 * PI - 2 * g.a) * i) / K; return [g.r * sin(t), g.y, C - g.r * cos(t)]; };
  for (let j = 0; j < J; j++) for (let i = 0; i < K; i++) {
    q.ink([s("#2d6f78"), s("#33498a"), s("#2f4482"), s("#2b3f7a")][min(3, j)]!, M.paint, { line: 1 }).quad(...P(j, i), ...P(j, i + 1), ...P(j + 1, i + 1), ...P(j + 1, i));
    q.ink(s("#4f9a8a"), M.iron, { line: 1 }).quad(...P(j, i + 1, 0.4), ...P(j, i, 0.4), ...P(j + 1, i, 0.4), ...P(j + 1, i + 1, 0.4));
  }
  q.ink(gold, M.iron); for (let j = 0; j < J; j++) { q.quad(...P(j, 0, 0.4), ...P(j, 0), ...P(j + 1, 0), ...P(j + 1, 0, 0.4)).quad(...P(j, K), ...P(j, K, 0.4), ...P(j + 1, K, 0.4), ...P(j + 1, K)); for (const i of [0, K]) p.ink(gold, M.iron).rod(...P(j, i, -0.05), ...P(j + 1, i, -0.05), 0.13); for (let i = 3; i < K; i += 3) p.ink(gold, M.iron, { line: 1 }).rod(...P(j, i, -0.03), ...P(j + 1, i, -0.03), 0.04); }
  for (const j of [1, 4]) for (let i = 0; i < K; i++) p.ink(gold, M.iron, { line: 1 }).rod(...P(j, i, -0.03), ...P(j, i + 1, -0.03), 0.035);
  for (let i = 0; i < K; i += 2) { const [x, y, z] = P(0.5, i + 1, -0.06), t = Math.atan2(x, C - z); p.at(x, y - 0.36, z, -t, () => p.ink(i % 4 ? gold : s("#e9d3a0")).flat(star8(0, 0.36, 0.3), 0)); }
  // The real stars over Islamabad, painted where they stand on a winter evening. North is behind you.
  const sky = (hour: number, down: number): V3 | null => {
    const H = (hour - 3.4) * (PI / 12), d = (down * PI) / 180, lat = 0.588, x0 = -sin(d) * sin(H), s0 = -sin(d) * cos(H), n0 = cos(d);
    // x runs west to east with the opening to the south, y is up.
    const up = n0 * sin(lat) - s0 * cos(lat), north = n0 * cos(lat) + s0 * sin(lat), v: V3 = [x0, up, north]; if (up < 0.13) return null;
    const k = 0.985 / Math.sqrt((v[0] ** 2 + v[2] ** 2) / R ** 2 + v[1] ** 2 / DH ** 2), at: V3 = [v[0] * k, HW + v[1] * k, C + v[2] * k]; return Math.abs(at[0]) < OPEN + 0.25 && at[2] < C + 0.3 ? null : at;
  };
  for (const line of FIGURES) { const o = line.map(([h, d]) => sky(h, d)); for (let i = 0; i < o.length; i++) { const a = o[i], b = o[i + 1]; if (!a) continue; p.ink(s("#ffe2a0"), M.lamp, { phase: 8, line: 1 }).lathe([[0.02, -0.12], [0.12, 0], [0.02, 0.12]], a[0], a[1], a[2], 6, false); if (b) p.ink(gold, M.paint, { line: 0 }).rod(...a, ...b, 0.018); } }
  for (let i = 0; i < 210; i++) { const at = sky(r() * 24, Math.acos(1 - 2 * r()) * (180 / PI)); if (at) p.ink(s("#e9dcb8"), M.lamp, { phase: 8, line: 0 }).lathe([[0.01, -0.045], [0.045, 0], [0.01, 0.045]], ...at, 4, false); }

  // The telescope on its stepped pier, and the person who looks through it.
  p.ink(stone, M.block).lathe([[3.2, 0], [3.2, 0.3], [0.02, 0.3]], 0, 0, C, 32, false).lathe([[2.8, 0.3], [2.8, 0.6], [0.02, 0.6]], 0, 0, C, 32, false).lathe([[1.0, 0.6], [1.0, 0.8], [0.8, 0.88], [0.8, 1.72], [0.96, 1.8], [0.96, 1.94], [0.02, 1.94]], 0, 0, C - 0.35, 12, false); p.ink(gold, M.iron, { line: 1 }).lathe([[2.82, 0.5], [2.82, 0.56]], 0, 0, C, 32, false).lathe([[0.83, 1.26], [0.83, 1.36]], 0, 0, C - 0.35, 12, false);
  p.at(0, 1.94, C - 0.35, PI, () => telescope(p, 0.56, 0.68));
  p.at(0.06, 0.6, C + 2.42, 0, () => stool(p, 0, 0, 0.7, W.crimson)); people.push({ x: 0.06, y: 0.6, z: C + 2.52, yaw: PI, pose: 1, who: 0, look: "elder" });
  // Shelves, star maps and brass on the walls.
  for (const i of shelves) facet(i, () => p.at(0, 0, 0.08, 0, () => { p.ink(cedar); for (const e of [-1, 1]) box(p, e * (wide / 2 - 0.2), 0, 0.3, 0.11, 3.5, 0.6, "b"); for (let k = 0; k <= 4; k++) p.box(-wide / 2 + 0.2, wide / 2 - 0.2, k * 0.86, k * 0.86 + 0.09, 0, 0.6, "blr"); for (let k = 0; k < 4; k++) if ((i + k) % 5 === 2) { for (let m = 0; m < 5; m++) tube(p.ink([page, s("#e6cfa2"), W.cream][m % 3]!), [-0.7 + m * 0.33, k * 0.86 + 0.09 + (m % 2) * 0.2, 0.3], [-0.55 + m * 0.33, k * 0.86 + 0.7, 0.22], 0.075, 0.075, 7); } else p.ink("#ffffff", M.books, { phase: (i * 9 + k) & 255, line: 1 }).quad(-wide / 2 + 0.25, k * 0.86 + 0.09, 0.4, wide / 2 - 0.25, k * 0.86 + 0.09, 0.4, wide / 2 - 0.25, k * 0.86 + 0.85, 0.4, -wide / 2 + 0.25, k * 0.86 + 0.85, 0.4, [i, k + 0.1, i + wide - 0.5, k + 0.1, i + wide - 0.5, k + 1, i, k + 1]); if (i % 2) { p.ink(W.brass); ball(p, 0.2, 3.92, 0.3, 0.3, 0.3, 12); } else pile(p, -0.3, 3.53, 0.3, 4, i); }), p);
  const boards: Board[] = maps.map((i) => { const t = a0 + (i + 0.5) * each; return { kind: "stars" as const, x: (Ra - 0.12) * sin(t), y: 2.68, z: C - (Ra - 0.12) * cos(t), yaw: -t, w: 2.02, h: 2.02 }; });
  for (const i of brassy) facet(i, () => { p.ink(s("#7c2f2b"), M.cloth).box(-0.86, 0.86, 1.3, 3.76, 0, 0.05, "b").ink(gold).box(-0.92, 0.92, 3.74, 3.84, 0, 0.1, "b").box(-0.92, 0.92, 1.24, 1.32, 0, 0.1, "b"); astrolabe(p, 0, 2.86, 0.14, 0.6, i * 0.3); p.ink(gold, M.iron); for (const e of [-1, 0, 1]) p.at(e * 0.5, 1.72, 0.12, 0, () => { p.plate(ring(0.19, 14), 0, 0.03).ink(W.dark).plate(ring(0.13, 12), 0.03, 0.05).ink(gold, M.iron); }); }, p);
  facet(10, () => { p.ink(s("#8f3b30")).box(-1.0, 1.0, 0, 3.4, 0, 0.1, "b"); for (const e of [-1, 1]) { p.ink(W.teal).box(e * 0.45 - 0.42, e * 0.45 + 0.42, 0.08, 3.1, 0.1, 0.17, "b").ink(gold).flat(star8(e * 0.45, 2.3, 0.3), 0.18).flat(star8(e * 0.45, 1.1, 0.3), 0.18); } p.ink(W.brass, M.iron); ball(p, 0.1, 1.55, 0.24, 0.07, 0.07, 8); }, p);
  for (const i of [0, 3, 6, 9, 11, 14, 17, 20]) facet(i, () => { p.ink(W.brass, M.iron).rod(0, 2.9, 0, 0, 2.86, 0.42, 0.04).lathe([[0.02, 2.7], [0.16, 2.84], [0.06, 2.9]], 0, 0, 0.42, 9, true).ink(W.glow, M.lamp, { phase: 9 }); ball(p, 0, 3.12, 0.42, 0.21, 0.23, 12); }, p);
  // A table with the night's work on it.
  p.at(5.0, 0, C + 2.5, -PI / 2 - 0.35, () => { table(p, 0, 0, 3.1, 1.5, 1.2, W.wood); book(p, -0.35, 1.21, 0.1, 0.06, 1.0, W.crimson, 11); p.ink(page, M.paper, { phase: 32, line: 1 }).quad(0.4, 1.215, 0.55, 1.36, 1.215, 0.46, 1.28, 1.215, -0.3, 0.32, 1.215, -0.2, [0, 0, 1, 0, 1, 1, 0, 1]); readingLamp(p, -1.22, 1.2, -0.25, 0.2); cup(p, 1.3, 1.2, 0.6); p.ink(W.brass, M.iron).rod(0.7, 1.24, 0.1, 0.92, 1.56, 0.06, 0.018).rod(0.92, 1.56, 0.06, 1.06, 1.24, 0.12, 0.018); p.at(0.95, 1.2, -0.42, 0.1, () => { p.ink(W.dark).lathe([[0.2, 0], [0.05, 0.1], [0.04, 0.18]], 0, 0, 0, 9, true); astrolabe(p, 0, 0.5, 0, 0.32, 1.1); }); });
  chair(p, 6.35, C + 2.95, -PI / 2 - 0.35 + PI, W.crimson);
  armillary(p, -4.9, 0, C + 1.9, 1.02);
  // Somewhere to sit when clouds come over: a carpet, cushions and tea.
  rug(p, -4.1, C + 5.0, 2.25, 1.5, W.crimson, 0.034); p.at(-4.2, 0, C + 5.0, 0.2, () => { p.ink(W.wood); cyl(p, 0, 0.36, 0, 0.72, 0.08, 14); for (const e of [-1, 1]) for (const g of [-1, 1]) p.rod(e * 0.34, 0, g * 0.34, e * 0.42, 0.36, g * 0.42, 0.05); samovar(p, -0.1, 0.44, -0.1, 0.72); for (const [x, z] of [[0.42, 0.2], [0.1, 0.48], [-0.44, 0.34]] as const) cup(p, x, 0.44, z, W.deep); });
  for (const [x, z, c, t] of [[-5.5, C + 5.6, W.teal, 0.5], [-2.9, C + 5.9, W.mustard, -0.4], [-4.0, C + 6.5, W.indigo, 0.1]] as const) p.at(x, 0.04, z, t, () => { p.ink(c, M.cloth, { phase: 1 }); ball(p, 0, 0.2, 0, 0.52, 0.2, 10); });
  tube(p.ink(W.crimson, M.cloth, { phase: 1 }), [-5.6, 0.3, C + 3.9], [-4.4, 0.3, C + 3.55], 0.27, 0.27, 10); ladder(p, [6.9, 0, C - 1.6], [8.1, 3.7, C - 1.35], 0.6, W.pale, PI / 2);

  // The terrace: a stone floor over the city, a balustrade and lanterns.
  const E = 5.6, z0 = 0.5, z1 = C - R * cos(a0) + 0.1; q.ink(s("#c9875f"), M.paving, { line: 1 }).slab(-E - 0.3, E + 0.3, z0 - 0.3, z1 + 0.3, -0.004); q.ink(s("#2e6f74"), M.tile, { line: 1 }).slab(-2.4, 2.4, z0 + 1.1, z1 + 0.3, 0.008); q.ink(stone, M.kerb, { line: 1 }).slab(-2.6, -2.4, z0 + 1.1, z1 + 0.3, 0.012).slab(2.4, 2.6, z0 + 1.1, z1 + 0.3, 0.012); q.ink(stone).box(-E - 0.4, E + 0.4, -0.5, -0.01, z0 - 0.4, z0 - 0.2, "");
  const rail = (x: number, z: number, l: number, yaw: number) => p.at(x, 0, z, yaw, () => { const n = floor(l / 0.62); p.ink(stone).box(0, l, 0, 0.18, -0.17, 0.17, "lrd").box(0, l, 1.02, 1.2, -0.22, 0.22, "lr"); for (let i = 0; i < n; i++) p.ink(stone, M.paint, { line: 1 }).lathe([[0.09, 0.18], [0.15, 0.4], [0.07, 0.66], [0.11, 0.86], [0.1, 1.02]], ((i + 0.5) * l) / n, 0, 0, 7, true); });
  rail(-E, z0, 2 * E, 0); rail(-E, z1 + 0.4, z1 + 0.4 - z0, PI / 2); rail(E, z1 + 0.4, z1 + 0.4 - z0, PI / 2);
  for (const [x, z] of [[-E, z0], [E, z0], [-E, z1 - 0.2], [E, z1 - 0.2]] as const) { p.ink(stone, M.block).box(x - 0.3, x + 0.3, 0, 1.36, z - 0.3, z + 0.3, "d"); p.ink(W.brass, M.iron).lathe([[0.2, 1.36], [0.06, 1.5], [0.06, 1.8], [0.22, 1.86]], x, 0, z, 9, true).ink(W.glow, M.lamp, { phase: 9 }); ball(p, x, 2.1, z, 0.28, 0.28, 14); }
  p.at(-3.3, 0, 2.3, PI + 0.3, () => { p.ink(cedar, M.iron); for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.5; p.rod(0.62 * sin(a), 0, 0.62 * cos(a), 0.06 * sin(a), 1.7, 0.06 * cos(a), 0.05); } tube(p.ink(gold, M.iron), [0, 1.6, -0.7], [0, 2.16, 0.95], 0.13, 0.17, 12); tube(p.ink(W.deep, M.iron), [0, 2.14, 0.9], [0, 2.28, 1.3], 0.2, 0.22, 12); tube(p.ink(W.dark, M.iron), [0, 1.5, -1.0], [0, 1.6, -0.7], 0.07, 0.1, 9); });
  p.ink(cedar2); box(p, 3.6, 0.52, 3.9, 0.7, 0.1, 2.3); for (const e of [-1, 1]) box(p, 3.6, 0, 3.9 + e * 0.9, 0.6, 0.52, 0.12, "ud"); plant(p, 4.7, 0, 1.4, 1.9, "broad", W.clay, 2); plant(p, -4.7, 0, 5.6, 2.2, "palm", W.teal, 4); plant(p, 4.75, 0, 5.8, 1.7, "broad", W.clay, 6);
  people.push({ x: 1.35, y: 0, z: 1.35, yaw: PI + 0.2, pose: 5, who: 1, look: "dupatta" }, { x: 0.35, y: 0, z: 1.3, yaw: PI - 0.25, pose: 8, who: 2, look: "child", size: 0.8 });

  // The city, six times smaller and six times nearer.
  const eye = { y: 2.4, z: 3 }, ground = eye.y - (ABOVE + eye.y) / SMALL, paints = ["#8f6a52", "#6f6a72", "#4f6f74", "#a0785a", "#75545c", "#5d6b86", "#8a8064"].map(s);
  out.ink(s("#2c3c4c"), M.paint, { line: 0 }).quad(-320, ground, -1, 320, ground, -1, 320, ground, -300, -320, ground, -300);
  for (let i = 0; i < 130; i++) {
    const z = -3 - 34 * r() ** 1.3, x = (r() - 0.5) * (30 - z * 3.2), k = 0.55 + 0.5 * r(), way = Math.abs(x + 3 + z * 0.24); if (way < 1.3) continue;
    out.ink([s("#22414a"), s("#28503f"), s("#1f3a44"), s("#335a45")][i % 4]!, M.leaf, { line: 1 }).lathe([[0.2 * k, 0.3 * k], [k, 0.75 * k], [0.85 * k, 1.5 * k], [0.05, 2.05 * k]], x, ground, eye.z + z, 6, true);
  }
  for (let i = 0; i < 16; i++) for (const e of [-1, 1]) { const z = -4 - i * 2.4, x = -3 - z * 0.24 + e * 1.05; out.ink(s("#d9a067"), M.paint, { line: 0 }).quad(x - 0.7, ground + 0.03, eye.z + z + 0.5, x + 0.7, ground + 0.03, eye.z + z + 0.5, x + 0.7, ground + 0.03, eye.z + z - 0.5, x - 0.7, ground + 0.03, eye.z + z - 0.5); out.ink(W.iron, M.iron, { line: 1 }).rod(x, ground, eye.z + z, x, ground + 0.72, eye.z + z, 0.025); out.ink(W.glow, M.lamp, { phase: 8, line: 0 }).lathe([[0.02, 0.7], [0.1, 0.8], [0.02, 0.9]], x, ground, eye.z + z, 5, false); }
  towers.forEach((t, i) => {
    const ax = sin(AIM), az = cos(AIM), lx = t.z * ax - t.x * az, lz = -(t.x * ax + t.z * az), X = lx / SMALL, Z = eye.z + lz / SMALL, w = t.w / SMALL / 2, d = t.d / SMALL / 2, h = t.h / SMALL;
    if (Z > -5 || Z < -190 || Math.abs(X) > 60 - Z * 1.3) return;
    out.at(X, ground, Z, PI - AIM, () => {
      const n = Math.max(3, Math.round(t.w / 4.4)), m = Math.max(3, Math.round(t.d / 4.4)), k = Math.max(2, Math.round(t.h / 5.4)), far = Z < -120;
      out.ink(paints[i % 7]!, M.panes, { phase: (i % 6) + (((i * 5) % 31) << 3), line: far ? 1 : 2 }); for (const [half, dd, yaw, c] of [[w, d, 0, n], [w, d, PI, n], [d, w, PI / 2, m], [d, w, -PI / 2, m]] as const) if (sin(PI - AIM + yaw) * -X + cos(PI - AIM + yaw) * (eye.z - Z) > dd) out.at(0, 0, 0, yaw, () => out.quad(-half, 0, dd, half, 0, dd, half, h, dd, -half, h, dd, [0, 0, c, 0, c, k, 0, k]));
      out.ink(s("#574a55"), M.paint, { line: 1 }).slab(-w, w, -d, d, h); if (t.h > 96) { out.ink(s("#d8432f"), M.lamp, { phase: 8, line: 0 }); out.lathe([[0.02, h + 0.4], [0.16, h + 0.55], [0.02, h + 0.7]], 0, 0, 0, 4, false); out.ink(W.iron, M.iron, { line: 1 }).rod(0, h, 0, 0, h + 0.5, 0, 0.04); }
      // Street lamps at its feet.
      out.ink(W.glow, M.lamp, { phase: 8, line: 0 }); 
    });
    for (const [u, v, q] of [[-w - 0.8, d + 1, 0.13], [w * 0.4, d + 1.6, 0.1], [w + 1, d - 1.2, 0.12]] as const) out.quad(X + u, ground + 0.5 - q, Z + v, X + u + q, ground + 0.5, Z + v, X + u, ground + 0.5 + q, Z + v, X + u - q, ground + 0.5, Z + v);
  });
  return {
    shell: q.done(), things: p.done(), outside: out.done(), people, boards,
    lamps: [{ from: -11, to: 11, at: [0, 5.4, C + 1.2], reach: 16, hue: [1.02, 0.7, 0.4], shade: [0.15, 0.135, 0.22], at2: [0, 3.0, 2.6], reach2: 9, hue2: [0.86, 0.56, 0.27] }],
    stories: [
      { x: 0, y: 5.4, z: C - 0.4, title: "The telescope", text: "The big lens gathers light and the small one makes the picture larger. Through a telescope like this you can see the rings of Saturn." },
      { x: 5.0, y: 2.6, z: C + 2.5, title: "Star tables", text: "In 1437 the observatory of Ulugh Beg in Samarkand listed about a thousand stars, all measured with the naked eye." },
      { x: -4.9, y: 3.9, z: C + 1.9, title: "Armillary sphere", text: "The rings stand for the horizon and for the paths of the sun and the stars. The small ball in the middle is the earth." },
      { x: 5.6, y: 4.0, z: C + 5.9, title: "Painted stars", text: "The dome shows the stars as they stand over a winter evening. Farmers and sailors knew these pictures and read the season from them." },
      { x: 0.4, y: 1.7, z: 0.9, title: "The city at night", text: "Every tower out there is a building from the street map. Behind the lit windows developers are at work." },
    ],
    solid: [[-3.1, 3.1, C - 1.6, C + 1.6], [-1.6, 1.6, C - 3.1, C + 3.2], [-2.4, 2.4, C - 2.4, C + 2.4], [3.6, 7.2, C + 0.8, C + 4.3], [-5.7, -4.1, C + 1.1, C + 2.7], [-5.1, -3.3, C + 4.2, C + 5.8], [-3.9, -2.7, 1.6, 3.0], [3.1, 4.1, 2.7, 5.1], [3.9, 5.6, 0.5, 2.0], [0.9, 1.8, 0.9, 1.8], [-0.1, 0.8, 0.9, 1.7], [-5.4, -4.0, 4.9, 6.4], [4.1, 5.4, 5.1, 6.6]],
    walk: [-8.3, 8.3, z0 + 0.7, C + R - 0.9], round: { x: 0, z: C, r: R - 0.9, half: E - 0.6, from: z1 + 0.6 }, start: { x: 2.7, z: C + 6.6, yaw: 0.2 },
    left: -11, width: 22, deep: C + R + 0.6, high: HW + DH + 1, air: clear(20.1), sun: [5, 26, 9], middle: [0, 3, C - 2], reach: 17, inlet: [0, 0, 0],
  };
}

/** The three rooms, in the order of the places in the park. */
export const ROOMS_BELOW: ((city: CityId, towers: Tower[]) => Place)[] = [(_, towers) => observatoryRoom(towers), () => museumRoom(), () => vaultRoom()];
