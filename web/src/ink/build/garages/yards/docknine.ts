import { BOX, BOXES, CRANE, FIRE, HULL, NETS, SCREW, TABLES, type Box, type Skin } from "@/lib/city/yards/docknine";
import { fisher } from "../../boats";
import { awning } from "../../facade";
import { C, M, PI, ball, board, bunting, cable, cafeTable, circle, cos, cut, festoon, fire, hook, max, min, paint, person, rail, ropeBed, shelfOf, sin, star, tube, type Level, type Press, type Pt, type Street, type V3 } from "../street/common";

/**
 * The container yard behind Dock Nine. The boxes came with the last ships and stayed. The truck
 * painters got at some of them, somebody sells tea in another, and children bat where the crane drivers park.
 */
const NIGHT = paint("#2a3844"), PALE = paint("#c39a68"), WHITE = C.cream, SEA = paint("#2f8f8c"), SAFE = paint("#e0562f"), GOLD = paint("#e6a832"), RUST = paint("#a8552f"), ROPE = paint("#d9b98a"), RED = paint("#c23a35"), LEAF = paint("#4f7a3c");
const { l: L, w: B, h: H } = BOX, GROUND = 0.13;

/** Digits cut from a stencil: which of the seven strokes each one has. */
const STROKES = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"], BAR: Record<string, [number, number, number, number]> = { a: [0, 1, 1.8, 2], b: [0.78, 1, 1.05, 1.95], c: [0.78, 1, 0.05, 0.95], d: [0, 1, 0, 0.2], e: [0, 0.22, 0.05, 0.95], f: [0, 0.22, 1.05, 1.95], g: [0.1, 0.9, 0.9, 1.1] };
function number(p: Press, text: string, x: number, y: number, z: number, k: number, color: string) {
  p.ink(color, M.paint, { line: 0 }); [...text].forEach((c, i) => { for (const s of STROKES[Number(c)] ?? "") { const [a, b, e, f] = BAR[s]!; p.face(x + (i * 1.36 + a) * k, x + (i * 1.36 + b) * k, y + e * k, y + f * k, z); } });
}
/** A nine for the pilots, painted flat on the ground. */
function berth(p: Press, x: number, z: number, d: Level) {
  const y = GROUND + 0.06, n = [10, 16, 28][d]!, flat = (o: Pt[]) => { const [a, b, c, e] = o.map(([u, v]): V3 => [x + u, y, z - v]); p.quad(...a!, ...b!, ...c!, ...e!); };
  const ring = (cx: number, cy: number, r0: number, r1: number, m: number, gap: number[] = []) => { for (let i = 0; i < m; i++) { if (gap.includes(i)) continue; const a = (i / m) * 2 * PI, b = ((i + 1) / m) * 2 * PI, q = (t: number, r: number): Pt => [cx + cos(t) * r, cy + sin(t) * r]; flat([q(a, r0), q(a, r1), q(b, r1), q(b, r0)]); } };
  p.ink(GOLD, M.mark, { line: 1 }); ring(0, 0, 6.1, 6.7, n);
  p.ink(WHITE, M.mark, { line: 1 }); const m = [8, 10, 16][d]!; ring(0, 1.6, 1.35, 2.5, m);
  const t: Pt[] = [[1.92, 1.6], [1.86, 0.2], [1.5, -1.3], [0.7, -2.7], [-0.6, -4.0]], side = (i: number, e: number): Pt => { const [ax, ay] = t[max(0, i - 1)]!, [bx, by] = t[min(4, i + 1)]!, l = Math.hypot(bx - ax, by - ay); return [t[i]![0] + (e * 0.57 * (by - ay)) / l, t[i]![1] - (e * 0.57 * (bx - ax)) / l]; };
  for (let i = 0; i < 4; i++) flat([side(i, -1), side(i, 1), side(i + 1, 1), side(i + 1, -1)]);
}

