// The Calder watershed. Coordinates in metres, north is negative Z.
import { cove } from "./harbour";
import { heights } from "./genesis/hill";
import { nearestNetworkRoad, settlementPadAt } from "./roadNetwork";
export const sea = -7;
const { sin, cos, abs, min, max, floor, hypot } = Math;
export function smooth(a: number, b: number, x: number) {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function hash(x: number, z: number) {
  const h = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801);
  const n = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}
function noise(x: number, z: number, scale: number) {
  x /= scale;
  z /= scale;
  const i = floor(x),
    j = floor(z),
    u = smooth(0, 1, x - i),
    v = smooth(0, 1, z - j);
  return (
    ((1 - u) * hash(i, j) + u * hash(i + 1, j)) * (1 - v) +
    ((1 - u) * hash(i, j + 1) + u * hash(i + 1, j + 1)) * v -
    0.5
  );
}
// Interpolate surveyed waypoints through the saddle, then down to Westbank.
const pins = [
  [0, -1260, 0],
  [0, -1380, 2],
  [0, -1580, 18],
  [72, -1790, 39],
  [26, -1950, 55],
  [-208, -2005, 62],
  [-501, -2140, 68],
  [-526, -2290, 72],
  [-326, -2490, 99],
  [-274, -2720, 129],
  [-574, -2740, 153],
  [-753, -2920, 185],
  [-1020, -2970, 202],
  [-1280, -2810, 189],
  [-1480, -2780, 160],
  [-1750, -2560, 126],
  [-1730, -2290, 106],
  [-1550, -2070, 89],
  [-1530, -1830, 68],
  [-1700, -1620, 51],
  [-1610, -1370, 37],
  [-1310, -1280, 29],
  [-1080, -1130, 22],
  [-1050, -896, 15],
  [-1150, -647, 5],
  [-1150, -420, 0],
];
export const pass = pins
  .slice(1)
  .flatMap((p, i) => {
    const a = pins[max(0, i - 1)],
      b = pins[i],
      d = pins[min(i + 2, pins.length - 1)],
      n = Math.ceil(hypot(p[0] - b[0], p[1] - b[1]) / 18);
    return Array.from({ length: n }, (_, j) => {
      const t = j / n;
      const axis = (k: number) =>
        b[k] +
        0.5 *
          t *
          (p[k] -
            a[k] +
            t *
              (2 * a[k] -
                5 * b[k] +
                4 * p[k] -
                d[k] +
                t * (3 * (b[k] - p[k]) + d[k] - a[k])));
      return { x: axis(0), z: axis(1), y: axis(2) };
    });
  })
  .concat({ x: -1150, z: -420, y: 0 });
