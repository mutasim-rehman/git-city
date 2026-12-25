import type { Species } from "@/ink/nature/trees";
import { outside } from "./homes";
import { GROUNDS, PAD, RESIDENCES, type Residence, type Tier } from "./index";

/**
 * The homes the way every map draws them: seen from high up in the south, so height pushes a
 * roof up the page. The big map, the minimap and scripts/map all use these shapes. They are SVG
 * paths in the units of the world, made from the layout of each home.
 */
export type Sketch = {
  home: Residence;
  plot: string;
  /** The way in from the gate, and the yard where the cars stand. */
  court: string;
  shade: string;
  blocks: { foot: number; walls: string; roof: string }[];
  /** Trees behind the house and trees in front of it, one path for each colour. */
  behind: Crowns; before: Crowns;
  paint: string; wall: string;
};
type Crowns = [paint: string, path: string][];

/** Roof colours that match the houses. A home that is not listed gets plain clay tiles. */
const ROOF: Record<string, string> = {
  bougainvillea: "#d8794f", jharoka: "#b5503a", steps: "#f6ead0", liner: "#f1ddb4", pomegranate: "#c9643f", sixteen: "#a9683c", pavilion: "#8d5a3b", nine: "#63a29c",
  observatory: "#3f7f7c", wind: "#cd8a4c", winter: "#74aaa0", cypress: "#dba35f", noor: "#efdcb6", gulmohar: "#c9603f", skyline: "#d9c08e", palace: "#f7ecd2",
};
/** Trees from above: how wide the crown is for its height, and its colour. Kinds that are not listed are too low to draw. */
const CROWN: Partial<Record<Species, readonly [number, string]>> = {
  shade: [0.32, "#6d7831"], banyan: [0.4, "#5b6a2e"], flame: [0.34, "#c4482d"], gold: [0.3, "#dc9b2c"], blossom: [0.32, "#cb6283"], bougain: [0.32, "#b83a6c"], palm: [0.17, "#7f8c3a"],
  cypress: [0.13, "#37503a"], poplar: [0.13, "#7d8a3a"], deodar: [0.18, "#3d5838"], chir: [0.2, "#5d6d33"], cedar: [0.14, "#3d5838"], elder: [0.16, "#3d5838"],
};
/** One plain block for a home whose layout is not drawn yet: x, z, half width, half depth, height. */
const PLAIN: Record<Tier, readonly [number, number, number, number, number]> = { palace: [0, -14, 42, 20, 26], mansion: [0, -4, 18, 11, 13], villa: [0, -2, 12, 8, 9] };
const shadow = (hex: string) => "#" + [0.56, 0.52, 0.62].map((k, i) => Math.round(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * k).toString(16).padStart(2, "0")).join("");

type P = [number, number];
const { abs, cos, sin, max, min } = Math, n = (v: number) => v.toFixed(1), line = (list: P[]) => "M" + list.map(([x, z]) => n(x) + " " + n(z)).join("L") + "Z";
const lift = (y: number) => 1.5 + y * 0.4;
const disc = (x: number, z: number, r: number) => `M${n(x - r)} ${n(z)}a${n(r)} ${n(r)} 0 1 1 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-r * 2)} 0Z`;