/* ---- the painted boxes ---- */
const flower = (p: Press, x: number, y: number, z: number, r: number, a: string, b: string, n = 8) => {
  for (let i = 0; i < n; i++) { const t = (i / n) * 2 * PI, q = (u: number, v: number): Pt => [x + cos(t + v) * u, y + sin(t + v) * u]; p.ink(i % 2 ? a : b, M.paint, { line: 1 }).flat([q(r * 0.2, 0), q(r * 0.72, -PI / n), q(r, 0), q(r * 0.72, PI / n)], z + (i % 2) * 0.012); }
  p.ink(GOLD, M.paint, { line: 1 }).flat(circle(x, y, r * 0.3, 8), z + 0.03);
};
/** A cut-out figure on the wall. e turns it to face the other way. */
const shape = (p: Press, color: string, o: Pt[], x: number, y: number, z: number, k: number, e: number, t = 0.03) => { p.ink(color, M.paint, { line: 1 }); cut(p, o.map(([a, b]): Pt => [x + a * k * e, y + b * k]), z, z + t); };
function peacock(p: Press, x: number, y: number, z: number, k: number, e: number, d: Level) {
  const n = d > 1 ? 7 : 5; for (let i = 0; i < n; i++) { const t = PI * 0.5 + (i - (n - 1) / 2) * (2.5 / n) + e * 0.35, q = (u: number, v: number): Pt => [x - e * 0.15 * k + cos(t + v) * u * k, y - 0.25 * k + sin(t + v) * u * k]; p.ink(i % 2 ? SEA : LEAF, M.paint, { line: 1 }).flat([q(0.2, 0), q(1.2, -0.17), q(1.46, 0), q(1.2, 0.17)], z + (i % 2) * 0.012); if (d > 1) { const c = q(1.16, 0); p.ink(GOLD, M.paint, { line: 1 }).flat(circle(c[0], c[1], 0.15 * k, 7), z + 0.03).ink(C.navy, M.paint, { line: 0 }).flat(circle(c[0], c[1], 0.07 * k, 5), z + 0.04); } }
  shape(p, C.indigo, [[-0.62, -0.5], [-0.1, -0.86], [0.42, -0.66], [0.5, -0.2], [0.34, 0.2], [0.42, 0.62], [0.68, 0.72], [0.44, 0.94], [0.18, 0.86], [0.08, 0.5], [0.04, 0.05], [-0.3, -0.1]], x, y, z + 0.04, k, e);
}
function rohu(p: Press, x: number, y: number, z: number, k: number, e: number, a: string, d: Level) {
  shape(p, a, [[-1.5, 0.62], [-1.2, 0.05], [-1.5, -0.62], [-0.85, -0.2], [-0.2, -0.56], [0.6, -0.5], [1.3, -0.02], [0.62, 0.5], [0.1, 0.62], [-0.1, 0.95], [-0.42, 0.52], [-0.85, 0.2]], x, y, z, k, e);
  if (d < 2) return;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j % 2); i++) { const u = x + (-0.5 + i * 0.28 + (j % 2) * 0.14) * k * e, v = y + (-0.24 + j * 0.24) * k; p.ink(WHITE, M.paint, { line: 1 }).flat(circle(u, v, 0.12 * k, 4), z + 0.045); }
  p.ink(WHITE, M.paint, { line: 1 }).flat(circle(x + 0.88 * k * e, y + 0.1 * k, 0.13 * k, 7), z + 0.045).ink(NIGHT, M.paint, { line: 0 }).flat(circle(x + 0.9 * k * e, y + 0.1 * k, 0.06 * k, 5), z + 0.055);
}
/** One long side, 10 by 4, filled to the edge as on a truck. */
function painted(p: Press, out: Parameters<Street>[3], skin: Skin, d: Level, words: "docknine" | "mother" | "again" | null) {
  const z = B + 0.03, y = H / 2 + (words ? 0.42 : 0), tone = { peacocks: C.crimson, fish: C.navy, garden: paint("#1f6656"), plain: NIGHT, tea: NIGHT }[skin];
  p.ink(GOLD).face(-L + 0.2, L - 0.2, 0.26, H - 0.24, z); p.ink(tone, M.paint, { line: 1 }).face(-L + 0.55, L - 0.55, 0.62, H - 0.6, z + 0.015);
  if (!d) { p.ink(WHITE).flat(circle(0, H / 2, 1.2, 8), z + 0.04); return; }
  // The border: a row of teeth above and below.
  const n = d > 1 ? 24 : 6, s = (2 * L - 0.4) / n; p.ink(RED, M.paint, { line: 1 }); for (let i = 0; i < n; i++) { const a = -L + 0.2 + i * s; p.flat([[a, 0.27], [a + s, 0.27], [a + s / 2, 0.6]], z + 0.015).flat([[a + s, H - 0.25], [a, H - 0.25], [a + s / 2, H - 0.58]], z + 0.015); }
  p.ink(WHITE).flat(star(0, y, 1.36, d > 1 ? 14 : 8, 0.86), z + 0.03);
  if (skin === "peacocks") { flower(p, 0, y, z + 0.045, 1.05, RED, GOLD); for (const e of [-1, 1]) peacock(p, e * 2.7, y, z + 0.03, 1.08, -e, d); }
  else if (skin === "fish") { // The moon over the harbour, and two fish that got away.
    p.ink(C.indigo, M.paint, { line: 1 }).flat(circle(0, y, 1.08, 14), z + 0.045); p.ink(GOLD, M.paint, { line: 1 }).flat(circle(0.32, y + 0.4, 0.34, 9), z + 0.06); shape(p, WHITE, [[-0.7, -0.2], [0.75, -0.2], [0.5, -0.55], [-0.45, -0.55]], 0, y, z + 0.06, 1, 1); p.ink(SAFE, M.paint, { line: 1 }).flat([[-0.4, y - 0.12], [0.1, y - 0.12], [0.1, y + 0.72]], z + 0.07).flat([[0.18, y - 0.12], [0.55, y - 0.12], [0.18, y + 0.5]], z + 0.07);
    for (const e of [-1, 1]) rohu(p, e * 2.9, y + 0.1, z + 0.03, 0.98, -e, e > 0 ? SAFE : SEA, d);
  } else { for (const e of [-1, 1]) { flower(p, e * 2.9, y, z + 0.03, 1.15, C.rose, WHITE); for (const q of d > 1 ? [-1, 1] : []) shape(p, LEAF, [[0, 0], [0.5, 0.12], [0.9, 0.6], [0.3, 0.46]], e * 2.9 + q * 0.75, y - 0.98, z + 0.03, 1, q); } p.ink(paint("#7fb7c4"), M.paint, { line: 1 }).flat(circle(0, y, 1.08, 14), z + 0.045); p.ink(C.indigo, M.paint, { line: 1 }).flat([[-0.95, y - 0.3], [0.3, y - 0.3], [-0.35, y + 0.62]], z + 0.06).ink(WHITE, M.paint, { line: 1 }).flat([[-0.58, y + 0.3], [-0.12, y + 0.3], [-0.35, y + 0.62]], z + 0.07).ink(C.indigo, M.paint, { line: 1 }).flat([[-0.1, y - 0.3], [0.98, y - 0.3], [0.45, y + 0.36]], z + 0.065).ink(LEAF, M.paint, { line: 1 }).flat([[-0.95, y - 0.5], [-0.5, y - 0.92], [0.5, y - 0.92], [0.95, y - 0.5], [0.98, y - 0.26], [-0.98, y - 0.26]], z + 0.08); }
  if (d > 1) for (const e of [-1, 1]) p.ink(GOLD, M.paint, { line: 1 }).flat(star(e * 4.02, y + 0.95, 0.26, 5, 0.45), z + 0.03).flat(star(e * 4.02, y - 0.95, 0.26, 5, 0.45), z + 0.03);
  if (words) board(p, out, words, 0, words === "docknine" ? 1.08 : 1.02, z + 0.05, words === "docknine" ? 7.4 : 4.6, GOLD, 0.08);
}
/** A steel box with its corner castings, rails, number, and doors at the right end. */
function steel(p: Press, paintOf: string, i: number, d: Level) {
  const body = paint(paintOf), frame = [NIGHT, WHITE, RUST, NIGHT, WHITE][i % 5]!;
  p.ink(body, M.tin).box(-L + 0.06, L - 0.06, 0.06, H - 0.06, -B + 0.06, B - 0.06, i > 2 ? "" : "d");
  if (!d) return;
  p.ink(d > 1 ? body : frame); for (const e of [-1, 1]) { const z = e * (B - 0.09); const skip = e > 0 ? "lrb" : "lrf"; p.box(-L, L, 0, 0.24, z - 0.09, z + 0.09, skip).box(-L, L, H - 0.22, H, z - 0.09, z + 0.09, skip); }
  p.ink(frame); for (const a of [-1, 1]) for (const b of [-1, 1]) p.box(a * (L - 0.12) - 0.13, a * (L - 0.12) + 0.13, 0, H + 0.02, b * (B - 0.12) - 0.13, b * (B - 0.12) + 0.13, `d${a > 0 ? "l" : "r"}${b > 0 ? "b" : "f"}`);
  if (d < 2) return;
  for (const e of [-1, 1]) { const x = e * (L - 0.08); const skip = e > 0 ? "fbl" : "fbr"; p.box(x - 0.08, x + 0.08, 0, 0.22, -B + 0.2, B - 0.2, skip).box(x - 0.08, x + 0.08, H - 0.2, H, -B + 0.2, B - 0.2, skip); }
  // Two leaves, four rods, and a patch where a fork went through.
  p.at(L - 0.05, 0, 0, PI / 2, () => { p.ink(NIGHT, M.paint, { line: 0 }).face(-0.03, 0.03, 0.2, H - 0.2, 0.02); p.ink(C.steel, M.iron); for (const x of [-1.35, -0.55, 0.55, 1.35]) p.rod(x, 0.2, 0.08, x, H - 0.2, 0.08, 0.05); for (const x of [-0.95, 0.95]) p.box(x - 0.42, x + 0.42, 1.5, 1.62, 0.06, 0.16, "b"); });
  const n = String(2310 + ((i * 3719) % 7600)); for (const q of [0, PI]) p.at(0, 0, 0, q, () => { if (i % 3 === (q ? 0 : 1)) p.ink(RUST, M.tin).box(-3.9 + (i % 4), -2.6 + (i % 4), 0.5, 1.6, B - 0.06, B + 0.01, "b"); number(p, q ? n.slice(0, 2) : n, q ? 2.2 : 1.2, 2.5, B - 0.03, 0.42, i % 4 === 3 ? NIGHT : WHITE); });
}

