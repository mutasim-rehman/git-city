import type { RoadSegment } from "@/lib/city/layout";
import type { RoadEdge, RoadGraph, RoadNode, RoadNodeId } from "@/game/world/RoadGraph";

/**
 * NORTHSTAR — Project Canvas Vertical Slice (~200 × 200 m)
 * "Kohsar Chinar Valley" — Terrain Relief, Meandering Stream, Bridges & Winding Road
 *
 * Composed as an intentional animated-film valley basin containing:
 *  - Qissa Bazaar & Chai Square (south-east / south terraced lane)
 *  - Chinar Gaon Hillside Cottages & Stone Gardens (south-west / west)
 *  - Dense Himalayan Deodar & Chinar Forest (north-west / north ridge)
 *  - Chinar Nullah Stream, Forest Cascade, Reflective Millpond & 3-Arch Stone Bridge
 *  - Open Wildflower Meadow Overlook (east negative-space sightline frame)
 */

const { sin, cos, hypot, max, min, floor, abs } = Math;

export function smooth(a: number, b: number, x: number) {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function hash2(x: number, z: number) {
  const h = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801);
  const n = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

export function vnoise(x: number, z: number, scale: number) {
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

export type CanvasZone = "bazaar" | "village" | "forest" | "meadow" | "bridge";

export interface SplineSample {
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  yaw: number;
  zone: CanvasZone;
  width: number;
}

// Winding closed road loop (~175 × 165 m centerline footprint inside the 200×200 m slice)
const LOOP_PINS: Array<[number, number, number, CanvasZone, number]> = [
  // South: Qissa Bazaar & Chai Square (gentle organic S-curve)
  [46, 65, 1.55, "bazaar", 9.6],
  [12, 71, 1.65, "bazaar", 9.8],
  [-24, 67, 2.05, "bazaar", 9.5],
  // West: Terraced Hillside Cottages & Orchard Stone Walls
  [-58, 53, 2.95, "village", 9.0],
  [-81, 25, 4.35, "village", 8.8],
  // North-West & North: Dense Deodar & Chinar Forest Climb
  [-87, -13, 5.85, "forest", 8.6],
  [-74, -56, 6.95, "forest", 8.6], // Mossy stone culvert over upper forest cascade brook
  [-40, -81, 7.65, "forest", 8.6],
  [5, -79, 6.75, "forest", 8.6],
  // East: Wildflower Meadow Overlook -> 3-Arch Stone Bridge over Chinar Nullah
  [46, -59, 4.85, "meadow", 8.8],
  [73, -21, 3.15, "meadow", 9.0],
  [66.5, 20, 2.75, "bridge", 8.8], // Centerpiece 3-Arch Stone & Deodar Bridge!
  [61, 48, 1.82, "bazaar", 9.2],
];

function buildCatmullLoop(): SplineSample[] {
  const n = LOOP_PINS.length;
  const raw: Array<{ x: number; y: number; z: number; zone: CanvasZone; width: number }> = [];
  const subs = 14;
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

export const CANVAS_LOOP = buildCatmullLoop();

// ─── Meandering Mountain Stream ("Chinar Nullah") & Millpond ──────────────────

export interface StreamSample {
  x: number;
  z: number;
  waterY: number;
  halfWidth: number;
  depth: number;
  tx: number;
  tz: number;
}

// Open Catmull-Rom spline from upper NW forest ravine -> Millpond -> Stone Bridge -> SE valley gorge
const STREAM_PINS: Array<[number, number, number, number, number]> = [
  [-136, -112, 6.2, 2.8, 0.95],
  [-104, -84, 4.5, 3.2, 1.05],
  [-74, -56, 3.05, 3.6, 1.15], // Passes cleanly below the upper forest culvert road (y=6.95)
  [-44, -29, 1.05, 4.6, 1.28],
  [-12, -4, 0.16, 5.6, 1.42], // Pedestrian timber footbridge crossing near (-11, -3.2)
  [20, 9, -0.12, 8.8, 1.72],  // Tranquil widened Millpond beside Old Stone Watermill!
  [45, 15, -0.24, 6.2, 1.48],
  [66.5, 20, -0.34, 5.8, 1.45], // Passes cleanly below the Main 3-Arch Stone Bridge (y=2.75)
  [96, 30, -0.55, 6.4, 1.42],
  [136, 49, -0.92, 7.2, 1.45],
  [185, 76, -1.42, 8.0, 1.5],
];

function buildStreamSpline(): StreamSample[] {
  const n = STREAM_PINS.length;
  const raw: Array<{ x: number; z: number; waterY: number; halfWidth: number; depth: number }> = [];
  const subs = 12;
  for (let i = 0; i < n - 1; i++) {
    const p0 = STREAM_PINS[max(0, i - 1)];
    const p1 = STREAM_PINS[i];
    const p2 = STREAM_PINS[i + 1];
    const p3 = STREAM_PINS[min(n - 1, i + 2)];
    const limit = i === n - 2 ? subs + 1 : subs;
    for (let s = 0; s < limit; s++) {
      const t = s / subs;
      const t2 = t * t;
      const t3 = t2 * t;
      const cat = (k: 0 | 1 | 2 | 3 | 4) =>
        0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      raw.push({
        x: cat(0),
        z: cat(1),
        waterY: cat(2),
        halfWidth: cat(3),
        depth: cat(4),
      });
    }
  }
  return raw.map((pt, i) => {
    const prev = raw[max(0, i - 1)];
    const next = raw[min(raw.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = hypot(dx, dz) || 1;
    return {
      ...pt,
      tx: dx / len,
      tz: dz / len,
    };
  });
}

export const CANVAS_STREAM = buildStreamSpline();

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
    zone: bestT < 0.5 ? a.zone : b.zone,
    sample: a,
  };
}

export function nearestCanvasStream(x: number, z: number) {
  let bestD2 = Infinity;
  let bestIdx = 0;
  let bestT = 0;
  const n = CANVAS_STREAM.length;
  for (let i = 0; i < n - 1; i++) {
    const a = CANVAS_STREAM[i];
    const b = CANVAS_STREAM[i + 1];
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
  const a = CANVAS_STREAM[bestIdx];
  const b = CANVAS_STREAM[bestIdx + 1];
  return {
    distance: Math.sqrt(bestD2),
    waterY: a.waterY + (b.waterY - a.waterY) * bestT,
    halfWidth: a.halfWidth + (b.halfWidth - a.halfWidth) * bestT,
    depth: a.depth + (b.depth - a.depth) * bestT,
    tx: a.tx,
    tz: a.tz,
    cx: a.x + (b.x - a.x) * bestT,
    cz: a.z + (b.z - a.z) * bestT,
  };
}

// Pedestrian timber-and-stone footbridge linking Village Chinar Chowk to North Forest Trail
export const FOOTBRIDGE = {
  cx: -11.0,
  cz: -3.2,
  yaw: 0.62, // perpendicular to stream tangent (0.81, 0.58)
  halfLen: 6.4,
  halfWid: 1.55,
  deckBaseY: 1.48,
};

function onFootbridgeDeck(x: number, z: number): number | null {
  const dx = x - FOOTBRIDGE.cx;
  const dz = z - FOOTBRIDGE.cz;
  const c = cos(FOOTBRIDGE.yaw);
  const s = sin(FOOTBRIDGE.yaw);
  const across = dx * c + dz * s;
  const along = -dx * s + dz * c;
  if (abs(across) <= FOOTBRIDGE.halfWid && abs(along) <= FOOTBRIDGE.halfLen) {
    const u = along / FOOTBRIDGE.halfLen;
    const arch = 0.42 * max(0, 1 - u * u);
    return FOOTBRIDGE.deckBaseY + arch;
  }
  return null;
}

/**
 * Computes the continuous valley terrain relief.
 * When `carveUnderBridges` is true (visual terrain mesh), the stream channel
 * flows cleanly beneath the open 3D stone bridge & footbridge arches.
 * When `carveUnderBridges` is false (physics ground heightfield), vehicles and
 * walkers ride smoothly across the arched bridge decks!
 */
function sampleValleyHeight(x: number, z: number, carveUnderBridges: boolean): number {
  const n1 = vnoise(x, z, 58);
  const n2 = vnoise(x + 131, z - 83, 22);
  const n3 = vnoise(x - 67, z + 49, 9.5);
  const distCenter = hypot(x, z);

  // 1. Natural amphitheater bowl: elevated forested NW ridge, sun-washed SW terraces, gentle E meadow
  let h =
    2.15 +
    smooth(35, -105, z) * 6.4 +
    smooth(30, -105, x) * 3.1 +
    n1 * 2.8 +
    n2 * 0.95 +
    n3 * 0.24;

  // 2. Composed village & courtyard terraces (eliminating awkward building tilt while keeping stepped charm)
  // Qissa Bazaar terrace band (south)
  const bazaarPad = smooth(72, 48, abs(x - 10)) * smooth(32, 14, abs(z - 67));
  if (bazaarPad > 0.001) {
    const targetY = 1.65 + smooth(24, -36, x) * 0.52;
    h = h * (1 - bazaarPad) + targetY * bazaarPad;
  }

  // Central Village Chinar Chowk (flagstone courtyard plaza around (-12, 38))
  const chowkR = hypot((x + 12) / 26, (z - 38) / 22);
  if (chowkR < 1.25) {
    const cb = smooth(1.25, 0.52, chowkR);
    h = h * (1 - cb) + 1.92 * cb;
  }

  // Old Watermill & Streamside Tea Garden terrace around (24, 24)
  const millR = hypot((x - 24) / 18, (z - 25) / 14);
  if (millR < 1.25) {
    const mb = smooth(1.25, 0.45, millR);
    h = h * (1 - mb) + 1.28 * mb;
  }

  // East Meadow Helicopter Overlook clearing around (68, -44)
  const padR = hypot((x - 68) / 19, (z + 44) / 19);
  if (padR < 1.2) {
    const pb = smooth(1.2, 0.48, padR);
    h = h * (1 - pb) + 4.15 * pb;
  }

  // 3. Outer Wooded Foothill Skirt (rises gently to meet Ring 1 at r=215m, then tucks below Ring 1 so zero intersection plateaus occur!)
  if (distCenter > 118) {
    const riseIn = smooth(118, 225, distCenter);
    const tuckOut = smooth(235, 340, distCenter);
    const valleyExit = smooth(0.55, 0.96, (x * 0.8 + z * 0.6) / max(1, distCenter));
    const ridgeFold = 1 - abs(vnoise(x * 0.75 + z * 0.5, z * 0.75 - x * 0.5, 95) * 2);
    const rise = (10 + ridgeFold * 14 + n1 * 5) * (1 - valleyExit * 0.55);
    h += riseIn * rise * (1 - tuckOut * 0.85) - tuckOut * 18;
  }

  // 4. Grade smoothly along the winding loop road embankments (except directly inside bridge spans)
  const road = nearestCanvasRoad(x, z);
  const stream = nearestCanvasStream(x, z);
  const halfRoad = road.width * 0.52;

  // Detect the two bridge spans where the stream passes underneath the road
  const mainBridgeDist = hypot(x - 66.5, z - 20);
  const upperCulvertDist = hypot(x + 74, z + 56);
  const inBridgeArchSpan =
    (mainBridgeDist < 11.5 && stream.distance < stream.halfWidth + 2.8) ||
    (upperCulvertDist < 7.5 && stream.distance < stream.halfWidth + 2.2);

  if (road.distance < halfRoad + 13.5 && !(carveUnderBridges && inBridgeArchSpan)) {
    const shoulder = 1 - smooth(halfRoad + 0.8, halfRoad + 13.5, road.distance);
    h = h * (1 - shoulder) + road.y * shoulder;
  }

  // 5. Carve the meandering Chinar Nullah stream channel & pebble banks
  const onPhysicsBridgeDeck =
    !carveUnderBridges &&
    ((road.distance <= halfRoad + 0.45 && (mainBridgeDist < 13.5 || upperCulvertDist < 9.0)) ||
      onFootbridgeDeck(x, z) !== null);

  if (!onPhysicsBridgeDeck) {
    const bankOuter = stream.halfWidth + 7.5;
    if (stream.distance < bankOuter) {
      // Gentle riverbank grading down to water's edge, then rounded pebble bed below waterY
      const bankT = 1 - smooth(stream.halfWidth * 0.92, bankOuter, stream.distance);
      const bankShelfY = stream.waterY + 0.32 + n3 * 0.14;
      h = h * (1 - bankT * 0.88) + min(h, bankShelfY) * (bankT * 0.88);

      if (stream.distance < stream.halfWidth + 1.4) {
        const bedT = 1 - smooth(stream.halfWidth * 0.35, stream.halfWidth + 1.4, stream.distance);
        const bedY = stream.waterY - stream.depth + n3 * 0.12;
        h = h * (1 - bedT) + bedY * bedT;
      }
    }
  } else {
    const fbY = onFootbridgeDeck(x, z);
    if (fbY !== null) return fbY;
    // Slight graceful masonry arch camber over the main stone bridge
    if (mainBridgeDist < 11.5 && road.distance <= halfRoad + 0.45) {
      const camber = 0.28 * max(0, 1 - (mainBridgeDist / 11.5) ** 2);
      return road.y + camber;
    }
  }

  return h;
}

/** Physics heightfield for driving wheels, walking capsule, NPCs, and helicopter landing */
export function canvasGround(x: number, z: number): number {
  return sampleValleyHeight(x, z, false);
}

/** Visual mesh heightfield leaving river channel open underneath bridge arches */
export function canvasVisualTerrainGround(x: number, z: number): number {
  return sampleValleyHeight(x, z, true);
}

/** Local water elevation datum for splash/clearance queries */
export function canvasWaterSurface(x: number, z: number): number {
  const st = nearestCanvasStream(x, z);
  if (st.distance < st.halfWidth + 4.0) return st.waterY;
  return -40;
}

export function canvasDistrictName(x: number, z: number): string {
  if (hypot(x - 66.5, z - 20) < 24 || hypot(x - 22, z - 16) < 22) return "Chinar Nullah Bridge";
  if (z < -24) return "Deodar Forest Pass";
  if (x < -42) return "Chinar Gaon Terraces";
  if (x > 38 && z < 8) return "Kohsar Meadow";
  return "Qissa Bazaar";
}

/**
 * Builds the closed winding `RoadGraph` + `RoadSegment[]` so existing driving,
 * NPC traffic, minimap, and GPS routing work seamlessly on the vertical slice.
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
    minX = min(minX, p.x - 32);
    maxX = max(maxX, p.x + 32);
    minZ = min(minZ, p.z - 32);
    maxZ = max(maxZ, p.z + 32);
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
      roadClass: p.zone === "bazaar" ? "commercial" : p.zone === "forest" ? "dirt" : "residential",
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
