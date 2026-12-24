import { onGaragePlot } from "@/lib/city/garages";
import { spot, streets, type Span, type Spot, type Street } from "@/lib/city/junctions";
import { land, lake, surface, urban } from "@/lib/city/relief";
import { PACE, passEdges, rockFoot } from "@/lib/city/passEdges";
import { CURVED_CORRIDORS } from "@/lib/city/roadNetwork";
import { AMBER, CREAM, beside, curve, floorInk, type Floor } from "../build/floor";
import { M, hole, hood, reveal, wall, type Press } from "../build/press";
import type { Block } from "../build/rails";
import { chhatri } from "../build/house";
import { lime, look } from "../build/facade";
import { seen } from "../palette";
import { bearing } from "./passage";

/** Country roads, tracks, arched viaducts and the stone gate where the pass begins. */
const { abs, atan2, cos, floor, hypot, max, min, PI, round, sin } = Math;
const s = seen;
const ROCK = s("#c79c76"), STONE = s("#d9bd93"), CLAY = s("#b4583d"), CAP = s("#f3e6cc"), RING = s("#a85a42"), DARK = s("#5a3a2c"), IRON = s("#2f6b5c"), GLOW = s("#ffcf7a");
type Ink = ReturnType<typeof floorInk>;

/** A strip beside a road that slopes from one offset and height to another. */
function bank(f: Floor, i: Ink, r: Street, spans: Span[], o0: number, y0: number, o1: number, y1: number, step = 9) {
  for (const [from, to] of spans) {
    const n = max(1, Math.ceil((to - from) / step));
    for (let k = 0; k < n; k++) { const a = from + ((to - from) * k) / n, b = from + ((to - from) * (k + 1)) / n; f.quad(i, spot(r, a, o0, y0), spot(r, b, o0, y0), spot(r, b, o1, y1), spot(r, a, o1, y1)); }
  }
}
/** Keeps only the parts of some stretches where a test holds. */
function where(spans: Span[], ok: (s: number) => boolean, step = 3): Span[] {
  const out: Span[] = [];
  for (const [a, b] of spans) {
    let from = -1;
    for (let v = a; ; v = min(b, v + step)) {
      const yes = ok(v);
      if (yes && from < 0) from = v;
      if (from >= 0 && (!yes || v >= b)) { if (v - from > 1) out.push([from, v]); from = -1; }
      if (v >= b) break;
    }
  }
  return out;
}
const corridor = new Map(CURVED_CORRIDORS.map((c) => [c.id, c]));
/** Is this place on the road carried by arches? */
const aloft = (r: Street) => (v: number) => {
  const [x, y, z] = spot(r, v, 0, 0);
  if (r.id === "calder") return lake(x, z) < 464;
  return !!corridor.get(r.id)?.allowViaduct && urban(x, z) > 2 && land(x, z) < y - 2.5;
};
// The roads of Genesis Heights are drawn in ink/build/genesis/road.ts.
const country = () => streets().streets.filter((r) => r.surface !== "city" && r.surface !== "estate");

