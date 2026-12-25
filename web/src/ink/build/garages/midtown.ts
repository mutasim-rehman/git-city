import { seen } from "../../palette";
import { fillBox } from "../../nature/garden";
import { extras, look, rnd } from "../facade";
import { MIXED, W, ball, bankLamp, box, cable, disc, hoop, plant, sofa, tube, type V3 } from "../fittings";
import { house, tower } from "../house";
import { M, Press, type Pt } from "../press";
import { bench, kiosk, lamppost, planter, shelter, signal } from "../props";
import { STAGE, toy, wheel } from "../workshop";
import { CUT, FAR_X, LOW, clock, crescent, ground, pipe, stroll, towers, tubeLight, type Place } from "./common";

/** Midtown Motors: glass, brass and velvet on the busiest corner in Meridian, at dusk. */
const s = seen, { sin, cos, PI, min, max, floor } = Math;
const NAVY = s("#232d55"), RED = "#ff5a4a", GOLD = "#ffc45a";

/** The badge of the house: a wheel with wings. */
function winged(p: Press, x: number, y: number, z: number, k: number, feather: string) {
  for (const e of [-1, 1]) for (let i = 4; i >= 0; i--) {
    const l = (2.7 - i * 0.36) * k, t = (0.5 - i * 0.2) * k, o: Pt[] = [[x + e * 0.4 * k, y + t - 0.12 * k], [x + e * (0.8 * k), y + t - 0.04 * k], [x + e * l, y + t + 0.2 * k], [x + e * (l + 0.14 * k), y + t + 0.36 * k], [x + e * (0.7 * k), y + t + 0.2 * k], [x + e * 0.4 * k, y + t + 0.1 * k]];
    p.ink(i % 2 ? feather : W.brass, M.paint, { line: 1 }).plate(e > 0 ? o : [...o].reverse(), z + 0.02 * (5 - i), z + 0.02 * (5 - i) + 0.05);
  }
  wheel(p, x, y, z + 0.3, 0.82 * k, 0.2, W.brass, 8);
}