export const docknine: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  ground();
  BOXES.forEach(stack);
  crane();
  boat();
  nets();
  screw();
  p.shine(4.6, GROUND, -33, 10, 1, 0).shine(-1, GROUND, -33, 11, 0.7, 1).shine(-14, GROUND, -33, 8, 0.8, 1).shine(FIRE.x, GROUND, FIRE.z, 7.5, 1, 2).shine(SCREW.x, GROUND, SCREW.z + 1, 7, 0.8, 3).shine(-5, GROUND, -48, 9, 0.6, 1).shine(-18.4, GROUND, -16, 7, 0.6, 5).shine(CRANE.x, GROUND, CRANE.z, 7, 0.6, 5);
  if (!near) return;
  camp();
  lights();
  life();

  /** Old concrete in big slabs, with the paint of forty years of parking on it. */
  function ground() {
    p.ink(paint("#a3938a"), M.paving); for (const [a, b] of [[-19.4, -8], [-8, 4], [4, 16.2]] as const) for (const [e, f] of [[-58, -43], [-43, -27.5], [-27.5, -12.4]] as const) p.slab(a, b, e, f, GROUND);
    berth(p, -1.2, -33, d);
    p.ink(GOLD, M.mark, { line: 0 }); for (const z of [-36.4, -29.6]) p.slab(-19.2, -9, z - 0.1, z + 0.1, GROUND + 0.03);
    if (!near) return;
    p.ink(C.steel, M.iron, { line: 1 }); for (const e of [-1, 1]) p.slab(CRANE.x + e * CRANE.w - 0.09, CRANE.x + e * CRANE.w + 0.09, -28.6, -12.6, GROUND + 0.09);
    p.ink(NIGHT, M.paint, { line: 0 }); for (const e of [-1, 1]) p.slab(CRANE.x + e * CRANE.w - 0.3, CRANE.x + e * CRANE.w + 0.3, -28.6, -12.6, GROUND + 0.03);
    if (!fine) return;
    p.ink(RED); for (const e of [-1, 1]) for (const z of [-28.7, -12.6]) p.box(CRANE.x + e * CRANE.w - 0.34, CRANE.x + e * CRANE.w + 0.34, GROUND, 0.55, z - 0.16, z + 0.16, "d");
    // Oil, and the hatching where nobody may stand under the hook.
    p.ink(paint("#86766f"), M.paint, { line: 0 }); for (const [x, z, r] of [[-3, -20, 1.4], [0.6, -41.4, 1.1], [-7, -34, 1.2], [3.2, -53, 0.9], [13.8, -15, 1.3]] as const) { const o = circle(0, 0, 1, 10).map(([a, b], i): Pt => [a * r * (1 + 0.2 * sin(i * 2.4)), b * r * 0.7 * (1 + 0.2 * cos(i * 1.9))]); o.forEach(([a, b], i) => { const [u, v] = o[(i + 1) % 10]!; p.quad(x + u, GROUND + 0.03, z + v, x + a, GROUND + 0.03, z + b, x, GROUND + 0.03, z, x, GROUND + 0.03, z); }); }
    p.ink(GOLD, M.mark, { line: 0 }); for (let i = 0; i < 6; i++) p.quad(12.9 + 0.3, GROUND + 0.03, -48.6 + i * 4.6, 15.8, GROUND + 0.03, -49.6 + i * 4.6, 15.8, GROUND + 0.03, -49.9 + i * 4.6, 13.2, GROUND + 0.03, -48.9 + i * 4.6);
  }
  function stack([x, z, level, turn, color, skin]: Box, i: number) {
    // The upper ones were never put down quite straight.
    const slip = level && skin === "plain" ? 0.035 * ((i % 3) - 1) : 0;
    p.at(x, GROUND + level * H, z, turn + slip, () => {
      if (skin === "tea") return tea(color);
      steel(p, color, i, d);
      if (skin === "plain") return;
      const gate = level === 2; painted(p, out, skin, d, gate ? "docknine" : skin === "garden" ? "again" : null);
      if (gate) p.at(0, 0, 0, PI, () => painted(p, out, "fish", d, "mother"));
    });
  }

  /** The tea box: its long side was cut away with a torch on a Sunday. */
  function tea(color: string) {
    const hue = paint(color), warm = paint("#e2ab62");
    p.ink(hue, M.tin).box(-L + 0.06, L - 0.06, 0.06, H - 0.06, -B + 0.06, B - 0.06, "fd");
    p.ink(warm, M.plank, { glow: 0.6 }).face(-L + 0.2, L - 0.2, 0.2, H - 0.2, -B + 0.35); for (const e of [-1, 1]) p.at(e * (L - 0.2), 0, 0, e > 0 ? -PI / 2 : PI / 2, () => p.face(-B + 0.3, B - 0.1, 0.2, H - 0.2, 0));
    p.ink(C.wood, M.plank, { glow: 0.3 }).slab(-L + 0.2, L - 0.2, -B + 0.3, B, 0.26).slab(-L + 0.2, L - 0.2, -B + 0.3, B, H - 0.24, true);
    p.ink(near ? WHITE : hue).box(-L, L, 0, 0.26, B - 0.2, B, "b").box(-L, L, H - 0.3, H, B - 0.2, B, "b").box(-L, -L + 0.26, 0, H, B - 0.24, B + 0.02, "bd").box(L - 0.26, L, 0, H, B - 0.24, B + 0.02, "bd");
    p.ink(RED, M.plank).box(-3.9, 1.3, 0.26, 1.42, B - 1.0, B - 0.25, "bd");
    if (!near) return;
    p.ink(C.brass, M.iron).box(-4.0, 1.4, 1.42, 1.52, B - 1.1, B - 0.15, "");
    p.at(0, 0, B, 0, () => awning(p, -0.2, H - 0.32, 8.6, 1.5, GOLD, true, fine, 0));
    board(p, out, "chaiBar", 0, H + 0.42, B - 0.02, 4.9, WHITE, 0.12);
    if (!fine) return;
    for (let i = 0; i < 5; i++) flower(p, -3.4 + i * 1.04, 0.84, B - 0.23, 0.42, i % 2 ? GOLD : WHITE, i % 2 ? WHITE : SEA, 6);
    shelfOf(p, -4.6, 1.8, 2.2, -B + 0.36, 51); shelfOf(p, -4.6, 1.8, 3.0, -B + 0.36, 57);
    // Two kettles that never go cold, a pan of milk, glasses.
    for (const [x, k] of [[-3.2, 1], [-2.2, 0.8]] as const) { p.ink(paint("#d9853f")).lathe([[0.3, 0], [0.42, 0.1], [0.44, 0.34], [0.3, 0.58], [0.08, 0.7], [0.08, 0.8], [0.02, 0.82]].map(([a, b]): Pt => [a! * k, b! * k]), x, 1.52, B - 0.6, 9, true); tube(p, [x + 0.36 * k, 1.7, B - 0.6], [x + 0.72 * k, 1.52 + 0.6 * k, B - 0.6], 0.09, 0.05, 5); }
    p.ink(C.steel).lathe([[0.4, 0], [0.52, 0.3], [0.44, 0.26]], -1.0, 1.52, B - 0.6, 10, true); p.ink(WHITE); for (let i = 0; i < 6; i++) p.lathe([[0.07, 0], [0.1, 0.2]], -0.2 + (i % 3) * 0.26, 1.52, B - 0.45 - (i > 2 ? 0.3 : 0), 5, true);
    person(p, out, -1.8, 0.26, B - 1.5, 0, 211, 7, "elder"); person(p, out, 3.1, 0.26, B - 1.1, -0.2, 214, 1, "kameez"); p.ink(PALE, M.plank).box(2.2, 4.5, 0.74, 0.88, B - 1.6, B - 0.9, "").box(2.3, 2.45, 0.26, 0.74, B - 1.5, B - 1.0, "ud").box(4.25, 4.4, 0.26, 0.74, B - 1.5, B - 1.0, "ud");
  }

  /** The derrick. It still turns if you ask it nicely. */
  function crane() {
    const { x, z, w, d: q } = CRANE, [hx, hy, hz] = CRANE.hang, tip: V3 = [hx, 17.2, hz], foot: V3 = [x, 8.4, z], yaw = Math.atan2(hx - x, hz - z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { p.ink(GOLD, M.iron); tube(p, [x + a * w, 0.7, z + b * q], [x + a * w * 0.72, 6.6, z + b * q * 0.72], near ? 0.26 : 0.3, 0.22, 4, false); if (near) { p.ink(NIGHT).box(x + a * w - 0.34, x + a * w + 0.34, 0.22, 0.9, z + b * q - 0.55, z + b * q + 0.55, "d"); } }
    p.ink(GOLD, M.iron).box(x - w, x + w, 6.5, 6.95, z - q, z + q, "");
    if (near) { for (const b of [-1, 1]) p.rod(x - w * 0.94, 1.6, z + b * q * 0.95, x + w * 0.76, 6.3, z + b * q * 0.76, 0.09).rod(x + w * 0.94, 1.6, z + b * q * 0.95, x - w * 0.76, 6.3, z + b * q * 0.76, 0.09); if (fine) { rail(p, x - w, z + q, x + w, z + q, 6.95, 0.8, NIGHT, 1); rail(p, x + w, z - q, x - w, z - q, 6.95, 0.8, NIGHT, 1); p.ink(NIGHT, M.iron, { line: 1 }); for (let i = 0; i < 13; i++) p.rod(x + w + 0.1 - i * 0.04, 0.9 + i * 0.46, z + q + 0.02 - i * 0.045, x + w + 0.1 - i * 0.04, 0.9 + i * 0.46, z + q - 0.55 - i * 0.02, 0.035); } }
    p.at(x, 0, z, yaw, () => {
      // Its house, with a window for the driver and a heavy tail.
      p.ink(RED, near ? M.plank : M.paint).box(-1.5, 1.5, 7.2, 10.2, -2.6, 1.1, ""); p.ink(WHITE, M.tin).box(-1.75, 1.75, 10.2, 10.42, -2.85, 1.4, "");
      p.ink(SEA, M.glass, { phase: 101 }).quad(-1.3, 8.4, 1.13, 0.2, 8.4, 1.13, 0.2, 9.8, 1.13, -1.3, 9.8, 1.13, [0, 0, 2, 0, 2, 2, 0, 2]);
      if (!near) return;
      p.ink(NIGHT).box(-1.6, 1.6, 7.0, 8.0, -3.4, -2.55, "").lathe([[1.4, 6.95], [1.4, 7.2]], 0, 0, 0, fine ? 12 : 6, false);
      for (const e of [-1, 1]) p.at(e * 1.5, 0, -0.6, (e * PI) / 2, () => { p.ink(SEA, M.glass, { phase: 66 }).quad(-1.4, 8.5, 0.03, 0.2, 8.5, 0.03, 0.2, 9.7, 0.03, -1.4, 9.7, 0.03, [0, 0, 2, 0, 2, 1, 0, 1]); if (fine) number(p, "09", -0.1, 7.45, 0.03, 0.42, WHITE); });
      p.ink(NIGHT, M.iron); for (const e of [-1, 1]) p.rod(e * 0.9, 10.3, -2.0, 0, 13.4, -1.2, 0.09).rod(e * 0.9, 10.3, 0.4, 0, 13.4, -1.2, 0.08);
    });
    // The arm: four long bars laced together, thin at both ends.
    const n = fine ? 9 : near ? 3 : 1, rx = cos(yaw), rz = -sin(yaw), at = (t: number, e: number, f: number): V3 => { const k = 0.16 + 0.6 * sin(PI * min(1, t * 0.8 + 0.12)); return [foot[0] + (tip[0] - foot[0]) * t + e * k * rx, foot[1] + (tip[1] - foot[1]) * t + f * k, foot[2] + (tip[2] - foot[2]) * t + e * k * rz]; };
    p.ink(GOLD, M.iron);
    if (!near) p.rod(...foot, ...tip, 0.36); else { const m = fine ? 6 : 2; for (const e of [-1, 1]) for (const f of [-1, 1]) for (let i = 0; i < m; i++) p.rod(...at(i / m, e, f), ...at((i + 1) / m, e, f), 0.1); for (let i = 0; i < n; i++) { const g = i % 2 ? 1 : -1; for (const e of [-1, 1]) p.rod(...at(i / n, e, g), ...at((i + 1) / n, e, -g), 0.055); if (fine) p.rod(...at(i / n, g, 1), ...at((i + 1) / n, -g, 1), 0.05); } }
    p.ink(NIGHT, M.iron, { line: 1 }).rod(x + sin(yaw) * -1.2, 13.4, z + cos(yaw) * -1.2, ...tip, 0.05).rod(...tip, hx, hy + H + 1.7, hz, near ? 0.06 : 0.12);
    p.ink(paint("#ff4a3c"), M.lamp, { phase: 8 }).lathe([[0.2, 17.5], [0.22, 17.8], [0.02, 18.05]], hx, 0, hz, near ? 7 : 4, false);
    if (near) hook(p, hx, hz, hy + H + 2.6, hy + H + 1.75, GOLD);
    p.at(hx, hy, hz, -0.42, () => { p.ink(NIGHT, M.iron, { line: 1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) p.rod(a * (L - 0.2), H, b * (B - 0.2), 0, H + 1.6, 0, near ? 0.045 : 0.09); steel(p, "#d96f2b", 8, d); painted(p, out, "peacocks", d, null); });
  }

  /** A fishing boat on blocks. The side to the street is done, the other one is for after the rains. */
  function boat() {
    const { x, z } = HULL;
    if (!near) { p.ink(paint("#2f6fa0")); p.at(x, 0, z, -PI / 2, () => cut(p, [[-7.4, 1.2], [7.6, 1.2], [9.4, 5.4], [5, 3.6], [0, 3.1], [-7.4, 3.8]], -1.9, 1.9)); p.ink(WHITE).box(x - 1.3, x + 1.3, 3, 5.2, z - 5.7, z - 3, "d"); p.ink(PALE).rod(x, 3, z + 1.9, x, 10.3, z + 1.7, 0.16); return; }
    p.at(x, 1.95, z, 0, () => fisher(p, 2));
    p.ink(PALE, M.plank); for (const u of [-5.4, -1.6, 2.2, 5.4]) { p.box(x - 1.3, x + 1.3, GROUND, 0.62, z + u - 0.24, z + u + 0.24, "d").box(x - 0.5, x + 0.5, 0.62, 1.08, z + u - 0.2, z + u + 0.2, "d"); if (fine) for (const e of [-1, 1]) p.rod(x + e * 2.5, GROUND, z + u, x + e * 1.75, 2.35, z + u, 0.1); }
    if (!fine) return;
    // A ladder over the rail, and the tins of the painter.
    p.ink(ROPE, M.paint, { line: 1 }); for (const u of [-0.34, 0.34]) p.rod(x + 3.0, GROUND, z - 2 + u, x + 1.9, 4.3, z - 2 + u, 0.055); for (let i = 1; i < 8; i++) { const t = i / 8; p.rod(x + 3.0 - 1.1 * t, GROUND + 4.17 * t, z - 2.34, x + 3.0 - 1.1 * t, GROUND + 4.17 * t, z - 1.66, 0.04); }
    for (const [u, v, c] of [[-2.9, 4.2, RED], [-3.0, 3.5, WHITE], [-2.7, 2.9, paint("#2f6fa0")]] as const) p.ink(C.steel).lathe([[0.2, 0], [0.2, 0.4]], x + u, GROUND, z + v, 7, true).ink(c).lathe([[0.21, 0.26], [0.21, 0.42], [0.02, 0.41]], x + u, GROUND, z + v, 7, true);
    person(p, out, x - 2.75, GROUND, z + 1.6, PI / 2, 221, 7, "worker"); person(p, out, x + 0.4, 2.75, z - 0.4, 2.2, 222, 3, "sadri");
  }

  /** Nets on their poles. They dry in an hour and are mended for a day. */
  function nets() {
    const { x, z0, z1 } = NETS, len = z1 - z0;
    p.at(x, 0, (z0 + z1) / 2, -PI / 2, () => {
      p.ink(PALE, M.plank); for (let i = 0; i <= 2; i++) p.rod(-len / 2 + (i * len) / 2, GROUND, 0, -len / 2 + (i * len) / 2, 4.3, 0, 0.13);
      const cols = [SEA, paint("#d0b070")];
      for (const s of [0, 1]) {
        const a = -len / 2 + (s * len) / 2 + 0.1, b = a + len / 2 - 0.2, n = fine ? 9 : near ? 3 : 1, m = fine ? 6 : near ? 3 : 1, at = (i: number, j: number): V3 => { const t = i / n, v = j / m; return [a + (b - a) * t + 0.1 * sin(j + s), 4.05 - 0.42 * sin(PI * t) - v * (2.7 + 0.35 * sin(t * 9 + s * 2)), 0.14 + 0.16 * sin(i * 1.4 + s) * v]; };
        if (!near) { p.ink(cols[s]!, M.jali).face(a, b, 1.2, 3.9, 0.1); p.at(0, 0, 0, PI, () => p.face(-b, -a, 1.2, 3.9, 0.1)); continue; }
        p.ink(cols[s]!, M.iron, { line: 0 }); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if ((i + j) % 2) p.rod(...at(i, j), ...at(i + 1, j + 1), fine ? 0.026 : 0.045); else p.rod(...at(i + 1, j), ...at(i, j + 1), fine ? 0.026 : 0.045);
        p.ink(ROPE, M.iron); cable(p, Array.from({ length: n + 1 }, (_, i) => at(i, 0)), 0.045); if (fine) for (let i = 1; i < n; i += 2) { const q = at(i, m); p.ink([SAFE, GOLD, RED][i % 3]!); ball(p, q[0], q[1] - 0.06, q[2], 0.17, 0.15, 5); }
      }
    });
    if (!fine) return;
    person(p, out, x - 1.2, GROUND, -49.2, 1.3, 231, 7, "kameez"); person(p, out, x + 1.3, GROUND, -45.6, -1.6, 232, 7, "elder");
  }

  /** The screw of the last steamer, on a stone. */
  function screw() {
    const { x, z } = SCREW, R = 2.05, cy = 3.05, bronze = paint("#dd9a3c"), n = near ? 4 : 2;
    p.ink(C.stone, M.block).box(x - 1.15, x + 1.15, GROUND, 0.8, z - 1.15, z + 1.15, "d"); if (near) p.box(x - 0.75, x + 0.75, 0.8, 1.05, z - 0.6, z + 0.6, "d");
    p.at(x, 0, z, -0.7, () => {
      for (let b = 0; b < 3; b++) {
        // A blade starts as a narrow root, swings round behind itself, and is widest near the round tip.
        const a0 = (b / 3) * 2 * PI + PI / 2, q = (i: number, e: number): V3 => { const s = i / n, r = 0.3 + (R - 0.3) * s, t = a0 - 1.0 * s * s, half = [0.52, 0.42, 0.44, 0.4, 0.12][near ? i : i * 2]!, u = t + e * half, twist = 0.62 * (1 - 0.55 * s); return [cos(u) * r, cy + sin(u) * r, -e * twist * min(1, 0.45 + s)]; };
        for (let i = 0; i < n; i++) { p.ink(bronze, M.iron).quad(...q(i, -1), ...q(i + 1, -1), ...q(i + 1, 1), ...q(i, 1)); p.ink(paint("#a86c2a"), M.iron).quad(...q(i, 1), ...q(i + 1, 1), ...q(i + 1, -1), ...q(i, -1)); }
      }
      p.ink(paint("#e0a648"), M.iron); tube(p, [0, cy, -0.6], [0, cy, 0.55], 0.42, 0.36, near ? 9 : 5); if (near) tube(p, [0, cy, 0.55], [0, cy, 1.05], 0.36, 0.06, 9);
    });
  }

  /** Life on top of the boxes: a bed, a rail made of rope, and somebody's washing. */
  function camp() {
    const y = GROUND + 2 * H + 0.03, x = 10.5, z = -22.9;
    for (const [a, b, c, e] of [[8.6, -18.1, 8.6, -27.7], [12.4, -27.7, 12.4, -18.1], [12.4, -18.1, 8.6, -18.1]] as const) rail(p, a, b, c, e, y, 0.85, WHITE, 1);
    if (!fine) return;
    p.at(0, y, 0, 0, () => ropeBed(p, out, x, z + 1.6, 1.4, d, 9, 1)); person(p, out, x - 1.2, y, z - 2.6, -PI / 2, 241, 8, "youth");
    // From box to box: shirts on a line.
    const line = 11.6, z0 = -27.6, z1 = -18.4; p.ink(PALE).rod(x + 0.9, y, z1, x + 0.9, line + 0.2, z1, 0.07); p.ink(WHITE, M.iron, { line: 0 }).rod(x + 0.9, line, z0, x + 0.9, line, z1, 0.03);
    for (const [i, u] of [-26.6, -25, -23.8, -21.9, -20.4].entries()) { const w = [1.1, 0.8, 1.4, 0.9, 1.1][i]!, h = [1.5, 1.1, 1.8, 1.2, 1.6][i]!; p.ink([RED, WHITE, GOLD, SEA, C.rose][i]!, M.cloth, { phase: i % 2 }); for (const e of [-1, 1]) p.at(x + 0.9, 0, u, (e * PI) / 2, () => p.face(-w / 2, w / 2, line - h, line, 0.02, [0, 0, 2, 0, 2, 1, 0, 1])); }
  }

  /** Bulbs from the crane rails to the gate, lamps on every corner that has one. */
  function lights() {
    const y = 2 * H, tint = [C.glow, C.amber, paint("#ff7a5c"), C.glow, paint("#5fd0c0")];
    festoon(p, [8.3, y - 0.2, -28.6], [-8.9, y, -26.5], 1.5, fine ? 13 : 6, d, tint, 0.17); festoon(p, [8.3, y - 0.2, -37.4], [-8.9, y, -39.4], 1.5, fine ? 13 : 6, d, tint, 0.17);
    if (fine) bunting(p, [8.3, 12.2, -41], [-2.2, 8.4, -53.3], 1.0, 11, d, [RED, WHITE, C.navy, GOLD, SEA]);
    // Work lamps on arms.
    for (const [x, z, yaw] of [[-9, -39, PI / 2], [-9, -27, PI / 2], [-19, -39, -PI / 2], [-19, -27, -PI / 2], [-2.5, -53.4, 0]] as const) p.at(x, 0, z, yaw, () => { p.ink(NIGHT, M.iron).rod(0, 6.9, 0, 0, 7.3, 1.0, 0.06); p.ink(SAFE).lathe([[0.5, 6.95], [0.34, 7.16], [0.08, 7.4]], 0, 0, 1.0, fine ? 8 : 5, true); p.ink(C.glow, M.lamp, { phase: 8 }).lathe([[0.02, 6.84], [0.36, 6.97]], 0, 0, 1.0, fine ? 7 : 5, true); });
  }

  function life() {
    // An oil drum with a fire in it. The night watch is never short of company.
    p.ink(RUST, M.iron).lathe([[0.42, 0], [0.42, 0.55], [0.46, 0.6], [0.42, 0.65], [0.42, 1.1], [0.36, 1.0], [0.02, 0.9]], FIRE.x, GROUND, FIRE.z, fine ? 9 : 6, true); fire(p, FIRE.x, GROUND + 1.0, FIRE.z, 0.7, 0.8, fine ? 4 : 2);
    for (const [i, [x, z]] of TABLES.entries()) { if (fine) cafeTable(p, out, x, z, GROUND, d, 31 + i * 5, i ? WHITE : SEA, 3, 0.95); else p.ink(i ? WHITE : SEA).lathe([[0.7, 0.98], [0.7, 1.05], [0.02, 1.05]], x, GROUND, z, 7, false); }
    if (!fine) return;
    person(p, out, FIRE.x - 1.2, GROUND, FIRE.z + 0.7, 2.0, 251, 2, "kameez"); person(p, out, FIRE.x + 1.1, GROUND, FIRE.z + 0.8, -2.2, 252, 4, "worker"); person(p, out, FIRE.x + 0.2, GROUND, FIRE.z - 1.3, 0.1, 253, 5, "elder");
    // Deep in the field, waiting for a catch off the red box. The wicket brings the rest of the team.
    person(p, out, -2.2, GROUND, -42.6, PI, 265, 8, "child"); person(p, out, 7.2, GROUND, -33.6, PI / 2, 266, 2, "sadri"); person(p, out, 1.2, GROUND, -16.6, 0.9, 267, 5, "worker");
    // Somebody new to the yard, admiring the propeller.
    person(p, out, 3.0, GROUND, -45.6, 2.6, 271, 5, "office"); person(p, out, -10.4, GROUND, -30.4, -1.2, 272, 3, "dupatta");
  }
};