function lanes(f: Floor) {
  const net = streets(), cream = floorInk(CREAM, M.mark, 0, 1), amber = floorInk(AMBER, M.mark, 0, 1);
  for (const r of country()) {
    const up = aloft(r), low = (v: number) => !up(v), all: Span[] = [[0, r.length]], w = r.hw, y = r.top;
    if (r.surface === "dirt") {
      const dirt = floorInk("#b5835a", M.earth, 0, 1), rut = floorInk("#cda075", M.earth, 0, 0), tuft = floorInk("#94893c", M.lawn, 0, 1);
      for (const [a, b] of [[-w, -w / 2], [-w / 2, 0], [0, w / 2], [w / 2, w]] as const) f.lane(dirt, r, all, a, b, y, 8);
      for (const e of [-1, 1]) { f.lane(rut, r, net.visible(r, e * 1.9), e * 1.15, e * 2.6, y + 0.035, 8); f.lane(tuft, r, net.visible(r, e * (w - 0.6)), e * (w - 0.9 - 0.4), e * w, y + 0.03, 8); }
      f.lane(tuft, r, net.visible(r, 0), -0.5, 0.5, y + 0.04, 8);
      for (const e of [-1, 1]) bank(f, floorInk("#8d8838", M.lawn, 0, 1), r, net.visible(r, e * (w + 0.8)), e * w, y, e * (w + 4), y - 1.4);
      continue;
    }
    const road = floorInk(r.id === "calder" ? "#83787d" : "#85797c", M.road, round(w * 8), 1), wide = w >= 9.5 && r.id !== "calder";
    f.lane(road, r, all, -w, 0, y, 8);
    f.lane(road, r, all, 0, w, y, 8);
    const paint = y + 0.05;
    for (const e of [-1, 1]) if (w > 8) f.lane(cream, r, net.visible(r, e * (w - 0.8)), e * (w - 0.9), e * (w - 0.66), paint, 8);
    const middle = net.visible(r, 0);
    if (wide) {
      for (const e of [-1, 1]) f.lane(amber, r, middle, e * 0.14, e * 0.34, paint, 8);
      for (const [a, b] of middle) for (let v = a + 4; v < b - 8; v += 15) for (const e of [-1, 1]) f.lane(cream, r, [[v, v + 5]], e * w * 0.5 - 0.11, e * w * 0.5 + 0.11, paint);
    } else for (const [a, b] of middle) for (let v = a + 3; v < b - 5; v += 12.5) f.lane(cream, r, [[v, v + 4.6 + 0.6 * sin(v)]], -0.15, 0.15, paint);

    const side = r.id === "calder" ? 3.05 : 2.4, gravel = floorInk("#b98a63", M.earth, 0, 1), grass = floorInk("#8f8a3a", M.lawn, 0, 1), paving = floorInk("#cda58a", M.paving, 0, 1);
    const edges = r.id === "calder" ? passEdges() : null, scree = floorInk("#b98a63", M.earth, 0, 1), lip = floorInk("#cdb190", M.block, 0, 2), drain = floorInk("#6d5347", M.block, 0, 1);
    for (const e of [-1, 1]) {
      const spans = net.visible(r, e * (w + 1)), ground = where(spans, low), deck = where(spans, up);
      const list = edges && (e < 0 ? edges.left : edges.right), cut = (v: number) => !!list && (list[round(v / PACE)] ?? list[list.length - 1]!).kind === "cut";
      f.lane(gravel, r, where(ground, (v) => !cut(v)), e * (w - 0.3), e * (w + side), y - 0.05, 8);
      bank(f, grass, r, where(ground, (v) => !cut(v)), e * (w + side), y - 0.05, e * (w + side + 4.4), y - 2.2);
      // Rubble slopes up from the road to the foot of the rock.
      const walled = where(ground, cut), D = w + 2.2;
      f.lane(gravel, r, walled, e * (w - 0.3), e * D, y - 0.05, 8);
      f.lane(lip, r, walled, e * D, e * (D + 0.42), y + 0.16, 8);
      f.lane(drain, r, walled, e * (D + 0.42), e * (w + side + 0.1), y - 0.02, 8);
      bank(f, lip, r, walled, e * D, y - 0.06, e * D, y + 0.16, 8);
      for (const [a, b] of walled) for (let v = a; v < b; v += 6) {
        const q = min(b, v + 6), m0 = rockFoot(v, e) + 1.4, m1 = rockFoot(q, e) + 1.4, rise = (o: number) => y - 0.05 + (o - w - side) * 0.26;
        f.quad(scree, spot(r, v, e * (w + side), y - 0.05), spot(r, q, e * (w + side), y - 0.05), spot(r, q, e * m1, rise(m1)), spot(r, v, e * m0, rise(m0)));
      }
      f.lane(paving, r, deck, e * (w - 0.2), e * (w + 2), y + 0.03, 8);
    }
  }
}