const cells = new Map<number, number[]>();
const key = (x: number, z: number) => floor(x / 128) * 4096 + floor(z / 128);
pass.slice(1).forEach((p, i) => {
  for (let u = -1; u <= 1; u++)
    for (let v = -1; v <= 1; v++) {
      const k = key(p.x + 128 * u, p.z + 128 * v);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k)!.push(i);
    }
});
export function nearestPass(x: number, z: number) {
  let d = 120 ** 2,
    y = 0,
    pitch = 0,
    index = -1;
  const ids = cells.get(key(x, z));
  if (ids)
    for (const i of ids) {
      const a = pass[i],
        b = pass[i + 1],
        dx = b.x - a.x,
        dz = b.z - a.z,
        l = dx * dx + dz * dz;
      const t = max(0, min(1, ((x - a.x) * dx + (z - a.z) * dz) / l));
      const q = (a.x + t * dx - x) ** 2 + (a.z + t * dz - z) ** 2;
      if (q < d) {
        d = q;
        y = a.y + t * (b.y - a.y);
        pitch = (b.y - a.y) / Math.sqrt(l);
        index = i;
      }
    }
  return { distance: Math.sqrt(d), y, pitch, index };
}
export function pavement(x: number, z: number) {
  const p = nearestPass(x, z);
  if (p.distance < 18) return p.y;
  const n = nearestNetworkRoad(x, z);
  if (n.distance < n.width * 0.65 + 4) return n.y;
  return 0;
}
// Tidal crescents join two existing cross streets on each outer shore.
export const harbors=[{name:"Saffron Marina",x:1548,z:-840,sign:1},{name:"Freight Basin",x:-1582,z:840,sign:-1}].map(h=>{
 const path=Array.from({length:33},(_,i)=>({x:h.x+h.sign*216*sin(i*Math.PI/32),z:h.z-315*cos(i*Math.PI/32)}))
 return {...h,path}
})
export function onPier(x:number,z:number){
 // The visible deck is a chain of 21m wide rectangular segments.
 if(abs(x)<1535)return false
 return harbors.some(({path})=>path.slice(1).some((b,i)=>{
   const a=path[i],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
   const along=((x-a.x)*dx+(z-a.z)*dz)/length;
   return along>=-1.05&&along<=length+1.05&&Math.abs((x-a.x)*dz-(z-a.z)*dx)<=10.5*length;
 }))
}
// The floor of each quarter: centre, then half its width and depth. It reaches 20.5 past the last street.
const floors = [
  [0, 0, 452.5, 440.5],
  [0, -840, 452.5, 440.5],
  [1140, 0, 456.5, 440.5],
  [-1150, 0, 440.5, 440.5],
  [0, 840, 452.5, 440.5],
  [1140, -840, 428.5, 440.5],
  [-1150, 840, 452.5, 440.5],
];
/** Distance outside the city floor. Negative on the floor itself. */
export function urban(x: number, z: number) {
  let d = Infinity;
  for (const [cx, cz, w, h] of floors) d = min(d, max(abs(x - cx) - w, abs(z - cz) - h));
  return d;
}
const peaks = [
  [680, -2640, 830, 570, 660],
  [1190, -3090, 620, 580, 500],
  [-385, -3670, 677, 610, 510],
  [-1790, -3530, 1130, 795, 734],
  [-2370, -2390, 720, 740, 610],
  [-2560, -930, 760, 670, 600],
  [-2190, 620, 355, 410, 660],
  [2530, -740, 607, 690, 860],
  [3310, 1250, 570, 770, 670],
  [-3940, 2710, 655, 1010, 790],
  [1150, 3150, 267, 420, 370],
  [-360, 2280, 172, 410, 310],
  [770, 1830, 118, 250, 215],
  [-990, 1780, 93, 340, 195],
  [1960, 1790, 202, 320, 580],
];
export function lake(x: number, z: number) {
  return hypot((x + 905) * 0.88, (z + 2220) * 1.21);
}
export function surface(x: number, z: number) {
  return lake(x, z) < 565 ? 58 : sea;
}
/** Spacing of the ground grid in each column and row of 576 units: fine round the city and along the pass. */
export const gridX = (n: number) => (n >= -4 && n < 4 ? 12 : n >= -6 && n < 6 ? 36 : 96);
export const gridZ = (n: number) => (n >= -6 && n < 3 ? 12 : n >= -7 && n < 5 ? 36 : 96);
/** Spacing of the grid in one square, east and south. On Genesis Heights roads and terraces lie close together, so the ground there is finer. */
export const grid = (X: number, Z: number): readonly [number, number] => ((Z === -1 || Z === 0) && X > 1 && X < 5 ? (X < 4 ? [6, 6] : [12, 12]) : [gridX(X), gridZ(Z)]);
const nodes = new Map<number, number>();
function node(x: number, z: number) {
  const k = (x / 12 + 4096) * 8192 + z / 12 + 4096;
  let y = nodes.get(k);
  if (y === undefined) {
    if (nodes.size > 60000) nodes.clear();
    nodes.set(k, (y = land(x, z)));
  }
  return y;
}
/** Height of one point of the grid. Where a fine square meets a coarse one, points in between lie on the line that joins the coarse ones, so no gap opens. */
export function gridPoint(x: number, z: number) {
  const X = x / 576, Z = z / 576;
  if (X === floor(X)) {
    const d = max(grid(X - 1, floor(Z))[1], grid(X, floor(Z))[1]), a = floor(z / d) * d;
    if (a !== z) return node(x, a) + ((node(x, a + d) - node(x, a)) * (z - a)) / d;
  }
  if (Z === floor(Z)) {
    const d = max(grid(floor(X), Z - 1)[0], grid(floor(X), Z)[0]), a = floor(x / d) * d;
    if (a !== x) return node(a, z) + ((node(a + d, z) - node(a, z)) * (x - a)) / d;
  }
  return node(x, z);
}
/** Height of the ground exactly as it is drawn: flat triangles between the points of the grid. */
export function drawnLand(x: number, z: number) {
  const [dx, dz] = grid(floor(x / 576), floor(z / 576)), X = floor(x / dx) * dx, Z = floor(z / dz) * dz, u = (x - X) / dx, v = (z - Z) / dz;
  return gridPoint(X, Z) * (1 - max(u, v)) + gridPoint(X + dx, Z + dz) * min(u, v) + (u > v ? gridPoint(X + dx, Z) : gridPoint(X, Z + dz)) * abs(u - v);
}
/**
 * The beck at Kohsar has cut a hollow under the railway viaduct: a still tarn below
 * the arches, then a run down to the tidal inlet. Each point is x, z, the height of
 * the bed and half its width.
 */
