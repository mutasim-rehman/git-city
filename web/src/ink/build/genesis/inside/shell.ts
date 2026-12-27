import { DOOR_HIGH, SILL, SIDES, WALL, headOf, wallLine, wellAbove, wellIn, without, type Inside, type Look, type Opening, type Rect, type Room, type Side, type Stair } from "@/lib/city/genesis/inside/plan";
import { seen } from "../../../palette";
import { M, archLine, hood, reveal, wall, type Hole, type Matter, type Press, type Pt } from "../../press";
import { curtain } from "../../fittings";

/**
 * Walls, floors, ceilings, stairs and railings of a room, drawn from its plan. Every surface looks
 * into the room, so from outside none of this is seen, and a window is simply a hole: the back of
 * the outer wall is never drawn, and the garden shows through.
 */
const { PI, max, min, round, ceil, abs, hypot } = Math;
const LIME = seen("#efe2c8"), WOOD = seen("#7a4a2c"), IRON = seen("#2b2f33"), BRASS = seen("#d79c3c");
const STUFF: Record<NonNullable<Look["stuff"]>, Matter> = { paint: M.paint, plaster: M.plaster, brick: M.brick, block: M.block, plank: M.plank };
const TURN: Record<Side, number> = { n: 0, s: PI, w: PI / 2, e: -PI / 2 };

/** Work on a wall as if you stood in front of it: x runs to the right from its left end (0 is the home's own middle line), y starts at the floor, z comes out into the room. */
export function onWall(p: Press, r: Pick<Room, "box" | "y">, side: Side, make: (left: number, right: number, flip: (at: number) => number) => void) {
  const l = wallLine(r.box, side), s = side === "s" || side === "w" ? -1 : 1;
  p.at(l.along ? 0 : l.at, r.y, l.along ? l.at : 0, TURN[side], () => make(min(l.a * s, l.b * s), max(l.a * s, l.b * s), (at) => at * s));
}
function holeOf(o: Opening, x: number): Hole {
  const foot = o.kind === "window" ? o.foot ?? SILL : 0, top = headOf(o), kind = o.arch ?? (o.kind === "arch" ? "point" : undefined);
  if (!kind) return { x, w: o.w, foot, head: [[x - o.w / 2, top], [x + o.w / 2, top]] };
  const rise = min(kind === "segment" ? o.w * 0.16 : kind === "round" ? o.w / 2 : o.w * 0.62, (top - foot) * 0.55);
  return { x, w: o.w, foot, head: archLine(kind, x, top - rise, o.w, rise, 6) };
}
const spring = (h: Hole) => h.head[0]![1];