/** Rounded mouths where country roads meet. */
function mouths(f: Floor) {
  for (const corner of streets().corners) {
    const { a, b, tip } = corner;
    if ((a.surface === "city" && b.surface === "city") || a.surface === "estate" || b.surface === "estate") continue;
    const dirt = a.surface === "dirt" || b.surface === "dirt", bow = curve(corner, 10), lift = dirt ? 0.004 : 0.008;
    const black = dirt ? floorInk("#b5835a", M.earth, 0, 1) : floorInk("#85797c", M.road, 255, 1), top: Spot = [tip[0], tip[1] + lift, tip[2]], uv = (p: Spot) => [p[0] - tip[0], p[2] - tip[2]];
    for (let i = 1; i < bow.length; i++) {
      const p = bow[i - 1]!, q = bow[i]!, P = beside(p, 0, p.p[1] + lift), Q = beside(q, 0, q.p[1] + lift);
      f.tri(black, top, P, Q, [...uv(top), ...uv(P), ...uv(Q)]);
      const edge = dirt ? floorInk("#8d8838", M.lawn, 0, 1) : floorInk("#b98a63", M.earth, 0, 1);
      f.quad(edge, beside(p, 0, p.p[1] - 0.04), beside(q, 0, q.p[1] - 0.04), beside(q, 2.6, q.p[1] - 0.1), beside(p, 2.6, p.p[1] - 0.1));
      if (!dirt) f.quad(floorInk(CREAM, M.mark, 0, 1), beside(p, -0.9, p.p[1] + 0.05), beside(q, -0.9, q.p[1] + 0.05), beside(q, -0.66, q.p[1] + 0.05), beside(p, -0.66, p.p[1] + 0.05));
    }
  }
}

