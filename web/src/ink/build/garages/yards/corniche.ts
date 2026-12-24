import { GARAGES } from "@/lib/city/garages";
import { APRON, ARCH, CABINS, CAPSTAN, CORN, CURBS, DECK, DHOW, FISHER, GATE, NETS, OARS, POST, RIBS, ROLLERS, SLAB, SLIP, STALL, TABLES, TAR, TOP, TURNED, WALL } from "@/lib/city/yards/corniche";
import { dhow, fisher, net, skiff } from "../../boats";
import { C, M, PI, abs, ball, bunting, cable, cafeTable, cat, circle, coil, cos, cut, festoon, fire, footing, lantern, lifeRing, max, min, paint, person, sin, stall, tube, type Press, type Pt, type Street, type V3 } from "../street/common";

/**
 * The boat garden: a terrace of crushed shell behind a white wall, where the coast hauls its boats up to
 * mend them. One is bare to the ribs, one is freshly painted, and one only waits for the wind.
 */
const LIME = paint("#efe4cd"), BLUE = paint("#27598c"), SEA = paint("#2b7f88"), CORAL = paint("#b8472f"), CRIMSON = paint("#9f2c33"), CREAM = paint("#f0dfba"), GOLD = paint("#dfa43c"), SHELL = paint("#d3bb92"), WET = paint("#b99e78"), PALE = paint("#c99e68"), WOOD = paint("#8f5c36"), TARRY = paint("#40302b"), ROPE = paint("#cfae74"), STONE = paint("#b9a184");
const land = footing({ ...GARAGES.find((g) => g.id === "corniche")!, y: GARAGES.find((g) => g.id === "corniche")!.y! });

/** Where a point of a hull goes: along it from the tail to the bow, up from the keel, and across. */
type Pose = (a: number, y: number, c: number) => V3;
type Hull = { l: number; w: number; h: number; tail?: number };
const upright: Pose = (a, y, c) => [a, y, c], turnedOver = (h: number): Pose => (a, y, c) => [a, h - y, -c];
/** Half width, keel and rail of a hull. t runs from -1 at the tail to 1 at the bow. */
function rib(k: Hull, t: number) {
  const tail = k.tail ?? 0.62, w = t > -0.1 ? Math.pow(max(0, 1 - Math.pow((t + 0.1) / 1.1, 2.4)), 0.72) : 1 - (1 - tail) * Math.pow((-t - 0.1) / 0.9, 1.8);
  return { a: (t * k.l) / 2, w: max(0.02, (w * k.w) / 2), low: k.h * 0.5 * Math.pow(max(0, t), 5), top: k.h * (1 + 0.55 * Math.pow(max(0, t), 2.2) + 0.12 * t * t) };
}
const skin = (k: Hull, t: number, s: number, e: number): V3 => { const r = rib(k, t); return [r.a + 0.5 * k.h * Math.pow(max(0, t), 4) * s, r.low + (r.top - r.low) * s, e * r.w * (s ? 0.34 + 0.66 * Math.pow(s, 0.62) : 0.1)]; };
/** A planked boat in any position, with bands of paint from the keel to the rail, and bare wood inside. */
function hull(p: Press, k: Hull, pose: Pose, bands: [upTo: number, paint: string][], n: number, inside: string | null = PALE) {
  const v = (t: number, s: number, e: number) => pose(...skin(k, t, s, e));
  for (let i = 0; i < n; i++) {
    const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n; let from = 0;
    for (const [to, ink] of bands) { p.ink(ink, M.paint, { line: 1 }).quad(...v(a, from, 1), ...v(b, from, 1), ...v(b, to, 1), ...v(a, to, 1)).quad(...v(b, from, -1), ...v(a, from, -1), ...v(a, to, -1), ...v(b, to, -1)); from = to; }
    p.ink(bands[0]![1]).quad(...v(a, 0, -1), ...v(b, 0, -1), ...v(b, 0, 1), ...v(a, 0, 1));
    if (!inside) continue;
    p.ink(inside, M.plank, { hollow: 0.24 }).quad(...v(b, 0.08, 1), ...v(a, 0.08, 1), ...v(a, 1, 1), ...v(b, 1, 1)).quad(...v(a, 0.08, -1), ...v(b, 0.08, -1), ...v(b, 1, -1), ...v(a, 1, -1)).quad(...v(a, 0.08, 1), ...v(b, 0.08, 1), ...v(b, 0.08, -1), ...v(a, 0.08, -1));
  }
  let from = 0; for (const [to, ink] of bands) { p.ink(ink, M.paint, { line: 1 }).quad(...v(-1, from, -1), ...v(-1, from, 1), ...v(-1, to, 1), ...v(-1, to, -1)); from = to; }
}
/** Four corners of a patch of ground, laid face up whichever way round they come. */
function lay(p: Press, a: V3, b: V3, c: V3, d: V3) { const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (up > 0) p.quad(...a, ...b, ...c, ...d); else p.quad(...d, ...c, ...b, ...a); }

