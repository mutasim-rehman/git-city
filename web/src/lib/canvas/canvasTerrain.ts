import type { RoadSegment } from "@/lib/city/layout";
import type { RoadEdge, RoadGraph, RoadNode, RoadNodeId } from "@/game/world/RoadGraph";

/**
 * NORTHSTAR — Project Canvas Illustrated Valley & Bay
 * Unified Organic Road Spline, Terrain Relief & Water Surface
 *
 * All four connected playable zones sit along one organic scenic loop:
 *   1. Lively Illustrated Commercial Street  — South-Central (x: 0, z: 145)
 *   2. Illustrated Residential Village       — West Hillside (x: -185, z: 45)
 *   3. Dense Ancient Atmospheric Forest Road — North Valley  (x: -115, z: -215)
 *   4. Lakeside Lighthouse & Cozy Cabin Cove — East Bay      (x: 190, z: -65)
 *
 * Used identically by visual terrain mesh, car wheel suspension, walking
 * capsule, helicopter ground clearance, NPC traffic, and minimap!
 */

const { sin, cos, hypot, max, min, floor } = Math;

export const CANVAS_WATER_Y = -2.2;

function smooth(a: number, b: number, x: number) {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function hash2(x: number, z: number) {
  const h = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801);
  const n = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

function vnoise(x: number, z: number, scale: number) {
  x /= scale;
  z /= scale;
  const i = floor(x);
  const j = floor(z);
  const u = smooth(0, 1, x - i);
  const v = smooth(0, 1, z - j);
  return (
    ((1 - u) * hash2(i, j) + u * hash2(i + 1, j)) * (1 - v) +
    ((1 - u) * hash2(i, j + 1) + u * hash2(i + 1, j + 1)) * v -
    0.5
  );
}

export interface SplineSample {
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  yaw: number;
  zone: "commercial" | "village" | "forest" | "lakeside";
  width: number;
}

// Hand-composed organic closed loop linking all 4 illustrated zones smoothly
// (No rigid Manhattan 90-degree grids!)
const LOOP_PINS: Array<[number, number, number, SplineSample["zone"], number]> = [
  // 1. Lively Illustrated Commercial Street (gentle organic curve through bazaar street)
  [70, 148, 0.2, "commercial", 12.6],
  [22, 142, 0.2, "commercial", 12.2],
  [-32, 144, 0.2, "commercial", 12.2],
  [-92, 148, 0.4, "commercial", 12.0],
  // 2. Illustrated Residential Village (climbing softly into sunny terraced meadow)
  [-152, 122, 1.8, "village", 10.6],
  [-188, 68, 3.2, "village", 10.4],
  [-198, 6, 4.2, "village", 10.2],
  [-186, -64, 6.2, "village", 10.4],
  // 3. Winding Woodland Road into Dense Ancient Atmospheric Forest
  [-164, -142, 9.8, "forest", 10.2],
  [-124, -212, 13.4, "forest", 10.2],
  [-48, -242, 14.8, "forest", 10.2],
  [36, -222, 11.4, "forest", 10.2],
  [104, -172, 6.4, "forest", 10.4],
  // 4. Lakeside Lighthouse, Cozy Cabin Cove & Pastel Harbor Terrace
  [148, -108, 2.2, "lakeside", 10.8],
  [162, -32, 0.6, "lakeside", 11.0],
  [154, 48, 0.4, "lakeside", 11.2],
  [124, 118, 0.3, "commercial", 11.8],
];

function buildLoopSpline(): SplineSample[] {
  const n = LOOP_PINS.length;
  const raw: Array<{ x: number; y: number; z: number; zone: SplineSample["zone"]; width: number }> = [];
  const subs = 10;
  for (let i = 0; i < n; i++) {
    const p0 = LOOP_PINS[(i - 1 + n) % n];
    const p1 = LOOP_PINS[i];
    const p2 = LOOP_PINS[(i + 1) % n];
    const p3 = LOOP_PINS[(i + 2) % n];
    for (let s = 0; s < subs; s++) {
      const t = s / subs;
      const t2 = t * t;
      const t3 = t2 * t;
      const cat = (k: 0 | 1 | 2) =>
        0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      raw.push({
        x: cat(0),
        z: cat(1),
        y: cat(2),
        zone: t < 0.5 ? p1[3] : p2[3],
        width: p1[4] * (1 - t) + p2[4] * t,
      });
    }
  }
  return raw.map((pt, i) => {
    const prev = raw[(i - 1 + raw.length) % raw.length];
    const next = raw[(i + 1) % raw.length];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = hypot(dx, dz) || 1;
    const tx = dx / len;
    const tz = dz / len;
    return {
      ...pt,
      tx,
      tz,
      yaw: Math.atan2(-tx, -tz),
    };
  });
}

export const CANVAS_LOOP = buildLoopSpline();

export function nearestCanvasRoad(x: number, z: number) {
  let bestD2 = Infinity;
  let bestIdx = 0;
  let bestT = 0;
  const n = CANVAS_LOOP.length;
  for (let i = 0; i < n; i++) {
    const a = CANVAS_LOOP[i];
    const b = CANVAS_LOOP[(i + 1) % n];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const l2 = dx * dx + dz * dz || 1;
    const t = max(0, min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
    const px = a.x + t * dx;
    const pz = a.z + t * dz;
    const d2 = (x - px) ** 2 + (z - pz) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestIdx = i;
      bestT = t;
    }
  }
  const a = CANVAS_LOOP[bestIdx];
  const b = CANVAS_LOOP[(bestIdx + 1) % n];
  return {
    distance: Math.sqrt(bestD2),
    y: a.y + (b.y - a.y) * bestT,
    width: a.width + (b.width - a.width) * bestT,
    zone: a.zone,
    sample: a,
  };
}

/**
 * Shimmering crescent lake & bay on the east/southeast flank (around x = 285, z = -45).
 * Returns signed water basin depth (> 0 = water, <= 0 = dry land).
 */
export function canvasBayFactor(x: number, z: number): number {
  // Primary cove right beside the harbor cottages & lighthouse headland
  const cove = 1 - hypot((x - 290) / 148, (z + 42) / 178);
  // Tight sculpted rocky lighthouse headland jutting into the bay at (234, -95)
  // so the fisherman's cabin & braced pier project cleanly over water & rocks (Image 1!)
  const headland = 1 - hypot((x - 234) / 22, (z + 95) / 22);
  // Outer shimmering sea opening further east/southeast
  const openBay = smooth(258, 410, x + 0.25 * z + 35 * sin(z * 0.012));
  const water = max(cove * 1.15, openBay * 0.92) - max(0, headland) * 1.38;
  return water;
}

/**
 * Exact continuous heightfield of the Project Canvas Illustrated Valley & Bay.
 * Flat & smoothly graded along the curved road, village meadows, harbor quay,
 * and lighthouse headland; rolling hills into the ancient forest; soaring
 * Firewatch illustrated mountain backdrop around the outer rim.
 */
export function canvasGround(x: number, z: number): number {
  const n1 = vnoise(x, z, 88);
  const n2 = vnoise(x + 173, z - 91, 34);
  const distCenter = hypot(x, z);

  // Gentle valley roll: higher to the north/west (forest & village), lower toward east bay
  let h =
    3.4 +
    smooth(60, -240, z) * 11.5 +
    smooth(40, -230, x) * 4.2 +
    n1 * 7.2 +
    n2 * 2.4;

  // Carve shimmering east bay & lakeside cove below water level (-2.2m)
  const bay = canvasBayFactor(x, z);
  if (bay > -0.18) {
    const dip = smooth(-0.18, 0.34, bay);
    h = h * (1 - dip) + (CANVAS_WATER_Y - 5.2) * dip;
  }

  // Sculpt the cozy rocky Lighthouse Headland rising crisply out of the cove at (234, -95)
  const headR = hypot((x - 234) / 20, (z + 95) / 19);
  if (headR < 1.25) {
    const mound = smooth(1.25, 0.28, headR);
    h = max(h, CANVAS_WATER_Y + 0.35 + mound * 4.4 + n2 * 0.7);
  }

  // Harbor stone quay terrace right along east edge of road (x: 140..176, z: -115..55)
  const quayBlend =
    smooth(184, 172, x) *
    smooth(124, 142, x) *
    smooth(-128, -108, z) *
    smooth(72, 48, z);
  if (quayBlend > 0.001) {
    h = h * (1 - quayBlend) + 0.55 * quayBlend;
  }

  // Village meadow gentle terrace around (-210, 55) so cottages & gardens sit comfortably
  const villageR = hypot((x + 215) / 86, (z - 55) / 96);
  if (villageR < 1.2) {
    const vb = smooth(1.2, 0.55, villageR);
    h = h * (1 - vb) + (3.4 + n2 * 0.65) * vb;
  }

  // Commercial street plaza flat band around (0, 145)
  const commBlend =
    smooth(128, 92, Math.abs(x)) * smooth(48, 22, Math.abs(z - 145));
  if (commBlend > 0.001) {
    h = h * (1 - commBlend) + 0.2 * commBlend;
  }

  // Outer dramatic Firewatch craggy mountain amphitheater (sharp angular ridges, never smooth domes!)
  if (distCenter > 300) {
    const rim = smooth(300, 860, distCenter);
    const notEastSea = 1 - smooth(245, 520, x) * smooth(-220, 180, z) * 0.75;
    const r1 = 1 - Math.abs(vnoise(x * 0.82 + z * 0.44, z * 0.82 - x * 0.44, 210) * 2.0);
    const r2 = 1 - Math.abs(vnoise(x * 0.4 - z * 0.9, x * 0.9 + z * 0.4, 110) * 2.0);
    const crags = 55 + Math.pow(max(0, r1), 1.8) * 195 + Math.pow(max(0, r2), 2.2) * 85;
    h += rim * rim * crags * notEastSea;
  }

  // Grade smoothly along the organic curved loop road so cars & wheels ride seamlessly!
  const road = nearestCanvasRoad(x, z);
  const halfW = road.width * 0.52;
  if (road.distance < halfW + 18) {
    const blend = 1 - smooth(halfW + 1.5, halfW + 18, road.distance);
    h = h * (1 - blend) + road.y * blend;
  }

  // Elevated Lighthouse timber dock deck (walkable right onto the pier above rocks & water!)
  if (x >= 186 && x <= 218 && z >= -102 && z <= -78) {
    h = max(h, CANVAS_WATER_Y + 3.4);
  }

  return h;
}

export function canvasDistrictName(x: number, z: number): string {
  if (x > 110 && z < 75) return "Saffron Cove";
  if (z < -85) return "Ancient Pinewood";
  if (x < -105) return "Margalla Village";
  return "Chinar Bazaar";
}

export function canvasWaterSurface(_x: number, _z: number): number {
  return CANVAS_WATER_Y;
}

/**
 * Builds a complete `RoadGraph` + `RoadSegment[]` from the organic curved loop
 * so NPC traffic, FootTraffic pedestrians, GPS routing, and Minimap work seamlessly!
 */
export function buildCanvasRoadNetwork(): {
  graph: RoadGraph;
  segments: RoadSegment[];
} {
  const nodes = new Map<RoadNodeId, RoadNode>();
  const edges = new Map<RoadNodeId, RoadEdge[]>();
  const segments: RoadSegment[] = [];
  const step = 3;
  const pts: SplineSample[] = [];
  for (let i = 0; i < CANVAS_LOOP.length; i += step) {
    pts.push(CANVAS_LOOP[i]);
  }
  const count = pts.length;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < count; i++) {
    const id = `cv-${i}`;
    const p = pts[i];
    nodes.set(id, { id, x: p.x, z: p.z });
    edges.set(id, []);
    minX = min(minX, p.x - 40);
    maxX = max(maxX, p.x + 40);
    minZ = min(minZ, p.z - 40);
    maxZ = max(maxZ, p.z + 40);
  }
  for (let i = 0; i < count; i++) {
    const id = `cv-${i}`;
    const nextId = `cv-${(i + 1) % count}`;
    const p = pts[i];
    const next = pts[(i + 1) % count];
    const cost = hypot(next.x - p.x, next.z - p.z);
    const seg: RoadSegment = {
      id: `cv-seg-${i}`,
      kind: "local",
      x1: p.x,
      z1: p.z,
      y1: p.y,
      x2: next.x,
      z2: next.z,
      y2: next.y,
      width: p.width,
    };
    segments.push(seg);
    edges.get(id)!.push({ to: nextId, cost, segment: seg });
    edges.get(nextId)!.push({ to: id, cost, segment: seg });
  }
  return {
    graph: {
      nodes,
      edges,
      bounds: { minX, maxX, minZ, maxZ },
      segments,
    },
    segments,
  };
}