function openings(p: Press, r: Room, side: Side) {
  const list = r[side];
  if (list === null) return;
  const k = r.look, trim = k.trim ?? LIME, H = r.high;
  onWall(p, r, side, (x0, x1, flip) => {
    const all = [...(list ?? [])].map((o) => ({ o, h: holeOf(o, flip(o.at)) })).sort((a, b) => a.h.x - b.h.x), holes = all.map((a) => a.h);
    p.ink(k.accent?.[side] ?? k.wall, STUFF[k.stuff ?? "paint"], { phase: 130 });
    wall(p, x0, x1, 0, H, holes, 0);
    // The free stretches of wall at a height: where skirting and panels can go.
    const runs = (y: number): Pt[] => { const out: Pt[] = []; let at = x0; for (const h of holes) if (h.foot < y) { out.push([at, h.x - h.w / 2 - (h.foot > 0 ? 0 : 0.2)]); at = h.x + h.w / 2 + (h.foot > 0 ? 0 : 0.2); } out.push([at, x1]); return out.filter(([a, b]) => b - a > 0.05); };
    if (k.dado) {
      const [paint, h, kind = "panel"] = k.dado;
      for (const [a, b] of runs(h)) {
        p.ink(paint, kind === "tile" ? M.tile : kind === "plank" ? M.plank : kind === "block" ? M.block : M.paint, { phase: 130 }).box(a, b, 0, h, 0, 0.05, "bdu");
        if (kind === "panel") {
          const n = max(1, round((b - a) / 1.5)), w = (b - a) / n;
          p.ink(paint, M.paint, { hollow: 0.16, line: 1 }); for (let i = 0; i < n; i++) if (w > 0.6) p.face(a + i * w + 0.16, a + (i + 1) * w - 0.16, 0.42, h - 0.2, 0.06);
          p.ink(paint, M.paint, { line: 1 }); for (let i = 0; i < n; i++) if (w > 0.6) p.box(a + i * w + 0.22, a + (i + 1) * w - 0.22, 0.48, h - 0.26, 0.05, 0.1, "bdlr");
        }
        p.ink(trim).box(a, b, h, h + 0.12, 0, 0.12, "b");
      }
    }
    p.ink(trim); for (const [a, b] of runs(0.2)) p.box(a, b, 0, 0.28, 0, 0.09, "bd");
    if (k.top !== "none") { p.ink(trim).box(x0, x1, H - 0.34, H, 0, 0.16, "bu").box(x0, x1, H - 0.16, H, 0.16, 0.3, "bu"); if (k.top === "cove") p.ink(seen("#ffd9a0"), M.lamp, { phase: 8, line: 0 }).box(x0, x1, H - 0.4, H - 0.35, 0.03, 0.14, "b"); }
    for (const { o, h } of all) {
      const a = h.x - h.w / 2, b = h.x + h.w / 2, top = spring(h), deep = o.kind === "window" ? WALL + 0.1 : WALL / 2 + 0.01, wood = o.paint ?? trim;
      p.ink(o.kind === "gap" ? k.accent?.[side] ?? k.wall : wood, M.paint, { hollow: 0.05 }); reveal(p, h, -deep, 0, h.foot > 0);
      if (o.kind === "gap") continue;
      p.ink(wood); hood(p, h, 0.18, 0, 0.1, top - h.foot);
      if (o.kind !== "window") { if (!o.arch && o.kind === "door") p.box(a - 0.26, b + 0.26, top + 0.18, top + 0.34, 0, 0.18, "b"); continue; }
      p.box(a - 0.24, b + 0.24, h.foot - 0.12, h.foot, 0, 0.3, "b");
      const z = -deep + 0.1, style = o.style ?? "wood", tall = top - h.foot;
      if (style !== "plain") {
        const thin = style === "steel", t = thin ? 0.03 : 0.045, n = max(1, round(h.w / (thin ? 1 : 1.15))), m = max(1, round(tall / (thin ? 1.1 : 1.3)));
        p.ink(thin ? IRON : wood, thin ? M.iron : M.paint, { line: thin ? 1 : 2 });
        for (let i = 1; i < n; i++) { const x = a + (h.w * i) / n; p.box(x - t, x + t, h.foot, headAt(h, x), z - t, z + t, "ud"); }
        for (let i = 1; i <= m; i++) if (i < m || h.head.length > 2) { const y = h.foot + (tall * i) / m; p.box(a, b, y - t, y + t, z - t, z + t, "lr"); }
        if (style === "jali") p.ink(LIME, M.jali, { phase: 60 }).face(a, b, h.foot, h.foot + tall * 0.42, z + 0.06);
      }
      if (o.drapes) {
        const c = min(0.75, h.w * 0.26), y1 = min(H - 0.5, headOf(o) + 0.35);
        for (const [l, q] of [[a - c * 0.75, a + c * 0.25], [b - c * 0.25, b + c * 0.75]] as const) curtain(p, l, q, 0.06, y1, 0.2, o.drapes);
        p.ink(BRASS, M.iron).rod(a - c - 0.1, y1 + 0.02, 0.27, b + c + 0.1, y1 + 0.02, 0.27, 0.045);
      }
    }
  });
}
/** Height of the head of an opening at x. */
function headAt(h: Hole, x: number) { for (let i = 1; i < h.head.length; i++) { const [a, y0] = h.head[i - 1]!, [b, y1] = h.head[i]!; if (x <= b + 1e-6 && b > a) return y0 + ((y1 - y0) * (x - a)) / (b - a); } return spring(h); }

