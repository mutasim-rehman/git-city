import { seen } from "../../palette";
import { sow } from "../../nature/garden";
import { roofs } from "../backdrop";
import { awning, extras, look, rnd } from "../facade";
import { MIXED, W, ball, box, bulbs, cable, cat, cup, cut, disc, jar, rug, sack, teapot, tube, type V3 } from "../fittings";
import { dome, house, turret } from "../house";
import { M, Press, archLine, type Pt } from "../press";
import { carpets, cart, chai, charpai, dupattas, juice, kites, lamppost, matkas, motorbike } from "../props";
import { cage, samovar } from "../rooms";
import { DEEP, LOFT, wheel } from "../workshop";
import { CUT, FAR_X, LOW, crescent, flock, ground, steaming, stroll, type Place } from "./common";

/** Lantern Lane: the taxi garage behind the night market. Tea is always on. */
const s = seen, { sin, cos, PI, floor } = Math;
const LIGHTS = [W.amber, "#ff7a5c", "#ffd25a", "#5fd0c0", "#ff8fb5"];

/** Coloured glass in a brass frame, as big as you like. 0 is a pear, 1 a drum, 2 a star. */
function glow(p: Press, x: number, y: number, z: number, k: number, light: string, top: number, kind = 0) {
  const n = 8, side: Pt[] = kind === 1 ? [[0.2, -0.4], [0.26, -0.3], [0.26, 0.26], [0.2, 0.36]] : [[0.13, -0.24], [0.27, -0.12], [0.33, 0.06], [0.27, 0.26], [0.15, 0.4]];
  p.ink(W.iron, M.iron, { line: 1 }).rod(x, y + 0.6 * k, z, x, top, z, 0.018);
  if (kind === 2) {
    p.ink(light, M.lamp, { phase: 9 }); ball(p, x, y, z, 0.3 * k, 0.3 * k, 8);
    p.ink(light, M.lamp, { phase: 8, line: 2 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + PI / 8, l = (i % 2 ? 0.62 : 0.5) * k; tube(p, [x + 0.2 * k * cos(a), y + 0.2 * k * sin(a), z + 0.05], [x + l * cos(a), y + l * sin(a), z + 0.05], 0.13 * k, 0.01, 4, false); }
    tube(p, [x, y, z + 0.2 * k], [x, y, z + 0.6 * k], 0.15 * k, 0.01, 4, false); p.ink(W.brass); tube(p, [x, y + 0.5 * k, z], [x, y + 0.66 * k, z], 0.05 * k, 0.03 * k, 6);
    return;
  }
  p.ink(light, M.lamp, { phase: 9, line: 1 }).lathe(side.map(([r, h]): Pt => [r * k, h * k]), x, y, z, n, false).ink(W.brass, M.iron, { line: 1 });
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; for (let j = 1; j < side.length; j++) p.rod(x + side[j - 1]![0] * 1.03 * k * sin(a), y + side[j - 1]![1] * k, z + side[j - 1]![0] * 1.03 * k * cos(a), x + side[j]![0] * 1.03 * k * sin(a), y + side[j]![1] * k, z + side[j]![0] * 1.03 * k * cos(a), 0.022 * k); }
  p.ink(W.brass).lathe([[0.02, -0.58], [0.06, -0.5], [0.03, -0.42], [0.2, -0.32], [0.18, -0.24]].map(([r, h]): Pt => [r! * k, h! * k]), x, y, z, n, true).lathe([[0.22, 0.34], [0.23, 0.4], [0.08, 0.56], [0.05, 0.66], [0.02, 0.68]].map(([r, h]): Pt => [r! * k, h! * k]), x, y, z, n, true);
}
/** A knotted rug hung up by its short end. */
export function wallRug(p: Press, x: number, top: number, z: number, hw: number, hh: number, paint: string) {
  const u = hw * 1.6, v = hh * 1.6, y = top - hh;
  p.ink(paint, M.rug, { phase: Math.round(u * 4) + 16 * Math.round(v * 4), line: 1 }).quad(x - hw, y - hh, z, x + hw, y - hh, z, x + hw, y + hh, z, x - hw, y + hh, z, [-u, -v, u, -v, u, v, -u, v]);
  p.ink(W.cream, M.tin, { line: 0 }).face(x - hw, x + hw, y - hh - 0.16, y - hh, z - 0.005);
}
/** A copper kettle fit for a street. The spout points right. */
function kettle(p: Press, x: number, y: number, z: number, k: number) {
  const o = (l: number[][]) => l.map(([r, h]): Pt => [r! * k, h! * k]);
  p.ink(s("#d9853f")).lathe(o([[0.5, 0], [0.86, 0.06], [1.05, 0.4], [1.0, 0.82], [0.7, 1.14], [0.42, 1.24]]), x, y, z, 22, true);
  p.ink(W.brass).lathe(o([[0.46, 1.22], [0.48, 1.3], [0.34, 1.42], [0.1, 1.5], [0.06, 1.6], [0.13, 1.7], [0.02, 1.8]]), x, y, z, 16, true).lathe(o([[1.05, 0.44], [1.09, 0.5], [1.05, 0.56]]), x, y, z, 22, true);
  p.ink(s("#d9853f")); const a: V3 = [x + 0.88 * k, y + 0.36 * k, z], b: V3 = [x + 1.42 * k, y + 0.72 * k, z], c: V3 = [x + 1.6 * k, y + 1.2 * k, z]; tube(p, a, b, 0.26 * k, 0.16 * k, 9, false); tube(p, b, c, 0.16 * k, 0.11 * k, 9);
  p.ink(W.dark); let last: V3 | null = null; for (let i = 0; i <= 12; i++) { const t = (i / 12) * PI, q: V3 = [x + 0.72 * k * cos(t), y + (1.0 + 0.98 * sin(t)) * k, z]; if (last) tube(p, last, q, 0.07 * k, 0.07 * k, 6, false); last = q; }
}
/** A chest of tea: planks, tin corners, and the name of a garden far away. */
function teaChest(p: Press, x: number, y: number, z: number, k: number, yaw: number, seed: number) {
  p.at(x, y, z, yaw, () => {
    p.ink([W.pale, s("#b98a58"), s("#a8744a")][seed % 3]!, M.plank, { glow: 0.5 }).box(-0.7 * k, 0.7 * k, 0, 1.1 * k, -0.4, 0.5, "b");
    p.ink(W.iron, M.paint, { line: 1 }); for (const e of [-1, 1]) p.box(e < 0 ? -0.72 * k : 0.6 * k, e < 0 ? -0.6 * k : 0.72 * k, -0.01, 1.12 * k, 0.5, 0.53, "b"); p.box(-0.72 * k, 0.72 * k, 1.0 * k, 1.12 * k, 0.5, 0.53, "b").box(-0.72 * k, 0.72 * k, -0.01, 0.1 * k, 0.5, 0.53, "b");
    p.ink([W.crimson, W.teal, W.indigo, W.mustard][seed % 4]!, M.paint, { line: 1, glow: 0.4 }); disc(p, 0, 0.56 * k, 0.5, 0.3 * k, 0.02, 14); p.ink(W.cream, M.paint, { line: 0, glow: 0.4 });
    if (seed % 2) p.flat([[-0.16 * k, 0.44 * k], [0.02 * k, 0.4 * k], [0.18 * k, 0.6 * k], [0.16 * k, 0.74 * k], [-0.02 * k, 0.68 * k]], 0.525); else { disc(p, -0.02 * k, 0.53 * k, 0.522, 0.13 * k, 0.005, 10); p.flat([[0.08 * k, 0.5 * k], [0.24 * k, 0.6 * k], [0.21 * k, 0.65 * k], [0.08 * k, 0.6 * k]], 0.525); }
  });
}