export const beck = [[636, -1766, 38, 3], [617, -1734, 21, 5], [603, -1710, 7.5, 11], [587, -1689, 7, 18], [563, -1675, 6.8, 13], [534, -1666, 4.4, 7], [504, -1652, 0.4, 6.5], [479, -1637, -4.5, 6.5], [462, -1612, -9, 7]] as const;
/** How far a point is outside the bed of the beck, how high that bed is, and the bank above it. */
export function beckAt(x: number, z: number) {
  let out = Infinity, bed = 0, bank = Infinity;
  if (x < 420 || x > 700 || z < -1810 || z > -1580) return { out, bed, bank };
  for (let i = 0; i < beck.length - 1; i++) {
    const [ax, az, ay, ar] = beck[i]!, [bx, bz, by, br] = beck[i + 1]!, dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = hypot(ax + dx * t - x, az + dz * t - z) - ar - (br - ar) * t, y = ay + (by - ay) * t, rise = y + 0.5 * max(0, d);
    if (rise < bank) { bank = rise; out = d; bed = y; }
  }
  return { out, bed, bank };
}
export function land(x: number, z: number) {
  const edge = urban(x, z);
  // Under the streets. The last few metres are kept, because a quay wall may stand there.
  // It drops away below the stepped tank in Crown Park.
  if (edge < -14) return x > -142 && x < -12 && z > -312 && z < -62 ? -6.4 : -1.5;
  const fine = noise(x, z, 39),
    n = noise(x, z, 123),
    m = noise(x, z, 342);
  const rough = 85 * n + 167 * m + 12 * fine;
  const X = x + rough,
    Z = z + 115 * noise(z, -x, 210) + 34 * n;
  const alpine = smooth(-1340, -2680, z);
  const coast = 1355 + rough + 158 * sin(x * 0.004) + 95 * cos(x * 0.008);
  let h = min(
    (coast - z) * 0.24,
    19 + rough * 0.33 + alpine * 105 + 19 * sin(X / 245) * cos(Z / 178),
  );
  let crag = 0;
  for (const [cx, cz, height, w, d] of peaks) {
    if (abs(X - cx) > w * 1.85 || abs(Z - cz) > d * 1.85) continue;
    const r = hypot((X - cx) / w, (Z - cz) / d);
    // Broad shouldered Himalayan / Margalla massif envelope (avoids artificial conical spikes)
    const env = max(0, 1 - r * 0.74);
    crag = max(crag, height * Math.pow(env, 1.28) * (0.94 + 0.14 * env));
  }
  const far = smooth(3150, 5600, hypot(x, z));
  // Folded ridges & eroded arêtes share a geological strike across adjoining Margalla peaks.
  const strike = X * 0.81 + Z * 0.51,
    along = Z * 0.81 - X * 0.51;
  const spine = abs(noise(strike * 1.56, along * 0.57, 187));
  const ridgeCrest = 1 - abs(noise(strike * 0.72 + along * 0.34, along * 0.92, 265) * 2);
  const ravine = abs(noise(along + 95 * n, strike * 0.55, 92));
  const flank = smooth(12, 130, crag) * (1 - smooth(380, 880, crag));
  const folds = 1.06 - 0.54 * spine - 0.28 * ravine + 0.19 * ridgeCrest + 0.13 * fine;
  h += alpine * (18 - 54 * spine + 22 * ridgeCrest) + flank * (24 - 62 * (1 - smooth(0.008, 0.115, ravine)));
  h = max(
    h + crag * folds,
    crag * folds - 65,
    far * (370 + noise(x, z, 730) * 700 + rough * 0.5) - 78,
  );
  // Tidal channels widen into a single sound. The western fork curves into a gorge.
  const west = abs(x + 568 + smooth(-1100, -1920, z) * 315 + sin(z / 107) * 11);
  const east = abs(x - 564 - smooth(-1270, -2140, z) * 670 + sin(z / 137) * 9);
  const bank = min(
    west + smooth(-1500, -1850, z) * 320,
    east + smooth(-1830, -2240, z) * 480,
  );
  h = min(
    h,
    (bank - 83 - rough * 0.26 - smooth(1040, 1750, z) * 136) * 0.49 - 7 +
      smooth(1290, 1820, z) * 200 + smooth(-1900, -2750, z) * crag * (0.52 + 0.41 * folds - 0.34 * spine),
  );
  const basin = lake(x, z) + rough * 0.43;
  if (basin < 620) {
    const shore = 58 + (basin - 410) * 0.37;
    h = h * (1 - smooth(620, 490, basin)) + shore * smooth(620, 490, basin);
    h = max(
      h,
      58 +
        48 * smooth(425, 530, basin) * (1 - smooth(530, 620, basin)) -
        65 * smooth(420, 220, basin),
    );
  }
  // A hanging valley narrows to a notch above Azure. The same surface
  // feeds render meshes, ground contact, flight clearance and both maps.
  if(z < -2400 && z > -2780 && abs(x+898)<242){
    const side=x+898-13*sin((z+2496)*.032);
    const rim=-2498+7*sin(side*.058)+fine*12;
    const channel=smooth(13,48,abs(side));
    const wall=142+.037*(-2496-z)+channel*(18+rough*.41+fine*22);
    const gorge=wall-(112+channel*6)*smooth(rim-8,rim+27,z);
    const blend=smooth(242,125,abs(side))*smooth(-2400,-2465,z)*smooth(-2780,-2680,z);
    h+=(gorge-h)*blend;
  }
  // River terraces meet the existing quay at street level.
  const delta = smooth(0, 125, edge);
  // Past the first fields the slope folds into spurs and gullies, so no hillside is a flat ramp.
  const fold = smooth(110, 420, edge) * (190 * m + 80 * n + 60 * ridgeCrest - 45 * smooth(0.3, 0, ravine) + 12 * fine);
  h = min(h, -0.64 + max(0, edge) * (0.04 + delta * 0.46) + max(-0.3 * edge, fold) + smooth(-2100, -3000, z) * crag * 0.6);
  // The two channels run from quay wall to quay wall. Elsewhere the land meets the streets.
  const channel = abs(z) < 1290 && abs(abs(x) - 575) < 150;
  if (channel && edge < 80) h = min(h, -13 + smooth(34, 80, edge) * 40);
  if (edge < 16) h = channel || h < -6 ? min(h, -13) : edge < 0 ? -1.5 : max(h, -0.8 - edge * 0.42);
  const road = nearestPass(x, z);
  if (road.distance < 94) {
    // Cuttings stay level for a while, so no triangle of ground can cross the road.
    // On the open side the hill falls away from under the road, and a wall holds it up.
    const rise = h - road.y, fall = basin < 550 ? 0 : smooth(-4, -15, rise);
    const u = smooth(19 - 15 * fall, basin < 550 ? 40 : 94 - 42 * max(fall, smooth(4, 14, rise)), road.distance);
    h = (road.y - 0.67 + max(0, road.distance - 11) * 0.033) * (1 - u) + h * u;
    // Above the road the hill keeps behind the rock wall that is built in front of it.
    h = min(h, road.y - 0.6 + max(0, road.distance - 25) * 2.2 + max(0, road.distance - 58) ** 2 * 0.2);
    if (lake(x, z) < 450)
      h = min(h, road.y - 0.87 - 34 * smooth(450, 384, lake(x, z)));
  }
  // Grade terrain gently beneath curved foothill ringways, rural roads, dirt tracks, and settlement pads
  const pad = settlementPadAt(x, z);
  if (pad.blend > 0.001) {
    h = h * (1 - pad.blend) + pad.y * pad.blend;
  }
  const net = nearestNetworkRoad(x, z, true);
  if (net.distance < 78) {
    // Preserve tidal water channels under viaduct bridges while grading land approaches smoothly
    const inChannel = net.allowViaduct && h < -2.5;
    if (!inChannel) {
      const halfW = net.width * 0.5 + 4;
      const u = smooth(halfW, h > net.y + 12 ? 62 : 78, net.distance);
      h = (net.y - 0.45 + max(0, net.distance - halfW * 0.6) * 0.025) * (1 - u) + h * u;
    }
  }
  // INK-16A: Constrain underlying soil beneath overlapping curved-network / settlement-pad
  // merges so the 12 m terrain cell diagonal never rises above the Calder pass deck,
  // blending smoothly back outside both shoulders without altering any road elevation.
  if (road.distance < 38) {
    const passCeil = road.y - 0.67 + max(0, road.distance - 11) * 0.033;
    const keep = 1 - smooth(23, 38, road.distance);
    if (h > passCeil) h = h * (1 - keep) + passCeil * keep;
  }
  if (net.distance < 32 && !(net.allowViaduct && h < -2.5)) {
    const netHalf = net.width * 0.5 + 2;
    const netCeil = net.y - 0.45 + max(0, net.distance - netHalf * 0.6) * 0.025;
    const keepNet = 1 - smooth(netHalf + 11, netHalf + 22, net.distance);
    if (h > netCeil) h = h * (1 - keepNet) + netCeil * keepNet;
  }
  // Soil never rises over the streets along the edge of the city.
  if (edge < 60) {
    let lid = -0.35 + max(0, edge - 22) * 0.12;
    if (road.distance < 40) lid = max(lid, road.y - 0.6);
    if (net.distance < 40) lid = max(lid, net.y - 0.4);
    h = min(h, lid + smooth(40, 60, edge) * 60);
  }
  if(abs(x)>1520)for(const port of harbors){
    const radius=hypot((x-port.x)/315,(z-port.z)/408)
    if(radius<1.26)h=min(h,-19+smooth(.91,1.26,radius)*150)
  }
  if (x > 1780 && x < 2140 && abs(z + 840) < 250) h = cove(x, z, h);
  const cut = beckAt(x, z).bank;
  if (cut < h) h = min(h, cut + smooth(42, 26, net.distance - net.width / 2) * smooth(486, 512, x) * 60);
  return max(-108, heights(x, z, h, noise));
}