export const corniche: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, { x0, x1, z0, z1 } = DECK;
  ground();
  wall();
  slip();
  trader();
  fishing();
  arch();
  cabins();
  p.shine(-GATE.x, TOP, 7, 9, 0.9, 1).shine(DHOW.x + 4.6, TOP, -12, 9, 0.8, 1).shine(-10.4, TOP, -23, 9, 0.95, 2).shine(FISHER.x - 4, TOP, -2, 9, 0.85, 1).shine(RIBS.x - 3, TOP, -22.6, 9, 0.8, 1).shine(SLIP.x, TOP, -31, 8, 0.7, 5).shine(-28.6, TOP, 5.4, 7, 0.8, 0).shine(1, TOP, -13, 10, 0.7, 1);
  if (!near) { p.ink(BLUE).box(STALL.x - 1.2, STALL.x + 1.2, TOP, 1.6, STALL.z - 2.2, STALL.z + 2.2, "d").ink(GOLD, M.cloth).box(STALL.x - 1.5, STALL.x + 1.5, 3.7, 4.3, STALL.z - 2.5, STALL.z + 2.5, ""); hullsOver(); return; }
  hullsOver();
  bones();
  yard();
  tea();
  lights();

  /* ---- the ground ---- */
  /** Shell on top, two sandy tracks down to the road, and a slope to the lower slab of the garage. */
  function ground() {
    const w = SLAB.w + APRON, back = -SLAB.d - APRON, low = SLAB.y; p.ink(SHELL, M.earth);
    p.slab(x0, -w, z0, z1, TOP).slab(w, x1, z0, z1, TOP).slab(-w, w, z0, back, TOP);
    for (const e of [-1, 1]) { const a = e * w, b = e * SLAB.w; lay(p, [a, TOP, z1], [b, low, z1], [b, low, -SLAB.d], [a, TOP, -SLAB.d]); lay(p, [a, TOP, back], [a, TOP, -SLAB.d], [b, low, -SLAB.d], [b, low, -SLAB.d]); lay(p, [a, TOP, back], [b, TOP, back], [b, low, -SLAB.d], [b, low, -SLAB.d]); p.ink(LIME, M.plaster).quad(min(a, b), -0.9, z1, max(a, b), -0.9, z1, max(a, b), e > 0 ? TOP : low, z1, min(a, b), e > 0 ? low : TOP, z1).ink(SHELL, M.earth); }
    lay(p, [-SLAB.w, TOP, back], [SLAB.w, TOP, back], [SLAB.w, low, -SLAB.d], [-SLAB.w, low, -SLAB.d]);
    for (const e of [-1, 1]) {
      const x = e * GATE.x, n = near ? 3 : 1; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, at = (t: number, q: number): V3 => [x + q * (GATE.w + 0.5 * t * t), TOP + (GATE.y - TOP) * t, z1 + (GATE.z - z1) * t]; p.ink(SHELL, M.earth); lay(p, at(a, -1), at(a, 1), at(b, 1), at(b, -1)); for (const q of [-1, 1]) { const A = at(a, q), B = at(b, q); p.ink(STONE, M.block); if (q > 0) p.quad(B[0], -1.2, B[2], A[0], -1.2, A[2], ...A, ...B); else p.quad(A[0], -1.2, A[2], B[0], -1.2, B[2], ...B, ...A); } }
      p.ink(LIME, M.plaster).face(x - GATE.w - 1, x + GATE.w + 1, -1, TOP - 0.01, z1 - 0.01);
    }
    if (!near) return;
    // Where keels were dragged from the slip to their places, and where wheels go round the house.
    groove([[8, z0], [7.4, -27], [2, -21.5], [-8, -19], [-19, -20], [-24, -23]], 0.5); groove([[8.6, z0], [9.4, -26], [14, -21], [20.4, -18]], 0.42); if (!fine) return;
    groove([[9.4, z0], [11, -28.6], [17.6, -27.6]], 0.36); for (const q of [-0.85, 0.85]) groove([[-18 + q, 16.6], [-18 + q, 4], [-17.6 + q, -9], [-13.4 + q, -15.4 + q], [-4, -16.8 + q], [6, -16.4 + q], [14.4 + q, -14.8 + q * 0.4], [18 + q, -7], [18 + q, 5], [18.2 + q, 16.6]], 0.2);
    p.ink(LIME, M.paint, { line: 0 }); for (let i = 0; i < 12; i++) { const x = x0 + 2 + ((i * 24.7) % 62), z = z0 + 2 + ((i * 15.1) % 38); if (abs(x) < 14 && z > -12) continue; p.at(x, TOP + 0.035, z, i, () => p.quad(-0.16, 0, 0.1, 0.02, 0, 0.18, 0.2, 0, -0.02, 0, 0, -0.14)); }
  }
  function groove(path: Pt[], w: number) {
    p.ink(WET, M.paint, { line: 0 }); const side = path.map((_, i) => { const [a, b] = path[max(0, i - 1)]!, [c, e] = path[min(path.length - 1, i + 1)]!, l = Math.hypot(c - a, e - b); return [(-(e - b) / l) * w, ((c - a) / l) * w] as Pt; });
    const h = (z: number) => (z > z1 ? TOP + ((GATE.y - TOP) * (z - z1)) / (GATE.z - z1) : TOP) + 0.03;
    for (let i = 1; i < path.length; i++) { const [a, b] = path[i - 1]!, [c, e] = path[i]!, [u, v] = side[i - 1]!, [r, q] = side[i]!; if (b > z1 && e < z1) { const t = (b - z1) / (b - e); lay(p, [a - u, h(b), b], [a + u, h(b), b], [a + (c - a) * t + u, h(z1), z1], [a + (c - a) * t - u, h(z1), z1]); lay(p, [a - u, h(z1), z1], [a + u, h(z1), z1], [c + r, h(e), e + q], [c - r, h(e), e - q]); continue; } lay(p, [a - u, h(b), b - v], [a + u, h(b), b + v], [c + r, h(e), e + q], [c - r, h(e), e - q]); }
  }

  /* ---- the wall ---- */
  function wall() {
    const t = 2 * WALL.t, run = (X: number, Z: number, yaw: number, l: number) => p.at(X, 0, Z, yaw, () => {
      const n = near ? max(1, Math.round(l / (fine ? 7 : 14))) : max(1, Math.round(l / 24)), y1 = TOP + WALL.h, c = cos(yaw), s = sin(yaw), foot = (u: number) => min(-0.1, land(X + c * u + s * 0.2, Z - s * u + c * 0.2) - 0.7);
      for (let i = 0; i < n; i++) {
        const a = -l / 2 + (i * l) / n, b = a + l / n, A = foot(a), B = foot(b);
        p.ink(LIME, M.plaster, { phase: fine && i % 3 === 1 ? 120 : 0 }).quad(a, A, 0, b, B, 0, b, y1, 0, a, y1, 0); p.ink(LIME, M.plaster).quad(b, TOP, -t, a, TOP, -t, a, y1, -t, b, y1, -t);
        p.ink(BLUE, M.plaster).box(a, b, TOP - 0.1, TOP + 0.42, 0, 0.05, "blr"); if (near) p.quad(b, TOP, -t - 0.04, a, TOP, -t - 0.04, a, TOP + 0.3, -t - 0.04, b, TOP + 0.3, -t - 0.04);
        // Piers hold the terrace where the beach falls away under it.
        if (near && i && foot(a) < -1.6) { p.ink(LIME, M.plaster); cutAcross(a, [[0, foot(a)], [0.85, foot(a)], [0.2, TOP - 0.2], [0, TOP - 0.2]], 0.32); }
      }
      p.ink(BLUE).box(-l / 2 - 0.06, l / 2 + 0.06, y1, y1 + 0.14, -t - 0.08, 0.08, near ? "" : "blr");
    });
    const front = [[x0, -GATE.x - ARCH.half - 0.7], [GATE.x + GATE.w + 0.3, x1]] as const, rear = [[x0, SLIP.x - SLIP.w], [SLIP.x + SLIP.w, x1]] as const;
    for (const [a, b] of front) run((a + b) / 2, z1, 0, b - a); for (const [a, b] of rear) run((a + b) / 2, z0, PI, b - a);
    run(x0, (z0 + z1) / 2, -PI / 2, z1 - z0); run(x1, (z0 + z1) / 2, PI / 2, z1 - z0);
    if (!near) return;
    // The end of a wall is a round pier with a ball of blue glass that once kept a net afloat.
    for (const [x, z] of [[x0, z1], [x1, z1], [x0, z0], [x1, z0], [SLIP.x - SLIP.w, z0], [SLIP.x + SLIP.w, z0], [GATE.x + GATE.w + 0.3, z1], [GATE.x - GATE.w - 0.3, z1], [-GATE.x - ARCH.half - 0.7, z1]] as const) {
      const X = x + (x === x0 ? 0.25 : x === x1 ? -0.25 : 0), Z = z + (z === z0 ? 0.25 : -0.25), tall = abs(abs(x) - GATE.x) < 5 && x > 0; p.ink(LIME, M.plaster).lathe([[0.5, min(-0.6, land(X, Z) - 0.6)], [0.44, TOP + (tall ? 3 : 1.25)], [0.54, TOP + (tall ? 3.1 : 1.35)], [0.5, TOP + (tall ? 3.25 : 1.5)], [0.02, TOP + (tall ? 3.35 : 1.6)]], X, 0, Z, fine ? 6 : 4, true);
      if (!fine && !tall) continue; if (tall) { p.ink(C.glow, M.lamp, { phase: 9 }); ball(p, X, TOP + 3.75, Z, 0.36, 0.4, fine ? 7 : 5); p.ink(BLUE, M.plaster).lathe([[0.53, 1.2], [0.52, 1.9]], X, TOP, Z, fine ? 7 : 5, true); } else { p.ink(SEA); ball(p, X, TOP + 1.86, Z, 0.3, 0.3, 6); }
    }
  }
  /** An outline drawn across a wall, looking along it. */
  function cutAcross(x: number, o: Pt[], w: number) { p.at(x, 0, 0, -PI / 2, () => cut(p, o, -w, w)); }

  /** The ramp down to the beach: worn planks, greased rollers, and a winch at the head of it. */
  function slip() {
    const { x, w } = SLIP, n = near ? 4 : 1, at = (t: number): [number, number] => [TOP + (SLIP.y - TOP) * t, z0 + (SLIP.z - z0) * t];
    p.ink(paint("#a98f74"), M.block); for (let i = 0; i < n; i++) { const [a, b] = at(i / n), [c, e] = at((i + 1) / n); lay(p, [x - w, a, b], [x + w, a, b], [x + w, c, e], [x - w, c, e]); }
    if (!near) { for (const e of [-1, 1]) p.at(x + e * (w + 0.22), 0, z0, PI / 2, () => { p.ink(LIME); cut(p, [[0, -2], [-(SLIP.z - z0), SLIP.y - 1], [-(SLIP.z - z0), SLIP.y + 0.9], [0, TOP + 0.6]], -0.24, 0.24); }); return; }
    for (const c of CURBS) for (const e of [-1, 1]) { const X = x + e * (w + 0.22); p.ink(LIME, M.plaster).box(X - 0.24, X + 0.24, SLIP.y - 1.2, c.top - 0.12, c.z0, c.z1, "d"); p.ink(BLUE).box(X - 0.3, X + 0.3, c.top - 0.12, c.top, c.z0 - 0.04, c.z1, "d"); }
    p.ink(TARRY, M.plank); for (const q of [-1.15, 1.15]) lay(p, [x + q - 0.16, TOP + 0.05, z0 + 0.3], [x + q + 0.16, TOP + 0.05, z0 + 0.3], [x + q + 0.16, SLIP.y + 0.05, SLIP.z], [x + q - 0.16, SLIP.y + 0.05, SLIP.z]);
    if (!fine) return;
    p.ink(WOOD, M.plank); for (let i = 0; i < 6; i++) { const [y, z] = at((i + 0.5) / 6); lay(p, [x - 1.9, y + 0.08, z + 0.13], [x + 1.9, y + 0.08, z + 0.13], [x + 1.9, y + 0.05, z - 0.13], [x - 1.9, y + 0.05, z - 0.13]); }
    const { x: X, z: Z } = CAPSTAN; p.ink(TARRY).lathe([[0.75, 0], [0.7, 0.16], [0.36, 0.2], [0.28, 0.7], [0.36, 1.2], [0.5, 1.25], [0.5, 1.6], [0.02, 1.7]], X, TOP, Z, 9, true); p.ink(PALE); for (let i = 0; i < 2; i++) { const a = 0.4 + (i * PI) / 2; p.rod(X - cos(a) * 1.7, TOP + 1.42, Z - sin(a) * 1.7, X + cos(a) * 1.7, TOP + 1.42, Z + sin(a) * 1.7, 0.07); } p.ink(ROPE, M.ring).lathe([[0.36, 0.5], [0.42, 0.62], [0.36, 0.74], [0.42, 0.86], [0.36, 0.98]], X, TOP, Z, 9, true); cable(p, [[X + 0.4, TOP + 0.7, Z], [X + 3.4, TOP + 0.12, Z - 1.4], [x, TOP + 0.06, z0 - 0.3], [x, TOP + 0.08 + ((SLIP.y - TOP) * 7) / (z0 - SLIP.z), z0 - 7]], 0.04);
  }

  /* ---- the big boats ---- */
  function cradle(x: number, z: number, y: number, w: number, spots: number[]) {
    p.ink(PALE, M.plank); for (const u of spots) { p.box(x - w, x + w, TOP, TOP + 0.36, z + u - 0.2, z + u + 0.2, "d"); for (const e of [-1, 1]) { p.rod(x + e * w * 0.94, TOP + 0.3, z + u, x + e * w * 0.72, y, z + u, near ? 0.13 : 0.2); if (fine) p.rod(x + e * w * 0.2, TOP + 0.36, z + u, x + e * w * 0.72, y - 0.5, z + u, 0.08); } }
  }
  /** The trader. Its sail is up to dry, and the whole coast can see it. */
  function trader() {
    const { x, z } = DHOW, y = TOP + 1.95;
    if (near) { p.at(x, y, z, 0, () => dhow(p, 3)); cradle(x, z, y + 0.1, 3.1, fine ? [-8, -4, 0, 4] : [-7, 3]); }
    else {
      p.at(x, TOP + 0.4, z, -PI / 2, () => hull(p, { l: 23, w: 6.4, h: 3.9, tail: 0.8 }, upright, [[0.4, TARRY], [0.8, WOOD], [1, CREAM]], 4));
      p.ink(WOOD).rod(x, 3, z + 1.4, x, y + 13.5, z + 1.9, 0.24); const A: V3 = [x + 0.5, y + 3.6, z + 11.6], B: V3 = [x - 0.6, y + 21.5, z - 6.4], D: V3 = [x - 1.9, y + 4.2, z - 8.6]; p.ink(CREAM, M.cloth).quad(...A, ...D, ...B, ...B).quad(...B, ...D, ...A, ...A); return;
    }
    if (!fine) return;
    // A plank up to the deck, a ladder at the stern, and the crew asleep in the shade of the hull.
    p.ink(PALE, M.plank); lay(p, [x + 6.1, TOP + 0.04, z + 2.6], [x + 6.1, TOP + 0.04, z + 1.9], [x + 2.9, y + 2.05, z + 1.9], [x + 2.9, y + 2.05, z + 2.6]); p.ink(WOOD); for (let i = 1; i < 8; i++) { const t = i / 8; p.box(x + 6.1 - 3.2 * t - 0.04, x + 6.1 - 3.2 * t + 0.04, TOP + 0.04 + (y + 2 - TOP) * t, TOP + 0.13 + (y + 2 - TOP) * t, z + 1.95, z + 2.55, "d"); }
    person(p, out, x + 0.4, y + 1.15, z + 3.6, PI / 2, 612, 3, "sadri"); person(p, out, x + 4.3, TOP, z + 5.6, 0.5, 613, 5, "elder");
    coil(p, x + 4.4, TOP, z - 5.6, 0.5, 3, ROPE); lifeRing(p, x + 1.0, y + 2.0, z - 6.1, 0.4, CORAL, LIME, 10); anchor(x + 3.9, z + 9.2, 0.5);
  }
  function anchor(x: number, z: number, yaw: number) { p.at(x, TOP, z, yaw, () => { p.ink(TARRY, M.iron); tube(p, [0, 0.12, 0], [0, 1.7, -0.5], 0.09, 0.07, 5); p.rod(-0.5, 1.45, -0.43, 0.5, 1.45, -0.43, 0.06); const o = circle(0, 0.75, 0.72, 10, PI * 1.08, PI * 0.84); for (let i = 1; i < o.length; i++) p.rod(o[i - 1]![0], o[i - 1]![1], 0, o[i]![0], o[i]![1], 0, 0.09); for (const e of [-1, 1]) p.flat([[e * 0.5, 0.3], [e * 0.95, 0.62], [e * 0.62, 0.72]], 0.05); }); }
  /** The fishing boat, crimson and cream, with an eye on each bow. The paint is still wet. */
  function fishing() {
    const { x, z } = FISHER, y = TOP + 1.5;
    if (near) cradle(x, z, y + 0.2, 2.3, [-5, 0, 4]);
    if (fine) p.at(x, y, z, 0, () => fisher(p, 1));
    else { p.at(x, TOP + 0.5, z, -PI / 2, () => hull(p, { l: 15.5, w: 4.7, h: 2.8, tail: 0.74 }, upright, [[0.35, BLUE], [0.75, CRIMSON], [1, CREAM]], near ? 7 : 4)); p.ink(CREAM).box(x - 1.25, x + 1.25, 2.6, 4.8, z - 5.6, z - 3, "d").ink(BLUE).box(x - 1.6, x + 1.6, 4.8, 4.95, z - 5.9, z - 2.5, "").ink(WOOD).rod(x, 2, z + 1.9, x, y + 8.4, z + 1.7, 0.16); return; }
    if (!fine) return;
    // Two trestles and a plank for the painter, and a row of open tins.
    p.ink(PALE, M.plank).box(x - 3.9, x - 3.1, TOP + 1.2, TOP + 1.3, z - 1.8, z + 2.6, ""); for (const u of [-1.4, 2.2]) for (const e of [-1, 1]) p.rod(x - 3.5 + e * 0.5, TOP, z + u, x - 3.5 + e * 0.2, TOP + 1.2, z + u, 0.06);
    tins(x - 3.5, TOP + 1.3, z - 1.2, [CRIMSON, CREAM]); tins(x - 3.6, TOP, z + 3.6, [BLUE, GOLD, CRIMSON]); person(p, out, x - 3.4, TOP + 1.3, z + 1, PI / 2, 621, 7, "worker"); person(p, out, x - 4.4, TOP, z + 4.6, 2.2, 622, 5, "kameez"); cat(p, x - 3.6, TOP + 1.3, z + 2.2, 1.2, paint("#e8dcc4"));
  }
  function tins(x: number, y: number, z: number, colors: string[]) { for (const [i, c] of colors.entries()) p.ink(C.steel).lathe([[0.17, 0], [0.17, 0.32]], x, y, z + i * 0.5, 6, true).ink(c).lathe([[0.18, 0.22], [0.18, 0.34], [0.02, 0.33]], x, y, z + i * 0.5, 6, true); }

  /** Two old skiffs stand on their tails over the left track and hold each other up. */
  function arch() {
    const k: Hull = { l: ARCH.l, w: 2.5, h: 1.05, tail: 0.7 }, a = Math.acos(-(ARCH.half - 0.25) / (ARCH.l + 0.35)), n = fine ? 8 : near ? 5 : 3, X = -GATE.x;
    for (const e of [1, -1]) p.at(X, 0, ARCH.z, e > 0 ? 0 : PI, () => {
      const pose: Pose = (u, y, c) => { const q = u + k.l / 2, v = y - k.h * 0.5; return [ARCH.half + q * cos(a) - v * sin(a), TOP - 0.1 + q * sin(a) + v * cos(a), c]; };
      hull(p, k, pose, e > 0 ? [[0.36, TARRY], [0.8, BLUE], [1, CREAM]] : [[0.36, TARRY], [0.8, CRIMSON], [1, CREAM]], n);
      if (!near) return;
      p.ink(WOOD, M.plank); for (const t of fine ? [-0.55, -0.1, 0.32] : []) { const l = pose(...skin(k, t, 0.72, 1)), r = pose(...skin(k, t, 0.72, -1)); p.rod(...l, ...r, 0.1); }
      p.ink(STONE, M.block).lathe([[0.95, -0.9], [0.9, TOP + 0.35], [0.7, TOP + 0.5]], ARCH.half + 0.1, 0, 0, fine ? 8 : 5, false);
    });
    if (!near) return;
    const top = TOP + ARCH.l * sin(a); p.ink(ROPE, M.ring); for (let i = 0; i < 3; i++) p.box(X - 0.42, X + 0.42, top - 0.7 + i * 0.22, top - 0.54 + i * 0.22, ARCH.z - 0.3, ARCH.z + 0.3, "");
    lifeRing(p, X, top - 1.9, ARCH.z + 0.34, 0.72, CORAL, LIME, fine ? 14 : 8); p.ink(TARRY, M.iron).rod(X, top - 0.7, ARCH.z, X, top - 3.1, ARCH.z, 0.03); if (fine) lantern(p, X, top - 3.9, ARCH.z, 1.2, C.amber); else { p.ink(C.glow, M.lamp, { phase: 9 }); ball(p, X, top - 3.6, ARCH.z, 0.3, 0.4, 4); }
  }

  /* ---- the shore side ---- */
  /** Five cabins to change in, one behind the other's back, each in its own stripes. */
  function cabins() {
    const tones = [BLUE, CORAL, SEA, GOLD, CRIMSON], w = CABINS.w, h = 2.45, peak = 3.35;
    for (const [i, z] of CABINS.z.entries()) p.at(CABINS.x, TOP, z, PI / 2, () => {
      const c = tones[i]!, D = 1.15, m = near ? 7 : 3, s = (2 * w) / m, y = (x: number) => peak - ((peak - h) * abs(x)) / w;
      for (let j = 0; j < m; j++) { const a = -w + j * s, b = a + s, q = (a + b) / 2; p.ink(j % 2 ? LIME : c, M.paint, { line: 1 }).flat(a < 0 && b > 0 ? [[a, 0.2], [b, 0.2], [b, y(b)], [0, peak], [a, y(a)]] : [[a, 0.2], [b, 0.2], [b, y(b)], [a, y(a)]], D); if (fine || !near) { for (const e of [-1, 1]) if (i === (e > 0 ? 0 : 4)) p.at(0, 0, 0, (e * PI) / 2, () => p.face(q - s / 2, q + s / 2, 0.2, h, w)); } }
      p.ink(c, M.plank); if (near) for (const e of [-1, 1]) p.at(0, 0, 0, (e * PI) / 2, () => p.face(-D, D, 0.2, h, w - 0.01)); p.at(0, 0, 0, PI, () => p.flat([[-w, -0.5], [w, -0.5], [w, h], [0, peak], [-w, h]], D));
      p.ink(paint(i % 2 ? "#c9b391" : "#a9543f"), M.tin); const o = w + 0.16, f = D + 0.3, low = h - 0.12; p.quad(-o, low, f, 0, peak + 0.08, f, 0, peak + 0.08, -D - 0.1, -o, low, -D - 0.1).quad(0, peak + 0.08, f, o, low, f, o, low, -D - 0.1, 0, peak + 0.08, -D - 0.1);
      if (!near) return;
      p.ink(WOOD, M.plank, { hollow: 0.3 }).quad(0, peak, f, -o, low - 0.08, f, -o, low - 0.08, D, 0, peak, D).quad(o, low - 0.08, f, 0, peak, f, 0, peak, D, o, low - 0.08, D);
      p.ink(LIME).ribbon([[-o, low - 0.16], [0, peak - 0.1], [o, low - 0.16]], [[-o, low + 0.02], [0, peak + 0.1], [o, low + 0.02]], f + 0.01); p.ink(WOOD, M.plank).box(-w, w, 0, 0.2, D, D + 0.55, "bd");
      // A door with a fish cut in it. One stands open, with a towel over it.
      p.ink(LIME).box(-0.56, 0.56, 0.2, 2.2, D, D + 0.05, "bd"); p.ink(i === 2 ? TARRY : c, M.plank).face(-0.46, 0.46, 0.22, 2.1, D + 0.06);
      p.ink(C.glow, M.lamp, { phase: 5 }).flat(circle(0, h + 0.28, 0.2, fine ? 9 : 5), D + 0.05);
      if (!fine) return;
      if (i === 2) p.at(-0.46, 0, D + 0.08, 1.1, () => { p.ink(c, M.plank).box(0, 0.92, 0.24, 2.1, -0.03, 0.03, ""); p.ink(CORAL, M.cloth, { phase: 1 }).box(0.16, 0.76, 1.1, 2.14, -0.08, 0.08, "d"); });
      else { p.ink(LIME, M.paint, { line: 1 }).flat([[-0.24, 1.5], [-0.06, 1.38], [0.12, 1.46], [0.26, 1.36], [0.26, 1.64], [0.12, 1.54], [-0.06, 1.62]], D + 0.08); p.ink(GOLD, M.iron, { line: 1 }).flat(circle(0.32, 1.05, 0.06, 5), D + 0.09); }
    });
    if (!fine) return;
    person(p, out, CABINS.x + 2.3, TOP, 2.7, PI / 2, 631, 5, "youth"); person(p, out, CABINS.x + 2.1, TOP, 6.9, 1.9, 632, 8, "child");
  }

  /* ---- at work ---- */
  /** Two skiffs keel up on trestles. */
  function hullsOver() {
    for (const [i, [x, z, turn]] of TURNED.entries()) p.at(x, TOP, z, turn, () => {
      const k: Hull = { l: 7, w: 2.4, h: 1, tail: 0.66 }, pose = turnedOver(1.86); hull(p, k, pose, i ? [[0.55, TARRY], [1, SEA]] : [[0.5, CREAM], [0.86, CRIMSON], [1, TARRY]], fine ? 8 : near ? 5 : 3, fine ? PALE : null); if (!near) return;
      p.ink(WOOD, M.plank).box(-3.3, 2.4, 1.84, 1.94, -0.07, 0.07, "d"); p.ink(PALE, M.plank); for (const u of [-2, 1.7]) { p.box(u - 0.1, u + 0.1, 0.66, 0.84, -1.3, 1.3, ""); for (const e of [-1, 1]) p.rod(u - 0.32, 0, e * 1.12, u, 0.7, e, 0.055).rod(u + 0.32, 0, e * 1.12, u, 0.7, e, 0.055); }
      if (fine && !i) cat(p, -0.6, 1.9, 0, 0.8, TARRY);
    });
  }
  /** The one that is still all ribs. A good carpenter needs a hundred days and no drawing. */
  function bones() {
    const { x, z, l } = RIBS, k: Hull = { l, w: 3.5, h: 2, tail: 0.72 }, n = fine ? 10 : 5, m = fine ? 3 : 2, y = TOP + 0.62; p.at(x, y, z, PI, () => {
      p.ink(WOOD, M.plank).box(-l / 2, l / 2 - 1.2, -0.22, 0.08, -0.13, 0.13, ""); const stem: V3[] = [0.72, 0.86, 0.95, 1].map((t) => { const [a, b] = skin(k, t, t === 1 ? 1.05 : 0, 0); return [a, b, 0]; }); for (let i = 1; i < stem.length; i++) tube(p, stem[i - 1]!, stem[i]!, 0.14, 0.13, 5);
      p.ink(paint("#d9ab6b")); for (let i = 0; i < n; i++) { const t = -0.96 + (1.76 * i) / (n - 1); for (const e of [-1, 1]) for (let j = 0; j < m; j++) p.rod(...skin(k, t, j / m, e), ...skin(k, t, (j + 1) / m, e), 0.075); }
      // Thin battens bend round the ribs, and the first real planks are on.
      p.ink(PALE); const g = fine ? 7 : 4; for (const s of [1]) for (const e of [-1, 1]) for (let i = 0; i < g; i++) p.rod(...skin(k, -0.96 + (1.94 * i) / g, s, e), ...skin(k, -0.96 + (1.94 * (i + 1)) / g, s, e), 0.05);
      p.ink(paint("#b97a45"), M.plank); for (const e of [-1, 1]) for (let i = 0; i < g - 1; i++) { const a = -0.96 + (1.94 * i) / g, b = -0.96 + (1.94 * (i + 1)) / g, q = [skin(k, a, 0.02, e), skin(k, b, 0.02, e), skin(k, b, 0.36, e), skin(k, a, 0.36, e)].map(([u, v, w]): V3 => [u, v, w + e * 0.08]); p.quad(...q[0]!, ...q[1]!, ...q[2]!, ...q[3]!).quad(...q[3]!, ...q[2]!, ...q[1]!, ...q[0]!); }
      p.ink(TARRY); for (const u of [-4, 0, 3.6]) p.box(u - 0.2, u + 0.2, -0.62, -0.22, -0.6, 0.6, "d"); if (fine) for (const u of [-4.4, -0.6, 3]) for (const e of [-1, 1]) p.rod(u, -0.62, e * 2.5, u, 1.15, e * 1.5, 0.07);
    });
    if (!fine) return;
    // Planks waiting in a pile, and shavings.
    p.ink(paint("#d3a262"), M.plank); for (let i = 0; i < 4; i++) p.box(18.8 + i * 0.2, 24.2 - i * 0.3, TOP + 0.01 + i * 0.12, TOP + 0.11 + i * 0.12, -23.2 + i * 0.05, -22.7 + i * 0.05, "d"); p.ink(paint("#e3bd80"), M.paint, { line: 1 }); for (let i = 0; i < 6; i++) p.at(22 + ((i * 1.7) % 6), TOP + 0.05, -24.6 + ((i * 0.73) % 1.4), i, () => p.quad(-0.14, 0, 0.07, 0.14, 0.05, 0.07, 0.14, 0.08, -0.07, -0.14, 0, -0.07));
    person(p, out, 24.6, TOP, -24.9, PI, 641, 7, "elder"); person(p, out, 20.4, TOP, -24.6, 2.5, 642, 4, "worker"); person(p, out, 27.4, y + 0.2, -27.3, 0.6, 643, 3, "youth");
  }
  function yard() {
    // The skiff with the striped shade is ready to go. It waits on three round logs.
    const { x, z } = ROLLERS; p.at(x, TOP + 0.72, z, PI / 2, () => (fine ? skiff(p, 1) : p.at(0, -0.4, 0, -PI / 2, () => hull(p, { l: 7.2, w: 2.3, h: 1.2 }, upright, [[0.4, SEA], [1, CREAM]], 5)))); p.ink(WOOD, M.plank); for (const u of [-2.2, 0, 2.1]) tube(p, [x + u, TOP + 0.16, z - 1.4], [x + u, TOP + 0.16, z + 1.4], 0.16, 0.16, fine ? 7 : 5);
    nets(); oars(); tar(); post();
    if (!fine) return;
    net(p, -12.4, TOP, -30.2, 0.9, 0.7, SEA, 3); coil(p, 12.8, TOP, -30.8, 0.5, 3, ROPE);
    cat(p, 12.8, TOP + 0.4, -30.8, 2, paint("#d98a3f"));
  }
  /** Between four poles: two sails that got wet, and one net with a hole the size of a shark. */
  function nets() {
    const { x0: a, x1: b, z } = NETS, w = (b - a) / 3; p.ink(PALE, M.plank); for (let i = 0; i <= 3; i++) p.rod(a + i * w, TOP, z, a + i * w + 0.1, TOP + 4.3, z, 0.12);
    const at = (i: number) => (t: number, v: number): V3 => [a + (i + 0.04 + 0.92 * t) * w, TOP + 4.15 - 0.4 * sin(PI * t) - v * (2.7 + 0.35 * sin(t * 6 + i)), z + 0.12 + 0.3 * sin(t * 7 + i) * v];
    for (const i of [0, 2]) { const q = at(i), n = fine ? 6 : 3; for (let k = 0; k < n; k++) { const A = q(k / n, 1), B = q((k + 1) / n, 1), D = q((k + 1) / n, 0), E = q(k / n, 0); p.ink(k % 3 === 1 ? (i ? CORAL : CREAM) : i ? CREAM : paint("#a8512e"), M.cloth, { line: 1 }).quad(...A, ...B, ...D, ...E).quad(...B, ...A, ...E, ...D); } }
    const q = at(1), n = fine ? 9 : 5, m = fine ? 4 : 2, r = fine ? 0.026 : 0.045; p.ink(SEA, M.iron, { line: 0 }); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) p.rod(...q(i / n, j / m), ...q((i + 1) / n, (j + 1) / m), r); else p.rod(...q((i + 1) / n, j / m), ...q(i / n, (j + 1) / m), r);
    p.ink(WOOD, M.iron); for (const i of [0, 1, 2]) cable(p, Array.from({ length: fine ? 5 : 3 }, (_, k) => at(i)(k / (fine ? 4 : 2), 0)), 0.045); if (!fine) return;
    for (const k of [1, 3, 5, 7]) { const c = q(k / 9, 1); p.ink([CORAL, GOLD, LIME][k % 3]!); ball(p, c[0], c[1], c[2], 0.17, 0.15, 5); } person(p, out, a + 1.35 * w, TOP, z + 1.1, PI, 651, 7, "kameez"); person(p, out, a + 1.75 * w, TOP, z + 1.1, PI - 0.3, 652, 7, "elder");
  }
  /** Oars rest upright in a rack, blades in the air, each pair in the colours of its boat. */
  function oars() {
    const { x, z } = OARS; p.ink(WOOD, M.plank); for (const e of [-1, 1]) p.rod(x + e * 1.4, TOP, z - 0.45, x + e * 1.4, TOP + 2.1, z, 0.08).rod(x + e * 1.4, TOP, z + 0.45, x + e * 1.4, TOP + 2.1, z, 0.08); p.box(x - 1.5, x + 1.5, TOP + 1.95, TOP + 2.1, z - 0.1, z + 0.1, "");
    if (!fine) { p.ink(PALE).box(x - 1.1, x + 1.1, TOP + 0.4, TOP + 2.9, z - 0.05, z + 0.05, "du").ink(CORAL).box(x - 1.2, x + 1.2, TOP + 2.9, TOP + 4, z - 0.05, z + 0.05, ""); return; }
    const n = 6; for (let i = 0; i < n; i++) { const u = x - 1.15 + (2.3 * i) / (n - 1), c = [CORAL, CORAL, BLUE, BLUE, GOLD, GOLD][i]!, s = i % 2 ? 0.12 : -0.08; p.ink(PALE).rod(u, TOP, z + 0.55, u + s * 0.6, TOP + 2.9, z + 0.02, 0.05); p.ink(c); p.at(u + s * 0.6, TOP + 2.8, z, 0, () => cut(p, [[-0.06, 0], [0.06, 0], [0.17, 0.5], [0.15, 1.2], [-0.15, 1.2], [-0.17, 0.5]], -0.04, 0.03)); }
  }
  /** Tar on the boil. You smell it before you see the sea. */
  function tar() {
    const { x, z } = TAR; p.ink(STONE, M.block); const n = fine ? 6 : 0; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; p.lathe([[0.26, 0], [0.24, 0.3], [0.02, 0.36]], x + cos(a) * 0.62, TOP, z + sin(a) * 0.62, 5, true); }
    fire(p, x, TOP + 0.05, z, 0.9, 0.7, fine ? 4 : 2); p.ink(TARRY, M.iron).lathe([[0.3, 0.42], [0.56, 0.62], [0.6, 1.1], [0.52, 1.2], [0.48, 1.1], [0.02, 1.06]], x, TOP, z, fine ? 10 : 6, true); if (!fine) return;
    p.ink(PALE).rod(x + 0.1, TOP + 1.05, z, x + 0.9, TOP + 2.3, z + 0.3, 0.045); p.ink(WOOD, M.plank); for (let i = 0; i < 4; i++) p.rod(x - 1.9, TOP + 0.1 + (i > 2 ? 0.18 : 0), z - 0.3 + (i % 3) * 0.24, x - 1.0, TOP + 0.1 + (i > 2 ? 0.18 : 0), z - 0.3 + (i % 3) * 0.24, 0.1); person(p, out, x + 1.1, TOP, z + 0.8, -2.2, 661, 7, "worker"); person(p, out, x - 2.6, TOP, z + 1.4, 2.0, 662, 2, "sadri");
  }
  /** Which way to the sea, the garage, the tea and home. Pictures do, nobody has time to read. */
  function post() {
    const { x, z } = POST; p.ink(WOOD, M.plank).rod(x, TOP, z, x, TOP + 4.1, z, 0.13); if (!near) return;
    for (const [i, [c, e, yaw]] of ([[BLUE, 1, 0.25], [CORAL, -1, -0.2], [SEA, 1, -0.35], [GOLD, -1, 0.3]] as const).entries()) p.at(x, TOP + 3.55 - i * 0.62, z, yaw, () => {
      const o: Pt[] = [[-0.25, -0.22], [1.25, -0.22], [1.6, 0], [1.25, 0.22], [-0.25, 0.22]]; p.ink(c, M.plank); cut(p, o.map(([a, b]): Pt => [a * e, b]), 0.1, 0.18); if (!fine) return;
      const mark = ([[[[0.1, -0.08], [0.35, 0.1], [0.55, -0.04], [0.8, 0.12], [1.05, -0.04], [1.05, -0.14], [0.8, 0.0], [0.55, -0.14], [0.35, 0], [0.1, -0.16]]], [circle(0.6, 0, 0.15, 8)], [[[0.2, 0], [0.45, 0.13], [0.8, 0.03], [1, 0.13], [1, -0.13], [0.8, -0.03], [0.45, -0.13]]], [[[0.35, -0.13], [0.8, -0.13], [0.88, 0.1], [0.27, 0.1]]]] as Pt[][][])[i]!; p.ink(LIME, M.paint, { line: 1 }); for (const q of mark) p.flat(q.map(([a, b]): Pt => [a * e, b]), 0.2);
    });
  }
  /* ---- tea ---- */
  /** Milk tea, and corn turned over coals, with lemon and chilli. */
  function tea() {
    p.at(0, TOP, 0, 0, () => stall(p, out, STALL.x, STALL.z, PI / 2, "chai", "chaiBar", 9, d));
    const { x, z } = CORN; p.at(x, TOP, z, PI / 2, () => {
      p.ink(BLUE, M.plank).box(-0.95, 0.95, 0.55, 0.95, -0.5, 0.5, "d"); p.ink(TARRY, M.iron).box(-0.9, 0.9, 0.95, 1.06, -0.46, 0.46, "d"); p.ink(paint("#ff7a3a"), M.lamp, { phase: 8 }).slab(-0.8, 0.8, -0.38, 0.38, 1.075); p.ink(WOOD); for (const e of [-1, 1]) for (const q of [-1, 1]) p.rod(e * 0.8, 0, q * 0.4, e * 0.8, 0.55, q * 0.4, 0.05); if (!fine) return;
      for (let i = 0; i < 4; i++) { p.ink(i % 3 ? paint("#e6b43c") : paint("#b98228"), M.goods, { phase: 40, line: 1 }); tube(p, [-0.62 + i * 0.3, 1.16, -0.26], [-0.6 + i * 0.3, 1.16, 0.26], 0.09, 0.06, 5); } p.ink(paint("#6d8a3c"), M.leaf); for (let i = 0; i < 4; i++) p.lathe([[0.13, 0], [0.15, 0.22], [0.02, 0.5]], 1.3 + (i % 2) * 0.28, i > 1 ? 0.3 : 0, -0.2 + i * 0.12, 5, true);
      person(p, out, 0, 0, -1.05, 0, 671, 7, "sadri"); person(p, out, 0.5, 0, 1.5, PI, 672, 2, "youth"); person(p, out, -0.6, 0, 1.7, PI - 0.3, 673, 8, "child");
    });
    for (const [i, [u, v]] of TABLES.entries()) if (fine && !i) cafeTable(p, out, u, v, TOP, d, 61, SEA, 3, 0.85); else p.ink(i ? LIME : SEA).lathe([[0.7, 0.98], [0.7, 1.05], [0.02, 1.05]], u, TOP, v, 6, false);
    if (fine) cat(p, -25.4, TOP, 5.0, 1.4, paint("#d9cdb8"));
  }
  /** Lanterns in the boats, bulbs from the arch to the cabins, flags from the mast to the house. */
  function lights() {
    const top = TOP + ARCH.l * 0.88, mast: V3 = [DHOW.x, TOP + 14.6, DHOW.z + 2], tint = [C.glow, C.amber, C.glow, paint("#ff8a5c")];
    festoon(p, [-GATE.x - 0.5, top - 0.6, ARCH.z], [CABINS.x + 0.9, TOP + 3.5, 6.5], 1.3, fine ? 8 : 4, d, tint, 0.17); festoon(p, [CABINS.x + 0.9, TOP + 3.5, -2.9], [DHOW.x + 0.4, TOP + 6.6, DHOW.z + 13.6], 0.5, fine ? 5 : 2, d, tint, 0.16); festoon(p, [FISHER.x, TOP + 9.6, FISHER.z + 1.7], [GATE.x + GATE.w + 0.3, TOP + 3.9, z1 - 0.3], 1, fine ? 7 : 2, d, tint, 0.17);
    bunting(p, mast, [-GATE.x, top, ARCH.z], 1.6, fine ? 12 : 5, d, [CRIMSON, LIME, BLUE, GOLD, SEA]);
    for (const [x, y, z] of [[DHOW.x + 0.2, TOP + 5.6, DHOW.z - 8.4], [FISHER.x + 0.4, TOP + 5.4, FISHER.z - 1.2], [ROLLERS.x, TOP + 2.3, ROLLERS.z], [RIBS.x + 1, TOP + 2.5, RIBS.z]] as const) { p.ink(C.amber, M.lamp, { phase: 9 }).lathe(fine ? [[0.12, -0.26], [0.22, -0.08], [0.2, 0.16], [0.1, 0.26]] : [[0.1, -0.26], [0.24, 0], [0.1, 0.26]], x, y, z, fine ? 7 : 4, true); if (fine) p.ink(TARRY, M.iron).lathe([[0.24, 0.24], [0.06, 0.42], [0.02, 0.6]], x, y, z, 5, true); }
    p.ink(WOOD).rod(RIBS.x + 1, TOP + 0.6, RIBS.z, RIBS.x + 1, TOP + 3.1, RIBS.z, 0.05);
  }
};
