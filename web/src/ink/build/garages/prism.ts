import { seen } from "../../palette";
import { extras, look, rnd } from "../facade";
import { W, ball, box, cable, cat, disc, glass, plant, speaker, swivel, tube, type V3 } from "../fittings";
import { house, tower } from "../house";
import { M, Press, type Pt } from "../press";
import { bollard, kiosk, lamppost, motorbike, sign } from "../props";
import { droid, rackUnit } from "../rooms";
import { DEEP, STAGE } from "../workshop";
import { CUT, FAR_X, LOW, blob, ground, pipe, stroll, towers, tubeLight, type Place } from "./common";

/** Prism Garage: tuned cars, loud music and a wet street full of reflected neon. */
const s = seen, { sin, cos, PI, floor, max } = Math;
const PINK = "#ff5aa8", CYAN = "#4fe0f0", GOLD = "#ffc24a", VIOLET = "#a878ff", STEEL = s("#3a3d58");

/** A sign made of light: a noodle bowl, a cup, a wheel, an eye, an arrow, a fish, or a bolt. */
function emblem(p: Press, kind: number, x: number, y: number, z: number, k: number, a: string, b: string) {
  const o = (l: number[][]): Pt[] => l.map(([u, v]) => [x + u! * k, y + v! * k]), ring = (r: number, cx = 0, cy = 0, n = 18, from = 0, to = 2 * PI): number[][] => Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n; return [cx + r * cos(t), cy + r * sin(t)]; });
  const line = (l: number[][], c: string, r = 0.07) => tubeLight(p, o(l), z, c, r * Math.min(1.3, k));
  if (kind === 0) { line([[-1, 0.1], [-0.8, -0.5], [-0.35, -0.8], [0.35, -0.8], [0.8, -0.5], [1, 0.1], [-1, 0.1]], a); for (const e of [-0.4, 0, 0.4]) line([[e, 0.36], [e + 0.14, 0.56], [e - 0.06, 0.78], [e + 0.1, 1.0]], b, 0.05); }
  else if (kind === 1) { line([[-0.6, 0.4], [-0.5, -0.8], [0.4, -0.8], [0.5, 0.4], [-0.6, 0.4]], a); line(ring(0.32, 0.66, -0.12, 10, -1.3, 1.5), a); line([[-0.24, 0.62], [-0.1, 0.8], [-0.24, 0.98], [-0.1, 1.16]], b, 0.05); }
  else if (kind === 2) { line(ring(0.95), a); line(ring(0.4), b); for (let i = 0; i < 5; i++) { const t = (i / 5) * 2 * PI + 0.3; line([[0.4 * cos(t), 0.4 * sin(t)], [0.88 * cos(t), 0.88 * sin(t)]], b, 0.06); } }
  else if (kind === 3) { line([[-1.1, 0], [-0.6, 0.46], [0, 0.62], [0.6, 0.46], [1.1, 0], [0.6, -0.46], [0, -0.62], [-0.6, -0.46], [-1.1, 0]], a); line(ring(0.34), b); for (const e of [-0.7, 0, 0.7]) line([[e, 0.72 - Math.abs(e) * 0.2], [e * 1.25, 1.06 - Math.abs(e) * 0.2]], a, 0.05); }
  else if (kind === 4) { line([[-0.9, 0.3], [0.2, 0.3], [0.2, 0.8], [1, 0], [0.2, -0.8], [0.2, -0.3], [-0.9, -0.3], [-0.9, 0.3]], a); line([[-0.6, 0], [0.55, 0]], b, 0.05); }
  else if (kind === 5) { line([[-0.5, 0], [0, 0.5], [0.6, 0.4], [1, 0], [0.6, -0.4], [0, -0.5], [-0.5, 0], [-1, 0.5], [-0.9, 0], [-1, -0.5], [-0.5, 0]], a); line(ring(0.1, 0.62, 0.08, 8), b, 0.05); }
  else line([[0.3, 1], [-0.5, -0.1], [0.02, -0.1], [-0.3, -1], [0.55, 0.2], [0.02, 0.2], [0.3, 1]], a, 0.08);
}
/** An octopus that found the warm duct. Its arms move one after the other. */
function octopus(k: number, paint: string, under: string) {
  const p = new Press(); p.ink(paint, M.paint, { line: 2 }).lathe([[0.3, -0.3], [0.62, -0.05], [0.72, 0.4], [0.66, 0.9], [0.4, 1.28], [0.06, 1.4]].map(([a, b]): Pt => [a! * k, b! * k]), 0, 0, 0, 16, true);
  for (const e of [-1, 1]) { p.ink(paint, M.paint, { line: 1 }); ball(p, e * 0.34 * k, 0.16 * k, 0.5 * k, 0.21 * k, 0.21 * k, 10); p.ink(W.cream, M.paint, { line: 1 }); ball(p, e * 0.35 * k, 0.17 * k, 0.6 * k, 0.15 * k, 0.15 * k, 9); p.ink(W.iron); box(p, e * 0.35 * k, 0.14 * k, 0.75 * k, 0.17 * k, 0.05 * k, 0.03); }
  p.ink(under, M.paint, { line: 0 }); for (const [a, b, r] of [[-0.3, 0.8, 0.09], [0.1, 1.0, 0.11], [0.36, 0.7, 0.07], [-0.06, 0.62, 0.06]] as const) ball(p, a * k, b * k, 0.6 * k * (1 - b * 0.18), r * k, r * k, 7);
  return p;
}
function arm(k: number, side: number, spread: number, paint: string, under: string, curlUp: number) {
  const p = new Press(), n = 13, at = (i: number): V3 => { const t = i / n; return [side * k * (0.22 + spread * (1 - (1 - t) ** 1.8)), k * (-0.12 - 0.5 * sin(t * PI * 0.72) + curlUp * max(0, t - 0.55) ** 1.6 * 2.3), k * 0.16 * sin(t * 5 + spread * 3)]; };
  for (let i = 0; i < n; i++) { const r = 0.17 * k * (1 - i / (n + 1.5)), q = 0.17 * k * (1 - (i + 1) / (n + 1.5)); p.ink(paint, M.paint, { line: 1 }); tube(p, at(i), at(i + 1), r, q, 8, i === n - 1); if (i > 1) { const a = at(i); p.ink(under, M.paint, { line: 0 }); ball(p, a[0], a[1] - r * 0.6, a[2] + r * 0.75, r * 0.34, r * 0.34, 6); } }
  return p;
}

