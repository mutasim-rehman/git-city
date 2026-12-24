/**
 * Where fields, woods and the big cedar forest lie. The ground is painted by a
 * shader and planted by a worker, and both read these same shapes.
 */
const { cos, hypot, max, min, sin } = Math;
const step = (a: number, b: number, v: number) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Terraced farmland where this is above FARM. */
export const farm = (x: number, z: number) => sin(x * 0.0057 + 1.3 + 1.1 * sin(z * 0.0031)) * cos(z * 0.0063 - 0.4 + 0.9 * sin(x * 0.0027));
export const FARM = 0.3;
/** Scrub and trees grow thicker where this is high. It runs from about -2.5 to 2.5. */
export const wood = (x: number, z: number) => sin(x * 0.0089 + 0.7 * sin(z * 0.0113)) + cos(z * 0.0097 - 0.6 * sin(x * 0.0071)) + 0.55 * sin((x + z) * 0.0213);
/** The old cedar forest below the pass, 1 in the middle of it. */
export const CEDARS = { x: -1622, z: -1640, in: 270, out: 430 };
export const cedars = (x: number, z: number) => 1 - step(CEDARS.in, CEDARS.out, hypot(x - CEDARS.x, z - CEDARS.z) + 46 * sin(x * 0.021) + 38 * cos(z * 0.027));
/** Genesis Heights, 1 on the hill itself. Nobody ploughs here: the slopes are kept green and planted. */
export const HEIGHTS = [{ x: 2030, z: -150, w: 440, d: 430 }, { x: 2230, z: 130, w: 300, d: 260 }], FADE = [0.86, 1.14] as const;
export const estate = (x: number, z: number) => 1 - step(FADE[0], FADE[1], min(...HEIGHTS.map((o) => hypot((x - o.x) / o.w, (z - o.z) / o.d))));
/** Beds in the rock tilt and wander. Height plus this gives the place in the pile of beds. */
export const tilt = (x: number, z: number) => 0.11 * x - 0.07 * z + 7 * sin(x * 0.0073 + z * 0.0041) + 5 * sin(z * 0.0117 - x * 0.0023);
/** Thickness of one bed, and how many make one band of colour. */
export const BED = 3.1, BAND = 3;
/** Beds squeeze and spread, so no two bands are the same thickness. */
export const warp = (h: number) => h + 7 * sin(h * 0.047) + 2.6 * sin(h * 0.131 + 1.7);
/** The bed height at which the drawing starts a new row of blocks. */
export function rowAt(row: number) {
  let lo = row * BED - 14, hi = lo + 28;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (warp(m) < row * BED) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export const ZONES = /* glsl */ `
float farm(vec2 p){return sin(p.x*.0057+1.3+1.1*sin(p.y*.0031))*cos(p.y*.0063-.4+.9*sin(p.x*.0027));}
float wood(vec2 p){return sin(p.x*.0089+.7*sin(p.y*.0113))+cos(p.y*.0097-.6*sin(p.x*.0071))+.55*sin((p.x+p.y)*.0213);}
float cedars(vec2 p){return 1.-smoothstep(${CEDARS.in}.,${CEDARS.out}.,length(p-vec2(${CEDARS.x}.,${CEDARS.z}.))+46.*sin(p.x*.021)+38.*cos(p.y*.027));}
float estate(vec2 p){return 1.-smoothstep(${FADE[0].toFixed(2)},${FADE[1].toFixed(2)},min(${HEIGHTS.map((o) => `length((p-vec2(${o.x.toFixed(1)},${o.z.toFixed(1)}))/vec2(${o.w.toFixed(1)},${o.d.toFixed(1)}))`).join(",")}));}
float bedOf(vec3 p){return p.y+.11*p.x-.07*p.z+7.*sin(p.x*.0073+p.z*.0041)+5.*sin(p.z*.0117-p.x*.0023);}
`;
