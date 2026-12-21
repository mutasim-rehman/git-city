// The Calder watershed. Coordinates in metres, north is negative Z.
import { nearestNetworkRoad, settlementPadAt } from "./roadNetwork";
import { gradeLots } from "./housing";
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
let pavementOverride: ((x: number, z: number) => number) | null = null;
export function setPavementOverride(fn: ((x: number, z: number) => number) | null) {
  pavementOverride = fn;
}
export function pavement(x: number, z: number) {
  if (pavementOverride) return pavementOverride(x, z);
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
const decks=harbors.map(({x,z,path})=>({x,z,spans:path.slice(1).map((b,i)=>{
  const a=path[i],dx=b.x-a.x,dz=b.z-a.z,len=hypot(dx,dz);
  return {x:a.x,z:a.z,dx:dx/len,dz:dz/len,len};
})}));
export function onPier(x:number,z:number){
  if(abs(x)<1535)return false;
  for(const deck of decks){
    if(abs(deck.x-x)>228||abs(deck.z-z)>327)continue;
    for(const r of deck.spans){
      const u=x-r.x,v=z-r.z,along=u*r.dx+v*r.dz;
      if(along>=-1.05&&along<=r.len+1.05&&abs(u*r.dz-v*r.dx)<=10.5)return true;
    }
  }
  return false;
}
export function urban(x: number, z: number) {
  return min(
    max(abs(x) - 450, abs(z) - 1260),
    max(abs(x + 1150) - 450, abs(z - 420) - 840),
    max(abs(x - 1140) - 455, abs(z + 420) - 840),
  );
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
let surfaceOverride: ((x: number, z: number) => number) | null = null;
export function setSurfaceOverride(fn: ((x: number, z: number) => number) | null) {
  surfaceOverride = fn;
}
export function surface(x: number, z: number) {
  if (surfaceOverride) return surfaceOverride(x, z);
  return lake(x, z) < 565 ? 58 : sea;
}
export function land(x: number, z: number) {
  const edge = urban(x, z);
  if (edge < -1) return -1.5;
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
  h = min(h, -0.64 + max(0, edge) * (0.04 + delta * 0.46) + smooth(-2100, -3000, z) * crag * 0.6);
  if (edge < 16) h = max(h, -0.8 - max(0, edge) * 0.42);
  const road = nearestPass(x, z);
  if (road.distance < 94) {
    // A short uphill cutting and longer downhill bench. Keep the graded
    // strip wide enough for both triangles touching the outside shoulder.
    const u = smooth(19, basin < 550 ? 40 : h>road.y+14 ? 76 : 94, road.distance);
    h = (road.y - 0.67 + max(0, road.distance - 11) * 0.033) * (1 - u) + h * u;
    if (lake(x, z) < 450)
      h = min(h, road.y - 0.87 - 34 * smooth(450, 384, lake(x, z)));
  }
  // Grade terrain gently beneath curved foothill ringways, rural roads, dirt tracks, and settlement pads
  const pad = settlementPadAt(x, z);
  if (pad.blend > 0.001) {
    h = h * (1 - pad.blend) + pad.y * pad.blend;
  }
  const net = nearestNetworkRoad(x, z);
  if (net.distance < 78) {
    // Preserve tidal water channels under viaduct bridges while grading land approaches smoothly
    const inChannel = net.allowViaduct && h < -2.5;
    if (!inChannel) {
      const halfW = net.width * 0.5 + 4;
      const u = smooth(halfW, h > net.y + 12 ? 62 : 78, net.distance);
      h = (net.y - 0.45 + max(0, net.distance - halfW * 0.6) * 0.025) * (1 - u) + h * u;
    }
  }
  if(abs(x)>1520)for(const port of harbors){
    const radius=hypot((x-port.x)/315,(z-port.z)/408)
    if(radius<1.26)h=min(h,-19+smooth(.91,1.26,radius)*150)
  }
  h = gradeLots(x, z, max(-108, h), min(road.distance-11, net.distance-net.width/2-1));
  // A fresh grading pass for a nearby lot or feeder must never raise a
  // shared triangle above the lower deck at the junction. Include the
  // diagonal reach of the high-resolution 12 m terrain cells.
  if(road.distance<27) h=min(h,road.y-.72+max(0,road.distance-17)*.025);
  return min(h,net.terrainCeiling);
}