const LAID: Record<Look["floor"], Matter> = { boards: M.plank, herring: M.plank, marble: M.paint, check: M.paint, tile: M.tile, stone: M.paving, terrazzo: M.plaster, carpet: M.cloth };
/** The floor of a room, laid in its own pattern. */
export function lay(p: Press, box: Rect, y: number, k: Look) {
  const [x0, x1, z0, z1] = box, w = x1 - x0, d = z1 - z0, two = k.floorPaint2;
  if (k.floor === "check") {
    const s = 1.2, n = max(1, round(w / s)), m = max(1, round(d / s));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) p.ink((i + j) % 2 ? k.floorPaint : two ?? seen("#33383a"), M.paint, { line: 1 }).slab(x0 + (w * i) / n, x0 + (w * (i + 1)) / n, z0 + (d * j) / m, z0 + (d * (j + 1)) / m, y);
    return;
  }
  p.ink(k.floorPaint, LAID[k.floor], { line: 1, phase: 130 }).slab(x0, x1, z0, z1, y);
  if (two && w > 3 && d > 3) {
    const e = 0.55, t = 0.22; p.ink(two, k.floor === "carpet" ? M.cloth : M.paint, { line: 1 });
    p.slab(x0 + e, x1 - e, z0 + e, z0 + e + t, y + 0.012).slab(x0 + e, x1 - e, z1 - e - t, z1 - e, y + 0.012).slab(x0 + e, x0 + e + t, z0 + e + t, z1 - e - t, y + 0.012).slab(x1 - e - t, x1 - e, z0 + e + t, z1 - e - t, y + 0.012);
  }
}
function ceiling(p: Press, box: Rect, y: number, k: Look, well?: Rect) {
  const [x0, x1, z0, z1] = box, w = x1 - x0, d = z1 - z0, paint = k.ceiling ?? LIME, beam = k.beam ?? WOOD, top = k.top ?? "plain";
  if (top === "none") return;
  p.ink(paint, top === "vault" ? M.brick : M.paint, { phase: 130, line: 1 });
  for (const [a, b, c, e] of without(box, well)) p.slab(a, b, c, e, y, true);
  const inWell = (x: number, z: number) => !!well && x > well[0] - 0.2 && x < well[1] + 0.2 && z > well[2] - 0.2 && z < well[3] + 0.2;
  const across = (n: number, along: boolean, t: number, deep: number) => {
    for (let i = 0; i < n; i++) {
      const at = along ? x0 + (w * (i + 0.5)) / n : z0 + (d * (i + 0.5)) / n, runs: Pt[] = [];
      const [a, b] = along ? [z0, z1] : [x0, x1], hit = well && (along ? inWell(at, (well[2] + well[3]) / 2) : inWell((well[0] + well[1]) / 2, at));
      if (hit) { const [u, v] = along ? [well[2], well[3]] : [well[0], well[1]]; if (u - a > 0.1) runs.push([a, u]); if (b - v > 0.1) runs.push([v, b]); } else runs.push([a, b]);
      for (const [q, r] of runs) if (along) p.box(at - t, at + t, y - deep, y, q, r, "u"); else p.box(q, r, y - deep, y, at - t, at + t, "u");
    }
  };
  if (top === "beams") { p.ink(beam, M.plank, { line: 1 }); across(max(2, round(max(w, d) / 1.7)), w >= d, 0.14, 0.32); }
  if (top === "coffer") { p.ink(beam, M.paint, { line: 1 }); across(max(2, round(w / 2.6)), true, 0.16, 0.26); across(max(2, round(d / 2.6)), false, 0.16, 0.25); }
  if (top === "plain" || top === "cove") { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2; if (w > 5 && d > 5 && !inWell(X, Z)) p.ink(k.trim ?? LIME, M.paint, { line: 1 }).lathe([[1.05, 0], [0.95, -0.09], [0.6, -0.05], [0.5, -0.12], [0.02, -0.1]].reverse() as Pt[], X, y, Z, 16, true); }
}

