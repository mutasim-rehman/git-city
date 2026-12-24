/**
 * How streets meet. Every road used to be drawn as its own strip, so at a crossing
 * one simply lay on top of the other. Here each pair of roads that touch gets
 * rounded corners, paint that stops at the mouth, and one shared surface.
 */
import { ROUNDABOUTS, CURVED_CORRIDORS } from "./roadNetwork";
import { harbors, pass } from "./relief";
import { cityRoads } from "./sound";

const { abs, sign, hypot, min, max, floor, ceil, cos, sin, PI } = Math;
export type Spot = [x: number, y: number, z: number];
export type Span = [from: number, to: number];
/** "estate" roads belong to Genesis Heights and are drawn in ink/build/genesis/road.ts. */
export type Surface = "city" | "country" | "dirt" | "estate";

export interface Street {
  id: string;
  index: number;
  hw: number;
  surface: Surface;
  /** Height of the finished surface above the points. */
  top: number;
  ring: boolean;
  pts: Spot[];
  /** Sideways unit vector at every point; positive offsets follow it. */
  side: [number, number][];
  at: number[];
  length: number;
  /** Rise of the surface for each step towards positive offsets, at every point. Missing where the road is flat across. */
  bank?: number[];
  /** Lengths of kerb taken up by corners, for each side of the road. */
  mouths: { "-1": Span[]; "1": Span[] };
}
export interface Corner {
  a: Street;
  b: Street;
  /** Start of the curve on the first road, the sharp corner, end on the second. */
  from: Spot;
  tip: Spot;
  to: Spot;
}
/** One road leaving a crossing. */
export interface Arm {
  street: Street;
  s0: number;
  way: 1 | -1;
  /** Distance from the crossing at which the road has its full straight edges again. */
  mouth: number;
}
export interface Crossing {
  x: number;
  z: number;
  y: number;
  arms: Arm[];
}

function street(id: string, pts: Spot[], hw: number, surface: Surface, top: number, flip = 1, ring = false): Street {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
  const n = pts.length;
  const side = pts.map((_, i): [number, number] => {
    const a = ring ? pts[(i - 1 + n - 1) % (n - 1)] : pts[max(0, i - 1)],
      b = ring ? pts[(i + 1) % (n - 1)] : pts[min(n - 1, i + 1)];
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = hypot(dx, dz) || 1;
    return [(flip * dz) / l, (-flip * dx) / l];
  });
  return { id, index: 0, hw, surface, top, ring, pts, side, at, length: at[n - 1], mouths: { "-1": [], "1": [] } };
}

/** Point on a road, `offset` metres to its side. */
export function spot(r: Street, s: number, offset = 0, lift = r.top): Spot {
  if (r.ring) s = ((s % r.length) + r.length) % r.length;
  let i = 1;
  while (i < r.at.length - 1 && r.at[i] < s) i++;
  const t = (s - r.at[i - 1]) / (r.at[i] - r.at[i - 1] || 1),
    a = r.pts[i - 1],
    b = r.pts[i],
    n = r.side[i - 1],
    m = r.side[i];
  return [
    a[0] + n[0] * offset + (b[0] + m[0] * offset - a[0] - n[0] * offset) * t,
    a[1] + (b[1] - a[1]) * t + lift + (r.bank ? (r.bank[i - 1] + (r.bank[i] - r.bank[i - 1]) * t) * max(-r.hw, min(r.hw, offset)) : 0),
    a[2] + n[1] * offset + (b[2] + m[1] * offset - a[2] - n[1] * offset) * t,
  ];
}
function heading(r: Street, s: number, way: number): [number, number] {
  const a = spot(r, s - (way < 0 ? 4 : 0)),
    b = spot(r, s + (way > 0 ? 4 : 0));
  const dx = (b[0] - a[0]) * way,
    dz = (b[2] - a[2]) * way,
    l = hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}

const CELL = 48;
class Network {
  streets: Street[] = [];
  corners: Corner[] = [];
  crossings: Crossing[] = [];
  private cells = new Map<number, [Street, number][]>();

