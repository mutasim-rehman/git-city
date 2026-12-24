import {
  C, FL, FRONT, LIT, M, PI, WALLS, abs, ball, bayLamps, bays, board, cat, circle, coil, cos, cut, doors, drive, hole, hood, lifeRing, marked, onBack, onSide, paint, parasol,
  person, plankBench, plant, reveal, shelfOf, sin, tools, tube, vine, wall, type Pt, type Street, type V3,
} from "./common";

/**
 * Corniche Boathouse: three vaults for boats and one tower to watch for them. The lime
 * is renewed every spring, and every monsoon takes half of it back.
 */
const W0 = WALLS.corniche, LIME = paint("#efe4cd"), WORN = paint("#dcc9a8"), BLUE = paint("#27598c"), DEEP = paint("#1c3f66"), SKY = paint("#5f9fb8"), TEAL = paint("#2b7f88"), CORAL = paint("#d4553a"), SAND = paint("#d9b27a"), ROPE = paint("#c9a467"), BRASS = paint("#dfa43c"), BRICK = paint("#a9573a");
/** Where the vaults spring from, how far they reach out over the doors, and how thick they are. */
const S = 6.75, OUT = 1.45, T = 0.34, TIP = FRONT + OUT;
type Vault = { x: number; r: number; rise: number };
const SMALL: Vault = { x: -4.82, r: 1.8, rise: 1.75 }, MINE: Vault = { x: 0.28, r: 3.29, rise: 3.1 }, SHOW: Vault = { x: 6.6, r: 3.0, rise: 3.1 };
/** The tower. */
const TX = -8.15, TZ = 1.45, TH = 11.2;

