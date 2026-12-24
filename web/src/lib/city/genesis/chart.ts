import { outside } from "./homes";
import { GROUNDS, PAD, RESIDENCES, type Residence, type Tier } from "./index";

/**
 * The homes the way every map draws them: seen from high up in the south, so height pushes a
 * roof up the page. The big map, the minimap and scripts/map all use these shapes. They are SVG
 * paths in the units of the world, made from what is solid about each home.
 */
export type Sketch = { home: Residence; plot: string; shade: string; blocks: { foot: number; walls: string; roof: string }[]; paint: string; wall: string };

/** Roof colours that match the houses. A home that is not listed gets plain clay tiles. */
const ROOF: Record<string, string> = {
  bougainvillea: "#d8794f", jharoka: "#b5503a", steps: "#f6ead0", liner: "#f1ddb4", pomegranate: "#c9643f", sixteen: "#a9683c", pavilion: "#8d5a3b", nine: "#63a29c",
  observatory: "#3f7f7c", winter: "#74aaa0", cypress: "#dba35f", noor: "#efdcb6", gulmohar: "#c9603f", skyline: "#d9c08e", palace: "#f7ecd2",
};
/** One plain block for a home whose layout is not drawn yet: x, z, half width, half depth, height. */
const PLAIN: Record<Tier, readonly [number, number, number, number, number]> = { palace: [0, -14, 42, 20, 26], mansion: [0, -4, 18, 11, 13], villa: [0, -2, 12, 8, 9] };
const shadow = (hex: string) => "#" + [0.56, 0.52, 0.62].map((k, i) => Math.round(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * k).toString(16).padStart(2, "0")).join("");

type P = [number, number];
const { abs, cos, sin, min } = Math, n = (v: number) => v.toFixed(1), line = (list: P[]) => "M" + list.map(([x, z]) => n(x) + " " + n(z)).join("L") + "Z";
const lift = (y: number) => 1.5 + y * 0.4;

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
    return { foot: Math.max(...ring.map((p) => p[1])) + foot * 4, walls, roof: line(ring.map((p) => up(p, top))) };
  });
  const paint = ROOF[r.key] ?? "#c9643f";
  return { home: r, plot: line(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as P[]).map(([i, j]) => outside(r, i * w, j * d))), shade, blocks: blocks.sort((a, b) => a.foot - b.foot), paint, wall: shadow(paint) };
}
let known: Sketch[] | null = null;
export const sketches = () => (known ??= RESIDENCES.map(sketch).sort((a, b) => a.home.z - b.home.z));

/** The palace as a sign: a dome between two turrets, standing on (0, 0) and about 30 wide. Ink goes round it. */
export const PALACE = {
  walls: "M-15 0V-9H-11V-13H-7V-9H7V-13H11V-9H15V0Z",
  domes: "M-6.5-9Q-8.4-17 0-22.5Q8.4-17 6.5-9ZM-11.6-13Q-11.6-17-9-18.6Q-6.4-17-6.4-13ZM6.4-13Q6.4-17 9-18.6Q11.6-17 11.6-13Z",
  door: "M-2.4 0V-4Q0-7.6 2.4-4V0Z",
};
/** Where the name of the district is written: under the hill, clear of the roofs. */
export const LABEL = { x: RESIDENCES.reduce((sum, r) => sum + r.x, 0) / RESIDENCES.length, z: Math.max(...RESIDENCES.map((r) => r.z + Math.hypot(...PAD[r.tier]) * 0.8)) + 46 };
/** The home that stands above all others, if there is one. */
export const palace = RESIDENCES.find((r) => r.tier === "palace");