  constructor() {
    const all: Street[] = [];
    for (const r of cityRoads())
      all.push(street(r.id, [[r.x1, 0, r.z1], [r.x2, 0, r.z2]], r.width / 2, "city", r.id.startsWith("span") ? 0.07 : 0.06));
    for (const { x, z, radius, roadWidth, id } of ROUNDABOUTS)
      all.push(street(id, Array.from({ length: 49 }, (_, i): Spot => [x + cos((i / 24) * PI) * radius, 0, z + sin((i / 24) * PI) * radius]), roadWidth / 2 + 0.6, "city", 0.074, 1, true));
    for (const { path, name } of harbors) all.push(street("pier " + name, path.map(({ x, z }): Spot => [x, 0, z]), 7, "city", 0.05));
    all.push(street("calder", pass.map(({ x, y, z }): Spot => [x, y, z]), 10, "country", 0.08, -1));
    for (const c of CURVED_CORRIDORS) {
      const dirt = c.roadClass === "dirt";
      const major = c.roadClass === "highway" || c.roadClass === "arterial";
      const r = street(c.id, c.points.map(({ x, y, z }): Spot => [x, y, z]), c.width / 2, dirt ? "dirt" : c.estate ? "estate" : "country", dirt ? 0.045 : major ? 0.12 : c.roadClass === "rural" ? 0.08 : 0.09);
      if (c.estate) r.bank = c.points.map((p) => p.bank ?? 0);
      all.push(r);
    }
    this.streets = all;
    all.forEach((r, i) => {
      r.index = i;
      for (let j = 1; j < r.pts.length; j++) {
        const [ax, , az] = r.pts[j - 1],
          [bx, , bz] = r.pts[j],
          pad = r.hw + 6;
        for (let u = floor((min(ax, bx) - pad) / CELL); u <= floor((max(ax, bx) + pad) / CELL); u++)
          for (let v = floor((min(az, bz) - pad) / CELL); v <= floor((max(az, bz) + pad) / CELL); v++) {
            const key = u * 4096 + v,
              list = this.cells.get(key);
            if (list) list.push([r, j]);
            else this.cells.set(key, [[r, j]]);
          }
      }
    });
    this.join();
  }

  /** Is a point on this stretch of carriageway? Road ends are cut square. */
  private on(r: Street, j: number, x: number, z: number, grow: number) {
    const [ax, , az] = r.pts[j - 1],
      [bx, , bz] = r.pts[j],
      dx = bx - ax,
      dz = bz - az,
      l = hypot(dx, dz) || 1;
    let t = ((x - ax) * dx + (z - az) * dz) / l;
    if (!r.ring && ((j === 1 && t < -grow - 0.02) || (j === r.pts.length - 1 && t > l + grow + 0.02))) return false;
    t = max(0, min(l, t));
    return hypot(x - ax - (dx / l) * t, z - az - (dz / l) * t) < r.hw + grow;
  }
  within(r: Street, x: number, z: number, grow = 0) {
    for (const [other, j] of this.cells.get(floor(x / CELL) * 4096 + floor(z / CELL)) ?? []) if (other === r && this.on(r, j, x, z, grow)) return true;
    return false;
  }
  /** The other road, if any, whose surface covers this point. */
  under(self: Street | null, x: number, z: number, grow = 0, ignore?: (r: Street) => boolean): Street | null {
    for (const [r, j] of this.cells.get(floor(x / CELL) * 4096 + floor(z / CELL)) ?? []) {
      if (r === self || ignore?.(r) || !this.on(r, j, x, z, grow)) continue;
      if (self && this.alongside(self, r, x, z) && (self.hw > r.hw || (self.hw === r.hw && self.index < r.index))) continue;
      return r;
    }
    return null;
  }
  /** Two roads that share one line, such as a bridge and the avenue it continues. */
  private alongside(a: Street, b: Street, x: number, z: number) {
    if (a.pts.length > 2 || b.pts.length > 2) return false;
    const flat = abs(a.side[0][0]) < 0.1,
      other = abs(b.side[0][0]) < 0.1;
    return flat === other && abs(flat ? a.pts[0][2] - b.pts[0][2] : a.pts[0][0] - b.pts[0][0]) < 3 && x === x && z === z;
  }
  /** Does this road end in the middle of the other one? */
  private endsOn(r: Street, main: Street) {
    if (r.ring) return false;
    return [r.pts[0], r.pts[r.pts.length - 1]].some(([x, , z]) => {
      const s = this.along(main, x, z);
      return s !== null && (main.ring || (s > main.hw + r.hw && s < main.length - main.hw - r.hw));
    });
  }
  /** Distance along a road nearest to a point on it. */
  private along(r: Street, x: number, z: number, grow = 1): number | null {
    let best = r.hw + grow,
      s: number | null = null;
    for (let j = 1; j < r.pts.length; j++) {
      const [ax, , az] = r.pts[j - 1],
        [bx, , bz] = r.pts[j],
        dx = bx - ax,
        dz = bz - az,
        l = hypot(dx, dz) || 1,
        t = max(0, min(l, ((x - ax) * dx + (z - az) * dz) / l)),
        d = hypot(x - ax - (dx / l) * t, z - az - (dz / l) * t);
      if (d < best) {
        best = d;
        s = r.at[j - 1] + t;
      }
    }
    return s;
  }

