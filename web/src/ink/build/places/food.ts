import { jharoka } from "../facade";
import { chhatri } from "../house";
import { C, CLOTH, M, PI, abs, archWindow, ball, bed, board, box, bunting, cafeTable, canopy, circle, cos, cyl, doors, festoon, flag, framed, hole, hood, lantern, longTable, parasol, paved, person, postLamp, rail, reveal, ropeBed, round, seen, sin, spread, stall, tube, wall, type Arch, type BoardName, type Draw, type Pt, type StallKind, type V3 } from "./kit";

/**
 * Saffron Street, where the city eats after dark. Eight old houses, painted like
 * festival lorries, stand behind two rows of stalls. In the middle a giant enamel
 * teapot never stops pouring.
 */
type Home = { w: number; n: 3 | 4; style: "bay" | "gallery" | "arches"; paint: string; trim: string; wood: string; arch: Arch; name: BoardName };
const GROUND = 5.8, STOREY = 4.5, BACK = -39.4, DEEP = 12.4;
const ROW: Home[] = [
  { w: 14, n: 3, style: "bay", paint: C.mustard, trim: C.white, wood: C.teal, arch: "cusp", name: "karahi" },
  { w: 12, n: 4, style: "gallery", paint: C.brick, trim: C.cream, wood: C.green, arch: "round", name: "chaiBar" },
  { w: 15, n: 3, style: "arches", paint: seen("#3f8a84"), trim: C.white, wood: C.crimson, arch: "point", name: "biryani" },
  { w: 13, n: 4, style: "bay", paint: seen("#c65b4e"), trim: C.cream, wood: C.indigo, arch: "ogee", name: "kulfi" },
  { w: 13, n: 3, style: "gallery", paint: seen("#ecd19a"), trim: C.brick, wood: C.teal, arch: "cusp", name: "kebab" },
  { w: 15, n: 4, style: "arches", paint: seen("#44568f"), trim: C.cream, wood: C.mustard, arch: "segment", name: "paan" },
  { w: 12, n: 3, style: "bay", paint: C.clay, trim: C.white, wood: C.green, arch: "round", name: "fish" },
  { w: 14, n: 4, style: "gallery", paint: seen("#d98a3a"), trim: C.wine, wood: C.wine, arch: "cusp", name: "jalebi" },
];
const LIT = [31, 66, 101, 136, 171, 206, 241];

