import { destinationAprons, WORLD_DESTINATIONS } from "./landUse";
import { CURVED_CORRIDORS, nearestNetworkRoad } from "./roadNetwork";

const { abs, sin, cos, hypot, max, min, floor } = Math;

type Lot = {
  x: number; y: number; z: number; yaw: number;
  width: number; depth: number; seed: number; corridor: string;
  driveEnd: number;
};

// Fixed terrain stamps shared by the worker, ground sampler and scatter pass.
// A house's local +Z always faces the road. The garden is part of the stamp.
type Stamp = {
  x: number; y: number; z: number; c: number; s: number;
  hw: number; hd: number; rural: boolean; house: boolean;
  finished: number;
  drive?: { x: number; end: number };
};
const buckets = new Map<number, Stamp[]>();
const cell = (v: number) => floor(v / 64);
function reserve(x: number, y: number, z: number, yaw: number, hw: number, hd: number, rural: boolean, finished: number, house = false) {
  const pad: Stamp = { x, y, z, hw, hd, c: cos(yaw), s: sin(yaw), rural, house, finished };
  const r = hypot(hw, hd) + 40;
  for (let i = cell(x-r); i <= cell(x+r); i++)
    for (let j = cell(z-r); j <= cell(z+r); j++) {
      const key = i * 4096 + j;
      let list = buckets.get(key);
      if (!list) buckets.set(key, list = []);
      list.push(pad);
    }
  return pad;
}
function edge(p: Stamp, x: number, z: number) {
  const dx = x - p.x, dz = z - p.z;
  return max(abs(dx*p.c - dz*p.s) - p.hw, abs(dx*p.s + dz*p.c) - p.hd);
}
export function developedLot(x: number, z: number, margin = 0) {
  const lots = buckets.get(cell(x)*4096 + cell(z));
  return !!lots && lots.some(p => edge(p, x, z) <= margin);
}

// The rendered pad top replaces interpolated terrain only inside its actual
// footprint. Bazaar tents straddle a live roundabout and have no raised slab.
export function lotSurface(x:number,z:number): number | undefined {
  const lots=buckets.get(cell(x)*4096+cell(z));
  if (!lots) return;
  for(const p of lots) {
    if (!p.finished) continue;
    const dx=x-p.x, dz=z-p.z;
    const u=dx*p.c-dz*p.s;
    if (abs(u)>p.hw-(p.house ? .5 : 0)) continue;
    const v=dx*p.s+dz*p.c;
    if(v>=-p.hd && v<=p.hd-(p.house?2:0)) return p.y+p.finished;
    if(p.drive && v>0 && v<=p.drive.end && abs(u-p.drive.x)<=2.75) return p.y+.23;
  }
}

// Local x, start and end along +Z, width and finished height. The entrance
// deck, grading stamp and contact surface must all describe the same ramp.
type Drive=[number,number,number,number,number];
export const accessDrives: Partial<Record<(typeof WORLD_DESTINATIONS)[number]["archetype"],Drive[]>>={
  hospital:[[16,14,62.4,11,.313]],markaz:[[30,1,62.4,10,.264]],
  construction:[[17,30,45.4,10,.265]],workshop:[[0,30,44.5,14,.28]],
  civic_precinct:[[22,6,44.5,17,.29]],petrol:[[-5,17.6,47,9,.18],[6,17.6,44,9,.18]],
  railway:[[18,9,26.4,14,.282]],diner:[[6,14.5,25.2,11,.178]],
  farmstead:[[-4,23.84,29.4,8,.165]],
};
for (const d of WORLD_DESTINATIONS) {
  const {w, d: depth,h} = destinationAprons[d.archetype];
  for(const [x,a,b,width,y] of accessDrives[d.archetype]??[]){
    const z=(a+b)/2, c=cos(d.yaw), s=sin(d.yaw);
    reserve(d.x+c*x+s*z,d.y,d.z+c*z-s*x,d.yaw,width/2,(b-a)/2,d.sectorId<0,y);
  }
  reserve(d.x, d.y, d.z, d.yaw, w/2, depth/2, d.sectorId < 0,h);
}

// Vary spacing by distance along the actual spline. Cross streets and destination
// aprons take precedence. Short gaps and facing pairs create clusters.
const homes: Lot[] = [];
const density = new Map([["ridge", 1], ["orchard", 1], ["garden", .95], ["grove", 1], ["chinar", .86],
  ["farmtrack", .46], ["pinetrail", .58]]);
for (const { id, width: roadWidth, points } of CURVED_CORRIDORS) {
  const coverage = density.get(id);
  if (!coverage) continue;
  const offset = id.charCodeAt(0) * 37;
  const random = (n: number) => {
    const t = sin(offset + n * 154.71) * 46812;
    return t - floor(t);
  };
  for (const sign of [-1, 1]) {
    let distance = 0, plot = sign*296;
    let next = (id === "pinetrail" ? 190 : 86) + random(plot)*28;
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i];
      const len = hypot(b.x-a.x,b.z-a.z);
      distance += len;
      if (distance < next || len < .01) continue;
      const u = 1 - (distance - next)/len;
      plot += 11;
      next += 28 + random(plot)*11;
      if (random(plot+1) > coverage || abs(b.y-a.y)/len > .065) continue;
      const width = 13 + floor(random(plot+2)*6);
      const depth = 10 + floor(random(plot+3)*4);
      const yaw = Math.atan2(sign*(a.z-b.z), sign*(b.x-a.x));
      const setback = roadWidth/2 + depth/2 + 12 + random(plot+4)*2.5;
      const x = a.x + u*(b.x-a.x) - sin(yaw)*setback;
      const z = a.z + u*(b.z-a.z) - cos(yaw)*setback;
      const y = a.y + u*(b.y-a.y);
      const start = points[0], end = points[points.length-1];
      if (min(hypot(x-start.x,z-start.z), hypot(x-end.x,z-end.z)) < 86) continue;
      const px=x+sin(yaw)*4, pz=z+cos(yaw)*4;
      if (developedLot(px, pz, 16)) continue;
      const road = nearestNetworkRoad(px, pz);
      if (road.corridorId !== id || road.distance < road.width/2+12) continue;
      const seed = floor(random(plot+5)*100000);
      const driveEnd=setback-roadWidth/2;
      homes.push({x,y,z,yaw,width,depth,seed,corridor:id,driveEnd});
      const pad=reserve(px,y,pz,yaw,width/2+2,depth/2+6,true,.205,true);
      // The pad origin is 4 m in front of the house. Leave the last metre
      // of curved shoulder to the road sampler.
      pad.drive={x: (seed%2?-1:1)*width*.25, end: driveEnd-5};
    }
  }
}
export function courtyardHomes(): readonly Lot[] { return homes; }

// Sample only nearby pads. Allow a full terrain triangle of grading around each
// apron, taper back to hillside beyond it, never overwrite the carriageway.
export function gradeLots(x: number, z: number, h: number, clearance: number) {
  const lots = buckets.get(cell(x)*4096 + cell(z));
  if (!lots || clearance <= 0) return h;
  let best = Infinity, target = h;
  for (const p of lots) {
    if (!p.rural) continue;
    const d = edge(p, x, z) - (p.house ? 10 : 14);
    if (d < best) {
      best = d;
      target = p.y - (p.house ? .18 : .035);
    }
  }
  if (best >= 16) return h;
  const u = min(1, clearance/5, 1-best/16);
  return h+(target-h)*u*u*(3-2*u);
}