  private meet(a: Street, b: Street): [number, number, number, number][] {
    const out: [number, number, number, number][] = [];
    const note = (x: number, z: number) => {
      const s = this.along(a, x, z),
        t = this.along(b, x, z);
      if (s !== null && t !== null && !out.some((o) => hypot(o[0] - x, o[1] - z) < 24)) out.push([x, z, s, t]);
    };
    for (let i = 1; i < a.pts.length; i++)
      for (let j = 1; j < b.pts.length; j++) {
        const [ax, , az] = a.pts[i - 1],
          [bx, , bz] = a.pts[i],
          [cx, , cz] = b.pts[j - 1],
          [dx, , dz] = b.pts[j];
        const ux = bx - ax,
          uz = bz - az,
          vx = dx - cx,
          vz = dz - cz,
          den = ux * vz - uz * vx;
        if (abs(den) < 1e-6) continue;
        const t = ((cx - ax) * vz - (cz - az) * vx) / den,
          u = ((cx - ax) * uz - (cz - az) * ux) / den;
        if (t >= -1e-6 && t <= 1 + 1e-6 && u >= -1e-6 && u <= 1 + 1e-6) note(ax + ux * t, az + uz * t);
      }
    for (const [r, o] of [[a, b], [b, a]])
      if (!r.ring)
        for (const [x, , z] of [r.pts[0], r.pts[r.pts.length - 1]]) if (this.along(o, x, z) !== null) note(x, z);
    return out;
  }

  private join() {
    const box = this.streets.map((r) => [
      min(...r.pts.map((p) => p[0])) - r.hw - 2,
      max(...r.pts.map((p) => p[0])) + r.hw + 2,
      min(...r.pts.map((p) => p[2])) - r.hw - 2,
      max(...r.pts.map((p) => p[2])) + r.hw + 2,
    ]);
    const arm = (c: Crossing, r: Street, s0: number, way: 1 | -1, mouth: number) => {
      const old = c.arms.find((o) => o.street === r && o.way === way);
      if (old) old.mouth = max(old.mouth, mouth);
      else c.arms.push({ street: r, s0, way, mouth });
    };
    for (let i = 0; i < this.streets.length; i++)
      for (let j = i + 1; j < this.streets.length; j++) {
        const a = this.streets[i],
          b = this.streets[j];
        if (box[i][0] > box[j][1] || box[j][0] > box[i][1] || box[i][2] > box[j][3] || box[j][2] > box[i][3]) continue;
        for (const [x, z, sa, sb] of this.meet(a, b)) {
          let c = this.crossings.find((o) => hypot(o.x - x, o.z - z) < 14);
          if (!c) this.crossings.push((c = { x, z, y: spot(a, sa)[1], arms: [] }));
          for (const wa of [1, -1] as const)
            for (const wb of [1, -1] as const) this.corner(c, a, sa, wa, b, sb, wb, arm);
        }
      }
  }