/** A banister from a to b. The rail follows the slope between them. */
export function banister(p: Press, a: readonly [number, number, number], b: readonly [number, number, number], kind: Stair["rail"] = "turned", paint = WOOD) {
  const l = hypot(b[0] - a[0], b[2] - a[2]), h = 1.25, n = max(1, ceil(l / (kind === "glass" ? 1.6 : kind === "bars" ? 0.32 : 0.42)));
  if (l < 0.1) return;
  const at = (t: number, up: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
  if (kind === "jali") { p.ink(LIME, M.jali, { phase: 60 }); const q = [at(0, 0.08), at(1, 0.08), at(1, h - 0.05), at(0, h - 0.05)] as const, uv = [0, 0, l, 0, l, h, 0, h]; p.quad(...q[0], ...q[1], ...q[2], ...q[3], uv).quad(...q[1], ...q[0], ...q[3], ...q[2], uv); }
  p.ink(kind === "bars" || kind === "glass" ? IRON : kind === "jali" ? LIME : paint, kind === "bars" ? M.iron : M.paint, { line: 1 });
  if (kind !== "jali") for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n, 0);
    if (kind === "turned") p.lathe([[0.07, 0], [0.045, 0.16], [0.085, 0.5], [0.04, 0.86], [0.06, h]], x, y, z, 5, true); else p.rod(x, y, z, x, y + h, z, 0.028);
  }
  p.ink(paint, M.paint); const [A, B] = [at(0, h), at(1, h)]; p.rod(...A, ...B, 0.085);
  for (const [x, y, z] of [at(0, 0), at(1, 0)]) p.box(x - 0.13, x + 0.13, y, y + h + 0.16, z - 0.13, z + 0.13, "d").lathe([[0.06, 0], [0.15, 0.12], [0.13, 0.26], [0.02, 0.34]], x, y + h + 0.16, z, 7, true);
}
const UP: Record<Side, number> = { s: 0, n: PI, e: PI / 2, w: -PI / 2 };
export function stair(p: Press, s: Stair) {
  const [x0, x1, z0, z1] = s.box, long = s.up === "n" || s.up === "s", l = long ? z1 - z0 : x1 - x0, w = (long ? x1 - x0 : z1 - z0) / 2, rise = s.y1 - s.y0, n = max(3, round(rise / 0.3)), paint = s.paint ?? WOOD;
  // Which of its sides stands against a wall, left and right as you climb.
  const names: Record<Side, readonly [Side, Side]> = { s: ["e", "w"], n: ["w", "e"], e: ["n", "s"], w: ["s", "n"] }, [left, right] = names[s.up];
  p.at((x0 + x1) / 2, s.y0, (z0 + z1) / 2, UP[s.up], () => {
    for (let i = 0; i < n; i++) {
      const a = -l / 2 + (l * i) / n, b = -l / 2 + (l * (i + 1)) / n, y = (rise * (i + 1)) / n, y0 = (rise * i) / n;
      if (s.open) { p.ink(paint, M.plank, { line: 1 }).box(-w, w, y - 0.14, y, a - 0.06, b + 0.04, ""); }
      else {
        p.ink(LIME, M.paint, { line: 1 }).quad(w, y0, a, -w, y0, a, -w, y - 0.07, a, w, y - 0.07, a);
        p.ink(paint, M.plank, { line: 1 }).box(-w, w, y - 0.07, y, a - 0.06, b, "df"); p.quad(w, y - 0.07, a - 0.06, -w, y - 0.07, a - 0.06, -w, y, a - 0.06, w, y, a - 0.06);
        p.ink(LIME, M.paint, { line: 1 }).quad(-w, 0, a, -w, 0, b, -w, y - 0.07, b, -w, y - 0.07, a).quad(w, 0, b, w, 0, a, w, y - 0.07, a, w, y - 0.07, b);
      }
      if (s.runner) { const r = w * 0.62; p.ink(s.runner, M.cloth, { line: 1 }).slab(-r, r, a - 0.07, b, y + 0.015); if (!s.open) p.quad(r, y0, a - 0.08, -r, y0, a - 0.08, -r, y + 0.015, a - 0.08, r, y + 0.015, a - 0.08); p.ink(BRASS, M.iron, { line: 1 }).rod(-r - 0.08, y0 + 0.04, a - 0.08, r + 0.08, y0 + 0.04, a - 0.08, 0.02); }
    }
    if (s.open) { p.ink(IRON, M.iron); for (const e of [-0.6, 0.6]) p.rod(e * w, 0.1, -l / 2, e * w, rise - 0.2, l / 2, 0.1); }
    else p.ink(LIME).quad(-w, 0, l / 2, w, 0, l / 2, w, rise - 0.05, l / 2, -w, rise - 0.05, l / 2);
    for (const [e, side] of [[1, left], [-1, right]] as const) if (!s.walls?.includes(side)) banister(p, [e * (w - 0.12), 0.1, -l / 2 + 0.1], [e * (w - 0.12), rise + 0.02, l / 2], s.rail, s.paint ?? WOOD);
  });
}

