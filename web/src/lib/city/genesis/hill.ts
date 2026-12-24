import { CURVED_CORRIDORS } from "../roadNetwork";
import { along, BAYS, COURT, DRIVES, FOUNDERS, HALF, PALACE_DRIVE, SHOULDER, station, type Station } from "./drive";
import { PAD, RESIDENCES } from "./index";

/**
 * The ground of Genesis Heights. The hill is one smooth surface drawn through the
 * road, the plots and a few points that shape its spurs, its saddle and its foot.
 * On top of that lie ribs and hollows. Roads and plots are then cut level, and the
 * ground between them never climbs or drops faster than it has to.
 */
const { abs, atan2, cos, floor, hypot, log, max, min, sin } = Math;
const smooth = (a: number, b: number, v: number) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
type Noise = (x: number, z: number, scale: number) => number;

/** Something level: a strip of road from a to b, or a plot. */
type Strip = { ax: number; az: number; ay: number; ab: number; dx: number; dz: number; l: number; rise: number; lean: number; hw: number };
type Plate = { x: number; z: number; y: number; c: number; s: number; w: number; d: number };

const strips = (line: Station[], hw: number): Strip[] => line.slice(1).map((b, i) => { const a = line[i]!, l = hypot(b.x - a.x, b.z - a.z); return { ax: a.x, az: a.z, ay: a.y, ab: a.bank, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, l, rise: b.y - a.y, lean: b.bank - a.bank, hw }; });
const chinar = CURVED_CORRIDORS.find((c) => c.id === "chinar")!.points.filter((p) => p.x > 1590 && p.z < 460).map((p) => ({ x: p.x, z: p.z, y: p.y - 0.45, bank: 0 }));
/** The middle of each stopping place, as a strip of its own. */
const bays = BAYS.map((b) => Array.from({ length: 9 }, (_, i): Station => { const p = station(FOUNDERS, b.s - b.half + (i / 8) * 2 * b.half, b.side * (HALF.road + b.deep / 2)), e = station(FOUNDERS, b.s - b.half + (i / 8) * 2 * b.half, b.side * HALF.road); return { x: p.x, z: p.z, y: e.y, bank: 0 }; }));
const LANES: Strip[] = [
  ...strips(FOUNDERS, HALF.road + SHOULDER), ...strips(PALACE_DRIVE, HALF.avenue + SHOULDER), ...DRIVES.flatMap((d) => strips(d.points, HALF.drive + 1.2)),
  ...bays.flatMap((b, i) => strips(b, BAYS[i]!.deep / 2 + 1.2)),
  { ax: COURT.x, az: COURT.z, ay: COURT.y, ab: 0, dx: 1, dz: 0, l: 0.01, rise: 0, lean: 0, hw: COURT.r + 1.5 },
];
const PLOTS: Plate[] = RESIDENCES.map((r) => ({ x: r.x, z: r.z, y: r.y, c: cos(r.yaw), s: sin(r.yaw), w: PAD[r.tier][0], d: PAD[r.tier][1] }));
/** The gardens at the foot of the drive: x, z, height, turn, half width, half depth. */
export const GARDENS = [[1756.5, -36, 7.1, -1.16, 13, 7.5], [1702.5, -36.5, 5.35, 0.5, 7, 6]] as const;
const PLATES: Plate[] = [...PLOTS, ...GARDENS.map(([x, z, y, yaw, w, d]) => ({ x, z, y, c: cos(yaw), s: sin(yaw), w, d }))];
/** The great wall of the palace and its falls stand on the slope below the garden, down to z -97 in the palace's own coordinates. */
const WALL: Plate = (() => { const p = PLOTS[RESIDENCES.findIndex((r) => r.tier === "palace")]!, m = (p.d + 97) / 2; return { ...p, x: p.x - p.s * m, z: p.z - p.c * m, w: 66, d: (97 - p.d) / 2 }; })();
/** The road the hill comes down to. It has its own ground already. */
const FOOT = strips(chinar, 11);

/** Distance to a strip beyond its edge, and the height of its surface at the nearest place. */
function reach(p: Strip, x: number, z: number) {
  const u = x - p.ax, v = z - p.az, t = max(0, min(p.l, u * p.dx + v * p.dz)), q = u * p.dz - v * p.dx, d = hypot(u - p.dx * t, v - p.dz * t), k = t / p.l;
  return [d - p.hw, p.ay + p.rise * k + (p.ab + p.lean * k) * max(-p.hw, min(p.hw, q))] as const;
}
const beyond = (p: Plate, x: number, z: number) => { const u = x - p.x, v = z - p.z; return hypot(max(0, abs(p.c * u - p.s * v) - p.w), max(0, abs(p.s * u + p.c * v) - p.d)); };