  private corner(
    c: Crossing,
    a: Street,
    sa: number,
    wa: 1 | -1,
    b: Street,
    sb: number,
    wb: 1 | -1,
    arm: (c: Crossing, r: Street, s0: number, way: 1 | -1, mouth: number) => void,
  ) {
    const room = (r: Street, s: number, w: number) => (r.ring ? 14 : w > 0 ? r.length - s : s);
    if (room(a, sa, wa) < a.hw || room(b, sb, wb) < b.hw) return;
    const ta = heading(a, sa, wa),
      tb = heading(b, sb, wb),
      cross = ta[0] * tb[1] - ta[1] * tb[0],
      dot = ta[0] * tb[0] + ta[1] * tb[1];
    if (abs(cross) < 0.13) return;
    const facing = (r: Street, s: number, t: [number, number]) => {
      const p = spot(r, s),
        q = spot(r, s, 1);
      return sign((q[0] - p[0]) * t[0] + (q[2] - p[2]) * t[1]) as 1 | -1;
    };
    const ea = facing(a, sa, tb),
      eb = facing(b, sb, ta);
    const leave = (r: Street, s: number, w: number, e: number, o: Street) => {
      const far = min(room(r, s, w), 90);
      for (let d = 0; d < far; d += 0.4) {
        const [x, , z] = spot(r, s + w * d, e * r.hw);
        if (!this.within(o, x, z)) return d;
      }
      return -1;
    };
    const da = leave(a, sa, wa, ea, b),
      db = leave(b, sb, wb, eb, a);
    if (da < 0 || db < 0) return;
    const tip = spot(a, sa + wa * da, ea * a.hw),
      twin = spot(b, sb + wb * db, eb * b.hw);
    if (hypot(tip[0] - twin[0], tip[2] - twin[2]) > 4) return;
    if (this.under(a, tip[0], tip[2], -0.6, (r) => r === b || this.alongside(a, r, 0, 0) || this.alongside(b, r, 0, 0))) return;
    // A wider road on the same line makes the corner instead.
    for (const r of [a, b])
      if (this.streets.some((o) => o !== r && o !== a && o !== b && this.alongside(r, o, 0, 0) && (o.hw > r.hw || (o.hw === r.hw && o.index < r.index)) && this.within(o, tip[0], tip[2], -0.2))) return;
    const wild = a.surface !== "city" || b.surface !== "city";
    const r = min(min(a.hw, b.hw) * (wild ? 0.9 : 0.75) * (1 + 1.6 * max(0, dot)), room(a, sa, wa) - da - 0.5, room(b, sb, wb) - db - 0.5, 22);
    if (r < 1.5) return;
    this.corners.push({ a, b, from: spot(a, sa + wa * (da + r), ea * a.hw), tip, to: spot(b, sb + wb * (db + r), eb * b.hw) });
    const mark = (s: Street, s0: number, w: number, e: number, d: number) => {
      const lo = s0 + (w > 0 ? 0 : -d - r),
        hi = s0 + (w > 0 ? d + r : 0);
      const list = s.mouths[e as 1 | -1];
      list.push([lo, hi]);
      if (s.ring && lo < 0) list.push([lo + s.length, s.length]);
      if (s.ring && hi > s.length) list.push([0, hi - s.length]);
    };
    mark(a, sa, wa, ea, da);
    mark(b, sb, wb, eb, db);
    arm(c, a, sa, wa, da + r);
    arm(c, b, sb, wb, db + r);
  }

  /**
   * Stretches where a line at this offset is really on its own road.
   * A centre line runs on past side roads that only join from one side.
   */
  visible(r: Street, offset: number, grow = 0): Span[] {
    const middle = abs(offset) < r.hw - 2.6;
    const ignore = middle ? (o: Street) => this.endsOn(o, r) && !this.endsOn(r, o) && !r.ring : undefined;
    const joined = new Map<Street, boolean>();
    const quick = ignore && ((o: Street) => {
      let v = joined.get(o);
      if (v === undefined) joined.set(o, (v = ignore(o)));
      return v;
    });
    const clear = (s: number) => {
      const [x, , z] = spot(r, s, offset);
      return !this.under(r, x, z, grow, quick);
    };
    const edge = (a: number, b: number) => {
      for (let k = 0; k < 6; k++) {
        const m = (a + b) / 2;
        if (clear(m) === clear(a)) a = m;
        else b = m;
      }
      return (a + b) / 2;
    };
    const n = ceil(r.length / 2),
      raw: Span[] = [];
    let start = clear(0) ? 0 : -1;
    for (let i = 1; i <= n; i++) {
      const s = (i / n) * r.length,
        ok = clear(s);
      if (ok && start < 0) start = edge(s, s - r.length / n);
      if (!ok && start >= 0) {
        raw.push([start, edge(s - r.length / n, s)]);
        start = -1;
      }
    }
    if (start >= 0) raw.push([start, r.length]);
    if (middle) return raw.filter(([a, b]) => b - a > 0.6);
    let out = raw;
    for (const [lo, hi] of r.mouths[(sign(offset) || 1) as 1 | -1])
      out = out.flatMap(([a, b]): Span[] => (hi <= a || lo >= b ? [[a, b]] : [[a, min(b, lo)], [max(a, hi), b]])).filter(([a, b]) => b - a > 0.05);
    return out.filter(([a, b]) => b - a > 0.6);
  }
  /** Is this side of the road open to a joining road here? */
  open(r: Street, s: number, side: number) {
    return r.mouths[(sign(side) || 1) as 1 | -1].some(([a, b]) => s > a - 1 && s < b + 1);
  }
}
let network: Network | null = null;
export const streets = () => (network ??= new Network());