/** Walls, floor and ceiling of one room, its decks, and the railing round a stair that comes up in it. */
export function shell(p: Press, i: Inside, r: Room) {
  const k = r.look, well = wellIn(i, r), above = wellAbove(i, r), G = WALL / 2, [x0, x1, z0, z1] = r.box;
  if (r.shell !== false) {
    // Under each doorway the floor runs on to the middle of the wall.
    for (const f of without(r.box, r.gallery ?? well?.box)) lay(p, f, r.y, k);
    p.ink(k.floorPaint, LAID[k.floor], { line: 1, phase: 130 });
    for (const side of SIDES) { const open = r[side]; if (!open) continue; const l = wallLine(r.box, side); for (const o of open) if (o.kind !== "window") { const a = o.at - o.w / 2, b = o.at + o.w / 2, q = l.at + l.out * (G + 0.02), [c, e] = [min(l.at, q), max(l.at, q)]; if (l.along) p.slab(a, b, c, e, r.y); else p.slab(c, e, a, b, r.y); } }
    ceiling(p, r.box, r.y + r.high, k, r.atrium ?? above?.box);
    if(r.gallery){
      const [a,b,c,d]=r.gallery;
      for(const x of [a,b]) banister(p,[x,r.y,c],[x,r.y,d],"turned",k.trim);
      for(const z of [c,d]) banister(p,[a,r.y,z],[b,r.y,z],"turned",k.trim);
    }
    for (const side of SIDES) openings(p, r, side);
  }
  if (well) {
    const [a, b, c, e] = well.box, y = r.y, t = 0.85, free = (s: Side) => s !== well.up && !(s === "n" ? c - z0 < 0.2 : s === "s" ? z1 - e < 0.2 : s === "w" ? a - x0 < 0.2 : x1 - b < 0.2);
    // The cut edge of the floor, then a railing on the sides you could fall from.
    p.ink(k.trim ?? LIME).quad(a, y - t, c, b, y - t, c, b, y, c, a, y, c).quad(b, y - t, e, a, y - t, e, a, y, e, b, y, e).quad(a, y - t, e, a, y - t, c, a, y, c, a, y, e).quad(b, y - t, c, b, y - t, e, b, y, e, b, y, c);
    const g = 0.13;
    if (free("n")) banister(p, [a - g, y, c - g], [b + g, y, c - g], well.rail, well.paint); if (free("s")) banister(p, [a - g, y, e + g], [b + g, y, e + g], well.rail, well.paint);
    if (free("w")) banister(p, [a - g, y, c], [a - g, y, e], well.rail, well.paint); if (free("e")) banister(p, [b + g, y, c], [b + g, y, e], well.rail, well.paint);
  }
  for (const q of r.decks ?? []) {
    const [a, b, c, e] = q.box, y = r.y + q.y, paint = q.paint ?? WOOD, g = 0.13;
    p.ink(k.trim ?? LIME).box(a, b, y - 0.4, y - 0.02, c, e, "ud"); p.ink(k.ceiling ?? LIME, M.paint, { line: 1 }).slab(a, b, c, e, y - 0.4, true); lay(p, q.box, y, k);
    const has = (s: string) => q.rails?.includes(s);
    if (has("n")) banister(p, [a + g, y, c + g], [b - g, y, c + g], q.rail, paint); if (has("s")) banister(p, [a + g, y, e - g], [b - g, y, e - g], q.rail, paint);
    if (has("w")) banister(p, [a + g, y, c + g], [a + g, y, e - g], q.rail, paint); if (has("e")) banister(p, [b - g, y, c + g], [b - g, y, e - g], q.rail, paint);
  }
}