/** A long stone that follows the road from a to b, between two offsets and two heights. */
function beam(p: Press, r: Street, a: number, b: number, o0: number, o1: number, y0: number, y1: number, bottom = false) {
  const lo = min(o0, o1), hi = max(o0, o1), P = (v: number, o: number, y: number) => spot(r, v, o, y);
  // Offsets grow to the same side as the local z axis of `bearing`, so these four faces look outwards.
  p.quad(...P(a, hi, y0), ...P(b, hi, y0), ...P(b, hi, y1), ...P(a, hi, y1));
  p.quad(...P(b, lo, y0), ...P(a, lo, y0), ...P(a, lo, y1), ...P(b, lo, y1));
  p.quad(...P(a, hi, y1), ...P(b, hi, y1), ...P(b, lo, y1), ...P(a, lo, y1));
  if (bottom) p.quad(...P(a, lo, y0), ...P(b, lo, y0), ...P(b, hi, y0), ...P(a, hi, y0));
}
function viaducts(g: Floor, blocks: Block[]) {
  const net = streets();
  for (const r of country()) {
    if (r.surface === "dirt") continue;
    const W = r.hw + 2.6;
    for (const [from, to] of where([[0, r.length]], aloft(r), 2)) {
      const n = max(1, round((to - from) / 33));
      for (let i = 0; i < n; i++) {
        const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, m = (a + b) / 2, A = spot(r, a, 0, 0), B = spot(r, b, 0, 0), M_ = spot(r, m, 0, 0), L = hypot(B[0] - A[0], B[2] - A[2]) + 0.5, e = bearing(r, m), p = g.at(M_[0], M_[2]);
        const water = surface(M_[0], M_[2]), foot = min(water, land(M_[0], M_[2])) - 5 - M_[1], tall = M_[1] - water, rise = min(L * 0.36, max(1.6, tall * 0.56)), spring = -1.7 - rise;
        const h = hole(rise > L * 0.3 ? "round" : "segment", 0, L * 0.74, foot, max(foot + 0.5, spring), rise, 8);
        p.at(M_[0], M_[1], M_[2], e.yaw, () => {
          for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
            p.ink(ROCK, M.block);
            wall(p, -L / 2, L / 2, foot, -0.3, [h], W);
            hood(p.ink(RING, M.ring), h, 0.95, W, W + 0.24, 0);
            // Piers with cutwaters, carried up to the parapet as half columns.
            p.ink(ROCK, M.block).lathe([[2.3, foot], [2.3, spring - 0.4], [1.7, spring + 0.5], [1.1, spring + 1]], -L / 2, 0, W, 8, true, -PI / 2, PI);
            p.lathe([[1.05, spring + 0.6], [1.05, -0.4]], -L / 2, 0, W, 6, false, -PI / 2, PI);
          });
          p.ink(ROCK, M.block, { hollow: 0.35 });
          reveal(p, h, -W, W, false);
        });
        for (const e of [-1, 1]) {
          p.ink(STONE, M.block);
          beam(p, r, a, b, e * (W - 0.2), e * (W + 0.55), -0.9 - abs(B[1] - A[1]) * 0.1, 0.12, true);
        }
      }
      // The parapet leaves a gap where another road or a drive joins.
      for (const e of [-1, 1])
        for (const [a, b] of where([[from, to]], (v) => { const [x, , z] = spot(r, v, e * (W - 0.5), 0); return !net.open(r, v, e) && !net.under(r, x, z, 0.5) && !onGaragePlot(x, z, 0.4); }, 1.5)) {
          const k = max(1, Math.ceil((b - a) / 11));
          for (let i = 0; i < k; i++) {
            const u = a + ((b - a) * i) / k, v = a + ((b - a) * (i + 1)) / k, [x, , z] = spot(r, (u + v) / 2, e * (W - 0.5), 0), p = g.at(x, z);
            beam(p.ink(CLAY, M.brick), r, u, v, e * (W - 0.9), e * (W - 0.1), 0, 1.18);
            beam(p.ink(CAP, M.plaster, { phase: 200 }), r, u, v, e * (W - 1.02), e * (W + 0.02), 1.18, 1.44, true);
            const U = spot(r, u, e * (W - 0.5), 0), at = bearing(r, u);
            p.at(U[0], U[1], U[2], at.yaw, () => { p.ink(STONE, M.block).box(-0.62, 0.62, 0, 1.75, -0.6, 0.6, "d"); p.ink(CAP, M.plaster, { phase: 200 }).lathe([[0.95, 1.75], [0.95, 1.95], [0.12, 2.5]], 0, 0, 0, 4, false, PI / 4); if (i % 4 === (e > 0 ? 1 : 3)) lampOn(p, 2.3, -e * 1.6); });
            if (r.id === "calder") continue;
            const V = spot(r, v, e * (W - 0.5), 0);
            blocks.push([(U[0] + V[0]) / 2, (U[2] + V[2]) / 2, 0.5, hypot(V[0] - U[0], V[2] - U[2]) / 2 + 0.05, 2.4 + abs(V[1] - U[1]), "rail", atan2(V[0] - U[0], V[2] - U[2]), min(U[1], V[1]) - 0.4]);
          }
        }
    }
  }
}

