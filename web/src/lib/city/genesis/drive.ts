import { PAD, RESIDENCES, type Residence } from "./index";

/**
 * The lines of Genesis Heights: Founder's Drive, the private drive to the palace, a driveway for
 * every home and the places where you can stop and look. Nothing here knows about the rest of the
 * city, so the road network, the ground and the drawing all read it.
 *
 * A new home needs no work here. Its driveway is found from its position and its gate.
 */
const { abs, atan2, ceil, cos, floor, hypot, max, min, PI, sin } = Math;
/** A point on the middle of a road. `bank` is how much the surface rises for each step to the left. */
export type Station = { x: number; z: number; y: number; bank: number };
type Pin = [x: number, z: number, radius: number];
type Flat = [x: number, z: number][];

/** Height of Chinar road where Founder's Drive leaves it, of the palace gates, and of the forecourt. */
export const FOOT_Y = 5.92, GATE_Y = 173, COURT_Y = 194;
/** How much Chinar road climbs across the mouth of Founder's Drive. The first steps of the drive lie on its slope. */
const FOOT_BANK = -0.045;
/** Corners of the line, from Chinar road up. Each is rounded with its radius, then the whole line is eased. */
const PINS: Pin[] = [
  [1722, -12.2, 0], [1722, -46, 50], [1738, -100, 90], [1740, -170, 90], [1758, -232, 110], [1788, -294, 90],
  [1806, -368, 27], [1864, -368, 28], [1868, -286, 110], [1854, -216, 110], [1850, -150, 100], [1860, -96, 80],
  [1874, -35, 28], [1932, -35, 28], [1936, -96, 90], [1958, -150, 110], [1962, -214, 110], [1986, -284, 90],
  [2002, -376, 36], [2078, -376, 36], [2096, -286, 90], [2084, -206, 120], [2102, -130, 120], [2100, -50, 120], [2114, 24, 110],
  [2122, 84, 80], [2170, 148, 80], [2222, 186, 90], [2280, 196, 60],
];
/** The private drive: from the gates round the shoulder of the hill to the forecourt. */
const PRIVATE: Pin[] = [
  [2280, 196, 0], [2340, 186, 60], [2368, 116, 70], [2358, 0, 36], [2294, 0, 0],
];

/** Straight runs joined by arcs, as points about two apart. */
function rounded(pins: Pin[]) {
  const out: Flat = [[pins[0]![0], pins[0]![1]]];
  const walk = (x: number, z: number) => {
    const [a, b] = out[out.length - 1]!, l = hypot(x - a, z - b), n = max(1, Math.round(l / 2));
    if (l > 0.01) for (let i = 1; i <= n; i++) out.push([a + ((x - a) * i) / n, b + ((z - b) * i) / n]);
  };
  for (let i = 1; i < pins.length - 1; i++) {
    const [ax, az] = pins[i - 1]!, [bx, bz, want] = pins[i]!, [cx, cz] = pins[i + 1]!, l1 = hypot(bx - ax, bz - az), l2 = hypot(cx - bx, cz - bz);
    const ux = (ax - bx) / l1, uz = (az - bz) / l1, vx = (cx - bx) / l2, vz = (cz - bz) / l2, half = Math.acos(max(-1, min(1, ux * vx + uz * vz))) / 2;
    if (half > PI / 2 - 0.01) { walk(bx, bz); continue; }
    const reach = min(want / Math.tan(half), l1 * 0.5, l2 * 0.5), r = reach * Math.tan(half), mx = ux + vx, mz = uz + vz, d = r / sin(half) / hypot(mx, mz), ox = bx + mx * d, oz = bz + mz * d;
    walk(bx + ux * reach, bz + uz * reach);
    const a0 = atan2(bz + uz * reach - oz, bx + ux * reach - ox), a1 = atan2(bz + vz * reach - oz, bx + vx * reach - ox), sweep = ((a1 - a0 + 3 * PI) % (2 * PI)) - PI, n = max(2, ceil((abs(sweep) * r) / 2));
    for (let k = 1; k <= n; k++) out.push([ox + r * cos(a0 + (sweep * k) / n), oz + r * sin(a0 + (sweep * k) / n)]);
  }
  walk(pins[pins.length - 1]![0], pins[pins.length - 1]![1]);
  return out;
}
/** Points the same distance apart along a line. */
function even(line: Flat, step: number) {
  const at = [0], out: Flat = [];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1]! + hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  const L = at[at.length - 1]!, n = Math.round(L / step);
  for (let k = 0, i = 1; k <= n; k++) {
    const s = (L * k) / n;
    while (i < at.length - 1 && at[i]! < s) i++;
    const t = (s - at[i - 1]!) / (at[i]! - at[i - 1]! || 1), a = line[i - 1]!, b = line[i]!;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}
