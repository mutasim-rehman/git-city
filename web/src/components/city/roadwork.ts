/** Surfaces and paint for the places where roads meet, plus the kerbs along city streets. */
import * as T from "three";
import { spot, streets, type Corner, type Span, type Spot, type Street } from "@/lib/city/junctions";
import { shores } from "@/lib/city/sound";
import { ROUNDABOUTS } from "@/lib/city/roadNetwork";

const { max, hypot, ceil, abs, sin, cos, PI, floor } = Math;
const rand = (a: number, b: number) => {
  const v = sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - floor(v);
};
/** Colours that `groundFinish` reads: bluish means asphalt, anything else is paint or stone. */
export const ASPHALT = "#394056";
const PAINT = "#f1ead9",
  KERB = "#e6dfd3",
  KERB_FACE = "#bdb6b4",
  TRACK = "#a98a62";

/** Collects flat pieces that always face the sky. */
export class Sheet {
  pos: number[] = [];
  uv: number[] = [];
  rgb: number[] = [];
  private paint = new T.Color();
  tri(a: Spot, b: Spot, c: Spot, color: string, u: [number, number, number] = [3, 3, 3], up = true) {
    const y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const flip = up && y < 0;
    this.pos.push(...a, ...(flip ? c : b), ...(flip ? b : c));
    this.uv.push(u[0], 0, flip ? u[2] : u[1], 0, flip ? u[1] : u[2], 0);
    this.paint.set(color);
    for (let i = 0; i < 3; i++) this.rgb.push(this.paint.r, this.paint.g, this.paint.b);
  }
  quad(a: Spot, b: Spot, c: Spot, d: Spot, color: string, u: [number, number, number, number] = [3, 3, 3, 3], up = true) {
    this.tri(a, b, c, color, [u[0], u[1], u[2]], up);
    this.tri(a, c, d, color, [u[0], u[2], u[3]], up);
  }
  /** A strip that follows a road between two offsets. */
  lane(r: Street, spans: Span[], left: number, right: number, lift: number, color: string, u: (offset: number, s: number) => number = () => 3, step = 8) {
    for (const [from, to] of spans) {
      const n = max(1, ceil((to - from) / step));
      for (let i = 0; i < n; i++) {
        const s = from + ((to - from) * i) / n,
          t = from + ((to - from) * (i + 1)) / n;
        this.quad(spot(r, s, left, lift), spot(r, s, right, lift), spot(r, t, right, lift), spot(r, t, left, lift), color, [u(left, s), u(right, s), u(right, t), u(left, t)]);
      }
    }
  }
  /** One mesh per neighbourhood, so what is out of view costs nothing. */
  split(size = 620) {
    const parts = new Map<string, Sheet>();
    for (let i = 0; i < this.pos.length; i += 9) {
      const key = floor(this.pos[i] / size) + ":" + floor(this.pos[i + 2] / size);
      let part = parts.get(key);
      if (!part) parts.set(key, (part = new Sheet()));
      for (let k = 0; k < 9; k++) {
        part.pos.push(this.pos[i + k]);
        part.rgb.push(this.rgb[i + k]);
      }
      for (let k = 0; k < 6; k++) part.uv.push(this.uv[(i / 9) * 6 + k]);
    }
    return [...parts.values()].map((p) => p.geometry());
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

/** The rounded corner itself, sampled along a soft curve, with its outward direction. */
function curve({ from, tip, to }: Corner, n = 7) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      a = (1 - t) ** 2,
      b = 2 * t * (1 - t),
      c = t * t;
    const p: Spot = [0, 1, 2].map((k) => a * from[k] + b * tip[k] + c * to[k]) as Spot;
    const dx = (1 - t) * (tip[0] - from[0]) + t * (to[0] - tip[0]),
      dz = (1 - t) * (tip[2] - from[2]) + t * (to[2] - tip[2]),
      l = hypot(dx, dz) || 1;
    let nx = dz / l,
      nz = -dx / l;
    // Away from the sharp corner is away from the road.
    if (nx * (p[0] - tip[0]) + nz * (p[2] - tip[2]) < 0) {
      nx = -nx;
      nz = -nz;
    }
    return { p, nx, nz };
  });
}
type Bow = ReturnType<typeof curve>;
const beside = ({ p, nx, nz }: Bow[number], out: number, y: number): Spot => [p[0] + nx * out, y, p[2] + nz * out];
function follow(sheet: Sheet, bow: Bow, a: number, b: number, y: (k: Bow[number]) => number, color: string, ua = 3, ub = 3) {
  for (let i = 1; i < bow.length; i++) {
    const p = bow[i - 1],
      q = bow[i];
    sheet.quad(beside(p, a, y(p)), beside(p, b, y(p)), beside(q, b, y(q)), beside(q, a, y(q)), color, [ua, ub, ub, ua]);
  }
}