export const food: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  ground();
  let x = -54;
  ROW.forEach((h, k) => { haveli(x + h.w / 2, h, k); x += h.w; });
  kettle();
  gate();
  stalls();
  lights();
  if (near) tables();
  kitchens();
  if (near) swings();

  function ground() {
    p.ink(seen("#c98467"), M.paving); spread(p, -58.6, 58.6, -39.4, 40, 0.03);
    // A painted carpet leads from the gate to the pot and on to the stalls.
    p.ink(C.cream, M.paving); spread(p, -3.6, 3.6, 18, 39.6, 0.05); spread(p, -3.6, 3.6, -16, 2.6, 0.05);
    const n = fine ? 30 : near ? 18 : 10;
    p.ink(C.crimson, M.paving); paved(p, circle(0, 10, 9.4, n), 0.055);
    p.ink(C.cream, M.paving); paved(p, circle(0, 10, 8.8, n), 0.07);
    if (!near) return;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, u: Pt = [sin(a), cos(a)], q = (r: number, o: number): Pt => [u[0] * r + u[1] * o, 10 + u[1] * r - u[0] * o]; p.ink([C.teal, C.mustard, C.crimson][i % 3]!, M.paving); paved(p, [q(6, 0), q(7.2, 0.95), q(8.5, 0), q(7.2, -0.95)], 0.085); }
    const strip = (z0: number, n: number) => { for (let i = 0; i < n; i++) { const z = z0 + i * 3.05; p.ink([C.crimson, C.teal, C.mustard][i % 3]!, M.paving); paved(p, [[0, z - 1.4], [2.6, z], [0, z + 1.4], [-2.6, z]], 0.07); if (fine) { p.ink(C.cream, M.paving); paved(p, [[0, z - 0.6], [1.1, z], [0, z + 0.6], [-1.1, z]], 0.085); } } };
    strip(20, 7); strip(-14.2, 6);
  }

  /** One house of the back row. Its front is the plane z = 0. */
  function haveli(at: number, h: Home, k: number) {
    const W = h.w / 2 - 0.06, top = GROUND + (h.n - 1) * STOREY, skin = { phase: 24 + k * 9 };
    p.at(at, 0, BACK + DEEP, 0, () => {
      p.ink(h.paint, M.plaster, skin).box(-W, W, 0, top, -DEEP, 0, near ? "udf" : "ud");
      p.ink(C.roofing).slab(-W, W, -DEEP, 0, top);
      if (!near) {
        p.ink(C.amber, M.room, { hollow: 0.2, phase: 9 + k }).face(-W + 1, W - 1, 0.2, 4.4, 0.03);
        for (let f = 1; f < h.n; f++) { const y = GROUND + (f - 1) * STOREY + 0.8, c = round(W * 1.2); p.ink(h.wood, M.glass, { phase: LIT[(k + f) % 7] }).quad(-W + 1, y, 0.03, W - 1, y, 0.03, W - 1, y + 2.6, 0.03, -W + 1, y + 2.6, 0.03, [0, 0, c, 0, c, 2, 0, 2]); }
        p.ink(h.trim).box(-W, W, top, top + 1.1, -0.3, 0.2, "d");
        return;
      }
      // Ground floor: wide arches onto the kitchens.
      const holes = h.w > 13 ? [-1, 1].map((e) => hole(h.arch, e * W * 0.49, 4.9, 0, 3.1, 1.4, fine ? 5 : 2)) : [hole(h.arch, 0, 7.4, 0, 3, 1.6, fine ? 6 : 3)];
      p.ink(h.paint, M.plaster, skin); wall(p, -W, W, 0, GROUND, holes, 0);
      p.face(-W, W, GROUND, top, 0);
      holes.forEach((q, i) => {
        p.ink(h.paint, M.plaster, { ...skin, hollow: 0.3 }); reveal(p, q, -1.1, 0, false);
        p.ink(C.amber, M.room, { hollow: 0.12, phase: (k * 7 + i * 13 + 3) % 60 }).face(q.x - q.w / 2, q.x + q.w / 2, 0, 4.8, -1.1);
        hood(p.ink(h.trim), q, 0.28, 0, 0.16, 3, fine);
        // A counter stands in the arch, with pots on it.
        p.ink(h.wood, M.plank).box(q.x - q.w * 0.42, q.x + q.w * 0.1, 0, 1.1, -0.8, -0.1, "d"); p.ink(C.cream).box(q.x - q.w * 0.44, q.x + q.w * 0.12, 1.1, 1.2, -0.86, -0.02, "");
        if (fine) { for (let j = 0; j < 3; j++) p.ink([C.brass, C.steel, C.copper][j]!).lathe([[0.2, 0], [0.32, 0.14], [0.3, 0.42], [0.12, 0.54], [0.04, 0.66]], q.x - q.w * 0.34 + j * 0.86, 1.2, -0.46, 9, true); person(p, out, q.x + q.w * 0.28, 0, -0.5, 0.2, k * 31 + i * 7, i ? 4 : 7, "kameez"); }
        p.shine(q.x, 0, 1.6, 8.5, 0.95, k % 3 === 1 ? 1 : 0);
      });
      board(p, out, h.name, 0, GROUND - 0.42, 0.02, 5.2, h.wood);
      if (fine) for (const e of [-1, 1]) lantern(p, e * (W - 1), GROUND - 1.7, 0.7, 1.3, C.glow, 0.6);
      for (let f = 1; f < h.n; f++) storey(h, W, GROUND + (f - 1) * STOREY, k * 5 + f);
      roof(h, W, top, k);
    });
  }
  function storey(h: Home, W: number, y: number, seed: number) {
    p.ink(h.trim).box(-W, W, y - 0.14, y + 0.1, 0, 0.26, "b");
    if (fine) { p.ink(h.wood, M.paint, { line: 1 }); for (let i = 0; i < round(W); i++) { const X = -W + 1 + (i * (2 * W - 2)) / (round(W) - 1); p.flat([[X - 0.26, y - 0.4], [X, y - 0.66], [X + 0.26, y - 0.4], [X, y - 0.2]], 0.03); } }
    const lamp = (i: number) => LIT[(seed * 3 + i) % 7]!;
    if (h.style === "bay") {
      jharoka(p, 0, y + 0.55, 4.6, STOREY - 0.5, 1.35, h.wood, h.trim, seed, fine);
      for (const e of [-1, 1]) archWindow(p, h.arch, e * W * 0.68, y + 1, 1.7, 1.7, 0.7, 0, h.wood, h.trim, M.paint, d, lamp(e + 1));
    } else if (h.style === "arches") {
      const n = 4, B = (2 * W - 0.8) / n;
      for (let i = 0; i < n; i++) archWindow(p, h.arch, -W + 0.4 + (i + 0.5) * B, y + 1.15, B * 0.6, 1.6, 0.75, 0, h.wood, h.trim, M.paint, d, i === seed % 4 ? 14 : lamp(i));
      p.ink(h.wood).box(-W + 0.5, W - 0.5, y + 0.12, y + 0.3, 0, 1.1, "b"); rail(p, -W + 0.5, 1.05, W - 0.5, 1.05, y + 0.3, 1, h.wood, d, "jali");
      if (fine) for (let i = 0; i < 4; i++) { p.ink(C.leaf, M.leaf); ball(p, -W + 1.6 + i * (W * 0.62), y + 0.8, 0.8, 0.42, 0.46, 7); }
    } else {
      // A wooden gallery the whole width of the house, with doors behind it.
      const n = round(W / 1.25), B = (2 * W - 0.5) / n;
      for (let i = 0; i < n; i++) framed(p, -W + 0.25 + (i + 0.5) * B, y + 0.35, B * 0.5, 2.9, 0, { wood: h.wood, trim: h.trim, cols: 2, rows: 4, phase: i === seed % n ? 14 : lamp(i), sill: false });
      p.ink(h.wood, M.plank).box(-W + 0.1, W - 0.1, y + 0.02, y + 0.26, 0, 1.6, "b");
      rail(p, -W + 0.15, 1.5, W - 0.15, 1.5, y + 0.26, 1.1, h.wood, d, fine ? "bars" : "jali");
      p.ink(h.wood, M.plank); for (let i = 0; i <= n; i += 2) { const X = -W + 0.25 + i * B; p.box(X - 0.1, X + 0.1, y + 0.26, y + STOREY - 0.55, 1.42, 1.62, "ud"); if (fine) for (const e of [-1, 1]) if (abs(X + e * 0.5) < W) p.rod(X, y + STOREY - 1.2, 1.52, X + e * 0.62, y + STOREY - 0.62, 1.52, 0.06); }
      p.box(-W + 0.1, W - 0.1, y + STOREY - 0.6, y + STOREY - 0.36, 1.36, 1.66, "");
      p.ink(h.wood, M.tin).quad(-W, y + STOREY - 0.62, 2, W, y + STOREY - 0.62, 2, W, y + STOREY - 0.12, 0.05, -W, y + STOREY - 0.12, 0.05);
      if (fine && seed % 2) person(p, out, W * 0.4, y + 0.28, 1, 0.2, seed * 13, 5);
    }
  }
  /** Supper on the roof: parasols, a pavilion or a pergola, and bulbs along the edge. */
  function roof(h: Home, W: number, y: number, k: number) {
    p.ink(h.trim).box(-W, W, y - 0.2, y + 0.16, -0.1, 0.46, "b");
    rail(p, -W, 0.1, W, 0.1, y + 0.1, 1.15, h.trim, d, "jali");
    p.ink(C.bark); for (const e of [-1, 1]) p.rod(e * (W - 0.2), y, 0, e * (W - 0.2), y + 3.9, 0, 0.07);
    festoon(p, [-W + 0.2, y + 3.8, 0], [W - 0.2, y + 3.8, 0], 0.55, 14, d);
    if (k % 3 === 0) { for (const e of [-1, 1]) { parasol(p, e * W * 0.5, -3.4, y, 2.1, 2.8, CLOTH[(k + e + 8) % 8]!, C.cream, d); cafeTable(p, out, e * W * 0.5, -3.4, y, d, k * 9 + e, h.trim, 3, 0.8); } }
    else if (k % 3 === 1) {
      const z0 = -6.4, z1 = -1; p.ink(h.wood, M.plank);
      for (const e of [-1, 1]) for (const z of [z0, z1]) p.box(e * (W - 1.4) - 0.1, e * (W - 1.4) + 0.1, y, y + 3.2, z - 0.1, z + 0.1, "ud");
      canopy(p, [-W + 1, y + 3.1, z1 + 0.4], [W - 1, y + 3.1, z1 + 0.4], [W - 1, y + 3.7, z0 - 0.3], [-W + 1, y + 3.7, z0 - 0.3], CLOTH[(k * 3) % 8]!, true, 0.3);
      for (const e of [-1, 1]) cafeTable(p, out, e * W * 0.42, -3.6, y, d, k * 7 + e, C.pale, 3, 0.8);
    } else { chhatri(p, -W * 0.45, y + 0.1, -4, 1.9, { wall: h.trim, trim: h.trim }, h.wood, d, 8); cafeTable(p, out, W * 0.4, -3.4, y, d, k * 7, C.pale, 3, 0.9); }
    // Water tank and a dish at the back.
    p.ink(k % 2 ? C.teal : C.steel, M.iron); cyl(p, W - 2, y + 0.9, -9.6, 1.1, 1.9, fine ? 10 : 6); p.ink(C.rust, M.brick); box(p, W - 2, y, -9.6, 2.2, 0.9, 2.2);
    p.ink(h.paint, M.plaster).box(-W + 0.6, -W + 3.6, y, y + 2.7, -DEEP + 0.4, -DEEP + 3.4, "d");
    if (fine) doors(p, -W + 2.1, y, 1.2, 2.2, -DEEP + 3.4, h.wood, h.trim, 1, false);
  }

  /** The Big Teapot. */
  function kettle() {
    const n = fine ? 22 : near ? 14 : 8, blue = seen("#2c8f96"), X = -1.7;
    p.at(0, 0, 10, 0, () => {
      p.ink(C.cream, M.block).lathe([[5.5, 0], [5.5, 0.5], [4.7, 0.5], [4.7, 1.15], [0.02, 1.15]], X, 0, 0, n, false);
      p.ink(C.crimson, M.paint).lathe([[4.76, 0.62], [4.8, 0.64], [4.8, 1], [4.76, 1.02]], X, 0, 0, n, false);
      p.ink(blue).lathe([[1.9, 0], [2.05, 0.3], [2.65, 0.9], [3.02, 1.9], [2.92, 2.9], [2.35, 3.95], [1.65, 4.55], [1.6, 4.9]], X, 1.15, 0, n, true);
      p.ink(C.mustard); for (const [y, r] of [[0.42, 2.26], [3.75, 2.52]] as const) p.lathe([[r - 0.05, -0.02], [r + 0.13, 0.04], [r + 0.08, 0.3], [r - 0.12, 0.34]], X, 1.15 + y, 0, n, false);
      p.ink(C.crimson).lathe([[1.62, 0], [1.86, 0.04], [1.86, 0.22], [1.4, 0.7], [0.55, 1.06], [0.22, 1.14], [0.2, 1.32]], X, 6.02, 0, n, true);
      p.ink(C.mustard).lathe([[0.18, 0], [0.46, 0.22], [0.4, 0.58], [0.02, 0.76]], X, 7.3, 0, fine ? 10 : 6, true);
      // Spout, hoop handle and the grip on it.
      const spout: V3[] = [[X + 2.3, 3.5, 0], [X + 3.7, 4.1, 0], [X + 4.5, 5.2, 0], [X + 5.6, 6.3, 0]], wide = [0.95, 0.62, 0.46, 0.4], m = fine ? 10 : 6;
      p.ink(blue); for (let i = 0; i < 3; i++) tube(p, spout[i]!, spout[i + 1]!, wide[i]!, wide[i + 1]!, m, i === 2);
      p.ink(C.mustard); tube(p, [X + 5.45, 6.15, 0], [X + 5.72, 6.42, 0], 0.5, 0.5, m);
      const loop: Pt[] = [[-2.5, 4.4], [-2.95, 6.3], [-2.1, 8.2], [-0.9, 9.1], [0.9, 9.1], [2.1, 8.2], [2.85, 6.3], [2.3, 4.5]];
      p.ink(C.crimson); for (let i = 0; i < loop.length - 1; i++) if (i !== 3) tube(p, [X + loop[i]![0], loop[i]![1], 0], [X + loop[i + 1]![0], loop[i + 1]![1], 0], 0.2, 0.2, fine ? 7 : 4, false);
      p.ink(C.wood, M.plank); tube(p, [X - 1.05, 9.1, 0], [X + 1.05, 9.1, 0], 0.34, 0.34, fine ? 9 : 5);
      // The cup below, the saucer and a rope of tea between them.
      const cx = 5.2;
      p.ink(C.cream, M.block).lathe([[2.5, 0], [2.5, 0.5], [2.1, 0.5], [2.1, 0.9], [0.02, 0.9]], cx, 0, 0, n, false);
      p.ink(C.white).lathe([[0.9, 0], [1.95, 0.24], [2, 0.32], [0.9, 0.16], [0.02, 0.16]], cx, 0.9, 0, n, true).lathe([[0.7, 0.1], [1.05, 0.5], [1.32, 1.3], [1.42, 1.86], [1.34, 1.88], [1.26, 1.6]], cx, 0.95, 0, n, true);
      p.ink(C.crimson).lathe([[1.36, 1.42], [1.42, 1.44], [1.47, 1.62], [1.4, 1.64]], cx, 0.95, 0, n, false);
      const tea = seen("#b0642c"); p.ink(tea, M.paint, { glow: 0.14 }).lathe([[1.27, 1.6], [0.02, 1.62]], cx, 0.95, 0, n, false);
      const flow: V3[] = [[X + 5.72, 6.4, 0], [X + 6.35, 6.05, 0], [X + 6.7, 5.1, 0], [cx, 2.5, 0]]; for (let i = 0; i < 3; i++) tube(p, flow[i]!, flow[i + 1]!, 0.19 - i * 0.02, 0.17 - i * 0.02, 6, false);
      p.ink(C.white); for (let i = 0; i < 3; i++) { const a: V3[] = [[cx + 1.25, 2.55, 0], [cx + 2, 2.4, 0], [cx + 1.95, 1.75, 0], [cx + 1.1, 1.6, 0]]; tube(p, a[i]!, a[i + 1]!, 0.13, 0.13, 6, false); }
      if (!near) return;
      // Flowers in the hand of a lorry painter.
      for (let i = 0; i < 7; i++) {
        const yaw = PI / 2 + ((i + 1) / 8) * 2 * PI;
        p.at(X, 1.15, 0, yaw, () => {
          const y = 2.12, petals = fine ? 8 : 5, paint = [C.crimson, C.mustard, C.rose, C.white][i % 4]!;
          p.ink(C.green, M.paint, { line: 1 }); for (const e of [-1, 1]) p.flat([[e * 0.5, y - 0.4], [e * 1.12, y - 0.86], [e * 0.96, y - 0.2]], 3.02);
          p.ink(paint, M.paint, { line: 1 }); for (let q = 0; q < petals; q++) { const a = (q / petals) * 2 * PI; p.flat(circle(cos(a) * 0.56, y + sin(a) * 0.56, 0.3, fine ? 8 : 5), 3.08); }
          p.ink(i % 4 === 1 ? C.crimson : C.mustard, M.paint, { line: 1 }).flat(circle(0, y, 0.34, 9), 3.13);
        });
      }
      for (const a of [0.6, 2.1, 3.6, 5.2]) p.shine(X + sin(a) * 6.4, 0, cos(a) * 6.4, 8.5, 0.9, a > 2 && a < 4 ? 4 : 1);
      if (fine) for (const a of [0.6, 2.1, 3.6, 5.2]) p.ink(C.ink, M.iron).lathe([[0.3, 0], [0.34, 0.3], [0.2, 0.42]], X + sin(a) * 5, 0.5, cos(a) * 5, 7, true).ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.28, 0.32], [0.02, 0.42]], X + sin(a) * 5, 0.5, cos(a) * 5, 7, true);
    });
  }

  /** The way in from the street. */
  function gate() {
    const W = 9.6, H = 12, T = 1.1, h = hole("cusp", 0, 11.6, 0, 5.3, 2.5, fine ? 6 : 3);
    p.at(0, 0, 33.4, 0, () => {
      p.ink(C.crimson, M.plaster, { phase: 118, hollow: 0.2 }); reveal(p, h, -T, T, false);
      p.ink(C.crimson, M.plaster, { phase: 118 }).box(-W, W, H, H + 0.3, -T - 0.2, T + 0.2, "").box(-W, -5.8, 0, H, -T, T, "udfb").box(5.8, W, 0, H, -T, T, "udfb");
      for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
        p.ink(C.crimson, M.plaster, { phase: 118 }); wall(p, -W, W, 0, H, [h], T);
        board(p, out, "saffron", 0, H - 1.35, T + 0.04, 14.4, C.mustard, 0.14);
        if (!near) return;
        hood(p.ink(C.mustard), h, 0.42, T, T + 0.2, 5.3, fine);
        // Lorry panels up each side.
        for (const e of [-1, 1]) for (let i = 0; i < 3; i++) {
          const x = e * 7.75, y = 1.1 + i * 2.75;
          p.ink([C.teal, C.mustard, C.indigo][i]!).box(x - 1.35, x + 1.35, y, y + 2.35, T, T + 0.1, "b");
          if (!fine) continue;
          p.ink([C.cream, C.crimson, C.mustard][i]!, M.paint, { line: 1 }); for (let q = 0; q < 8; q++) { const a = (q / 8) * 2 * PI; p.flat(circle(x + cos(a) * 0.62, y + 1.17 + sin(a) * 0.62, 0.27, 7), T + 0.12); }
          p.ink([C.crimson, C.teal, C.rose][i]!, M.paint, { line: 1 }).flat(circle(x, y + 1.17, 0.36, 9), T + 0.14);
        }
        p.ink(C.glow, M.lamp, { phase: 8, line: 1 }); const pts = h.head.length; for (let i = 0; i < pts; i += 1) { const [a, b] = h.head[i]!; p.box(a * 1.05 - 0.13, a * 1.05 + 0.13, b + 0.16, b + 0.42, T + 0.2, T + 0.4, "b"); }
        for (const e of [-1, 1]) for (let i = 0; i < 7; i++) p.box(e * 6.02 - 0.13, e * 6.02 + 0.13, 0.6 + i * 0.72, 0.86 + i * 0.72, T + 0.2, T + 0.4, "b");
      });
      for (const e of [-1, 1]) chhatri(p, e * 7.8, H + 0.3, 0, 1.45, { wall: C.cream, trim: C.cream }, C.teal, d, 6);
      if (near) { p.ink(C.mustard, M.paint); for (let i = 0; i < 9; i++) p.box(-5.2 + i * 1.3 - 0.36, -5.2 + i * 1.3 + 0.36, H + 0.3, H + 1.05, -0.24, 0.24, "d"); }
      p.shine(-7.7, 0, 2.6, 9, 1, 4); p.shine(7.7, 0, 2.6, 9, 1, 4); p.shine(0, 0, 0, 9, 0.9, 1);
    });
  }

  function stalls() {
    const back: [number, StallKind, BoardName][] = [[-40, "tandoor", "tandoor"], [-28.6, "juice", "fruit"], [-17.2, "karahi", "karahi"], [-7, "gol", "gol"], [7, "kebab", "kebab"], [17.2, "chai", "chaiBar"], [28.6, "biryani", "biryani"], [40, "fruit", "fruit"]];
    back.forEach(([x, kind, name], i) => stall(p, out, x, -19, 0.06 * sin(i * 3), kind, name, i * 2 + 1, d));
    const front: [number, StallKind, BoardName][] = [[-37.6, "fish", "fish"], [-29.8, "jalebi", "jalebi"], [-22, "paan", "paan"], [-14.4, "kebab", "kebab"], [14.4, "kulfi", "kulfi"], [22, "karahi", "karahi"], [29.8, "gol", "gol"], [37.6, "jalebi", "jalebi"]];
    front.forEach(([x, kind, name], i) => stall(p, out, x, 7.4, 0.07 * sin(i * 2 + 1), kind, name, i * 3 + 2, d));
  }

  /** One tall mast, and every bulb in the quarter hangs from it. */
  function lights() {
    const top = 20, z = -5.6;
    p.ink(C.teal, M.iron).lathe([[0.9, 0], [0.9, 0.7], [0.42, 1.2], [0.3, 6], [0.38, 6.2], [0.24, 6.5], [0.14, top], [0.5, top + 0.2], [0.14, top + 0.6], [0.03, top + 2.4]], 0, 0, z, fine ? 9 : 5, true);
    flag(p, 0, z, top + 0.4, 5, C.crimson, d, C.mustard);
    const ends: V3[] = [[-47, 18, -27], [-33, 16, -27], [-20, 19, -27], [20, 16, -27], [33, 19, -27], [47, 17, -27], [-56, 9.4, -7], [56, 9.4, -7], [-55, 9.4, 14], [55, 9.4, 14], [-7.8, 12.4, 33.4], [7.8, 12.4, 33.4]];
    ends.forEach((e, i) => festoon(p, [0, top + 0.1, z], e, 2.6, i > 5 ? 26 : 22, d, i % 3 ? [C.glow] : [C.glow, C.orange, C.glow, C.rose]));
    p.ink(C.teal, M.iron); for (const [a, , b] of ends.slice(6, 10)) p.lathe([[0.42, 0], [0.22, 0.6], [0.12, 9.6], [0.24, 9.8], [0.03, 10.3]], a, 0, b, near ? 7 : 4, true);
    for (const x of [-46, -34, -22, -11, 11, 22, 34, 46]) for (const q of [-6.4, -14.2]) p.shine(x, 0, q, 8.5, 0.72, q < -10 ? 0 : 1);
    for (const x of [-34, -12, 12, 34]) postLamp(p, x, 36.6, 0, 5.4, C.teal, d, 2);
    if (near) for (const e of [-1, 1]) bunting(p, [e * 9.8, 9.6, 33.4], [e * 34, 6, 36.6], 1.4, 20, d);
  }

  function tables() {
    for (const e of [-1, 1]) {
      for (const [x, z] of [[11.4, -10.2], [11.4, -3], [20.6, -10.2], [20.6, -3], [29.8, -10.2], [29.8, -3], [39, -10.2]] as const) longTable(p, out, e * x, z, 6.6, d, round(x * 3 + z + e * 50), x > 20 && x < 21 ? C.pale : C.wood, 0.4);
      for (const [x, z, a] of [[40.4, -3.4, 0.2], [46, -1.8, 1.4], [47.6, -9, 1.7]] as const) ropeBed(p, out, e * x, z, e * a, d, round(x + e * 3), 2);
      for (const [x, z] of [[7.4, -24.2], [22, -24.2], [35, -24], [47.5, -24]] as const) cafeTable(p, out, e * x, z, 0, d, round(x * 2 + e), C.cream, 3, 0.75);
      bed(p, e > 0 ? 14 : -31, e > 0 ? 31 : -14, 31.4, 33.4, 0, 0.6, C.leaf, d);
    }
  }

  /** The wooden wheel one man turns by hand, four children at a time. */
  function swings() {
    const R = 3.1, H = 5.2;
    p.at(31, 0, 19.4, 0.4, () => {
      for (const z of [-1, 1]) { p.ink(C.crimson, M.plank); for (const e of [-1, 1]) p.rod(e * 2.1, 0, z * 1.55, 0, H + 0.2, z * 1.1, 0.13); p.box(-1.45, 1.45, 1.6, 1.82, z * 1.42 - 0.07, z * 1.42 + 0.07, ""); }
      p.ink(C.mustard, M.plank).rod(0, H, -1.4, 0, H, 1.4, 0.17);
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + 0.42, b = a + PI / 2, X = cos(a) * R, Y = H + sin(a) * R, paint = [C.teal, C.mustard, C.crimson, C.indigo][i]!;
        for (const z of [-0.85, 0.85]) { p.ink(i % 2 ? C.teal : C.crimson, M.plank).rod(0, H, z, X, Y, z, 0.1); p.ink(C.mustard, M.plank).rod(X, Y, z, cos(b) * R, H + sin(b) * R, z, 0.06); }
        p.ink(C.bark).rod(X, Y, -0.95, X, Y, 0.95, 0.06);
        for (const z of [-0.6, 0.6]) for (const e of [-0.55, 0.55]) p.rod(X, Y, z, X + e, Y - 1, z, 0.035);
        p.ink(paint, M.plank).box(X - 0.66, X + 0.66, Y - 1.72, Y - 1.02, -0.62, 0.62, "u"); p.ink(C.cream).box(X - 0.72, X + 0.72, Y - 1.1, Y - 0.98, -0.68, 0.68, "ud");
        if (fine && i !== 1) person(p, out, X, Y - 1.86, 0, i * 1.4, 520 + i * 13, 1, "child");
      }
      if (fine) { person(p, out, 2.9, 0, 0.3, -PI / 2, 541, 7, "kameez"); person(p, out, -3.4, 0, 1.6, 1.9, 545, 8, "child"); person(p, out, -4.1, 0, 1.1, 1.7, 548, 5, "dupatta"); }
      p.shine(0, 0, 0, 8, 0.8, 4);
    });
    for (const [x, z, k] of [[-24.6, 17.4, 3], [-32, 18.2, 8], [21.4, 17, 13]] as const) cafeTable(p, out, x, z, 0, d, k, C.cream, 3, 0.75);
  }

  /** Two lorries that stopped for supper years ago and stayed. */
  function kitchens() {
    for (const e of [-1, 1]) p.at(e * 44, 0, 21.6, 0, () => {
      const name: BoardName = e < 0 ? "again" : "mother";
      canopy(p, [-5.4, 3.6, 7], [5.4, 3.6, 7], [5.4, 5.3, 2.4], [-5.4, 5.3, 2.4], e < 0 ? C.crimson : C.teal, true);
      p.ink(C.bark); for (const q of [-5.2, 5.2]) p.rod(q, 0, 6.8, q, 3.6, 6.8, 0.08);
      p.ink(e < 0 ? C.teal : C.crimson, M.plank).box(-4.6, 4.6, 0, 1.1, 3.6, 4.5, "d"); p.ink(C.cream).box(-4.8, 4.8, 1.1, 1.22, 3.5, 4.7, "");
      p.shine(0, 0, 5.6, 9, 1, 2); board(p, out, name, 0, 6.3, 2.3, 7, C.bark, 0.12);
      if (!fine) return;
      for (let i = 0; i < 6; i++) { p.ink([C.red, C.mustard, C.teal][i % 3]!); cyl(p, -3.8 + i * 1.5, 0, 5.5, 0.34, 0.66, 8); if (i % 2) person(p, out, -3.8 + i * 1.5, 0.08, 5.5, PI, 300 + i * 9 + e, 1); }
      for (let i = 0; i < 5; i++) p.ink([C.brass, C.steel, C.ink, C.copper, C.brass][i]!).lathe([[0.24, 0], [0.4, 0.2], [0.36, 0.5], [0.16, 0.6], [0.02, 0.72]], -3.6 + i * 1.8, 1.22, 4, 9, true);
      person(p, out, 0.6, 0, 3.1, 0, 350 + e, 7, "sadri"); person(p, out, -2.2, 0, 3.1, 0.3, 356 + e, 2, "kameez"); festoon(p, [-5.2, 3.5, 6.9], [5.2, 3.5, 6.9], 0.3, 14, d);
    });
    if (!fine) return;
    // A balloon seller, and three men with a song.
    p.at(-17, 0, 25.6, 0, () => { person(p, out, 0, 0, 0, 0.4, 411, 8, "kameez"); for (let i = 0; i < 10; i++) { const a = i * 2.4, r = 0.36 + 0.09 * (i % 4), X = 0.5 + sin(a) * r * 1.5, Y = 4 + (i % 5) * 0.52, Z = cos(a) * r * 1.5; p.ink(CLOTH[i % 8]!); ball(p, X, Y, Z, 0.4, 0.48, 9); p.ink(C.ink, M.paint, { line: 0 }).rod(0.42, 2.1, 0.2, X, Y - 0.46, Z, 0.012); } });
    p.at(15.5, 0, 24, -0.5, () => {
      p.ink(C.wine, M.cloth).box(-3, 3, 0, 0.12, -1.5, 1.5, "d"); p.ink(C.mustard, M.cloth).slab(-2.7, 2.7, -1.2, 1.2, 0.135);
      ([[-1.9, 0.3, "elder"], [0, 0, "sadri"], [1.9, -0.3, "kameez"]] as const).forEach(([x, yaw, look], i) => { p.ink(C.crimson).box(x - 0.45, x + 0.45, 0.12, 0.56, -0.7, 0.1, "d"); person(p, out, x, 0.1, -0.3, yaw, 420 + i * 7, 1, look); });
      p.ink(C.wood, M.plank).box(-0.62, 0.62, 0.62, 1.24, 0.34, 0.84, ""); p.ink(C.cream).box(-0.56, 0.56, 1.24, 1.32, 0.5, 0.82, "");
      p.ink(C.clay); tube(p, [-2.4, 0.86, 0.56], [-1.4, 0.86, 0.56], 0.36, 0.3, 10); p.ink(C.pale, M.plank); tube(p, [1.6, 1, 0.5], [2.9, 1.9, 0.7], 0.07, 0.05, 6); ball(p, 1.6, 0.98, 0.5, 0.4, 0.34, 9);
    });
    for (const [x, z, yaw, pose, k] of [[-4.6, 22, 0.8, 2, 1], [-3.4, 22.6, -2.3, 2, 2], [5, 19.8, 2.8, 3, 3], [8.6, 16.4, -2.4, 0, 4], [-9.6, 16.8, 2.4, 8, 5], [3, 37, 0.3, 4, 6], [-24, 20.4, 1.2, 2, 7], [-22.8, 20.9, -1.9, 2, 8], [27, 21, 3, 5, 9], [13.4, 27.4, -2.6, 0, 10], [17.4, 27.6, 2.7, 0, 11], [15.4, 28, PI, 4, 12]] as const) person(p, out, x, 0, z, yaw, k * 41 + 9, pose);
  }
};
