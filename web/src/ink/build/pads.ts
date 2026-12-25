import { seen as s } from "../palette";
import { iron, lime } from "./facade";
import { M, Press, type Pt } from "./press";

const amber = s("#d99a2b"), crimson = s("#a8392f"), cream = s("#efe2c4"), glow = s("#f6c25a"), wood = s("#9a6a45"), dark = s("#4a3a36");
/** How far a landing deck reaches from its middle. */
export const PAD = 10.8;

/**
 * Places to land. In the hills a round stone bastion, on a roof an iron table,
 * on the water a timber float. All carry the same painted ring and letter, with
 * lanterns round the rim. The deck is at height 0 and `drop` reaches down to
 * whatever holds it up.
 */
export function drawPad(p: Press, kind: "hill" | "roof" | "water", drop: number) {
  const R = PAD, sides = 28, disc = (r: number, y: number, inner = 0): Pt[] => [[r, y], [inner, y]];
  if (kind === "hill") {
    p.ink(s("#b7775a"), M.block).lathe([[R + 1.1, -drop], [R - 0.1, -1.1]], 0, 0, 0, sides);
    p.ink(lime).lathe([[R - 0.1, -1.15], [R + 0.45, -1.0], [R + 0.45, -0.02], [R - 0.9, 0]], 0, 0, 0, sides, false);
    p.ink(s("#c79e80"), M.paving).lathe(disc(R - 0.9, 0), 0, 0, 0, sides);
    // Buttresses carry the wall down the slope.
    if (drop > 5) for (let i = 0; i < 8; i++) p.at(0, 0, 0, (i / 8) * Math.PI * 2, () => p.ink(s("#a8674d"), M.block).quad(-1, -drop, R + 3.4, 1, -drop, R + 3.4, 1, -1.8, R + 0.1, -1, -1.8, R + 0.1).quad(1, -drop, R + 3.4, 1, -drop, R - 0.5, 1, -1.8, R - 0.5, 1, -1.8, R + 0.1).quad(-1, -drop, R - 0.5, -1, -drop, R + 3.4, -1, -1.8, R + 0.1, -1, -1.8, R - 0.5));
  } else {
    p.ink(wood, M.plank).lathe(disc(R, 0), 0, 0, 0, sides);
    p.ink(kind === "roof" ? iron : dark, kind === "roof" ? M.iron : M.plank).lathe([[R - 0.2, -0.9], [R + 0.25, -0.8], [R + 0.25, 0.02], [R, 0.02]], 0, 0, 0, sides, false);
    p.ink(dark, M.paint, { hollow: 0.7 }).lathe([[0, -0.9], [R - 0.2, -0.9]], 0, 0, 0, sides);
    if (kind === "roof") {
      // Eight splayed legs with a brace between each pair.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), foot = 7.2;
        p.ink(iron, M.iron).rod(sa * foot, -drop, ca * foot, sa * (R - 1), -0.85, ca * (R - 1), 0.34).rod(sa * foot, -drop, ca * foot, sb * (R - 1), -0.9, cb * (R - 1), 0.13);
      }
    } else {
      // Tyres hang round the float as fenders.
      p.ink(dark, M.plank).lathe([[R - 0.9, -drop], [R - 0.7, -0.8]], 0, 0, 0, sides);
      for (let i = 0; i < 14; i++) p.at(0, 0, 0, (i / 14) * Math.PI * 2 + 0.2, () => {
        const ring = (r: number): Pt[] => Array.from({ length: 11 }, (_, k): Pt => [r * Math.cos((k / 10) * Math.PI * 2), -0.75 + r * Math.sin((k / 10) * Math.PI * 2)]);
        p.ink("#2c2b2e").ribbon(ring(0.34), ring(0.78), R + 0.42).ink(cream, M.paint, { line: 0 }).rod(0, 0, R + 0.32, 0, -0.35, R + 0.44, 0.04);
      });
    }
  }
  p.ink(amber, M.mark, { line: 1 }).lathe(disc(7.3, 0.03, 6.5), 0, 0, 0, sides);
  p.ink(cream, M.mark, { line: 1 }).slab(-2.5, -1.35, -3.4, 3.4, 0.035).slab(1.35, 2.5, -3.4, 3.4, 0.035).slab(-1.35, 1.35, -0.58, 0.58, 0.035);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2, x = Math.sin(a) * (R - 0.45), z = Math.cos(a) * (R - 0.45);
    p.ink(iron, M.iron).box(x - 0.16, x + 0.16, 0, 0.5, z - 0.16, z + 0.16, "").ink(glow, M.lamp).box(x - 0.2, x + 0.2, 0.5, 0.92, z - 0.2, z + 0.2, "d").ink(iron, M.iron).box(x - 0.26, x + 0.26, 0.92, 1.02, z - 0.26, z + 0.26, "");
    p.shine(x * 0.93, 0, z * 0.93, 6.5, 1, i % 4 ? 0 : 1);
  }
  // The windsock, red and white, leaning on the breeze.
  const px = -(R - 0.5) * 0.924, pz = -(R - 0.5) * 0.383;
  p.ink(cream).rod(px, 0, pz, px, 6.4, pz, 0.11);
  p.at(px, 6.1, pz, -0.5, () => {
    for (let i = 0; i < 5; i++) {
      const a = 0.15 + i * 0.72, b = a + 0.72, ra = 0.52 - i * 0.055, rb = ra - 0.055, ya = -0.05 * i * i, yb = -0.05 * (i + 1) ** 2;
      p.ink(i % 2 ? cream : crimson, M.cloth);
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * Math.PI * 2, u = ((k + 1) / 6) * Math.PI * 2, at = (x: number, y: number, r: number, w: number): [number, number, number] => [x, y + r * Math.cos(w), r * Math.sin(w)];
        p.quad(...at(a, ya, ra, t), ...at(a, ya, ra, u), ...at(b, yb, rb, u), ...at(b, yb, rb, t));
      }
    }
  });
}