/** The outline of the ground that is shaped here. At this line the old land takes over. */
const EDGE: [number, number][] = [[1632, -16], [1630, -300], [1776, -322], [1792, -470], [1950, -566], [2240, -640], [2580, -520], [2690, -200], [2620, 130], [2470, 400], [2190, 420], [1985, 350], [1957, 300], [1962, 208], [1934, 118], [1896, 66], [1840, 26], [1745, -10]];
/** How far inside that line a point lies. */
function inside(x: number, z: number) {
  let d = Infinity, odd = false;
  for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) {
    const [ax, az] = EDGE[i]!, [bx, bz] = EDGE[j]!, dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    d = min(d, hypot(ax + dx * t - x, az + dz * t - z));
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd ? d : -d;
}

/** The beck that divides the hill from the mountain and fills the pond: x, z, height of the bed, half its width. */
export const BECK: readonly (readonly [number, number, number, number])[] = [
  [2066, -552, 244, 2.2], [2055, -532, 230, 2.4], [2045, -510, 215, 2.8], [2038, -494, 200, 3.6], [2037, -486, 194, 4.2], [2037, -468, 146, 5.4], [2037, -462, 142, 5.8], [2037, -450, 113, 6.6],
  [2037, -441, 111.4, 9], [2033, -433, 111.2, 9], [2024, -428.5, 110.4, 6.4], [2010, -426.5, 102, 5], [1994, -424, 93, 4.4], [1962, -422, 80, 4], [1930, -421, 62, 4], [1900, -418, 46, 4],
  [1872, -413, 33, 4], [1846, -409, 20, 4.4], [1822, -406, 9, 4.8], [1800, -403, 1.5, 5.4], [1778, -398, -5, 7], [1758, -392, -9, 9],
];
/** Where the two falls face the look-out: entries of the list above, from the lip to the foot. */
export const FALLS = [[4, 5], [6, 7]] as const;
/** How far a point is from the edge of the beck, and how high its bank may stand there. */
export function beckHere(x: number, z: number) {
  let out = Infinity, bed = 0, bank = Infinity;
  if (x < 1740 || x > 2190 || z < -560 || z > -330) return { out, bed, bank };
  for (let i = 1; i < BECK.length; i++) {
    const [ax, az, ay, ar] = BECK[i - 1]!, [bx, bz, by, br] = BECK[i]!, dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = hypot(ax + dx * t - x, az + dz * t - z) - ar - (br - ar) * t, y = ay + (by - ay) * t;
    if (d < out) { out = d; bed = y; }
    // Steeper the further up, so the cut never spreads over the whole hillside.
    if (i > FALLS[1][1]) bank = min(bank, y + 0.62 * max(0, d) + 0.024 * max(0, d) ** 2);
  }
  // Between the look-out and the pool lies an open meadow, so the water can be seen from the road.
  if (z > -436 && z < -398) bank = min(bank, 110.9 + 0.55 * max(0, abs(x - 2050 - (z + 394) * 0.27) - 11));
  // On the cliff every height has its own cut, so the pool below does not eat into the rock behind the falls.
  if (z < -444) {
    let i = 1;
    while (i < FALLS[1][1] && BECK[i]![1] < z) i++;
    const [ax, az, ay, ar] = BECK[i - 1]!, [bx, bz, by, br] = BECK[i]!, t = max(0, min(1, (z - az) / (bz - az))), d = max(0, abs(x - ax - (bx - ax) * t) - ar - (br - ar) * t);
    bank = min(ay + (by - ay) * t + 0.62 * d + 0.024 * d * d, bank + 90 * smooth(30, 8, d) * smooth(-444, -450, z));
  }
  return { out, bed, bank };
}