export const prism: Place = {
  inside(h) {
    const { p, w, roof } = h;
    // Light along every slope of the roof.
    for (let i = 0; i < 4; i++) { const x = -13 + i * 6.5; for (const [z, c] of [[3.0, i % 2 ? CYAN : PINK], [9.6, i % 2 ? PINK : CYAN]] as const) p.ink(c, M.lamp, { phase: 8, line: 1 }).rod(x + 0.4, 9.42, z, x + 6.1, 6.64, z, 0.06); }
    // The wall of sound, and the fan the bodywork is tested in.
    const X = 10.2, Y = 4.25; for (const e of [-1, 1]) for (let j = 0; j < 3; j++) speaker(p, X + e * 2.28, 0.1 + j * 1.72, 0.62, 0, 1.24, 1.66, W.dark);

    w.ink(W.iron, M.paint, { hollow: 0.55 }); disc(w, X, Y, 0.03, 1.5, 0.02, 30); p.ink(STEEL, M.paint); ringOf(p, X, Y, 0.04, 1.48, 1.74, 0.6); tubeLight(p, Array.from({ length: 31 }, (_, i): Pt => [X + 1.6 * cos((i / 30) * 2 * PI), Y + 1.6 * sin((i / 30) * 2 * PI)]), 0.68, CYAN, 0.055);
    const blades = new Press(); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; blades.ink(i % 2 ? s("#6a6f9a") : s("#8a8fb8")).flat([[0.24 * cos(a), 0.24 * sin(a)], [1.36 * cos(a - 0.12), 1.36 * sin(a - 0.12)], [1.4 * cos(a + 0.26), 1.4 * sin(a + 0.26)], [0.9 * cos(a + 0.5), 0.9 * sin(a + 0.5)], [0.26 * cos(a + 0.9), 0.26 * sin(a + 0.9)]], 0); } blades.ink(W.steel); disc(blades, 0, 0, 0, 0.3, 0.16, 14); h.movers.push({ p: blades, at: [X, Y, 0.3], indoors: true, go: (t) => ({ roll: -t * 2.6 }) });
    p.ink(W.steel, M.iron, { line: 1 }); for (let i = 1; i < 5; i++) { const e = -1.5 + i * 0.6, l = Math.sqrt(1.5 * 1.5 - e * e); p.rod(X + e, Y - l, 0.56, X + e, Y + l, 0.56, 0.018); }
    // Signs and screens.
    emblem(p, 6, -3.55, 7.0, 0.16, 0.7, GOLD, PINK); emblem(p, 2, 3.25, 7.5, 0.16, 0.6, PINK, CYAN); emblem(p, 3, 9.9, 7.3, 0.16, 0.66, CYAN, PINK);
    for (let i = 0; i < 4; i++) p.at(-2.6 + i * 1.75, 1.98, 0.3, 0, () => { p.ink(W.iron).box(-0.82, 0.82, -0.04, 1.02 - 0.3, -0.12, 0, ""); p.at(0, 0.34, 0.01, 0, () => glass(p, 1.54, 0.66, i % 4, [W.mint, W.pink, W.amber, W.sky][i]!, i + 3)); });
    p.ink(STEEL).box(-3.5, 3.5, 1.2, 1.32, 0.1, 1.2, "").ink(W.iron); for (const x of [-3.2, 0, 3.2]) p.box(x - 0.08, x + 0.08, 0, 1.2, 0.2, 1.1, "ud"); swivel(p, -1.6, 1.9, PI, W.pink); h.people.push({ x: -1.6, y: 0, z: 1.9, yaw: PI, pose: 10, who: 71, look: "youth" }, { x: 7.0, y: 0, z: 2.4, yaw: -0.8, pose: 4, who: 72, look: "youth" }, { x: 5.9, y: 0, z: 1.9, yaw: 0.7, pose: 3, who: 73, look: "braid" });
    rackUnit(p, -3.6, 0.9, 3, 1.1, STEEL);
    // A tube of light laid round the turning disc.
    const R = STAGE.r + 0.26; p.ink(PINK, M.lamp, { phase: 8, line: 1 }); for (let i = 0; i < 56; i++) { const a = (i / 56) * 2 * PI, b = ((i + 1) / 56) * 2 * PI; p.rod(STAGE.x + R * sin(a), 0.07, STAGE.z + R * cos(a), STAGE.x + R * sin(b), 0.07, STAGE.z + R * cos(b), 0.05); }
    // Floor lines, painted at three in the morning.
    p.ink(CYAN, M.paint, { line: 0 }); for (const e of [-1, 1]) p.slab(STAGE.x + e * 7.3 - 0.06, STAGE.x + e * 7.3 + 0.06, 0.4, DEEP - 0.1, 0.012);
    droid(p, -5.0, 0, 10.4, 0.5); p.ink(W.crimson); box(p, -11.9, 0, 10.6, 1.4, 1.2, 1.0); p.ink(W.iron); box(p, -11.9, 0.7, 11.12, 1.2, 0.06, 0.04); p.at(-11.9, 1.2, 10.6, 0, () => { p.ink(W.dark); box(p, 0, 0, 0, 1.5, 0.4, 0.5); p.ink(W.steel); for (const e of [-0.45, 0.45]) disc(p, e, 0.2, 0.25, 0.15, 0.03, 10); }); cat(p, 11.9, 0, 10.6, -0.5, W.white, false); plant(p, 12.3, 0, 9.3, 1.8, "palm", STEEL, 3);
    p.at(12.94, 0, 0, -PI / 2, () => { emblem(p, 5, 3.4, 4.4, 0.1, 0.95, GOLD, CYAN); emblem(p, 4, 7.4, 4.4, 0.1, 0.95, PINK, GOLD); for (const y of [2.5, 5.9]) tubeLight(p, [[0.6, y], [11.4, y]], 0.1, y < 3 ? CYAN : PINK, 0.045); });
    p.at(-12.94, 0, DEEP, PI / 2, () => { for (const y of [2.5, 4.3]) tubeLight(p, [[0.6, y], [11.4, y]], 0.1, y < 3 ? PINK : CYAN, 0.045); });
    void roof;
  },
  outside(h) {
    const { near, far, yard: p, out } = h, z = CUT, r = rnd(41);
    ground(h, {
      top: [s("#585a7c"), M.paving], back: [s("#4a4c6c"), M.paving], kerb: s("#a8a6c0"),
      beds: [["#34345a", LOW - 0.3, 0, 1], ["#2c2c50", -1.5, 0.05, 0.3], ["#252548", -8.7, 0.12, 0.2]],
      stones: [[["#4c4c78", "#5a5a88", "#3a3a62"], -1.0, -2.2]],
    });
    const block = (x: number, d: number, w: number, storeys: number, name: "deco" | "mall" | "saddar" | "studio", seed: number, detail: 0 | 1 | 2) => far.at(x, LOW, d, 0, () => house(far, { w, d: 11, storeys, look: look(name, seed), seed, sides: { front: "street", back: "none", left: "wall", right: "wall" }, detail }, detail > 1 ? out : extras()));
    block(-23.6, -1, 14, 4, "saddar", 3, 2); block(-39, -2, 15, 3, "studio", 8, 2); block(28.6, -1, 14, 5, "studio", 6, 2); block(44, -2, 15, 4, "deco", 15, 1);
    ([[-34, -58, "loft", 13, 9], [-17, -84, "slab", 13, 13], [4, -64, "prism", 13, 9], [18, -92, "deco", 13, 13], [33, -62, "slab", 12, 9], [52, -84, "prism", 14, 12], [-56, -80, "deco", 14, 11]] as const).forEach(([x, d, kind, w, st], i) => far.at(x, LOW, d, 0.14 * ((i % 3) - 1), () => tower(far, kind, w, w * 0.9, 0, st, 31 + i, 0)));
    // Signs up the walls, one shop above the other.
    const board = (x: number, y: number, d: number, w: number, t: number, kind: number, a: string, b: string, back = "#1d1b3c") => { near.at(x, y, d, 0, () => { near.ink(s(back)).box(-w / 2, w / 2, -t / 2, t / 2, -0.2, 0.2, ""); tubeLight(near, [[-w / 2 + 0.12, -t / 2 + 0.12], [w / 2 - 0.12, -t / 2 + 0.12], [w / 2 - 0.12, t / 2 - 0.12], [-w / 2 + 0.12, t / 2 - 0.12], [-w / 2 + 0.12, -t / 2 + 0.12]], 0.23, a, 0.05); emblem(near, kind, 0, 0, 0.25, Math.min(w, t) * 0.34, b, a); }); };
    ([[-17.2, 13.6, 7.4, 2.4, 3.2, 0, PINK, GOLD], [-17.2, 10.0, 7.4, 2.4, 3.0, 5, CYAN, PINK], [-17.2, 6.7, 7.4, 2.4, 2.8, 1, GOLD, CYAN], [-29.6, 11.8, 7, 2.6, 4.4, 3, VIOLET, CYAN], [22.4, 12.6, 7.2, 2.4, 3.6, 2, GOLD, PINK], [22.4, 8.4, 7.2, 2.4, 3.6, 0, CYAN, GOLD], [34.2, 14, 7, 3, 4.6, 5, PINK, CYAN]] as const).forEach(([x, y, d, w, t, kind, a, b]) => board(x, y, d, w, t, kind, a, b));
    // The arrow over the corner of the roof.
    near.at(14.4, 9.5, 10.6, 0, () => { near.ink(W.iron, M.iron).rod(0, -3.0, 0, 0, 0, 0, 0.1); near.ink(s("#1d1b3c")).box(-1.5, 1.5, -1.05, 1.05, -0.2, 0.2, ""); emblem(near, 4, 0, 0, 0.26, 0.92, PINK, GOLD); });
    near.at(-17.5, LOW, 12.7, 0, () => lamppost(near)); near.at(-22.6, LOW, 10.2, 0, () => kiosk(near, s("#5a2a62"), s("#c93c7e"))); near.at(15.6, LOW, 12.6, -0.9, () => motorbike(near, W.pink)); near.at(-14.9, LOW, 12.8, 1.0, () => motorbike(near, W.teal)); near.at(16.6, LOW, 10.2, -0.2, () => sign(near)); for (let i = 0; i < 9; i++) if (Math.abs(i * 11.6 - 44) > 13.6) near.at(-44 + i * 11.6, LOW, 14.3, 0, () => bollard(near));
    // Puddles hold the colours of the signs above them.
    for (let i = 0; i < 26; i++) { const x = -30 + r() * 48, d = 12.5 + r() * 2.1; if (x > -13.8 && x < 13.8 && d < 12.9) continue; near.ink(s("#2c2c54"), M.paint, { line: 1 }).slab(x - 0.7 - r(), x + 0.7 + r(), d - 0.12, d + 0.12, LOW + 0.012).ink([PINK, CYAN, GOLD][i % 3]!, M.lamp, { phase: 8, line: 0 }).slab(x - 0.4, x + 0.3, d - 0.05, d + 0.04, LOW + 0.018); }
    // Below the street: a duct for ten thousand cables, and its lodger.
    const top = -2.75, foot = -8.4; p.ink(s("#5a5a86"), M.block).box(-FAR_X, FAR_X, top, top + 0.44, z, z + 1.7, "").box(-FAR_X, FAR_X, foot - 0.44, foot, z, z + 1.7, "").ink(s("#1f1f42"), M.paint, { hollow: 0.2 }).face(-FAR_X, FAR_X, foot, top, z + 0.05);
    for (let i = 0; i < 9; i++) { const x = -34 + i * 8.4; p.ink(s("#48486f")).box(x - 0.22, x + 0.22, foot, top, z + 0.05, z + 0.42, ""); for (let j = 0; j < 4; j++) p.box(x - 0.9, x + 0.9, foot + 1.2 + j * 1.2, foot + 1.3 + j * 1.2, z + 0.1, z + 0.62, ""); }
    const lights = [PINK, CYAN, GOLD, VIOLET, s("#c8743a"), s("#3f8f9a"), s("#d0c8e0")];
    for (let i = 0; i < 24; i++) { const y0 = foot + 1.36 + floor(i / 6) * 1.2 + (i % 6) * 0.13, d = z + 0.2 + (i % 6) * 0.07, lit = i % 5 < 2; p.ink(lights[i % 7]!, lit && i % 7 < 4 ? M.lamp : M.paint, lit && i % 7 < 4 ? { phase: 8, line: 1 } : { line: 1 }); let last: V3 | null = null; for (let j = 0; j <= 62; j++) { const x = -52 + j * 1.68, u = ((x + 34) / 8.4) % 1, q: V3 = [x, y0 - 0.2 * sin(PI * (u < 0 ? u + 1 : u)) * (0.6 + 0.4 * sin(i)), d]; if (last) p.rod(...last, ...q, 0.035); last = q; } }
    pipe(p, -1.5, s("#6a4a8a"), 0.14, 7);
    // The octopus: a round window in the wall of the duct, full of warm water.
    const c: [number, number] = [2.4, -5.6]; p.ink(s("#2a6f8a"), M.paint, { line: 2 }).flat(blob(c[0], c[1], 7.4, 4.9, 34), z + 0.86).ink(s("#58a8b8"), M.tin, { line: 0 }); for (let i = 0; i < 6; i++) p.face(c[0] - 2.6 + i * 0.8, c[0] - 1.9 + i * 0.8, c[1] + 1.5 - 0.3 * (i % 3), c[1] + 1.56 - 0.3 * (i % 3), z + 0.87); p.ink(STEEL, M.iron); { const b = blob(c[0], c[1], 7.5, 5.0, 34); b.forEach((q, i) => { const n = b[(i + 1) % b.length]!; tube(p, [q[0], q[1], z + 0.92], [n[0], n[1], z + 0.92], 0.2, 0.2, 7, false); }); p.ink(W.brass); b.forEach((q, i) => { if (i % 4 === 0) disc(p, q[0], q[1], z + 1.08, 0.09, 0.05, 7); }); }
    const skin = s("#e0563f"), pale = s("#f6b08a"), k = 1.32, at: V3 = [c[0], c[1] - 0.2, z + 1.5]; h.movers.push({ p: octopus(k, skin, pale), at, go: (t) => ({ y: 0.1 * sin(t * 0.9), k: 1 + 0.018 * sin(t * 1.8), roll: 0.05 * sin(t * 0.5) }) });
    [[-1, 1.5, 1.4], [1, 1.5, 1.2], [-1, 1.1, 0.4], [1, 1.15, 0.7], [-1, 0.66, 0.1], [1, 0.62, 0.2], [-1, 1.85, 0.9], [1, 1.9, 1.7]].forEach(([side, spread, up], i) => h.movers.push({ p: arm(k, side!, spread!, skin, pale, up!), at: [at[0], at[1], at[2] - 0.12 + 0.05 * (i % 3)], go: (t) => ({ y: 0.1 * sin(t * 0.9), roll: 0.16 * sin(t * 0.8 + i * 1.3), yaw: 0.1 * sin(t * 0.6 + i) }) }));
    // It has collected a few things.
    p.ink(W.crimson); box(p, 0.5, -7.35, z + 1.1, 0.7, 0.34, 0.3); p.ink(W.steel, M.iron); cable(p, [[4.4, -7.25, z + 1.2], [5.0, -7.0, z + 1.2]], 0.05); p.ink(W.mustard); disc(p, 5.05, -6.98, z + 1.18, 0.17, 0.05, 10);
    h.notes.push({ title: "Octopus", note: "pays no rent", x: 9.0, y: -7.3, z: z + 1.9 }, { title: "Cable duct", note: "ten thousand calls a second", x: -9.4, y: -3.4, z: z + 1.9 });
    stroll(h, [[-16.0, 10.6, 0.8, 0, 81, 1], [-19.6, 12.6, -1.2, 0, 82, 1], [-20.6, 12.8, -1.3, 0, 83, 1], [-25.2, 12.9, 1.4, 3, 84, 1], [15.0, 13.7, -1.4, 0, 85, 1], [17.6, 12.9, 1.2, 2, 86, 1], [-28.6, 11.8, 0.4, 2, 87, 1], [21.0, 12.4, -0.4, 0, 88, 1]]);
  },
  distance(s, h) {
    towers(s, { seed: 61, at: h + 0.03, tall: 0.2, far: 410, paint: "#4a3f7a", glow: "#ff9ad0", lights: 0.05, wide: 0.05 });
    towers(s, { seed: 77, at: h - 0.01, tall: 0.15, far: 340, paint: "#332f63", glow: "#7fe0f0", lights: 0.1, wide: 0.044 });
  },
};
/** A flat ring with a rim, facing the reader. */
function ringOf(p: Press, x: number, y: number, z: number, r0: number, r1: number, out: number, n = 30) {
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, q = (r: number, t: number): Pt => [x + r * cos(t), y + r * sin(t)]; p.quad(...q(r0, a), z + out, ...q(r1, a), z + out, ...q(r1, b), z + out, ...q(r0, b), z + out).quad(...q(r1, a), z, ...q(r1, b), z, ...q(r1, b), z + out, ...q(r1, a), z + out).quad(...q(r0, b), z, ...q(r0, a), z, ...q(r0, a), z + out, ...q(r0, b), z + out); }
}