export const midtown: Place = {
  inside(h) {
    const { p, w } = h, x0 = 8.3, x1 = 12.7, n = 3, m = 3, y0 = 0.35, step = 1.52, cw = (x1 - x0) / n;
    // Rays of brass behind the badge.
    const X = 10.5, Y = 5.0, edge = (a: number): Pt => { const c = cos(a), q = max(1e-3, sin(a)), l = min(Math.abs(c) < 1e-3 ? 99 : ((c > 0 ? 12.96 : 7.86) - X) / c, (8.52 - Y) / q); return [X + l * c, Y + l * q]; };
    w.ink(W.brass, M.paint, { line: 1 }); for (let i = 0; i < 13; i++) { const a = (i / 12) * PI; w.flat([[X, Y], edge(max(0.01, a - 0.055)), edge(min(PI - 0.01, a + 0.055))], 0.03); }
    winged(p, X, 6.75, 0.08, 1.02, s("#f0d79a"));
    // Lit niches: cups, wheels and small models of the cars that won them.
    p.ink(NAVY).box(x0 - 0.2, x1 + 0.2, 0, y0, 0, 0.98, "").box(x0 - 0.2, x1 + 0.2, y0 + m * step, y0 + m * step + 0.2, 0, 1.0, "");
    for (let i = 0; i <= n; i++) p.box(x0 + i * cw - 0.07, x0 + i * cw + 0.07, y0, y0 + m * step, 0, 0.9, "ud");
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const cx = x0 + (i + 0.5) * cw, y = y0 + j * step;
      p.ink(s("#f0b46c"), M.lamp, { phase: 8, line: 1 }).face(cx - cw / 2 + 0.07, cx + cw / 2 - 0.07, y + 0.04, y + step, 0.1);
      p.ink(W.brass).box(cx - cw / 2, cx + cw / 2, y - 0.03, y + 0.05, 0, 0.94, "");
      const kind = (i + j * 2) % 3;
      if (kind === 0) toy(p, cx, y + 0.05, 0.5, 0.35, MIXED[(i + j * 3) % 5]!, 0.72);
      else if (kind === 1) { p.ink(W.dark).lathe([[0.22, 0.05], [0.22, 0.22]], cx, y, 0.5, 10).ink(W.brass).lathe([[0.12, 0.22], [0.05, 0.3], [0.05, 0.5], [0.2, 0.62], [0.28, 0.86], [0.29, 1.06]], cx, y, 0.5, 12, true); for (const e of [-1, 1]) hoop(p, cx + e * 0.34, y + 0.86, 0.5, 0.13, PI / 2, 0, 0.026, 9); }
      else wheel(p, cx, y + 0.67, 0.6, 0.6, 0.2, [W.steel, W.brass][j % 2]!, 6 + j);
    }
    // Four clocks, four cities that build cars.
    [h.k.air.hour, 15.35, 9.35, 23.35].forEach((t, i) => clock(p, -2.7 + i * 1.8, 2.74, 0.03, 0.4, t, W.brass));
    sofa(p, -1.2, 0.8, 3.9, 0, W.crimson); h.people.push({ x: -0.5, y: 0, z: 1.06, yaw: 0.1, pose: 1, who: 4, look: "office" }, { x: -2.1, y: 0, z: 1.06, yaw: 0.3, pose: 1, who: 9, look: "dupatta" });
    plant(p, 1.9, 0, 0.75, 3.0, "palm", W.brass, 3); plant(p, -12.2, 0, 11.0, 3.4, "palm", W.brass, 8);
    // Three rings of light over the disc.
    for (const [r, y] of [[3.0, 7.95], [2.05, 7.6], [1.15, 7.25]] as const) {
      p.ink(W.brass).lathe([[r - 0.02, 0.02], [r + 0.1, 0.02], [r + 0.1, 0.24], [r - 0.02, 0.24]], STAGE.x, y, STAGE.z, 40, true).ink(s("#ffdf9e"), M.lamp, { phase: 8, line: 1 }).lathe([[r - 0.12, -0.04], [r + 0.06, -0.04], [r + 0.1, 0.02]], STAGE.x, y, STAGE.z, 40, false).lathe([[r - 0.03, 0.22], [r - 0.13, 0.1], [r - 0.12, -0.04]], STAGE.x, y, STAGE.z, 40, false);
      p.ink(W.brass, M.iron, { line: 1 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI + 0.5; p.rod(STAGE.x + r * sin(a), y + 0.2, STAGE.z + r * cos(a), STAGE.x + r * 0.6 * sin(a), 8.55, STAGE.z + r * 0.6 * cos(a), 0.02); }
    }
    // Velvet rope round the back of the disc.
    const post = (a: number): V3 => [STAGE.x + 6.2 * sin(a), 0, STAGE.z + 6.2 * cos(a)], line = [1.72, 2.2, 2.68, 3.55, 4.02, 4.5].map(post);
    line.forEach(([x, , z], i) => {
      p.ink(W.brass).lathe([[0.26, 0], [0.24, 0.08], [0.05, 0.16], [0.05, 1.3], [0.12, 1.36], [0.11, 1.5], [0.02, 1.58]], x, 0, z, 9, true);
      const b = line[i + 1]; if (!b || i === 2) return;
      p.ink(W.crimson, M.iron); cable(p, Array.from({ length: 8 }, (_, k): V3 => { const t = k / 7; return [x + (b[0] - x) * t, 1.32 - 1.5 * t * (1 - t), z + (b[2] - z) * t]; }), 0.06);
    });
    // The host stand by the door.
    p.at(11.7, 0, 10.8, -0.2, () => { p.ink(NAVY).box(-0.62, 0.62, 0, 1.36, -0.36, 0.36, "").ink(W.brass).box(-0.66, 0.66, 0.1, 0.18, -0.4, 0.4, "").box(-0.66, 0.66, 1.16, 1.24, -0.4, 0.4, "").ink(W.white).box(-0.78, 0.78, 1.36, 1.46, -0.5, 0.5, ""); bankLamp(p, -0.28, 1.46, 0); p.ink(W.paper).box(0.1, 0.62, 1.46, 1.52, -0.24, 0.2, ""); });
    h.people.push({ x: 11.95, y: 0, z: 9.7, yaw: -0.1, pose: 5, who: 5, look: "office" }, { x: 6.55, y: 0, z: 1.9, yaw: -0.5, pose: 2, who: 6, look: "sadri" }, { x: 7.4, y: 0, z: 1.7, yaw: -1.3, pose: 4, who: 7, look: "dupatta" });
  },
  outside(h) {
    const { near, far, yard: p, out } = h, z = CUT, r = rnd(5);
    ground(h, {
      top: [s("#a08f98"), M.paving], back: [s("#6f6878"), M.paving], kerb: s("#d8c9b8"),
      beds: [["#4a4468", LOW - 0.3, 0, 1], ["#5d5278", -1.5, 0.06, 0.3], ["#463f66", -9.2, 0.1, 0.2]],
      stones: [[["#7a6f92", "#8a7f9c", "#5a5078"], -1.0, -2.6]],
    });
    // The blade sign on the corner. Its arrows never stop pointing at the door.
    near.at(15.0, 0, 11.2, 0, () => {
      near.ink(NAVY).box(-0.86, 0.86, 4.2, 13.2, -0.24, 0.24, "").ink(W.brass).box(-1.0, 1.0, 13.2, 13.42, -0.32, 0.32, "").box(-1.0, 1.0, 3.98, 4.2, -0.32, 0.32, "");
      for (let i = 0; i < 6; i++) { const y = 4.75 + i * 1.36; tubeLight(near, [[-0.5, y + 0.52], [0, y], [0.5, y + 0.52]], 0.29, i % 2 ? RED : GOLD, 0.075); }
      for (const e of [-0.74, 0.74]) tubeLight(near, [[e, 4.4], [e, 13.0]], 0.28, GOLD, 0.045);
      winged(near, 0, 14.4, 0, 0.72, s("#f0d79a")); near.ink(W.iron, M.iron).rod(-1.4, 11.6, 0, -0.8, 11.6, 0, 0.09).rod(-1.4, 6, 0, -0.8, 6, 0, 0.09);
    });
    // Neighbours with their shops still open.
    const block = (x: number, d: number, w: number, storeys: number, name: "deco" | "mall" | "saddar" | "haveli", seed: number, detail: 0 | 1 | 2) => far.at(x, LOW, d, 0, () => house(far, { w, d: 12, storeys, look: look(name, seed), seed, sides: { front: "street", back: "none", left: "wall", right: "wall" }, detail }, detail > 1 ? out : extras()));
    block(-24.5, -1, 16, 4, "deco", 7, 2); block(-42, -2, 17, 5, "mall", 11, 1); block(27.5, -1, 17, 4, "mall", 4, 2); block(45, -2, 16, 5, "deco", 23, 1);
    for (let x = -58; x < 60; ) { const w = 14 + r() * 6; if (x > -12 - w && x < 26) { x += w; continue; } block(x + w / 2, -26, w, 4 + floor(r() * 3), (["saddar", "deco", "mall", "haveli"] as const)[floor(r() * 4)]!, floor(r() * 90), 0); x += w + 0.8; }
    ([[-33, -64, "gothic", 13, 9], [-15, -96, "deco", 14, 12], [9, -62, "prism", 12, 8], [21, -104, "loft", 15, 11], [38, -70, "deco", 13, 10], [58, -92, "gothic", 14, 11], [-58, -86, "prism", 13, 11]] as const).forEach(([x, d, kind, w, st], i) => far.at(x, LOW, d, 0.12 * ((i % 3) - 1), () => tower(far, kind, w, w * 0.9, 0, st, 13 + i, 0)));
    for (const x of [-17.4, 19.2]) near.at(x, LOW, 12.4, 0, () => lamppost(near));
    near.at(-21, LOW, 8.8, 0, () => planter(near)); fillBox(h.garden, -21, LOW, 8.8); near.at(-16.2, LOW, 9.2, 0, () => bench(near)); near.at(-26, LOW, 9, 0.1, () => kiosk(near)); near.at(31.5, LOW, 9.4, 0, () => shelter(near)); near.at(17.2, LOW, 12.6, PI / 2, () => signal(near));
    // The way down to the metro.
    const a = 19.7, dark = s("#2a2846");
    p.ink(dark, M.paint, { hollow: 0.2 }).flat([[16.4, -7.5], [17.4, -7.5], [a + 4.7, LOW - 0.02], [a + 0.6, LOW - 0.02], [17.2, -3.6], [16.4, -3.6]], z + 0.05);
    p.ink(s("#c9bfae"), M.block); for (let i = 0; i < 15; i++) { const x = 17.3 + i * 0.484, y = -7.5 + (i + 1) * 0.472; p.box(x, x + 0.52, y - 0.47, y, z + 0.06, z + 0.62, ""); }
    p.ink(W.brass, M.iron).rod(17.6, -6.2, z + 0.6, a + 4.8, LOW + 0.95, z + 0.6, 0.045);
    near.at(a + 2.6, LOW, 13.2, 0, () => { near.ink(NAVY).box(-2.2, 2.2, 0, 1.0, 0.1, 0.24, "").box(-2.2, 2.2, 0, 1.0, -1.7, -1.56, "").box(-2.2, -2.06, 0, 1.0, -1.7, 0.24, ""); near.ink(W.iron, M.iron).rod(-2.1, 0, 0.2, -2.1, 4.1, 0.2, 0.08).rod(2.1, 0, 0.2, 2.1, 4.1, 0.2, 0.08); for (const e of [-2.1, 2.1]) { near.ink(s("#ffd68a"), M.lamp, { phase: 9 }); ball(near, e, 4.4, 0.2, 0.36, 0.36, 14); } near.ink(s("#b8342c")).box(-1.7, 1.7, 3.0, 3.9, 0.12, 0.28, ""); near.ink(W.cream, M.lamp, { phase: 8, line: 1 }); const u = 0.62; near.plate([[-u, 3.14], [-u + 0.2, 3.14], [-u + 0.2, 3.5], [0, 3.26], [u - 0.2, 3.5], [u - 0.2, 3.14], [u, 3.14], [u, 3.76], [u - 0.18, 3.76], [0, 3.5], [-u + 0.18, 3.76], [-u, 3.76]], 0.28, 0.3); });
    // The tunnel: lining, tiled wall, posters, platform.
    const top = -3.5, foot = -8.75;
    p.ink(s("#8a7f92"), M.block).box(-FAR_X, FAR_X, top, top + 0.42, z, z + 1.9, "").box(-FAR_X, FAR_X, foot - 0.4, foot, z, z + 1.9, "").ink(s("#3a3358")).face(-FAR_X, FAR_X, foot, top, z + 0.06);
    p.ink(s("#c9ad86"), M.brick, { phase: 120, glow: 0.34 }).face(-15.5, 16.6, foot + 1.3, top - 0.5, z + 0.1).ink(s("#b8342c"), M.paint, { glow: 0.4 }).face(-15.5, 16.6, top - 0.86, top - 0.56, z + 0.12);
    for (let i = 0; i < 6; i++) { const x = -13 + i * 5.3; p.ink(s("#5a4f7a")).box(x - 0.24, x + 0.24, foot, top, z + 0.1, z + 0.5, ""); if (i < 5) out.signs.push({ x: x + 2.65, y: -5.75, z: z + 0.16, yaw: 0, w: 2.9, h: 1.45, cell: 64 + ((i * 3) % 8) }); }
    p.ink(s("#ffe2a8"), M.lamp, { phase: 8, line: 1 }); for (let i = 0; i < 11; i++) p.box(-14.6 + i * 2.85, -12.9 + i * 2.85, top - 0.12, top, z + 0.9, z + 1.2, "");
    p.ink(W.steel, M.iron).box(-FAR_X, FAR_X, foot + 0.02, foot + 0.16, z + 0.5, z + 0.62, "").ink(s("#b5a48f"), M.block).box(-15.5, 17.6, foot, -7.5, z + 1.25, z + 1.9, "").ink(W.mustard).box(-15.5, 17.6, -7.5, -7.44, z + 1.25, z + 1.42, "");
    pipe(p, -1.35, s("#c8743a"), 0.13, 7.4); pipe(p, -1.86, s("#3f8f9a"), 0.09, 5.2); pipe(p, -2.32, s("#d8b45a"), 0.07, 9);
    stroll(h, [[-8.4, z + 1.66, 0.4, 3, 21], [-7.2, z + 1.66, -0.6, 2, 22], [1.2, z + 1.66, 0.1, 5, 23], [5.4, z + 1.66, -0.4, 0, 24], [12.4, z + 1.66, 1.2, 6, 25], [13.5, z + 1.66, -1.2, 2, 26]], -7.44);
    h.people.push({ x: 21.1, y: -3.7, z: z + 0.36, yaw: -PI / 2, pose: 0, who: 27 });
    // The last train but two. It stops where the reader can see it.
    const t = new Press(), L = 11.4;
    for (const c of [0, 1]) t.at(-c * (2 * L + 0.7), 0, 0, 0, () => {
      t.ink(W.cream).box(-L, L, 0.5, 3.6, -0.3, 0.3, "").ink(s("#b8342c")).box(-L - 0.02, L + 0.02, 0.5, 1.45, -0.32, 0.34, "").ink(s("#8a7f92")).box(-L + 0.2, L - 0.2, 3.6, 3.84, -0.3, 0.26, "").ink(W.iron).box(-L + 0.4, L - 0.4, 0.2, 0.5, -0.2, 0.2, "");
      for (let i = 0; i < 9; i++) { const x = -L + 1.35 + i * 2.52, door = i % 3 === 1; t.ink(s("#ffd890"), M.lamp, { phase: 8, line: 2 }).face(x - (door ? 0.72 : 0.96), x + (door ? 0.72 : 0.96), door ? 0.72 : 1.72, 3.2, 0.35); if (door) { t.ink(s("#b8342c")).face(x - 0.72, x + 0.72, 0.72, 1.6, 0.36).ink(W.iron).box(x - 0.03, x + 0.03, 0.72, 3.2, 0.35, 0.38, "b"); } else for (const e of [-0.45, 0.35]) if ((i + e * 10) % 4 > 0.6) { t.ink(s("#4a2f3a"), M.paint, { line: 0 }); disc(t, x + e, 2.34 + 0.08 * (i % 3), 0.36, 0.2, 0.01, 9); t.flat([[x + e - 0.34, 1.73], [x + e + 0.34, 1.73], [x + e + 0.28, 2.04], [x + e, 2.16], [x + e - 0.28, 2.04]], 0.362); } }
      t.ink(W.iron); for (const x of [-L + 1.8, -L + 3.4, L - 3.4, L - 1.8]) disc(t, x, 0.28, 0.2, 0.3, 0.06, 12);
    });
    t.ink(W.iron).face(L - 0.62, L - 0.04, 1.75, 3.1, 0.37).ink(s("#fff0c0"), M.lamp, { phase: 8 }); disc(t, L - 0.3, 0.98, 0.35, 0.16, 0.05, 10); tube(t, [L, 0.98, 0.1], [L + 0.12, 0.98, 0.1], 0.14, 0.14, 8);
    h.movers.push({ p: t, at: [0, foot + 0.12, z + 0.74], go: (q) => { const f = (q + 6) % 30, ease = (v: number) => 1 - (1 - v) ** 3; return { x: f < 7 ? -52 + 48 * ease(f / 7) : f < 15 ? -4 : f < 22 ? -4 + 90 * ((f - 15) / 7) ** 2.4 : 900 }; } });
    h.notes.push({ title: "Metro", note: "last train 23:40", x: -13.4, y: -2.55, z: z + 2.1 });
    stroll(h, [[-15.6, 11.6, 1.2, 0, 11], [-18.9, 10.7, 0.5, 2, 12], [-20, 11.2, -0.9, 2, 13], [16.6, 11.0, -0.6, 3, 14], [26.2, 10.6, 2.0, 0, 15], [29.6, 10.2, 0.2, 5, 16]]);
    void box;
  },
  distance(s, h) {
    towers(s, { seed: 31, at: h + 0.03, tall: 0.16, far: 410, paint: "#5a6394", glow: "#ffcf86", lights: 0.05, wide: 0.05 });
    towers(s, { seed: 47, at: h - 0.01, tall: 0.13, far: 340, paint: "#434f80", glow: "#ffc36a", lights: 0.14, wide: 0.044 });
    crescent(s, 0.225, h + 0.235, 0.026, "#fbe9c0");
  },
};