/** One leaf of a door. Its hinge stands at x = 0 and it hangs towards +x, seen from both sides. */
export function leaf(p: Press, w: number, h: number, paint: string, trim: string = BRASS, style: "panel" | "plank" | "glass" | "carved" = "panel") {
  const t = 0.07;
  if (style === "glass") {
    p.ink(paint, M.paint).box(0, 0.16, 0, h, -t, t, "").box(w - 0.16, w, 0, h, -t, t, "").box(0.16, w - 0.16, 0, 0.5, -t, t, "lr").box(0.16, w - 0.16, h - 0.18, h, -t, t, "lr");
    for (const y of [0.36, 0.68]) p.box(0.16, w - 0.16, h * y - 0.04, h * y + 0.04, -t * 0.6, t * 0.6, "lr"); p.box(w / 2 - 0.03, w / 2 + 0.03, 0.5, h - 0.18, -t * 0.6, t * 0.6, "ud");
  } else {
    p.ink(paint, style === "plank" ? M.plank : M.paint).box(0, w, 0.02, h, -t, t, "");
    for (const s of [0, PI]) p.at(w / 2, 0, 0, s, () => {
      const q = w / 2;
      if (style === "plank") { p.ink(IRON, M.iron); for (const y of [0.5, h * 0.5, h - 0.5]) p.box(-q + 0.04, q - 0.2, y - 0.07, y + 0.07, t, t + 0.04, "b"); return; }
      for (const [a, b] of [[0.3, h * 0.34], [h * 0.4, h * 0.66], [h * 0.72, h - 0.3]] as const) for (const e of w > 1.3 ? [-1, 1] : [0]) {
        const c = e ? e * q * 0.47 : 0, u = e ? q * 0.36 : q * 0.72;
        p.ink(paint, M.paint, { hollow: 0.2, line: 1 }).face(c - u, c + u, a, b, t + 0.012); p.ink(paint).box(c - u + 0.08, c + u - 0.08, a + 0.08, b - 0.08, t, t + 0.05, "b");
        if (style === "carved") p.ink(trim, M.paint, { line: 1 }).lathe([[0.02, -0.12], [min(u, (b - a) / 2) * 0.5, 0], [0.02, 0.12]], c, (a + b) / 2, t + 0.05, 8, true);
      }
    });
  }
  p.ink(trim, M.iron); for (const e of [-1, 1]) { p.box(w - 0.24, w - 0.12, 1.2, 1.6, e > 0 ? t : -t - 0.05, e > 0 ? t + 0.05 : -t, ""); p.lathe([[0.03, -0.09], [0.09, 0], [0.03, 0.09]], w - 0.18, 1.5, e * (t + 0.13), 7, true); }
}
export { DOOR_HIGH, abs };