function sketch(r: Residence): Sketch {
  const [w, d] = PAD[r.tier], tall = (GROUNDS[r.key]?.solids ?? []).filter(([, , a, b, h]) => h > 3.4 && min(a, b) > 1.4);
  const masses: readonly (readonly (number | undefined)[])[] = tall.length ? tall : [PLAIN[r.tier]];
  let shade = "";
  const blocks = masses.map(([x = 0, z = 0, a = 0, b = 0, h = 0, turn = 0, foot = 0]) => {
    const [cx, cz] = outside(r, x, z), c = cos(r.yaw + turn), s = sin(r.yaw + turn), low = foot ? lift(foot) : 0, top = lift(foot + h);
    const ring = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as P[]).map(([i, j]): P => [cx + c * a * i + s * b * j, cz - s * a * i + c * b * j]);
    const up = (p: P, y: number): P => [p[0], p[1] - y];
    let walls = "";
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % 4]!, out = (p[0] + q[0]) / 2 - cx, south = (p[1] + q[1]) / 2 - cz;
      // Only the walls that look south can be seen.
      if (south > 0.02 * abs(out)) walls += line([up(p, low), up(q, low), up(q, top), up(p, top)]);
      if (!foot) shade += line([p, q, [q[0] + top * 0.62, q[1] + top * 0.36], [p[0] + top * 0.62, p[1] + top * 0.36]]);
    });
    if (!foot) shade += line(ring.map(([x, z]): P => [x + top * 0.62, z + top * 0.36]));
    return { foot: max(...ring.map((p) => p[1])) + foot * 4, walls, roof: line(ring.map((p) => up(p, top))), x0: min(...ring.map((p) => p[0])), x1: max(...ring.map((p) => p[0])), z0: min(...ring.map((p) => p[1])) - top, z1: max(...ring.map((p) => p[1])) };
  });
  const behind = new Map<string, string>(), before = new Map<string, string>();
  for (const [kind, tx, tz, h, spread = 1] of GROUNDS[r.key]?.trees ?? []) {
    const crown = CROWN[kind];
    if (!crown || h < 3) continue;
    const [x, z] = outside(r, tx, tz), size = max(1.1, min(5.5, h * crown[0] * spread)), y = z - lift(h * 0.5);
    const hidden = blocks.some((b) => b.foot > z && x > b.x0 - size && x < b.x1 + size && y > b.z0 - size && y < b.z1 + size), list = hidden ? behind : before;
    list.set(crown[1], (list.get(crown[1]) ?? "") + disc(x, y, size));
    shade += disc(x + size * 0.7, z + size * 0.4, size * 0.9);
  }
  const box = (x0: number, x1: number, z0: number, z1: number) => line(([[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as P[]).map(([x, z]) => outside(r, x, z)));
  const cars = GROUNDS[r.key]?.cars ?? [], deep = cars.length ? min(...cars.map((c) => c[2])) : d * 0.35;
  // The palace has a whole forecourt, the others a drive as wide as their gate.
  const court = r.tier === "palace" ? box(-58, 58, 19, d) : box(r.gate - 4.6, r.gate + 4.6, max(-d, deep - 3.4), d) + cars.map(([, x, z]) => box(min(x, r.gate) - 3.2, max(x, r.gate) + 3.2, z - 3.4, z + 3.4)).join("");
  const paint = ROOF[r.key] ?? "#c9643f";
  return { home: r, plot: box(-w, w, -d, d), court, shade, blocks: blocks.sort((a, b) => a.foot - b.foot), behind: [...behind], before: [...before], paint, wall: shadow(paint) };
}
let known: Sketch[] | null = null;
export const sketches = () => (known ??= RESIDENCES.map(sketch).sort((a, b) => a.home.z - b.home.z));

/** The palace as a sign: its stone lotus between two domed towers, standing on (0, 0) and about 32 wide. Paint them in this order, with ink round each. */
export const PALACE: [paint: string, path: string][] = [
  ["#f3e0b6", "M-15.4 0V-9.4H-10.2V-6.6H10.2V-9.4H15.4V0Z"],
  ["#2f7479", "M-16-9.4Q-16.2-12.6-12.8-15Q-9.4-12.6-9.6-9.4ZM9.6-9.4Q9.4-12.6 12.8-15Q16.2-12.6 16-9.4Z"],
  ["#dd8370", "M-1.4-6.6Q-3-15.4-10.6-19.4Q-12.6-8.8-1.4-6.6ZM1.4-6.6Q3-15.4 10.6-19.4Q12.6-8.8 1.4-6.6Z"],
  ["#f2ab92", "M-.6-6.6Q.4-17-5.6-23.6Q-10.4-13.4-.6-6.6ZM.6-6.6Q-.4-17 5.6-23.6Q10.4-13.4 .6-6.6Z"],
  ["#eeb23e", "M0-6.6Q-6.2-15.6 0-25.6Q6.2-15.6 0-6.6Z"],
];
/** Where the name of the district is written: under the hill, clear of the roofs and of the road below. */
export const LABEL = { x: RESIDENCES.reduce((most, r) => max(most, r.x), -Infinity) + 60, z: Math.max(...RESIDENCES.map((r) => r.z + Math.hypot(...PAD[r.tier]) * 0.8)) + 46 };
/** The home that stands above all others, if there is one. */
export const palace = RESIDENCES.find((r) => r.tier === "palace");
