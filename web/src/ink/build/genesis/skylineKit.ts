import { C, M, PI, ceil, cos, hypot, max, min, round, seen, sin, type Level, type Matter, type Press } from "../places/kit";

/**
 * Parts of Skyline House: concrete that shows the boards it was cast in, walnut in long planks,
 * rows of upright fins, sheets of bronze glass and a stair made of one copper ribbon.
 */
export const CAST = seen("#bdae98"), PALE = seen("#d6c7ab"), WALNUT = seen("#91582f"), DARK = seen("#6a3d25"), WARM = seen("#c98d52"), BRONZE = seen("#43352e"), COPPER = seen("#d2733c"), RUST = seen("#8f4526");
/** Boards of 40 cm for concrete, narrower ones for wood. */
const LAID = 1 / 0.4, PLANK = 1 / 0.36, PIECE = 17;
export type Boards = { /** Boards that stand instead of lie. */ up?: boolean; wood?: boolean; paint?: string; d: Level };

/** One face towards +z that shows its boards. Every second one is a little darker. */
export function boards(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, o: Boards) {
  const { up = false, wood = false, d } = o, k = wood ? PLANK : LAID, n = max(1, ceil((x1 - x0) / PIECE)), paint = o.paint ?? (wood ? WALNUT : CAST);
  if (!d) return void p.ink(paint, M.plaster, { phase: 121 }).face(x0, x1, y0, y1, z);
  p.ink(paint, M.ring, { phase: 1 });
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
    p.quad(a, y0, z, b, y0, z, b, y1, z, a, y1, z, up ? [a * k, 0, b * k, 0, b * k, 0, a * k, 0] : [y0 * k, 0, y0 * k, 0, y1 * k, 0, y1 * k, 0]);
  }
}
/** A solid of cast concrete or planks. `skip` names hidden sides as in Press.box. `under` paints its lower side. */
export function block(p: Press, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip: string, o: Boards & { top?: string; under?: string; stuff?: Matter }) {
  const paint = o.paint ?? (o.wood ? WALNUT : CAST);
  if (!skip.includes("f")) boards(p, x0, x1, y0, y1, z1, o);
  if (!skip.includes("b")) p.at(0, 0, 0, PI, () => boards(p, -x1, -x0, y0, y1, -z0, o));
  if (!skip.includes("r")) p.at(0, 0, 0, PI / 2, () => boards(p, -z1, -z0, y0, y1, x1, o));
  if (!skip.includes("l")) p.at(0, 0, 0, -PI / 2, () => boards(p, z0, z1, y0, y1, -x0, o));
  if (!skip.includes("u")) p.ink(o.top ?? paint, o.stuff ?? M.plaster, { phase: 122 }).slab(x0, x1, z0, z1, y1);
  if (!skip.includes("d")) p.ink(o.under ?? paint, o.under ? M.lamp : M.plaster, o.under ? { phase: 8, line: 1 } : { phase: 122, hollow: 0.25 }).slab(x0, x1, z0, z1, y0, true);
}
/** Joints between the sheets of the mould, with the small round holes of its ties. Lay it over a wall of cast concrete. */
export function forms(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, d: Level, step = 6.4) {
  if (d < 2) return;
  const n = max(1, round((x1 - x0) / step)), s = (x1 - x0) / n, m = max(1, round((y1 - y0) / 2.3)), ink = () => p.ink(seen("#6d6156"), M.paint, { line: 0 });
  for (let i = 0; i < n; i++) {
    const x = x0 + s * i;
    if (i) ink().face(x - 0.025, x + 0.025, y0, y1, z + 0.02);
    for (let j = 0; j < m; j++) for (const e of [0.2, 0.8]) { const X = x + s * e, Y = y0 + ((y1 - y0) * (j + 0.5)) / m; ink().face(X - 0.06, X + 0.06, Y - 0.06, Y + 0.06, z + 0.02); }
  }
}
/** Upright fins from y0 to y1 that stand out from z0 to z1. */
export function fins(p: Press, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, d: Level, step = 1.05, wide = 0.16, paint = WALNUT) {
  if (!d) return;
  const n = max(1, round((x1 - x0) / (d > 1 ? step : step * 3)));
  p.ink(paint, M.plaster, { phase: 122 });
  for (let i = 0; i <= n; i++) { const x = min(x1 - wide / 2, max(x0 + wide / 2, x0 + ((x1 - x0) * i) / n)); p.box(x - wide / 2, x + wide / 2, y0, y1, z0, z1, "bud"); }
}
/** Bronze glass that lights up after dark. */
export function glaze(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, phase: number, wide = 2.2, rows = 1) {
  const cols = max(1, round((x1 - x0) / wide)), n = ceil((x1 - x0) / 16), at = (i: number) => round((cols * i) / n);
  p.ink(BRONZE, M.glass, { phase });
  for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), u = x0 + ((x1 - x0) * a) / cols, v = x0 + ((x1 - x0) * b) / cols; if (b > a) p.quad(u, y0, z, v, y0, z, v, y1, z, u, y1, z, [a, 0, b, 0, b, rows, a, rows]); }
}
/** A railing of slim posts and tight wires between two points at the same height. */
export function cable(p: Press, ax: number, az: number, bx: number, bz: number, y: number, d: Level, h = 1.2) {
  if (!d) return;
  const l = hypot(bx - ax, bz - az), n = max(1, round(l / (d > 1 ? 2.9 : 6)));
  p.at(ax, y, az, Math.atan2(-(bz - az), bx - ax), () => {
    p.ink(BRONZE, M.iron, { line: 1 }).box(0, l, h - 0.06, h + 0.04, -0.07, 0.07, "lr");
    for (let i = 0; i <= n; i++) { const x = (l * i) / n; p.box(x - 0.045, x + 0.045, 0, h, -0.045, 0.045, d > 1 ? "ud" : "udlr"); }
    p.ink(BRONZE, M.iron, { line: 0 }); for (const k of d > 1 ? [0.24, 0.48, 0.72] : [0.5]) p.box(0, l, h * k, h * k + 0.035, -0.02, 0.02, "udlr");
  });
}
/** A line of light. */
export const glow = (p: Press, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip = "") => p.ink(C.glow, M.lamp, { phase: 8, line: 0 }).box(x0, x1, y0, y1, z0, z1, skip);