/** Eases every bend in and out, so the wheel is never turned in one jerk. The ends stay where they are. */
function eased(line: Flat, reach: number, times: number) {
  for (let t = 0; t < times; t++) line = line.map(([x, z], i) => {
    const r = min(reach, i, line.length - 1 - i);
    if (!r) return [x, z];
    let a = 0, b = 0;
    for (let k = -r; k <= r; k++) { a += line[i + k]![0]; b += line[i + k]![1]; }
    return [a / (2 * r + 1), b / (2 * r + 1)];
  });
  return line;
}
const mean = (l: number[], r: number) => l.map((_, i) => { let a = 0, n = 0; for (let k = max(0, i - r); k <= min(l.length - 1, i + r); k++) { a += l[k]!; n++; } return a / n; });
const ramp = (from: number, to: number, v: number) => { const t = max(0, min(1, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
/** The finished line, with a point every `step` or so. Tight bends climb less than the open road and lean inwards. The first and the last `level` units are flat. */
function survey(pins: Pin[], step: number, y0: number, y1: number, level: [first: number, last: number], ease: number, foot = 0): Station[] {
  const fine = even(eased(even(rounded(pins), 2), 6, 3), 2), n = fine.length, L = (n - 1) * 2;
  const turn = fine.map((b, i) => { const a = fine[max(0, i - 2)]!, c = fine[min(n - 1, i + 2)]!, u = atan2(b[1] - a[1], b[0] - a[0]), v = atan2(c[1] - b[1], c[0] - b[0]); return i && i < n - 1 ? (((v - u + 3 * PI) % (2 * PI)) - PI) / 4 : 0; });
  const grade = mean(mean(turn.map((k) => 1 - ease * min(1, abs(k) * 27)), 9), 9).map((g, i) => g * ramp(level[0], level[0] + 26, i * 2) * ramp(level[1], level[1] + 26, L - i * 2));
  const lean = mean(mean(turn.map((k, i) => max(-0.06, min(0.06, k * 1.9)) * min(1, (i * 2) / 40, (L - i * 2) / 40)), 7), 7).map((k, i) => k + foot * (1 - ramp(9, 34, i * 2)));
  const up = (y1 - y0) / grade.reduce((a, g, i) => (i ? a + g : 0), 0), y = [y0];
  for (let i = 1; i < n; i++) y.push(y[i - 1]! + grade[i]! * up);
  const m = Math.round(L / step), mix = (l: number[], i: number, t: number) => l[i]! + (l[i + 1]! - l[i]!) * t;
  return Array.from({ length: m + 1 }, (_, k) => { const f = min(n - 1.0001, (k * (n - 1)) / m), i = floor(f), t = f - i, a = fine[i]!, b = fine[i + 1]!; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: mix(y, i, t), bank: mix(lean, i, t) }; });
}
export const FOUNDERS = survey(PINS, 7, FOOT_Y, GATE_Y, [9, 24], 0.32, FOOT_BANK);
export const PALACE_DRIVE = survey(PRIVATE, 7, GATE_Y, COURT_Y, [24, 8], 0.2);
/** Half widths: Founder's Drive, the private drive, a driveway. */
export const HALF = { road: 7, avenue: 6, drive: 4 } as const;
/** Level ground on both sides of the two roads: gutter and wall on one, footpath and parapet on the other. */
export const SHOULDER = 3.4;

/** The place on a line nearest to a point: distance, distance along it, height there, side (left is positive), and the way it runs. */
export function along(line: Station[], x: number, z: number) {
  let best = { d: Infinity, s: 0, y: 0, x: 0, z: 0, dx: 1, dz: 0, bank: 0, side: 1, grade: 0 }, s = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!, dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz), t = max(0, min(1, ((x - a.x) * dx + (z - a.z) * dz) / (l * l))), px = a.x + dx * t, pz = a.z + dz * t, d = hypot(x - px, z - pz);
    if (d < best.d) best = { d, s: s + l * t, y: a.y + (b.y - a.y) * t, x: px, z: pz, dx: dx / l, dz: dz / l, bank: a.bank + (b.bank - a.bank) * t, side: (x - px) * dz - (z - pz) * dx < 0 ? -1 : 1, grade: (b.y - a.y) / l };
    s += l;
  }
  return best;
}
/** A point `s` along a line and `offset` to its left, with the way the line runs there. */
export function station(line: Station[], s: number, offset = 0) {
  let i = 1, from = 0;
  for (; i < line.length - 1; i++) { const l = hypot(line[i]!.x - line[i - 1]!.x, line[i]!.z - line[i - 1]!.z); if (from + l >= s) break; from += l; }
  const a = line[i - 1]!, b = line[i]!, l = hypot(b.x - a.x, b.z - a.z), t = max(0, min(1, (s - from) / l)), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, bank = a.bank + (b.bank - a.bank) * t;
  return { x: a.x + (b.x - a.x) * t + dz * offset, z: a.z + (b.z - a.z) * t - dx * offset, y: a.y + (b.y - a.y) * t + bank * offset, dx, dz, bank, grade: (b.y - a.y) / l };
}
export const lengthOf = (line: Station[]) => line.reduce((s, p, i) => (i ? s + hypot(p.x - line[i - 1]!.x, p.z - line[i - 1]!.z) : 0), 0);
/** A point in a home's own coordinates, out in the world. */
const own = (r: Residence, u: number, v: number): [number, number] => [r.x + cos(r.yaw) * u + sin(r.yaw) * v, r.z - sin(r.yaw) * u + cos(r.yaw) * v];