/** Points that shape the hill where neither road nor plot does: x, z, height. */
const PEGS: [number, number, number][] = [
  // The foot, from the pond round to Chinar road.
  [1650, -60, 6], [1648, -140, 8], [1650, -220, 10], [1664, -290, 5], [1746, -300, 12], [1700, -30, 6.5], [1770, -30, 13], [1810, 0, 14], [1846, 10, 17], [1884, 30, 26], [1912, 40, 40],
  // Under the terraces that look at the city.
  [1960, 20, 74], [1990, 60, 78], [2010, 110, 74], [2030, 170, 78], [1980, 130, 38], [1990, 220, 36], [2050, 240, 70],
  // The south flank down to the fields.
  [2110, 262, 88], [2170, 290, 78], [2250, 290, 98], [2330, 280, 108], [2400, 240, 122], [2060, 320, 30], [2140, 350, 38], [2230, 360, 52], [2330, 350, 74], [2420, 320, 78], [2000, 300, 20],
  // The back of the summit falls to a saddle, and the mountain rises behind it.
  [2420, 160, 148], [2430, 80, 160], [2430, 0, 164], [2400, -70, 162], [2320, -90, 172], [2230, -122, 168], [2200, -150, 150], [2290, -160, 158], [2380, -150, 164], [2470, -90, 176], [2500, 40, 170], [2520, 140, 140],
  [2230, -230, 158], [2310, -240, 184], [2400, -240, 212], [2490, -200, 216], [2180, -260, 142], [2150, -320, 142], [2220, -320, 192], [2300, -330, 246], [2390, -340, 288], [2480, -320, 306],
  [2130, -390, 152], [2180, -420, 212], [2260, -430, 296], [2360, -450, 360], [2470, -440, 400], [2100, -430, 168], [2046, -409, 110.6], [2064, -414, 116], [2010, -404, 104], [2080, -500, 218], [2010, -480, 190], [1950, -480, 164], [1890, -470, 112], [1840, -455, 58],
  [1960, -396, 86], [1900, -392, 56], [1850, -396, 32], [1812, -388, 14],
  // Spurs and hollows between the bends.
  [1905, -300, 72], [1890, -210, 66], [1980, -110, 96], [1962, -40, 82], [2012, -330, 104], [2050, -310, 112], [2140, -110, 152], [2136, -40, 162], [2146, 30, 166], [2180, 112, 180],
];
type Sheet = { at: Float64Array; w: Float64Array; n: number };
let sheet: Sheet | null = null;
/** A thin sheet bent through every known point. */
function bend(): Sheet {
  const pts: [number, number, number][] = [...PEGS];
  const every = (line: Station[], step: number) => { for (let i = 0; i < line.length; i += step) pts.push([line[i]!.x, line[i]!.z, line[i]!.y - 0.4]); };
  every(FOUNDERS, 6);
  every(PALACE_DRIVE, 6);
  for (const p of PLATES) for (const [u, v] of [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]] as const) pts.push([p.x + p.c * u * p.w + p.s * v * p.d, p.z - p.s * u * p.w + p.c * v * p.d, p.y]);
  const n = pts.length, N = n + 3, A = Array.from({ length: N }, () => new Float64Array(N + 1));
  for (let i = 0; i < n; i++) {
    const [x, z, y] = pts[i]!;
    for (let j = 0; j < n; j++) { const r = ((x - pts[j]![0]) ** 2 + (z - pts[j]![1]) ** 2) / 1e4; A[i]![j] = r > 0 ? r * log(r) : 0.04; }
    A[i]![n] = A[n]![i] = 1; A[i]![n + 1] = A[n + 1]![i] = (x - 2000) / 100; A[i]![n + 2] = A[n + 2]![i] = z / 100; A[i]![N] = y;
  }
  for (let c = 0; c < N; c++) {
    let best = c;
    for (let r = c + 1; r < N; r++) if (abs(A[r]![c]!) > abs(A[best]![c]!)) best = r;
    [A[c], A[best]] = [A[best]!, A[c]!];
    for (let r = c + 1; r < N; r++) { const f = A[r]![c]! / A[c]![c]!; if (f) for (let k = c; k <= N; k++) A[r]![k]! -= f * A[c]![k]!; }
  }
  const w = new Float64Array(N);
  for (let r = N - 1; r >= 0; r--) { let v = A[r]![N]!; for (let k = r + 1; k < N; k++) v -= A[r]![k]! * w[k]!; w[r] = v / A[r]![r]!; }
  return { at: Float64Array.from(pts.flatMap(([x, z]) => [x, z])), w, n };
}
function sheetAt(x: number, z: number) {
  const { at, w, n } = (sheet ??= bend());
  let y = w[n]! + (w[n + 1]! * (x - 2000)) / 100 + (w[n + 2]! * z) / 100;
  for (let i = 0; i < n; i++) { const r = ((x - at[i * 2]!) ** 2 + (z - at[i * 2 + 1]!) ** 2) / 1e4; if (r > 0) y += w[i]! * r * log(r); }
  return y;
}

