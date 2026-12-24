/**
 * Where fields, woods and the big cedar forest lie. The ground is painted by a
 * shader and planted by a worker, and both read these same shapes.
 */
import { onGaragePlot } from "@/lib/city/garages";
import { onPlace } from "@/lib/city/places";
import { lineDistance } from "@/lib/city/railway";
import { beckAt, nearestPass, surface, urban } from "@/lib/city/relief";
import { nearestNetworkRoad, settlementPadAt } from "@/lib/city/roadNetwork";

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

/**
 * Ploughed land on the flat. The land is cut into blocks that slide past each other
 * like bricks and bend with the country. Every block has its own direction. Inside it
 * lie strips of different widths, and each strip is cut into plots.
 */
const BLOCK = [230, 168] as const, YARD = 24;
/** Distance between two rows of plants. */
export const ROW = 2.2;
/** Half the width of the bank between two plots, and of the lane round a block. */
export const BANK = 1.25, LANE = 3.1;
export const CROPS = ["mustard", "wheat", "young", "plough", "cane", "fodder", "stubble"] as const;
/** Which share of the plots carries what, added up. */
const SHARE = [0.2, 0.42, 0.57, 0.71, 0.83, 0.93] as const;
/** Blocks are ploughed where farm() is above this. */
const TILLED = -0.32;
const fract = (v: number) => v - Math.floor(v);
/** The same dice as landRand() in rock.ts. */
export const landRand = (x: number, y: number) => {
  let a = fract(x * 0.1031), b = fract(y * 0.103), c = fract(x * 0.0973);
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += d; b += d; c += d;
  return fract((a + b) * c);
};
export type Plot = {
  /** Does anybody plough this block? Ask also whether there is room, see `room` below. */
  tilled: boolean;
  /** Number of the crop in CROPS. */
  crop: number;
  /** How far the nearest bank and the nearest lane are, counted from their middle. */
  bank: number; lane: number;
  /** Place across the rows, in rows. A row stands on every half. */
  row: number;
  /** One step across the rows in the world. */
  nx: number; nz: number;
  seed: number;
};
/** The plot at a place. The shader below does the same sums. */
export function plotAt(x: number, z: number): Plot {
  const qz = z + 30 * sin(x * 0.0053 + 2.1) + 1.9 * sin(x * 0.043 + 1), J = Math.floor(qz / BLOCK[1]);
  const qx = x + 34 * sin(z * 0.0061 + 0.7) + 1.9 * sin(z * 0.047) + BLOCK[0] * fract(J * 0.381), I = Math.floor(qx / BLOCK[0]);
  const fx = qx - (I + 0.5) * BLOCK[0], fz = qz - (J + 0.5) * BLOCK[1], lane = min(BLOCK[0] / 2 - Math.abs(fx), BLOCK[1] / 2 - Math.abs(fz));
  const h = landRand(I + 51, J + 17), a = (landRand(I + 7, J + 83) - 0.5) * 1.2, C = cos(a), S = sin(a), lx = C * fx + S * fz, lz = C * fz - S * fx;
  const s = lz / 46 + 0.26 * sin(lz * 0.047 + h * 6.28), ds = 1 / 46 + 0.01222 * cos(lz * 0.047 + h * 6.28), j = Math.floor(s), r = landRand(I * 5 + j, J * 7 + 3);
  const t = lx / 88 + r + 0.2 * sin(lx * 0.031 + r * 6.28), dt = 1 / 88 + 0.0062 * cos(lx * 0.031 + r * 6.28), i = Math.floor(t), v = s - j, u = t - i;
  let bank = min(min(v, 1 - v) / ds, min(u, 1 - u) / dt), k = landRand(I * 17 + i + 0.5, J * 13 + j + 0.5);
  // Some plots were shared between two brothers.
  const half = landRand(I * 11 + i, J * 19 + j + 40);
  if (half < 0.36) { bank = min(bank, Math.abs(v - 0.5) / ds); if (v > 0.5) k = fract(k + 0.37); }
  const turned = half > 0.8, crop = SHARE.filter((e) => k >= e).length;
  return { tilled: farm((I + 0.5) * BLOCK[0], (J + 0.5) * BLOCK[1]) > TILLED, crop, bank: min(bank, lane), lane, row: (turned ? lx : lz) / ROW, nx: turned ? C : -S, nz: turned ? S : C, seed: k };
}
/** How far a place is inside the open flat land that a farmer could plough, in steps of about one unit. Below 0 it is kept free. */
export function room(x: number, z: number, y: number, steep: number) {
  let r = min(YARD, (0.036 - steep) * 1100, (y - surface(x, z) - 6.4) * 6, (132 - y) * 2, urban(x, z) - 24);
  if (r <= -YARD || estate(x, z) > 0.02 || cedars(x, z) > 0.02) return -YARD;
  const net = nearestNetworkRoad(x, z);
  r = min(r, nearestPass(x, z).distance - 17, net.distance - max(net.edge, net.width / 2) - 3, lineDistance(x, z) - 14, beckAt(x, z).out - 8, (0.3 - settlementPadAt(x, z).blend) * 90);
  if (r > -YARD) for (const m of [4, 12, 22]) if (r > m - 10 && (onGaragePlot(x, z, m) || onPlace(x, z, m))) return m - 14;
  return r;
}
/** The normals of the ground also carry how much room there is for a field: their length runs from 0.5 (none) to 1 (plenty). */
export const packRoom = (room: number) => 0.75 + max(-YARD, min(YARD, room)) / 96;