/** The driveway of each home, from the edge of Founder's Drive to the front of its pad. It leaves the road with the slope of the road and arrives level. */
export const DRIVES = RESIDENCES.filter((r) => r.tier !== "palace").map((r) => {
  const front = PAD[r.tier][1], [gx, gz] = own(r, r.gate, front), road = along(FOUNDERS, gx, gz), e = station(FOUNDERS, road.s, road.side * HALF.road), [ix, iz] = own(r, r.gate, front - 2);
  const out = [gx - e.x, gz - e.z], l = hypot(out[0]!, out[1]!), n = max(3, Math.round(l / 3)), points: Station[] = [];
  // Seen from the driveway, the road runs across. Its climb becomes the bank of the first few steps.
  const lean = e.grade * ((e.dx * out[1]! - e.dz * out[0]!) / l);
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = t < 0.2 ? (t * t) / 0.32 : t > 0.8 ? 1 - ((1 - t) * (1 - t)) / 0.32 : 0.125 + (t - 0.2) * 1.25;
    points.push({ x: e.x + out[0]! * t, z: e.z + out[1]! * t, y: e.y + (r.y - e.y) * k, bank: lean * max(0, 1 - t * 1.4) });
  }
  points.push({ x: ix, z: iz, y: r.y, bank: 0 });
  return { home: r, s: road.s, side: road.side, points };
});

/** A place to stop beside the road, `half` long each way and `deep` from the edge of the road. Positive sides lie to the left on the way up. */
export type Bay = { name: string; s: number; side: 1 | -1; half: number; deep: number };
export const BAYS: Bay[] = [
  { name: "pond", s: 318, side: 1, half: 17, deep: 13 },
  { name: "city", s: 744, side: -1, half: 20, deep: 15 },
  { name: "falls", s: 1156, side: 1, half: 17, deep: 13 },
];
/** The round court in front of the palace gates, where visitors turn. */
export const COURT = (() => { const p = station(FOUNDERS, lengthOf(FOUNDERS)); return { x: p.x, z: p.z, y: GATE_Y, r: 24 }; })();
/** How far into the private drive the gatehouse stands, just past the court. */
export const GATEHOUSE = 34;
/** The gatehouse of the palace. Its front looks at whoever comes up the road, and the drive runs along its z axis. */
export const GATES = (() => { const p = station(PALACE_DRIVE, GATEHOUSE); return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), yaw: +atan2(-p.dx, -p.dz).toFixed(4) }; })();