/** Everything on the flat city islands. */
export function cityRoadwork(skip?: (x: number, z: number) => boolean) {
  const net = streets(),
    sheet = new Sheet();
  const plain = (r: Street) => r.surface === "city" && !r.id.startsWith("pier");
  const kerb = (a: Spot, b: Spot, c: Spot, d: Spot) => {
    // a-b is the road side, d-c the pavement side.
    sheet.quad(a, b, c, d, KERB);
    const low = (p: Spot): Spot => [p[0], 0.02, p[2]];
    sheet.quad(low(a), low(b), b, a, KERB_FACE, undefined, false);
  };

  // Roundabouts are one smooth ring.
  for (const r of net.streets) {
    if (!r.ring) continue;
    const quiet = (o: number, s: number) => (o > 0 && (net.open(r, s, 1) || !!net.under(r, ...flat(spot(r, s, o))))) ? 7 : (o / r.hw) * 10;
    for (const [a, b] of [[-r.hw, -r.hw + 1.6], [-r.hw + 1.6, r.hw - 1.6], [r.hw - 1.6, r.hw]])
      sheet.lane(r, [[0, r.length]], a, b, r.top, ASPHALT, (o, s) => (abs(o) > r.hw - 1 ? quiet(o, s) : (o / r.hw) * 10), 2.4);
  }

  // The green in the middle of each roundabout.
  for (const { x, z, islandRadius } of ROUNDABOUTS)
    for (let i = 0; i < 40; i++) {
      const p = (k: number, r: number, y: number): Spot => [x + cos((k / 20) * PI) * r, y, z + sin((k / 20) * PI) * r];
      sheet.tri([x, 0.31, z], p(i, islandRadius, 0.3), p(i + 1, islandRadius, 0.3), "#79a268");
    }

  for (const c of net.crossings) {
    if (skip?.(c.x, c.z)) continue;
    const arms = c.arms.filter((a) => plain(a.street) && !a.street.ring);
    if (arms.length < 2 || c.arms.some((a) => a.street.ring)) continue;
    const across = max(...arms.filter((a) => abs(a.street.side[0][0]) > 0.5).map((a) => a.street.hw), 0),
      along = max(...arms.filter((a) => abs(a.street.side[0][1]) > 0.5).map((a) => a.street.hw), 0);
    if (!across || !along) continue;
    const y = 0.076;
    if (arms.length === 2 && c.arms.length === 2) {
      // A street corner: round off the outside as well.
      const out = arms.map((a) => {
        const p = spot(a.street, a.s0),
          q = spot(a.street, a.s0 + a.way);
        return [p[0] - q[0], p[2] - q[2]] as const;
      });
      const [ta, tb] = out,
        ha = arms[0].street.hw,
        hb = arms[1].street.hw;
      const rim = (t: number, r: number, h: number): Spot => [c.x + tb[0] * ha * r * cos(t) + ta[0] * hb * r * sin(t), h, c.z + tb[1] * ha * r * cos(t) + ta[1] * hb * r * sin(t)];
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * PI * 0.5,
          u = ((i + 1) / 8) * PI * 0.5;
        sheet.tri([c.x, y, c.z], rim(t, 1, y), rim(u, 1, y), ASPHALT);
        kerb(rim(t, 1, 0.16), rim(u, 1, 0.16), rim(u, 1.05, 0.16), rim(t, 1.05, 0.16));
        sheet.quad(rim(t, 0.857, 0.112), rim(t, 0.89, 0.112), rim(u, 0.89, 0.112), rim(u, 0.857, 0.112), PAINT);
      }
    }
    if (arms.length > 2) sheet.quad([c.x - across, y, c.z - along], [c.x + across, y, c.z - along], [c.x + across, y, c.z + along], [c.x - across, y, c.z + along], ASPHALT);
    if (arms.length < 3) continue;

    for (const { street: r, s0, way, mouth } of arms) {
      const seed = rand(c.x + way * 3, c.z + r.index);
      const room = way > 0 ? r.length - s0 : s0;
      if (room < mouth + 26 || r.id.startsWith("span")) continue;
      const at = (d: number) => s0 + way * d;
      const bar = (d0: number, d1: number, o0: number, o1: number, tone = 1) =>
        sheet.quad(spot(r, at(d0), o0, 0.1), spot(r, at(d0), o1, 0.1), spot(r, at(d1), o1, 0.1), spot(r, at(d1), o0, 0.1), tone > 0.5 ? PAINT : "#d9d3c6");
      const inbound = way;
      // The civic avenues already have their own crossings.
      const civic = shores.slice(0, 3).some((s) => abs(c.x - s.x) < 1) && abs(r.side[0][0]) > 0.5;
      if (!civic && seed < 0.76) {
        const wide = r.hw - 1.5,
          n = floor((wide * 2) / 1.32);
        for (let i = 0; i <= n; i++) {
          const o = -wide + (i * wide * 2) / n;
          // Hand-painted: no two bars quite match, and a few have worn away.
          const w = rand(i + c.x, seed * 9);
          if (w > 0.95) continue;
          bar(mouth + 0.5 + w * 0.22, mouth + 3.7 - w * 0.3, o - 0.31, o + 0.31, w < 0.2 ? 0 : 1);
        }
      }
      const stop = mouth + (civic ? 6.4 : 5);
      bar(stop, stop + 0.42, inbound * 0.35, inbound * (r.hw - 1.2));
      bar(stop, stop + 11, -0.13, 0.13);
      if (r.hw >= 9.5 && room > mouth + 60)
        for (const o of [3.1, 6.6]) {
          const a = stop + 6.2,
            mid = inbound * o;
          bar(a, a + 2.6, mid - 0.12, mid + 0.12);
          sheet.tri(spot(r, at(a - 1.5), mid, 0.1), spot(r, at(a + 0.1), mid - 0.5, 0.1), spot(r, at(a + 0.1), mid + 0.5, 0.1), PAINT);
        }
    }
  }

  for (const corner of net.corners) {
    if (!plain(corner.a) || !plain(corner.b) || skip?.(corner.tip[0], corner.tip[2])) continue;
    const bow = curve(corner);
    const y = 0.078,
      tip: Spot = [corner.tip[0], y, corner.tip[2]];
    for (let i = 1; i < bow.length; i++) sheet.tri(tip, beside(bow[i - 1], 0, y), beside(bow[i], 0, y), ASPHALT, [6, 9.4, 9.4]);
    follow(sheet, bow, -1.12, -0.88, () => 0.112, PAINT);
    if (corner.a.ring || corner.b.ring || !corner.a.id.startsWith("span") || !corner.b.id.startsWith("span"))
      for (let i = 1; i < bow.length; i++) kerb(beside(bow[i - 1], 0, 0.16), beside(bow[i], 0, 0.16), beside(bow[i], 0.36, 0.16), beside(bow[i - 1], 0.36, 0.16));
  }

  // Kerb stones along every street edge that is really an edge.
  for (const r of net.streets) {
    if (!plain(r) || r.id.startsWith("span")) continue;
    for (const side of r.ring ? [1] : [-1, 1])
      for (const [from, to] of net.visible(r, side * (r.hw + 0.18), 0.1)) {
        if (skip?.(...flat(spot(r, (from + to) / 2)))) continue;
        const n = max(1, ceil((to - from) / (r.ring ? 2.4 : 30)));
        for (let i = 0; i < n; i++) {
          const s = from + ((to - from) * i) / n,
            t = from + ((to - from) * (i + 1)) / n,
            o = side * r.hw,
            q = side * (r.hw + 0.36);
          kerb(spot(r, s, o, 0.16), spot(r, t, o, 0.16), spot(r, t, q, 0.16), spot(r, s, q, 0.16));
        }
      }
  }
  return sheet.split();
}
const flat = (p: Spot): [number, number] => [p[0], p[2]];