export const lantern: Place = {
  inside(h) {
    const { p, w, roof } = h;
    // Every lamp a driver ever brought back from somewhere.
    ([[-9.6, 7.9, 9.6, 1.7, 0, 1], [-7.1, 9.0, 6.2, 1.5, 3, 0], [-5.0, 8.2, 9.8, 2.0, 2, 0], [-3.2, 10.6, 6.4, 1.7, 1, 1], [-1.6, 8.7, 8.6, 1.5, 4, 2], [0.2, 11.4, 5.4, 2.2, 0, 0], [1.4, 9.3, 9.4, 2.5, 1, 0], [3.4, 10.6, 6.6, 1.6, 3, 1], [4.6, 8.4, 8.8, 1.9, 2, 2], [6.8, 9.2, 6.2, 1.8, 4, 0], [8.4, 7.9, 9.4, 1.8, 0, 0], [10.4, 7.8, 6.6, 1.5, 1, 1], [-11.4, 7.5, 7.0, 1.3, 1, 0]] as const).forEach(([x, y, z, k, c, kind]) => glow(p, x, y, z, k, LIGHTS[c]!, roof.under(x), kind));
    bulbs(p, [-12.9, 6.5, 9.4], [12.9, 6.5, 9.4], 0.42, 34); bulbs(p, [-12.9, 6.6, 2.9], [12.9, 6.6, 2.9], 0.3, 26);
    // The tea bar stands on a stage, so the drivers can see who is next.
    p.ink(W.wood, M.plank).box(7.9, 12.9, 0, 0.9, 0.05, 1.15, "").ink(W.teal, M.plank).box(8.0, 12.9, 0.9, 2.1, 1.1, 1.5, "").ink(W.brass).box(7.9, 12.95, 2.1, 2.22, 0.98, 1.72, "");
    samovar(p, 8.75, 2.2, 1.3, 1.15); samovar(p, 12.1, 2.2, 1.3, 1.0); teapot(p, 11.1, 2.22, 1.35, 0.4, W.cream, 1.5); for (let i = 0; i < 5; i++) cup(p, 9.55 + i * 0.27, 2.22, 1.45, [W.cream, W.sky, W.rose][i % 3]!);
    h.people.push({ x: 10.2, y: 0.9, z: 0.6, yaw: 0.05, pose: 7, who: 31, look: "elder" });
    for (let j = 0; j < 3; j++) {
      const y = 3.75 + j * 0.95; p.ink(W.dark).box(8.1, 12.8, y - 0.09, y, 0.02, 0.62, "b");
      for (let i = 0; i < 6; i++) { const x = 8.5 + i * 0.78; if (j === 1) jar(p, x, y, 0.32, [W.mustard, W.crimson, W.olive, W.clay, W.brass, W.plum][i]!, 1.5); else teapot(p, x, y, 0.32, i % 2 ? 0.3 : -0.2, MIXED[(i * 3 + j) % 8]!, 1.25); }
    }
    awning(p, 10.4, 7.0, 5.0, 1.7, W.crimson, true, true, 1);
    h.out.signs.push({ x: 10.4, y: 6.36, z: 1.86, yaw: 0, w: 3.8, h: 0.71, cell: 17 });
    // Rugs hang over the rail of the drawing office until somebody buys them.
    ([[-12.0, 0.72, 1.3, W.crimson], [-10.3, 0.78, 1.5, W.indigo], [-8.6, 0.72, 1.2, W.clay], [-6.95, 0.76, 1.42, W.deep]] as const).forEach(([x, hw, hh, c]) => wallRug(p, x, LOFT.y + 1.14, LOFT.z + 0.17, hw, hh, c));
    // The parrot knows every fare in the city.
    p.at(0, 2.1, 0, 0, () => cage(p, 7.9, 2.35, 8.0));
    // Somewhere to sit between two trips.
    rug(p, -11.0, 10.2, 1.7, 1.3, W.crimson); p.at(-11.2, 0, 10.5, 0.12, () => charpai(p)); h.people.push({ x: -10.8, y: 0, z: 10.75, yaw: 0.2, pose: 1, who: 32, look: "kameez" }, { x: -12.0, y: 0, z: 10.6, yaw: 0.5, pose: 1, who: 33, look: "sadri" }); cup(p, -9.7, 0, 11.4, W.cream); teapot(p, -9.3, 0.02, 11.0, 0.3, W.teal, 1.3);
    // Spices, waiting for the stall next door.
    for (const [x, z, c, k] of [[11.4, 10.9, W.mustard, 1], [12.3, 10.2, W.crimson, 1.15], [12.25, 11.3, W.olive, 0.85]] as const) sack(p, x, z, c, k);
    // A taxi sign on the wall for each year in the trade.
    p.at(12.92, 0, 0, -PI / 2, () => { for (let i = 0; i < 6; i++) { const x = 3.1 + (i % 3) * 2.7, y = 5.7 - floor(i / 3) * 1.55; p.ink(i % 2 ? W.mustard : W.cream).box(x - 1.0, x + 1.0, y, y + 0.8, 0.02, 0.2, "b").ink(W.iron, M.paint, { line: 0 }); for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) if ((k + j) % 2) p.face(x - 1 + k * 0.25, x - 0.75 + k * 0.25, y + 0.02 + j * 0.14, y + 0.16 + j * 0.14, 0.205); } });
    w.ink(s("#e0b040"), M.plaster, { phase: 120, line: 1 });
    void DEEP; void wheel;
  },
  outside(h) {
    const { near, far, yard: p, garden: g, out } = h, z = CUT, r = rnd(23);
    ground(h, {
      top: [s("#a8745c"), M.paving], back: [s("#7a5a58"), M.paving], kerb: s("#d8b48c"),
      beds: [["#5a3038", LOW - 0.3, 0, 1], ["#7c3f36", -1.7, 0.08, 0.36], ["#643446", -8.6, 0.16, 0.2], ["#3f2744", -10.4, 0.2, 0.14]],
      stones: [[["#96584a", "#a8705a", "#5a3440"], -1.2, -2.2], [["#7a4656", "#8a5a5c"], -8.9, -10]], keep: (x) => x > 12 && x < 18,
    });
    // The lane on both sides, with its shops open late.
    const block = (x: number, d: number, w: number, storeys: number, name: "haveli" | "saddar" | "brick" | "mall", seed: number, detail: 0 | 1 | 2) => far.at(x, LOW, d, 0, () => house(far, { w, d: 11, storeys, look: look(name, seed), seed, sides: { front: "street", back: "none", left: "wall", right: "wall" }, detail }, detail > 1 ? out : extras()));
    block(-23.8, -1.5, 13, 3, "haveli", 12, 2); block(-37.6, -2, 14, 2, "saddar", 5, 2); block(28.5, -1.5, 13, 3, "brick", 9, 2); block(42.5, -2, 14, 3, "haveli", 21, 1); block(-52, -2, 14, 3, "brick", 31, 1);
    for (let x = -64; x < 66; ) { const w = 11 + r() * 5; block(x + w / 2, -24 - 5 * r(), w, 2 + floor(r() * 3), (["haveli", "brick", "saddar"] as const)[floor(r() * 3)]!, floor(r() * 90), 0); x += w + 0.4; }
    // The green dome at the end of the lane, and its two minarets.
    const k = look("haveli", 4);
    far.at(-15.5, LOW, -46, 0, () => { far.ink(s("#efe0bd"), M.block).box(-12, 12, 0, 16, -8, 8, "d").ink(s("#e8cf98")).box(-12.6, 12.6, 16, 17, -8.6, 8.6, ""); for (let i = 0; i < 5; i++) far.ink(s("#2f7d84"), M.tile).plate(archLine("ogee", -9.2 + i * 4.6, 10, 3, 2.6).concat([[-9.2 + i * 4.6 - 1.5, 5], [-9.2 + i * 4.6 + 1.5, 5]].reverse() as Pt[]).reverse(), 8, 8.05, true); dome(far, 0, 17, 0, 8.2, s("#3f9a72"), s("#efe0bd"), 2); for (const e of [-1, 1]) turret(far, e * 13.6, 4, 1.7, 0, 27, k, s("#3f9a72"), 2); bulbs(far, [-13.6, 27.4, 5.6], [0, 33, 5.6], 2.2, 18); bulbs(far, [0, 33, 5.6], [13.6, 27.4, 5.6], 2.2, 18); });
    // Stalls along the pavement.
    near.at(-19.6, LOW, 10.6, 0.06, () => chai(near)); near.at(-24.8, LOW, 10.4, 0, () => carpets(near)); near.at(-29.4, LOW, 10.8, PI / 2, () => juice(near)); near.at(-33.4, LOW, 10.4, 0, () => dupattas(near)); near.at(24.6, LOW, 10.4, -0.08, () => kites(near)); near.at(28.8, LOW, 10.8, PI / 2, () => cart(near)); near.at(19.4, LOW, 10.9, 0.1, () => matkas(near)); near.at(-15.6, LOW, 12.4, 1.3, () => motorbike(near)); near.at(33.4, LOW, 12.6, 0, () => lamppost(near));
    for (const [a, b, sag] of [[[-14.8, 6.4, 11.8], [-31, 9.4, 7], 1.2], [[-14.8, 6.2, 11.8], [-24, 5.6, 12.6], 0.7], [[14.9, 6.4, 11.8], [35, 9.2, 7], 1.6], [[-31, 9.4, 7], [-50, 9, 7], 1.4], [[18.9, 5.8, 12.6], [30, 6.4, 12.4], 0.8]] as [V3, V3, number][]) bulbs(near, a, b, sag, 22);
    sow(g, "banyan", 36.5, LOW, 4.6, 11, 0.9);
    // The kettle over the door has been boiling since 1961.
    near.ink(W.wood).box(9.7, 13.5, 9.2, 9.42, 8, 10.6, ""); for (const e of [10, 13.2]) near.box(e - 0.14, e + 0.14, 6.9, 9.2, 8.2, 8.5, "").box(e - 0.14, e + 0.14, 6.9, 9.2, 10.1, 10.4, ""); near.ink(W.iron).lathe([[1.0, 0], [1.1, 0.1], [0.96, 0.26], [0.02, 0.28]], 11.5, 9.42, 9.3, 16, true); kettle(near, 11.5, 9.68, 9.3, 1.24);
    steaming(h, 13.6, 11.4, 9.3, 0.42, 3.4, "#d9b9a0", false, 5);
    // The tea cellar: three brick vaults.
    const foot = -8.0, spring = -4.9, rise = 2.1, wide = 7.4;
    [-10.2, -1.9, 6.4].forEach((c, i) => {
      const line = archLine("round", c, spring, wide, rise, 12), shape = [...line, [c + wide / 2, foot], [c - wide / 2, foot]] as Pt[];
      p.ink(s("#7d3f34"), M.brick, { phase: 120, glow: 0.55 }); { let a = 0; shape.forEach(([x, y], j) => { const [u, v] = shape[(j + 1) % shape.length]!; a += x * v - u * y; }); p.flat(a < 0 ? [...shape].reverse() : shape, z + 0.04); }
      const n = line.length - 1; p.ink(s("#d08a5c"), M.ring, { glow: 0.3 });
      for (let j = 0; j < n; j++) { const [ax, ay] = line[j]!, [bx, by] = line[j + 1]!, q = (x: number, y: number, t: number): Pt => { const dx = x - c, dy = (y - spring) * 1.76 + 0.001, l = Math.hypot(dx, dy); return [x + (dx / l) * t, y + (dy / l) * t]; }, A = q(ax, ay, 0.5), B = q(bx, by, 0.5); p.quad(ax, ay, z + 0.5, bx, by, z + 0.5, B[0], B[1], z + 0.5, A[0], A[1], z + 0.5, [j, 0, j + 1, 0, j + 1, 1, j, 1]).quad(bx, by, z + 0.5, ax, ay, z + 0.5, ax, ay, z, bx, by, z); }
      p.ink(s("#b86a48"), M.brick, { glow: 0.3 }); for (const e of [-1, 1]) p.box(c + e * (wide / 2 + 0.22) - 0.24, c + e * (wide / 2 + 0.22) + 0.24, foot, spring, z, z + 0.5, "b");
      glow(p, c + [0.6, -0.8, 0.2][i]!, spring + 0.35, z + 0.8, 1.7, LIGHTS[[2, 0, 1][i]!]!, spring + rise - 0.1, 0); p.shine(c + [0.6, -0.8, 0.2][i]!, spring + 0.3, z + 1.2, 7, 1.1, 0);
    });
    p.ink(s("#b98a62"), M.block).box(-14.6, 10.8, foot - 0.4, foot, z, z + 1.5, "b");
    for (const [x, y, q, yaw, n] of [[-13.0, 0, 1.12, 0.06, 0], [-11.3, 0, 1.12, -0.04, 1], [-12.2, 1.24, 1.05, 0.03, 2], [-9.7, 0, 1.0, 0.02, 3], [-4.6, 0, 1.2, 0, 4], [-4.5, 1.33, 1.0, 0.08, 5], [-2.9, 0, 1.05, -0.05, 6], [8.6, 0, 1.12, 0.03, 7], [8.5, 1.24, 0.95, -0.06, 8]] as const) teaChest(p, x, foot + y, z + 0.6, q, yaw, n);
    for (const [x, c, q] of [[-8.4, W.clay, 2.2], [-7.2, W.teal, 1.8], [0.4, W.clay, 2.3], [3.4, W.mustard, 1.9], [4.7, W.clay, 2.4]] as const) p.ink(c, M.paint, { glow: 0.3 }).lathe([[0.2, 0], [0.42, 0.24], [0.46, 0.6], [0.26, 0.86], [0.3, 0.98], [0.22, 0.98]].map(([a, b]): Pt => [a! * q, b! * q]), x, foot, z + 1.0, 14, true);
    p.at(0, foot, z + 1.0, 0, () => { p.ink(W.wood, M.plank); box(p, 6.4, 0.9, 0, 1.5, 0.1, 0.7); for (const e of [-0.6, 0.6]) box(p, 6.4 + e, 0, 0, 0.1, 0.9, 0.5); p.ink(W.paper); box(p, 6.2, 1.0, 0.05, 0.6, 0.06, 0.44); p.ink(W.brass); disc(p, 6.8, 1.24, 0, 0.16, 0.04, 12); cat(p, -4.45, 2.43, -0.2, 0.7, W.steel); });
    h.people.push({ x: 7.35, y: foot, z: z + 1.0, yaw: -1.0, pose: 7, who: 34, look: "sadri" });
    // The mouse has the best seat.
    const mouse = new Press(); mouse.ink(s("#b8a08c")); ball(mouse, 0, 0.14, 0, 0.2, 0.14, 9); ball(mouse, 0.2, 0.17, 0, 0.1, 0.09, 7); disc(mouse, 0.14, 0.28, 0.02, 0.08, 0.02, 8); mouse.ink(W.iron); ball(mouse, 0.27, 0.19, 0.06, 0.02, 0.02, 5); mouse.ink(W.rose, M.iron); cable(mouse, [[-0.18, 0.1, 0], [-0.4, 0.05, 0], [-0.52, 0.14, 0], [-0.66, 0.1, 0]], 0.018);
    h.movers.push({ p: mouse, at: [-2.9, foot + 1.16, z + 0.9], go: (t) => { const f = t % 9, run = f < 5 ? 0 : f < 5.8 ? (f - 5) / 0.8 : f < 8.2 ? 1 : 1 - (f - 8.2) / 0.8; return { x: -0.42 + 0.84 * run, y: f > 5 && f < 5.8 ? 0.05 * sin((f - 5) * 24) : 0, yaw: f > 5.8 ? PI : 0 }; } });
    // Beside it the well, older than the street.
    const c = 14.9, deep = -10.6;
    p.ink(s("#2a1e30"), M.paint, { hollow: 0.35 }).face(c - 1.5, c + 1.5, deep, LOW - 0.02, z + 0.05).ink(s("#b8674a"), M.brick, { glow: 0.2 }); for (const e of [-1, 1]) p.box(c + e * 1.72 - 0.26, c + e * 1.72 + 0.26, deep - 0.4, LOW - 0.34, z, z + 0.4, "b");
    p.ink(s("#2f7f86")).face(c - 1.5, c + 1.5, deep, -8.7, z + 0.09).ink(W.sky, M.tin, { line: 0 }).face(c - 1.1, c + 0.2, -8.96, -8.88, z + 0.1).face(c + 0.5, c + 1.2, -9.3, -9.23, z + 0.1).face(c - 0.7, c + 0.6, -9.8, -9.74, z + 0.1); for (let i = 0; i < 7; i++) p.ink(W.iron, M.iron, { line: 1 }).rod(c + 1.1, -2 - i * 0.9, z + 0.14, c + 1.46, -2 - i * 0.9, z + 0.14, 0.04);
    near.at(c + 0.2, LOW, 13.7, 0, () => { near.ink(s("#d08a5c"), M.brick).lathe([[1.9, 0], [1.9, 1.2]], 0, 0, 0, 20, false).ink(s("#efd9ae"), M.block).lathe([[1.98, 1.2], [1.98, 1.4], [1.44, 1.42]], 0, 0, 0, 20, false).ink(s("#241a28"), M.paint, { hollow: 0.8 }).lathe([[1.44, 1.42], [1.4, 1.05], [0.02, 1.04]], 0, 0, 0, 20, false).ink(W.wood); for (const e of [-1, 1]) near.box(e * 1.7 - 0.12, e * 1.7 + 0.12, 1.3, 4.0, -0.12, 0.12, ""); near.box(-2.1, 2.1, 3.9, 4.14, -0.16, 0.16, "").ink(W.crimson, M.roof).quad(-2.4, 4.0, 1.1, 2.4, 4.0, 1.1, 2.0, 5.0, 0, -2.0, 5.0, 0).quad(2.4, 4.0, -1.1, -2.4, 4.0, -1.1, -2.0, 5.0, 0, 2.0, 5.0, 0); near.ink(W.iron, M.iron); tube(near, [-0.12, 3.6, 0], [0.12, 3.6, 0], 0.32, 0.32, 14); });
    const pail = new Press(); pail.ink(W.pale, M.plank).lathe([[0.3, 0], [0.4, 0.66]], 0, 0, 0, 12, true).ink(W.iron, M.iron).lathe([[0.33, 0.12], [0.35, 0.2]], 0, 0, 0, 12, true).lathe([[0.38, 0.46], [0.4, 0.54]], 0, 0, 0, 12, true).rod(-0.4, 0.64, 0, 0, 1.06, 0, 0.03).rod(0.4, 0.64, 0, 0, 1.06, 0, 0.03).ink(W.pale, M.iron, { line: 1 }).rod(0, 1.06, 0, 0, 12, 0, 0.03);
    h.movers.push({ p: pail, at: [c - 0.2, -8.9, z + 0.42], go: (t) => ({ y: 2.6 * (1 - cos(t * 0.35)) , yaw: 0.5 * sin(t * 0.8) }) });
    h.notes.push({ title: "Tea cellar", note: "nine gardens, one cat", x: -9.6, y: -1.75, z: z + 0.9 }, { title: "Sweet water", note: "dug in 1743", x: 6.4, y: -8.7, z: z + 1.2 });
    stroll(h, [[-17.2, 11.9, -1.3, 2, 41], [-18.4, 12.5, 1.4, 2, 42], [-21.6, 12.2, 2.8, 5, 43], [-22.8, 12.8, 0.5, 6, 44], [-26.6, 12.4, 2.9, 0, 45], [-16.6, 9.8, 0.2, 4, 46], [21.9, 12.4, -0.5, 0, 47], [23.2, 12.9, -2.4, 2, 48], [24.4, 12.6, 2.6, 2, 49], [26.6, 12.0, 0.4, 6, 50], [12.6, 13.9, 1.2, 7, 51], [-19.8, 9.3, 0.1, 7, 52]]);
    void cut; void FAR_X;
  },
  distance(s, h) {
    roofs(s, { seed: 5, at: h + 0.045, tall: 0.07, far: 390, paint: "#5a4a78", lights: 0.16 });
    roofs(s, { seed: 8, at: h + 0.0, tall: 0.06, far: 330, paint: "#43396a", lights: 0.3 });
    crescent(s, 0.262, h + 0.262, 0.03, "#ffe9ba"); flock(s, -0.05, h + 0.24, 4, 0.004, "#2a2444", 6);
  },
};