/**
 * The stair: one sheet of copper wound round nothing. It leaves the ground towards +z and lands towards -x
 * at height y1, after one turn and a quarter. r and R are its inner and outer edge.
 */
export function ribbonStair(p: Press, x: number, z: number, y1: number, r: number, R: number, d: Level) {
  const n = d > 1 ? 40 : d ? 18 : 9, turn = 2.5 * PI, up = 1.35, low = 0.42;
  const at = (i: number, q: number): [number, number] => { const a = -(turn * i) / n; return [x + sin(a) * q, z + cos(a) * q]; }, rise = (i: number) => (y1 * i) / n;
  /** A strip between two radii or two heights, from step i to the next. */
  const strip = (i: number, q0: number, h0: number, q1: number, h1: number) => { const [a, b] = at(i, q0), [c, e] = at(i + 1, q0), [f, g] = at(i + 1, q1), [u, v] = at(i, q1), Y = rise(i), T = rise(i + 1); p.quad(a, Y + h0, b, c, T + h0, e, f, T + h1, g, u, Y + h1, v); };
  for (let i = 0; i < n; i++) {
    // Both cheeks: the sheet seen from outside, from inside, and its bright upper edge.
    p.ink(COPPER, M.paint, { glow: 0.1 }); strip(i, R, up, R, -low); strip(i, r, -low, r, up);
    if (d) { p.ink(RUST); strip(i, R - 0.12, -0.02, R - 0.12, up); strip(i, r + 0.12, up, r + 0.12, -0.02); p.ink(seen("#f0a264"), M.paint, { line: 1 }); strip(i, R - 0.12, up, R, up); strip(i, r, up, r + 0.12, up); }
    p.ink(seen("#b8643a"), M.paint, { glow: 0.16 }); strip(i, R, -low, r, -low);
    // Walnut treads, each one level.
    const Y = rise(i + 1) - 0.06, [a, b] = at(i, r), [c, e] = at(i, R), [f, g] = at(i + 1, R), [u, v] = at(i + 1, r);
    if (d) p.ink(WARM, M.paint).quad(a, Y, b, u, Y, v, f, Y, g, c, Y, e); else { p.ink(WARM); strip(i, r, 0, R, 0); }
    if (d > 1) { p.ink(DARK, M.paint, { line: 1 }).quad(a, Y - 0.3, b, a, Y, b, c, Y, e, c, Y - 0.3, e); p.ink(C.glow, M.lamp, { phase: 8, line: 0 }); strip(i, R - 0.13, up - 0.2, R - 0.13, up - 0.1); }
  }
}