/** Corners between country roads, and where they reach the city. */
export function countryCorners(sheet: Sheet) {
  for (const corner of streets().corners) {
    const { a, b } = corner;
    if (a.surface === "city" && b.surface === "city") continue;
    const bow = curve(corner, 10);
    const dirt = a.surface === "dirt" || b.surface === "dirt";
    const reach = (k: Bow[number]) => hypot(k.p[0] - corner.tip[0], k.p[2] - corner.tip[2]);
    const lift = dirt ? 0.002 : 0.004;
    for (let i = 1; i < bow.length; i++) {
      const p = bow[i - 1],
        q = bow[i];
      const u = dirt ? ([10.08, 12.5, 12.5] as [number, number, number]) : ([max(3, 9.6 - max(reach(p), reach(q))), 9.6, 9.6] as [number, number, number]);
      sheet.tri([corner.tip[0], corner.tip[1] + lift, corner.tip[2]], beside(p, 0, p.p[1] + lift), beside(q, 0, q.p[1] + lift), dirt ? TRACK : ASPHALT, u);
    }
    if (dirt) continue;
    follow(sheet, bow, 0, 1.8, (k) => k.p[1] - 0.05, "#7e7971", 9.6, 11.4);
    follow(sheet, bow, -0.88, -0.64, (k) => k.p[1] + 0.03, "#fff2c8");
  }
}
/**
 * How far a point is from the edge of its road, for `groundFinish`. The edge is
 * worn and dusty, except where another road opens onto it.
 */
export function edgeWear(r: Street) {
  const net = streets();
  return (offset: number, s: number) => {
    const u = (offset / r.hw) * 9.6;
    if (abs(offset) < r.hw - 0.5) return u;
    const [x, , z] = spot(r, s, offset * 0.98);
    return net.open(r, s, offset) || net.under(r, x, z) ? 7 : u;
  };
}
/** Two pale ruts with grass between them and at the sides. */
export function dirtTrack(sheet: Sheet, r: Street, spans: Span[]) {
  const ruts: [number, number][] = [[-1, 12.6], [-0.74, 11.1], [-0.5, 10.04], [-0.24, 10.04], [0, 11.15], [0.24, 10.04], [0.5, 10.04], [0.74, 11.1], [1, 12.6]];
  for (let i = 1; i < ruts.length; i++) {
    const [a, ua] = ruts[i - 1],
      [b, ub] = ruts[i];
    sheet.lane(r, spans, a * r.hw, b * r.hw, r.top, TRACK, (o) => (abs(o - a * r.hw) < 0.01 ? ua : ub), 6);
  }
}