/** Needs landRand() and farm(). Gives back the distance to the nearest bank, or -1 where nobody ploughs. `o` is crop, lane, row, seed. */
export const PLOTS = /* glsl */ `
float plotAt(vec2 p,out vec4 o){
  vec2 q=p+vec2(34.*sin(p.y*.0061+.7)+1.9*sin(p.y*.047),30.*sin(p.x*.0053+2.1)+1.9*sin(p.x*.043+1.));
  float J=floor(q.y/${BLOCK[1]}.);q.x+=${BLOCK[0]}.*fract(J*.381);
  vec2 S=vec2(${BLOCK[0]}.,${BLOCK[1]}.),c=vec2(floor(q.x/S.x),J),m=(c+.5)*S,f=q-m;
  o=vec4(0.);
  if(farm(m)<${TILLED.toFixed(2)})return -1.;
  float lane=min(S.x*.5-abs(f.x),S.y*.5-abs(f.y)),h=landRand(c+vec2(51.,17.)),a=(landRand(c+vec2(7.,83.))-.5)*1.2,C=cos(a),D=sin(a);
  vec2 l=vec2(C*f.x+D*f.y,C*f.y-D*f.x);
  float g=l.y*.047+h*6.28,s=l.y/46.+.26*sin(g),ds=1./46.+.01222*cos(g),j=floor(s),r=landRand(vec2(c.x*5.+j,c.y*7.+3.));
  g=l.x*.031+r*6.28;
  float t=l.x/88.+r+.2*sin(g),dt=1./88.+.0062*cos(g),i=floor(t),v=s-j,u=t-i;
  float bank=min(min(v,1.-v)/ds,min(u,1.-u)/dt),k=landRand(vec2(c.x*17.+i+.5,c.y*13.+j+.5)),half_=landRand(vec2(c.x*11.+i,c.y*19.+j+40.));
  if(half_<.36){bank=min(bank,abs(v-.5)/ds);if(v>.5)k=fract(k+.37);}
  o=vec4(${SHARE.map((e) => `step(${e.toFixed(2)},k)`).join("+")},lane,(half_>.8?l.x:l.y)/${ROW.toFixed(1)},k);
  return min(bank,lane);
}
`;