/** Spacing of the ground grid on the hill. */
const GRID = 6, key = (x: number, z: number) => Math.round(x / GRID) * 4096 + Math.round(z / GRID);
let level: Map<number, number> | null = null;
/** Distance from a point to the six triangles round a point of the grid, seen from that point. */
function toCorner(u: number, v: number) {
  const g = GRID, ring = [[g, 0], [g, g], [0, g], [-g, 0], [-g, -g], [0, -g]] as const;
  let d = Infinity, within = true;
  for (let i = 0; i < 6; i++) {
    const [ax, az] = ring[i]!, [bx, bz] = ring[(i + 1) % 6]!, dx = bx - ax, dz = bz - az;
    if (dx * (v - az) - dz * (u - ax) < 0) within = false;
    const t = max(0, min(1, ((u - ax) * dx + (v - az) * dz) / (dx * dx + dz * dz)));
    d = min(d, hypot(ax + dx * t - u, az + dz * t - v));
  }
  return within ? 0 : d;
}
/** Every point of the grid whose triangles touch a road or a plot, with the height it must have. */
function flats() {
  const road = new Map<number, [d: number, y: number]>(), plot = new Map<number, number>();
  for (const p of LANES) for (let t = 0; t <= p.l + 0.01; t += 1.5) {
    const x = p.ax + p.dx * t, z = p.az + p.dz * t, k = p.l > 1 ? t / p.l : 0, R = p.hw + GRID * 1.5;
    for (let i = Math.ceil((x - R) / GRID); i * GRID <= x + R; i++) for (let j = Math.ceil((z - R) / GRID); j * GRID <= z + R; j++) {
      const X = i * GRID, Z = j * GRID;
      if (toCorner(x - X, z - Z) > p.hw) continue;
      const d = hypot(X - x, Z - z), id = key(X, Z), old = road.get(id);
      if (old && old[0] <= d) continue;
      // The point lies on the plane of the road, so no triangle can cut through the surface.
      const q = (X - p.ax) * p.dz - (Z - p.az) * p.dx, s = (X - p.ax) * p.dx + (Z - p.az) * p.dz;
      road.set(id, [d, p.ay + (p.l > 1 ? (p.rise * s) / p.l : 0) + (p.ab + p.lean * k) * q - 0.42]);
    }
  }
  for (const p of PLATES) {
    const R = hypot(p.w, p.d) + 12, w = p.w + 1.5, d = p.d + 1.5;
    for (let i = Math.ceil((p.x - R) / GRID); i * GRID <= p.x + R; i++) for (let j = Math.ceil((p.z - R) / GRID); j * GRID <= p.z + R; j++) {
      const u = i * GRID - p.x, v = j * GRID - p.z, a = p.c * u - p.s * v, b = p.s * u + p.c * v;
      // Reach of the six triangles along the two axes of the plot.
      const g = GRID, ha = max(abs(g * p.c), abs(g * p.s), abs(g * (p.c - p.s))), hb = max(abs(g * p.s), abs(g * p.c), abs(g * (p.s + p.c)));
      if (abs(a) >= w + ha || abs(b) >= d + hb) continue;
      // Close to Chinar road the ground stays under the road.
      let y = p.y - 0.03;
      for (const q of FOOT) { const [near, level] = reach(q, i * GRID, j * GRID); if (near < 1) y = min(y, level); }
      plot.set(key(i * GRID, j * GRID), y);
    }
  }
  const all = new Map<number, number>(plot);
  for (const [id, [, y]] of road) { const o = all.get(id); all.set(id, o === undefined ? y : min(o, y)); }
  return all;
}