/** An iron lamp on top of a post. Its light falls towards the road. */
function lampOn(p: Press, y: number, side: number) {
  p.ink(IRON, M.iron).lathe([[0.2, y], [0.09, y + 0.35], [0.07, y + 2.9], [0.24, y + 3.1]], 0, 0, 0, 6, true);
  p.ink(GLOW, M.lamp, { glow: 1 }).lathe([[0.24, y + 3.1], [0.42, y + 3.4], [0.38, y + 3.85], [0.14, y + 4.1]], 0, 0, 0, 7, true);
  p.ink(IRON, M.iron).lathe([[0.44, y + 4.02], [0.1, y + 4.4], [0.02, y + 4.7]], 0, 0, 0, 6, true);
  p.shine(0, 0, side, 12.5, 1.05, 1);
}
/** Two round towers and a pointed arch across the road: the way into the mountains. */
function gate(g: Floor, blocks: Block[], at = 226) {
  const r = streets().streets.find((o) => o.id === "calder")!, [x, y, z] = spot(r, at, 0, 0), e = bearing(r, at), p = g.at(x, z), k = look("brick", 2), top = 19, far = 17.6;
  const merlon = (u: number, h: number) => p.plate([[u - 0.62, h], [u + 0.62, h], [u + 0.62, h + 1], [u, h + 1.9], [u - 0.62, h + 1]], -0.3, 0.3, true);
  p.at(x, y, z, e.yaw + PI / 2, () => {
    const arch = hole("point", 0, 25.6, -1, 5.4, 9.4, 12);
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
      p.ink(k.wall, M.brick);
      wall(p, -far, far, -1, top - 1.4, [arch], 2.1);
      hood(p.ink(s("#e39c78"), M.ring), arch, 1.1, 2.1, 2.4, 0);
      p.ink(lime).box(-far, far, top - 2.6, top - 2.1, 2, 2.5, "b").box(-far, far, top - 1.5, top - 1.1, 2, 2.7, "b");
      p.ink(s("#2e7a78"), M.jali, { phase: 60 }).box(-far, far, top - 2.1, top - 1.5, 2.1, 2.3, "bud");
      for (let i = 0; i < 13; i++) p.at(0, 0, 1.8, 0, () => merlon.call(null, -12.4 + (i * 24.8) / 12, top - 1.1));
    });
    p.ink(k.wall, M.brick, { hollow: 0.2 });
    reveal(p, arch, -2.1, 2.1, false);
    p.ink(s("#c79a80"), M.roof).slab(-far, far, -2.1, 2.1, top - 1.4);
    // Two lanterns hang in the arch.
    for (const q of [-1, 1]) { p.ink(IRON, M.iron).rod(q * 6.4, 8.6, 0, q * 6.4, 12.6, 0, 0.05).lathe([[0.62, 8.5], [0.12, 9.1]], q * 6.4, 0, 0, 7, false).ink(GLOW, M.lamp, { glow: 1 }).lathe([[0.1, 6.9], [0.5, 7.4], [0.55, 8.1], [0.4, 8.5]], q * 6.4, 0, 0, 7, true); p.shine(q * 6.4, 1, 0, 14, 1.2, 1); }
    for (const q of [-1, 1]) p.at(q * far, 0, 0, 0, () => {
      p.ink(ROCK, M.block).lathe([[5.5, -3], [5.1, 3.4], [5.1, 3.6]], 0, 0, 0, 16, true);
      p.ink(k.wall, M.brick).lathe([[4.7, 3.6], [4.35, top + 1.4]], 0, 0, 0, 16, true);
      p.ink(lime).lathe([[5.1, 3.6], [5.1, 4], [4.7, 4.1]], 0, 0, 0, 16, false).lathe([[4.4, top + 0.6], [5, top + 1.2], [5, top + 1.7], [4.4, top + 1.72]], 0, 0, 0, 16, false);
      for (const h of [8.4, 13.2]) for (let i = 0; i < 6; i++) p.at(0, h, 0, (i / 6) * 2 * PI + 0.3, () => { p.ink(DARK, M.paint, { hollow: 0.75 }).box(-0.24, 0.24, 0, 1.9, 4.3, 4.66, "bud"); p.ink(lime).box(-0.5, 0.5, 1.9, 2.15, 4.3, 4.8, "b"); });
      p.ink(s("#c79a80"), M.roof).lathe([[4.5, top + 1.72], [0.02, top + 1.74]], 0, 0, 0, 16, false);
      p.ink(k.wall, M.brick);
      for (let i = 0; i < 10; i++) p.at(0, 0, 0, (i / 10) * 2 * PI, () => p.at(0, 0, 4.4, 0, () => merlon(0, top + 1.7)));
      chhatri(p, 0, top + 1.74, 0, 2.3, k, s("#4f9a8a"), 2, 6);
    });
  });
  for (const q of [-1, 1]) { const [u, , v] = spot(r, at, q * far, 0); blocks.push([u, v, 4.9, 4.9, 24, "building", 0, y - 1]); }
}

export function drawCountryRoads(f: Floor, g: Floor, blocks: Block[]) {
  lanes(f);
  mouths(f);
  viaducts(g, blocks);
  gate(g, blocks);
  void cos; void floor;
}