export const corniche: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  yard();
  walls();
  for (const v of [SMALL, MINE, SHOW]) vault(v);
  tower();
  bays(p, d, { floor: [paint("#dcc19a"), M.paving], wall: [LIME, M.plaster], low: [BLUE, M.plank], ceil: [paint("#b98a58"), M.plank], h: 6.3, dado: 1.6 });
  p.shine(-6.2, FL, 5.0, 9, 0.95, 1).shine(0.4, FL, 5.2, 8.5, 0.9, 1).shine(6.8, FL, 5.2, 8.5, 0.85, 1).shine(TX, FL, 4.4, 5, 0.8, 5);
  if (!near) return;
  front();
  inside();
  forecourt();

  function yard() {
    p.ink(paint("#c9ab86"), M.paving).slab(-10.5, 10.5, -8.5, 8.5, FL - 0.02);
    p.ink(WORN, M.block); p.face(-10.5, 10.5, -1.8, FL - 0.02, 8.5); for (const e of [-1, 1]) onSide(p, e, e * 10.5, 0, () => p.face(-8.5, 8.5, -1.8, FL - 0.02, 0)); onBack(p, -8.5, () => p.face(-10.5, 10.5, -1.8, FL - 0.02, 0));
    drive(p, d, -0.15, paint("#c7a47c"), M.yard, [WORN, paint("#c4b496"), paint("#4f7f9c"), paint("#416f8e")], 0.095);
    if (!fine) return;
    // The beach comes in with every tyre.
    p.ink(SAND, M.paint, { line: 0 }); for (const [x, z, a, b] of [[-9.0, 7.4, 1.3, 0.8], [6.6, 7.7, 2.2, 0.6], [9.6, 4.6, 0.8, 1.3], [-3.2, 7.9, 1.6, 0.45]] as const) blot(x, z, a, b);
  }
  function blot(x: number, z: number, a: number, b: number) { p.at(x, FL + 0.004, z, 0, () => { const o = circle(0, 0, 1, 16).map(([u, v], i): Pt => { const k = 1 + 0.16 * sin((i * PI) / 4 + x) + 0.1 * cos((i * 3 * PI) / 8 + z); return [u * a * k, v * b * k]; }); o.forEach(([u, v], i) => { const [q, w] = o[(i + 1) % o.length]!; p.quad(q, 0, w, u, 0, v, 0, 0, 0, 0, 0, 0); }); }); }

  /* ---- walls and vaults ---- */
  function walls() {
    const n = fine ? 7 : near ? 3 : 1, mine = hole("round", 0.2, 6.06, 0, 3.55, 1.5, n), show = hole("round", 6.475, 5.15, 0, 3.55, 1.5, n), door = hole("round", SMALL.x, 2.3, FL, 3.0, 1.15, n);
    p.ink(LIME, M.plaster); wall(p, -6.62, 9.6, 0, S, near ? [door, mine, show] : [mine, show], FRONT);
    onSide(p, 1, 9.6, -2.4, () => p.ink(LIME, M.plaster, { phase: 120 }).face(-5.6, 5.6, 0, S, 0));
    onSide(p, -1, -6.62, FRONT / 2 + 0.1, () => p.ink(LIME, M.plaster).face(-1.5, 1.5, 0, S, 0));
    onSide(p, -1, -9.6, -3.9, () => p.ink(LIME, M.plaster, { phase: 120 }).face(-4.1, 4.1, 0, 5.6, 0)); p.ink(LIME, M.plaster).face(-9.6, -6.62, 0, 5.6, 0.2);
    onSide(p, -1, -6.62, -3.9, () => p.ink(LIME, M.plaster).face(-4.1, 4.1, 5.0, S, 0));
    onBack(p, -8, () => p.ink(LIME, M.plaster, { phase: 120 }).face(-9.6, 6.62, 0, S, 0).face(6.62, 9.6, 0, 5.6, 0));
    // The flat roof behind the tower is where the crew sits in the evening.
    p.ink(paint("#c98f6c"), M.paving).slab(-9.6, -6.62, -8, 0.2, 5.0);
    if (near) { p.ink(LIME, M.plaster); p.box(-9.6, -9.3, 5.0, 5.75, -8, 0.2, "ld").box(-9.3, -6.62, 5.0, 5.75, -8, -7.7, "bd"); p.ink(BLUE).box(-9.7, -9.2, 5.72, 5.86, -8.1, 0.2, "").box(-9.2, -6.62, 5.72, 5.86, -8.1, -7.6, ""); if (fine) { parasol(p, -8.1, -4.4, 5.0, 1.5, 2.5, CORAL, LIME, d); p.ink(C.wood, M.plank).box(-8.8, -7.4, 5.7, 5.8, -4.9, -3.9, ""); person(p, out, -7.5, 5.0, -2.9, -0.9, 511, 3, "youth"); } }
    if (!near) { p.ink(BLUE).box(-2.1, 8.6, 5.3, 6.6, FRONT, FRONT + 0.1, "blrud").face(-5.9, -3.75, 0, 3.6, FRONT + 0.03); return; }
    p.ink(LIME, M.plaster, { hollow: 0.2 }); reveal(p, mine, FRONT - 0.68, FRONT, false); reveal(p, show, FRONT - 0.68, FRONT, false); reveal(p, door, FRONT - 0.5, FRONT, false);
    // Blue tile round every opening.
    p.ink(BLUE, M.ring); hood(p, mine, 0.36, FRONT, FRONT + 0.1, 0, fine); hood(p, show, 0.36, FRONT, FRONT + 0.1, 0, fine); hood(p, door, 0.26, FRONT, FRONT + 0.1, 2.0, fine);
    onSide(p, 1, 9.6, -2.4, () => seaSide()); onBack(p, -8, () => { band(-9.6, 9.6); for (const [i, x] of [-8.1, -5.1, -1.9, 1.2, 4.8, 8.1].entries()) port(x, 3.4, 0.62, 0, LIT[i]!); }); onSide(p, -1, -9.6, -3.9, () => { band(-4.1, 4.1); for (const [i, x] of [-2.4, 0.2].entries()) port(x, 3.3, 0.66, 0, LIT[i + 3]!); });
  }
  /** A foot of blue paint against the splashing, with a row of tiles on it. */
  function band(x0: number, x1: number, z = 0) {
    p.ink(BLUE, M.plaster).box(x0, x1, 0, 1.15, z, z + 0.06, "bd"); p.ink(LIME, M.paint, { line: 1 }).box(x0, x1, 1.15, 1.5, z, z + 0.08, "b"); if (!fine) return;
    const n = Math.round((x1 - x0) / 0.7); for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n; p.ink(i % 2 ? CORAL : TEAL, M.paint, { line: 1 }).flat([[x - 0.17, 1.325], [x, 1.19], [x + 0.17, 1.325], [x, 1.46]], z + 0.1); }
  }
  /** A round window from a ship, in a heavy ring. */
  function port(x: number, y: number, r: number, z: number, phase: number, ring = BLUE) {
    const n = fine ? 16 : 9; p.ink(ring, M.ring); const a = circle(x, y, r * 1.34, n), b = circle(x, y, r, n);
    for (let i = 0; i < n; i++) { const A = a[i]!, B = a[(i + 1) % n]!, D = b[(i + 1) % n]!, E = b[i]!; p.quad(A[0], A[1], z + 0.14, B[0], B[1], z + 0.14, D[0], D[1], z + 0.14, E[0], E[1], z + 0.14, [i, 1, i + 1, 1, i + 1, 0, i, 0]); if (fine) p.quad(A[0], A[1], z, B[0], B[1], z, B[0], B[1], z + 0.14, A[0], A[1], z + 0.14); }
    p.ink(DEEP, M.glass, { phase }); for (let i = 0; i < n; i++) { const A = b[i]!, B = b[(i + 1) % n]!, u = (q: Pt) => [((q[0] - x) / r) * 0.5 + 0.5, ((q[1] - y) / r) * 0.5 + 0.5]; p.quad(x, y, z + 0.05, A[0], A[1], z + 0.05, B[0], B[1], z + 0.05, B[0], B[1], z + 0.05, [0.5, 0.5, ...u(A), ...u(B), ...u(B)]); }
    if (fine) { p.ink(BRASS, M.iron, { line: 1 }); for (let i = 0; i < 6; i++) { const t = (i / 6) * 2 * PI + 0.3; p.flat(circle(x + r * 1.17 * cos(t), y + r * 1.17 * sin(t), 0.06, 5), z + 0.16); } p.ink(LIME).box(x - 0.04, x + 0.04, y - r, y + r, z + 0.05, z + 0.12, "bud").box(x - r, x + r, y - 0.04, y + 0.04, z + 0.05, z + 0.12, "blr"); }
  }
  function arc(v: Vault, off: number, n: number): Pt[] { return Array.from({ length: n + 1 }, (_, i) => { const a = PI * (1 - i / n); return [v.x + (v.r + off) * cos(a), S + (v.rise + off) * sin(a)]; }); }
  function vault(v: Vault) {
    const n = fine ? 16 : near ? 9 : 5, outer = arc(v, 0, n), inner = arc(v, -T, n), tip = v === SMALL ? TIP - 0.45 : TIP;
    p.ink(LIME, M.plaster, { phase: v === MINE ? 120 : 0 }); p.sleeve([...outer].reverse(), -8.25, tip);
    // The rim, white with a line of blue tile, and the blue belly under it.
    p.ink(LIME).ribbon(inner, outer, tip); p.ink(paint("#6fa9c4"), M.plank, { hollow: 0.28 }).sleeve([...inner], FRONT, tip);
    p.ink(BLUE, M.ring); if (near) hood(p, { x: v.x, w: v.r * 2, foot: S, head: arc(v, -T * 0.72, n) }, T * 0.44, tip, tip + 0.04, 0, false);
    // Feet of the vault, where it stands out over the wall.
    if (near) { p.ink(LIME, M.plaster); for (const e of [-1, 1]) { const x = v.x + e * (v.r - T / 2); p.box(x - T / 2, x + T / 2, S - 0.34, S, FRONT, tip, "bu"); p.ink(LIME); p.at(x, 0, FRONT, -PI / 2, () => cut(p, [[0, S - 1.15], [0.16, S - 1.1], [0.5, S - 0.72], [tip - FRONT - 0.12, S - 0.42], [tip - FRONT - 0.12, S - 0.32], [0, S - 0.32]], -T / 2 + 0.03, T / 2 - 0.03)); } }
    // The wall that closes the vault, deep in its shade: scales of blue tile round a ship's window.
    const face = [[v.x - v.r + 0.02, S - 0.02], [v.x + v.r - 0.02, S - 0.02], ...[...inner].reverse()] as Pt[];
    p.ink(near ? DEEP : BLUE, M.paint, { hollow: 0.1 }).flat(face, FRONT + 0.01); p.at(0, 0, -8, PI, () => p.ink(LIME, M.plaster).flat(face.map(([x, y]): Pt => [-x, y]).reverse(), 0.02));
    if (!near) { p.ink(paint("#ffcf7a"), M.lamp, { phase: 5 }).flat(circle(v.x, S + v.rise * 0.42, v.r * 0.3, 6), FRONT + 0.04); return; }
    const small = v === SMALL, q = small ? 0.3 : fine ? 0.4 : 0.8, cy = S + (small ? 0.72 : 1.32), R = small ? 0.42 : 0.86;
    const tints = [BLUE, SKY, TEAL, LIME, paint("#3f7fae")];
    for (let j = 0, y = S + v.rise; y > S - 0.1; j++, y -= q * 0.86) for (let i = -9; i <= 9; i++) {
      const x = v.x + (i + (j & 1 ? 0.5 : 0)) * q * 2, u = (x - v.x) / (v.r - T - q * 0.75), w = (y - S) / (v.rise - T - q * 0.4); if (u * u + w * w > 1 || Math.hypot(x - v.x, y - cy) < R) continue;
      p.ink(tints[abs(i * 3 + j * 2) % 5]!, M.paint, { line: 1 }).flat([[x - q * 0.96, y + q * 0.5], [x - q * 0.9, y - q * 0.1], [x - q * 0.5, y - q * 0.62], [x, y - q * 0.84], [x + q * 0.5, y - q * 0.62], [x + q * 0.9, y - q * 0.1], [x + q * 0.96, y + q * 0.5]], FRONT + 0.02 + 0.02 * (j & 1));
    }
    port(v.x, cy, R, FRONT + 0.04, small ? 66 : v === MINE ? 101 : 171, small ? CORAL : LIME);
    p.at(0, 0, -8, PI, () => port(-v.x, S + v.rise * 0.42, small ? 0.4 : 0.8, 0.02, small ? 31 : 136));
    // Bulbs follow the rim, inside where the wind cannot reach.
    if (fine) { const o = arc(v, -T - 0.14, small ? 8 : 13); p.ink(C.glow, M.lamp, { phase: 8, line: 1 }); for (const [x, y] of o.slice(1, -1)) p.lathe([[0.02, -0.12], [0.1, -0.02], [0.03, 0.1]], x, y, tip - 0.35, 5, false); }
  }
  /** The wall you see from the beach: a great fish, painted by the children of the village. */
  function seaSide() {
    band(-5.6, 5.6); p.ink(LIME, M.plaster); for (const x of [-5.35, 5.35]) p.box(x - 0.25, x + 0.25, 0, S - 0.2, 0, 0.28, "bd");
    const o: Pt[] = [[-3.4, 3.7], [-2.6, 2.9], [-1.0, 2.35], [0.8, 2.6], [2.2, 3.3], [3.5, 2.5], [3.2, 3.75], [3.6, 5.0], [2.2, 4.2], [0.8, 4.95], [-1.0, 5.15], [-2.6, 4.5]]; p.ink(BLUE, M.plaster).flat(o, 0.03);
    p.ink(CORAL, M.paint, { line: 1 }).flat([[-0.6, 5.1], [0.9, 4.9], [0.6, 5.7], [-0.3, 5.75]], 0.04).flat([[-0.5, 2.44], [0.5, 2.54], [0.5, 1.9]], 0.04); p.ink(LIME, M.paint, { line: 1 }).flat(circle(-2.4, 3.95, 0.3, 10), 0.05); p.ink(C.ink).flat(circle(-2.45, 3.95, 0.14, 7), 0.07);
    if (!fine) return; p.ink(SKY, M.paint, { line: 1 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 3 + (j & 1); i++) { const x = -1.1 + j * 0.62, y = 3.02 + i * 0.62 - (j & 1 ? 0.3 : 0) + 0.04 * j; p.flat([[x + 0.24, y + 0.26], [x - 0.12, y + 0.24], [x - 0.3, y], [x - 0.12, y - 0.24], [x + 0.24, y - 0.26], [x + 0.06, y]], 0.05); }
    p.ink(BLUE, M.iron, { line: 0 }).rod(-1.75, 4.85, 0.05, -1.95, 3.8, 0.05, 0.05).rod(-1.95, 3.8, 0.05, -1.75, 2.75, 0.05, 0.05);
  }

  /* ---- the tower ---- */
  function tower() {
    const n = fine ? 16 : near ? 10 : 7, r0 = 1.72, r1 = 1.4, at = (y: number) => r0 + ((r1 - r0) * y) / TH;
    p.ink(LIME, M.plaster, { phase: 120 }).lathe([[at(0), 0], [at(5.6), 5.6], [r1, TH]], TX, 0, TZ, n, true);
    // Stone as high as a storm throws the sea, lime above it, and brick between two lines of blue as a mark for the boats.
    for (const [a, b, c, m] of [[0, 2.75, paint("#cda275"), M.block], [5.95, 6.17, BLUE, M.paint], [6.17, 6.93, BRICK, M.brick], [6.93, 7.15, BLUE, M.paint], [9.1, 9.5, BRICK, M.brick]] as const) p.ink(c, m).lathe([[at(a) + 0.05, a], [at(b) + 0.05, b]], TX, 0, TZ, n, true);
    if (near) p.ink(paint("#b98a5e"), M.block).lathe([[at(2.75) + 0.05, 2.75], [at(2.75) + 0.14, 2.8], [at(2.75) + 0.14, 2.98], [at(3) - 0.02, 3.06]], TX, 0, TZ, n, false);
    p.ink(LIME).lathe([[r1, TH - 0.6], [r1 + 0.65, TH - 0.1], [r1 + 0.7, TH + 0.1], [0.4, TH + 0.12]], TX, 0, TZ, n, false);
    // The watch room: glass all round, and the light that brings them home.
    p.ink(BLUE, M.plank).lathe([[1.0, TH + 0.1], [1.0, TH + 0.85]], TX, 0, TZ, 8, false, PI / 8);
    for (let i = 0; i < 8; i++) p.at(TX, 0, TZ, (i * PI) / 4, () => { const h = 1.0 * Math.tan(PI / 8) * cos(PI / 8), z = cos(PI / 8); p.ink(C.glow, near ? M.lamp : M.paint, { phase: 9 }).face(-h, h, TH + 0.85, TH + 2.0, z - 0.12); if (near) p.ink(BLUE).box(-h - 0.05, -h + 0.07, TH + 0.85, TH + 2.0, z - 0.1, z + 0.03, "bud"); });
    // A copper cap, green from forty years of sea air.
    p.ink(paint("#3f8a78"), near ? M.tin : M.paint).lathe(near ? [[1.38, TH + 1.95], [1.3, TH + 2.1], [0.9, TH + 2.65], [0.4, TH + 2.95], [0.1, TH + 3.1]] : [[1.35, TH + 1.95], [0.1, TH + 3.1]], TX, 0, TZ, 8, false, PI / 8);
    // Mast, yard and flags.
    const top = TH + 7; p.ink(LIME).rod(TX, TH + 3.0, TZ, TX, top, TZ, near ? 0.07 : 0.1); pennant(TX + 0.08, top - 1.35, TZ);
    if (!near) return;
    p.ink(BRASS); ball(p, TX, top + 0.1, TZ, 0.16, 0.16, 7); p.ink(LIME).rod(TX - 1.5, TH + 4.7, TZ, TX + 1.5, TH + 4.7, TZ, 0.05);
    const R = r1 + 0.56, m = fine ? 16 : 8; p.ink(BLUE); for (let i = 0; i < m; i++) { const a = (i / m) * 2 * PI, b = ((i + 1) / m) * 2 * PI, q = (t: number, y: number): V3 => [TX + R * sin(t), TH + y, TZ + R * cos(t)]; p.rod(...q(a, 0.1), ...q(a, 1.05), 0.035).rod(...q(a, 1.05), ...q(b, 1.05), 0.05); if (fine) p.rod(...q(a, 0.58), ...q(b, 0.58), 0.03); }
    for (const [i, [a, y]] of ([[0.05, 7.75], [-0.75, 4.4], [-1.5, 8.0], [0.5, 10.05]] as const).entries()) p.at(TX, 0, TZ, a, () => port(0, y, i === 3 ? 0.3 : 0.42, at(y) - 0.04, LIT[i * 2 % 7]!, i === 1 ? CORAL : BLUE));
    p.at(TX, 0, TZ, 0.12, () => { lifeRing(p, 0, 3.5, at(3.5) + 0.16, 0.62, CORAL, LIME, fine ? 14 : 8); });
    // Signal flags: come in, tea is ready.
    if (fine) { signals([TX + 1.45, TH + 4.65, TZ], [3.5, S + 1.0, TIP], 1.5, 11); person(p, out, TX + 0.6, TH + 0.1, TZ + 1.45, 0.5, 512, 3, "sadri"); }
  }
  function pennant(x: number, y: number, z: number) {
    const n = fine ? 6 : 2, L = 2.9, at = (t: number): [number, number, number] => [x + L * t, z + 0.3 * sin(t * 5.4) * t, 0.62 * (1 - t * 0.55)];
    for (let i = 0; i < n; i++) { const [a, u, h] = at(i / n), [b, v, k] = at((i + 1) / n); p.ink(i % 2 && fine ? LIME : CORAL, M.cloth).quad(a, y - h, u, b, y - k, v, b, y + k, v, a, y + h, u).quad(b, y - k, v, a, y - h, u, a, y + h, u, b, y + k, v); }
  }
  function signals(a: V3, b: V3, sag: number, n: number) {
    const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; p.ink(ROPE, M.iron, { line: 0 }); for (let i = 0; i < 9; i++) p.rod(...at(i / 9), ...at((i + 1) / 9), 0.02);
    const c = [BLUE, LIME, CORAL, C.mustard, C.ink];
    for (let i = 0; i < n; i++) { const u = at((i + 0.14) / n), v = at((i + 0.86) / n), g = 0.78, mid = (t: number, y: number): V3 => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t - y, u[2] + (v[2] - u[2]) * t], A = c[i % 5]!, B = c[(i * 2 + 1) % 5 === i % 5 ? (i + 2) % 5 : (i * 2 + 1) % 5]!; const patch = (t0: number, t1: number, y0: number, y1: number, ink: string) => { p.ink(ink, M.cloth, { line: 1 }).quad(...mid(t0, y1), ...mid(t1, y1), ...mid(t1, y0), ...mid(t0, y0)).quad(...mid(t1, y1), ...mid(t0, y1), ...mid(t0, y0), ...mid(t1, y0)); }; if (i % 3 === 0) { patch(0, 0.5, 0, g, A); patch(0.5, 1, 0, g, B); } else if (i % 3 === 1) { patch(0, 1, 0, g / 3, A); patch(0, 1, g / 3, (g * 2) / 3, B); patch(0, 1, (g * 2) / 3, g, A); } else { patch(0, 0.5, 0, g / 2, A); patch(0.5, 1, 0, g / 2, B); patch(0, 0.5, g / 2, g, B); patch(0.5, 1, g / 2, g, A); } }
  }

  /* ---- the front ---- */
  function front() {
    // The name hangs from the feet of the vaults, clear of the wall, and throws its shadow on it.
    board(p, out, "corniche", 3.35, 5.92, TIP + 0.04, 9.4, BLUE, 0.13); p.ink(C.ink, M.iron); for (const e of [-1, 1]) p.rod(3.35 + e * 4.5, 6.4, TIP - 0.04, 3.35 + e * 4.5, S + 2.42, TIP - 0.16, 0.045);
    for (const [a, b] of [[-3.7, -2.86], [3.25, 3.9], [9.05, 9.64]] as const) { p.ink(BLUE, M.plaster).box(a, b, 0, 1.15, FRONT - 0.7, FRONT + 0.06, "bd"); p.ink(LIME, M.paint, { line: 1 }).box(a, b, 1.15, 1.5, FRONT, FRONT + 0.08, "b"); if (fine) p.ink(CORAL, M.paint, { line: 1 }).flat([[(a + b) / 2 - 0.17, 1.325], [(a + b) / 2, 1.19], [(a + b) / 2 + 0.17, 1.325], [(a + b) / 2, 1.46]], FRONT + 0.1); }
    p.ink(BLUE, M.plaster).box(-6.62, -6.24, 0, 1.15, FRONT, FRONT + 0.06, "bd");
    // The gates of the boat bays stand open: tall blue leaves with braces.
    for (const x of [-3.02, 3.42, 3.73, 9.24]) gate(x);
    // The door of the office, in the small vault.
    const x = SMALL.x; p.ink(BLUE, M.paint, { hollow: 0.2 }).face(x - 1.2, x + 1.2, FL, 4.2, FRONT - 0.5); doors(p, x, FL, 1.9, 3.3, FRONT - 0.5, paint("#2f6c9f"), LIME, d, false);
    p.ink(C.glow, M.lamp, { phase: 5 }).flat([[x - 0.95, 3.5], [x + 0.95, 3.5], [x + 0.6, 3.92], [x, 4.08], [x - 0.6, 3.92]], FRONT - 0.44); p.ink(WORN, M.block).box(x - 1.4, x + 1.4, 0, 0.26, FRONT, FRONT + 0.5, "bd");
    if (fine) { p.ink(C.ink, M.iron).rod(x + 1.62, 4.7, FRONT, x + 1.62, 4.75, FRONT + 0.6, 0.04); p.ink(C.amber, M.lamp, { phase: 9 }); ball(p, x + 1.62, 4.36, FRONT + 0.6, 0.2, 0.24, 8); p.ink(BLUE).lathe([[0.34, 0], [0.12, 0.2], [0.02, 0.34]], x + 1.62, 4.52, FRONT + 0.6, 8, true); lifeRing(p, x - 1.55, 4.9, FRONT + 0.16, 0.36, BLUE, LIME, 10); }
    // Rain from the vaults leaves by three clay spouts, and marks the wall.
    for (const x of [-3.02, 3.58]) { p.ink(paint("#b0653f")); tube(p, [x, S + 0.12, FRONT + 0.9], [x, S - 0.02, TIP + 0.42], 0.17, 0.14, fine ? 7 : 5); }
    vine(p, d, [[8.3, 9.5, 0.55], [9.0, 8.9, 0.72], [9.6, 8.1, 0.8], [9.95, 7.2, 0.76], [10.0, 6.4, 0.6], [10.0, 5.7, 0.44]], TIP - 0.5, 9, paint("#4a6b34"));
    if (fine) { p.ink(paint("#6b4a34")); for (const e of [0, 1]) { const at = (t: number): V3 => [9.94 + 0.1 * sin(t * 5 + e * 2.6), FL + 5.9 * t, 2.9 + 1.0 * t * t + 0.1 * cos(t * 6 + e * 3)]; for (let i = 0; i < 7; i++) tube(p, at(i / 7), at((i + 1) / 7), 0.1 - 0.008 * i - 0.03 * e, 0.092 - 0.008 * i - 0.03 * e, 6, false); } }
  }
  /** One leaf of a gate, turned out from the wall, with braces on both sides. */
  function gate(x: number) {
    const w = 1.22, h = 4.3; p.at(x, 0, FRONT + 0.08, -PI / 2, () => {
      p.ink(BLUE, M.plank).box(0, w, 0.24, h, -0.05, 0.05, "d"); if (!fine) return;
      for (const yaw of [0, PI]) p.at(yaw ? w : 0, 0, 0, yaw, () => { p.ink(paint("#4381ad")); for (const y of [0.3, 2.2, h - 0.24]) p.box(0, w, y, y + 0.2, 0.05, 0.1, "b"); p.box(0, 0.14, 0.3, h, 0.05, 0.1, "bud").box(w - 0.14, w, 0.3, h, 0.05, 0.1, "bud"); p.rod(0.12, 0.45, 0.08, w - 0.12, 2.2, 0.08, 0.06).rod(0.12, 2.4, 0.08, w - 0.12, h - 0.2, 0.08, 0.06); });
    });
  }

  /* ---- inside, and in front ---- */
  function inside() {
    p.ink(paint("#8a6440")); for (const z of [-5.6, -2.8, 0]) p.box(-2.87, 9.1, 5.9, 6.28, z - 0.13, z + 0.13, "ulr");
    bayLamps(p, d, 5.9, CORAL, 4.8);
    if (!fine) return;
    marked(p, d, BLUE);
    // A canoe hangs under the beams, over the car on show.
    dinghy(6.5, 4.75, -4.9, 3.6, 0.55, 0.6, [TEAL, LIME, C.mustard]); p.ink(ROPE, M.iron, { line: 1 }); for (const a of [-2, 2]) p.rod(6.5 + a, 5.2, -4.9, 6.5 + a, 6.0, -4.9, 0.03);
    tools(p, -2.4, 0.6, 2.1, 4.0, -7.58, paint("#e9d6a8"), 5); shelfOf(p, -2.5, 2.9, 4.6, -7.58, 17, BLUE); shelfOf(p, 3.8, 9.0, 3.2, -7.58, 33, BLUE);
    for (const [i, x] of [1.35, 2.35].entries()) lifeRing(p, x, 3.2, -7.4, 0.42, i ? CORAL : BLUE, LIME, 12);
    p.at(9.1, 0, -2.4, -PI / 2, () => { for (const e of [-1, 1]) { p.ink(C.pale); tube(p, [-e * 1.8, 2.3, 0.1 + 0.05 * e], [e * 1.5, 4.8, 0.1 + 0.05 * e], 0.06, 0.06, 5); p.ink(e < 0 ? CORAL : BLUE); tube(p, [e * 1.5, 4.8, 0.1 + 0.05 * e], [e * 2.1, 5.25, 0.1 + 0.05 * e], 0.08, 0.2, 5); } });
    p.at(-2.86, 0, -2.4, PI / 2, () => net(-2.6, 2.6, 5.4, 2.2)); person(p, out, 4.25, FL, 1.6, 0.3, 513, 4, "worker"); person(p, out, 3.55, FL, -4.8, 0.9, 514, 7, "youth");
  }
  /** Net hung up to dry, with cork floats along the top. */
  function net(x0: number, x1: number, top: number, high: number) {
    const n = 9, m = 4, at = (i: number, j: number): V3 => { const t = i / n; return [x0 + (x1 - x0) * t, top - high * (j / m) * (0.7 + 0.3 * sin(PI * t)) - 0.3 * abs(sin(PI * t * 2)), 0.08 + 0.04 * sin(i * 1.3 + j)]; };
    p.ink(paint("#2f8077"), M.iron, { line: 0 }); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { p.rod(...at(i, j), ...at(i + 1, j + 1), 0.022).rod(...at(i + 1, j), ...at(i, j + 1), 0.022); }
    p.ink(ROPE, M.iron, { line: 1 }); for (let i = 0; i < n; i++) p.rod(...at(i, 0), ...at(i + 1, 0), 0.04); for (let i = 0; i <= n; i += 2) { const q = at(i, 0); p.ink(i % 4 ? CORAL : C.mustard); ball(p, q[0], q[1], q[2] + 0.06, 0.15, 0.12, 6); }
  }
  /** A small boat lying along x: length, half width, height, and its three colours. */
  function dinghy(x: number, y: number, z: number, l: number, w: number, h: number, [a, b, c]: [string, string, string]) {
    const n = fine ? 9 : 5, rib = (t: number) => { const u = 2 * t - 1, k = Math.max(0.04, (1 - abs(u) ** 2.4) ** 0.7); return { x: x + (u * l) / 2, w: w * k, top: y + h * (1 + 0.45 * u * u), low: y + h * 0.42 * abs(u) ** 4 }; };
    for (let i = 0; i < n; i++) { const A = rib(i / n), B = rib((i + 1) / n);
      for (const e of [1, -1]) { const q = (r: typeof A, t: number): V3 => [r.x, r.low + (r.top - r.low) * t, z + e * r.w * (0.42 + 0.58 * t ** 0.6)], strip = (t0: number, t1: number, ink: string) => { p.ink(ink, M.paint, { line: 1 }); if (e > 0) p.quad(...q(A, t0), ...q(B, t0), ...q(B, t1), ...q(A, t1)); else p.quad(...q(B, t0), ...q(A, t0), ...q(A, t1), ...q(B, t1)); }; strip(0, 0.5, a); strip(0.5, 0.78, b); strip(0.78, 1, c); const i0 = q(A, 1), i1 = q(B, 1); p.ink(C.wood, M.plank, { hollow: 0.25 }); if (e > 0) p.quad(i1[0], i1[1], i1[2], i0[0], i0[1], i0[2], A.x, A.low + 0.16, z, B.x, B.low + 0.16, z); else p.quad(i0[0], i0[1], i0[2], i1[0], i1[1], i1[2], B.x, B.low + 0.16, z, A.x, A.low + 0.16, z); }
      p.ink(a).quad(A.x, A.low, z - A.w * 0.42, B.x, B.low, z - B.w * 0.42, B.x, B.low, z + B.w * 0.42, A.x, A.low, z + A.w * 0.42);
    }
    p.ink(C.pale, M.plank); for (const t of [0.3, 0.55]) { const r = rib(t); p.box(r.x - 0.14, r.x + 0.14, r.top - 0.16, r.top - 0.08, z - r.w * 0.94, z + r.w * 0.94, ""); }
  }
  function chair(x: number, z: number, yaw: number, ink: string) {
    p.at(x, FL, z, yaw, () => { p.ink(C.pale); for (const e of [-0.52, 0.52]) p.rod(e, 0, -0.8, e, 0.86, 0.85, 0.045).rod(e, 0, 0.7, e, 1.9, -0.9, 0.045); const o: V3[] = [[0, 0.84, 0.82], [0, 0.46, 0.42], [0, 0.48, -0.02], [0, 1.0, -0.4], [0, 1.88, -0.9]]; for (let k = 0; k < 5; k++) { p.ink(k % 2 ? ink : LIME, M.cloth, { line: 1 }); const a = -0.48 + k * 0.192, b = a + 0.192; for (let i = 1; i < o.length; i++) { const A = o[i - 1]!, B = o[i]!; p.quad(a, A[1], A[2], b, A[1], A[2], b, B[1], B[2], a, B[1], B[2]).quad(b, A[1], A[2], a, A[1], A[2], a, B[1], B[2], b, B[1], B[2]); } } });
  }
  function gull(x: number, y: number, z: number, yaw: number, k = 1) {
    p.at(x, y, z, yaw, () => { p.ink(LIME); cut(p, ([[-0.55, 0.42], [-0.2, 0.3], [0.2, 0.32], [0.34, 0.5], [0.4, 0.74], [0.52, 0.78], [0.42, 0.88], [0.28, 0.9], [0.18, 0.78], [0.1, 0.62], [-0.2, 0.6]] as Pt[]).map(([a, b]): Pt => [a * k, b * k]), -0.1, 0.1); p.ink(paint("#7f8d96"), M.paint, { line: 1 }); cut(p, ([[-0.68, 0.44], [-0.1, 0.38], [0.12, 0.54], [-0.16, 0.62]] as Pt[]).map(([a, b]): Pt => [a * k, b * k]), -0.14, 0.14); p.ink(C.mustard, M.iron, { line: 1 }).rod(0, 0, 0.04, 0, 0.34 * k, 0.04, 0.02).rod(0.06, 0, -0.04, 0.04, 0.34 * k, -0.04, 0.02).rod(0.44 * k, 0.8 * k, 0, 0.62 * k, 0.76 * k, 0, 0.03); });
  }
  function forecourt() {
    // A boat on its rack under the tower. It goes out on Sundays.
    const [x, z, w] = W0.rack; dinghy(x, 0.72, z, w * 2, 0.56, 0.62, [paint("#a8452f"), C.mustard, TEAL]); p.ink(C.wood, M.plank); for (const a of [-1.05, 1.05]) { p.box(x + a - 0.08, x + a + 0.08, 0.56, 0.72, z - 0.5, z + 0.5, ""); for (const b of [-0.42, 0.42]) p.box(x + a - 0.07, x + a + 0.07, FL, 0.56, z + b - 0.07, z + b + 0.07, "ud"); }
    // Two boards for the waves lean at the corner by the beach.
    for (const [bx, tilt, a, b] of [[9.0, 0.05, C.mustard, CORAL], [9.62, -0.07, TEAL, LIME]] as const) if (near) { const o = (k: number): Pt[] => [[-0.2, 0], [0.2, 0], [0.42, 0.8], [0.44, 2.0], [0.26, 3.0], [0, 3.5], [-0.26, 3.0], [-0.44, 2.0], [-0.42, 0.8]].map(([u, v]): Pt => [bx + u! * k + v! * tilt, FL + 1.7 + (v! - 1.7) * (k < 1 ? 0.94 : 1)]); p.ink(a); cut(p, o(1), FRONT + 0.42, FRONT + 0.52); p.ink(b, M.paint, { line: 1 }).flat(o(0.42), FRONT + 0.54); }
    if (!fine) return;
    chair(8.0, 6.9, 0.35, CORAL); chair(9.6, 6.7, -0.1, BLUE); p.ink(C.wood).lathe([[0.3, 0], [0.3, 0.5], [0.02, 0.5]], 8.85, FL, 7.3, 8, false); p.ink(C.cream).lathe([[0.1, 0.5], [0.12, 0.78]], 8.85, FL, 7.3, 6, true); person(p, out, 9.6, FL, 6.72, -0.1, 515, 1, "kameez");
    coil(p, -5.95, FL, 4.35, 0.4, 3, ROPE); coil(p, 10.0, FL, 5.5, 0.36, 2, ROPE);
    plankBench(p, -3.75, 4.5, 1.3, 0, BLUE); cat(p, -3.45, FL + 0.64, 4.5, 0.6, paint("#d98a3f")); person(p, out, -9.7, FL, 4.7, 0.9, 516, 7, "elder");
    plant(p, -9.7, FL, 7.5, 3.5, "palm", BLUE, 3);
    gull(SMALL.x - 0.4, S + SMALL.rise, 2.6, 0.3, 1.2); gull(SHOW.x - 0.6, S + SHOW.rise, 3.4, 2.6, 1.2); gull(MINE.x + 1.2, S + 2.9, -1.0, 0.8, 1.2);
  }
};