/** The new height of the land. `h` is the land as it was. */
export function heights(x: number, z: number, h: number, noise: Noise) {
  if (x < 1630 || x > 2690 || z < -640 || z > 420) return h;
  const deep = inside(x, z);
  if (deep <= 0) return h;
  if (x % GRID === 0 && z % GRID === 0) { const y = (level ??= flats()).get(key(x, z)); if (y !== undefined) return y; }
  // The nearest level thing, and the two that hold the ground down and up the hardest.
  let near = Infinity, low = -Infinity, lowY = 0, lowD = 0, top = Infinity, topY = 0, topD = 0;
  const hold = (d: number, y: number) => {
    const e = max(0, d - 0.8);
    near = min(near, d);
    if (y - e > low) { low = y - e; lowY = y; lowD = e; }
    if (y + e < top) { top = y + e; topY = y; topD = e; }
  };
  for (const p of LANES) { const [d, y] = reach(p, x, z); hold(d, y - 0.42); }
  for (const p of PLATES) hold(beyond(p, x, z) - 1.5, p.y);
  let y = sheetAt(x, z);
  // Spurs and hollows run down from the summit, and rock ribs break through the grass.
  const free = smooth(3, 46, near), a = atan2(z, x - 2230), r = hypot(z, x - 2230), rib = 1 - abs(noise(a * 330 + 4000, r * 0.34, 58)) * 4, rough = noise(x, z, 37);
  y += free * (8.5 * rib * smooth(60, 190, r) + 6 * rough + 3 * noise(x, z, 17));
  y = h + (y - h) * smooth(0, 78, deep);
  const beck = beckHere(x, z);
  if (beck.bank < y) y = beck.bank;
  for (const p of FOOT) { const [d, q] = reach(p, x, z); hold(d, q); }
  if (low > top) return topY + ((lowY - topY) * topD) / (topD + lowD || 1);
  return max(low, min(top, y));
}

/** Height of the paving where you can stand on the hill away from the road: plots, stopping places and the court. Null elsewhere. */
export function terraceAt(x: number, z: number): number | null {
  if (x < 1660 || x > 2320 || z < -420 || z > 250) return null;
  for (const p of PLATES) if (beyond(p, x, z) === 0) return p.y;
  if (hypot(x - COURT.x, z - COURT.z) < COURT.r) return COURT.y;
  for (const b of BAYS) {
    const m = station(FOUNDERS, b.s, b.side * HALF.road);
    if (hypot(x - m.x, z - m.z) > b.half + b.deep + 12) continue;
    const p = along(FOUNDERS, x, z);
    if (p.side === b.side && p.d > HALF.road && p.d < HALF.road + b.deep && abs(p.s - b.s) < b.half) return p.y + p.bank * p.side * HALF.road;
  }
  return null;
}
/**
 * How high anything may grow here, so that every home keeps its view of the city and the city keeps its
 * view of the palace. Infinity where nothing is in the way.
 */
export function openView(x: number, z: number) {
  let top = Infinity;
  if (x < 1600 || x > 2360 || z < -460 || z > 320) return top;
  // From the third look-out you see both falls.
  if (z < -393 && z > -456 && abs(x - 2051 - (z + 394) * 0.25) < 17) top = 114;
  for (const [i, p] of PLOTS.entries()) {
    const u = x - p.x, v = z - p.z, a = abs(p.c * u - p.s * v), b = p.s * u + p.c * v, out = (RESIDENCES[i]!.view === "back" ? -b : b) - p.d;
    // The road bends round Windcatcher House, so drivers see it from both sides, not only from straight ahead.
    if (RESIDENCES[i]!.key === "wind" && b > 4 && b < 46 && a < p.w + b * 1.2) top = min(top, p.y + 1.4);
    if (out <= 0 || a >= p.w + 3 + out * 0.12) continue;
    // Below the palace the city must see the great wall and the falls, not only the roofs.
    if (RESIDENCES[i]!.tier === "palace") { if (out < 130) top = min(top, p.y - 31 - out * 0.06); }
    else if (out < 95) top = min(top, p.y + 1.4 - out * 0.04);
  }
  return top;
}
/** Free distance to the nearest plot, driveway, stopping place or road on the hill. Nothing wild grows closer than a few steps. */
export function clearOf(x: number, z: number) {
  if (x < 1630 || x > 2440 || z < -460 || z > 300) return Infinity;
  let d = Infinity;
  for (const p of PLATES) d = min(d, beyond(p, x, z));
  for (const p of LANES) d = min(d, reach(p, x, z)[0]);
  return min(d, beyond(WALL, x, z));
}
/** True between the road and the front of a home. Trees would hide the house there. */
export const inFront = (x: number, z: number) => PLOTS.some((p, i) => {
  const u = x - p.x, v = z - p.z, out = p.s * u + p.c * v - p.d;
  return RESIDENCES[i]!.tier !== "palace" && out > 0 && out < 14 && abs(p.c * u - p.s * v) < p.w * 0.86;
});
/** Distance to the nearest home. */
export const homeNear = (x: number, z: number) => PLOTS.reduce((d, p) => min(d, beyond(p, x, z)), Infinity);
