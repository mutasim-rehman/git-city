import type { RoadSegment } from "./layout";

export type RoadClass =
  | "highway"
  | "avenue"
  | "arterial"
  | "collector"
  | "residential"
  | "service"
  | "commercial"
  | "alley"
  | "rural"
  | "mountain"
  | "dirt"
  | "bridge"
  | "pier";

export interface RoadWaypoint {
  x: number;
  z: number;
  y: number;
}

export interface CurvedCorridor {
  id: string;
  name: string;
  roadClass: RoadClass;
  width: number;
  lanes: number;
  speedLimit: number;
  wear: number;
  /** Sampled polyline points */
  points: RoadWaypoint[];
  /** True if circular roundabout ring */
  closed?: boolean;
  /** True if road runs through water channels on viaduct piers */
  allowViaduct?: boolean;
}

export interface RoundaboutSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  roadWidth: number;
  islandRadius: number;
  districtId: number;
}

export interface SettlementPad {
  id: string;
  name: string;
  x: number;
  z: number;
  y: number;
  radius: number;
  blendRadius: number;
}

const { sin, cos, max, min, floor, hypot } = Math;

function smooth(a: number, b: number, x: number) {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Catmull-Rom spline sampler matching relief.ts pass quality */
function sampleCatmullRom(
  pins: [number, number, number][],
  stepM = 20,
): RoadWaypoint[] {
  const out: RoadWaypoint[] = [];
  for (let i = 0; i < pins.length - 1; i++) {
    const a = pins[max(0, i - 1)]!;
    const b = pins[i]!;
    const p = pins[i + 1]!;
    const d = pins[min(pins.length - 1, i + 2)]!;
    const dist = hypot(p[0] - b[0], p[1] - b[1]);
    const n = max(2, Math.ceil(dist / stepM));
    for (let j = 0; j < n; j++) {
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
      out.push({ x: axis(0), z: axis(1), y: axis(2) });
    }
  }
  const last = pins[pins.length - 1]!;
  out.push({ x: last[0], z: last[1], y: last[2] });
  return out;
}

/**
 * Settlement pads flattened gently into countryside terrain so villages,
 * stations, oases, and roadside diners sit naturally with zero floating foundations.
 */
export const SETTLEMENT_PADS: SettlementPad[] = [
  {
    id: "kohsar-railway",
    name: "Kohsar Mountain Railway Station",
    x: 680,
    z: -1620,
    y: 22,
    radius: 56,
    blendRadius: 118,
  },
  {
    id: "margalla-oasis",
    name: "Margalla Foothill Petrol Oasis",
    x: 1140,
    z: 760,
    y: 2,
    radius: 62,
    blendRadius: 120,
  },
  {
    id: "chinar-village",
    name: "Chinar Valley Village",
    x: 1820,
    z: 540,
    y: 14,
    radius: 92,
    blendRadius: 168,
  },
  {
    id: "chinar-farms",
    name: "Chinar Agricultural Terraces",
    x: 2040,
    z: 860,
    y: 18,
    radius: 68,
    blendRadius: 135,
  },
  {
    id: "big-cedar-diner",
    name: "Margalla Overlook Roadside Diner",
    x: -1585,
    z: -1730,
    y: 59,
    radius: 42,
    blendRadius: 96,
  },
  {
    id: "pine-crest-farm",
    name: "Pine Crest Farmstead",
    x: -1920,
    z: -760,
    y: 26,
    radius: 64,
    blendRadius: 128,
  },
];

/**
 * 3 urban traffic roundabouts positioned cleanly inside open 2x2 civic plazas
 * (zero building overlap; replaces uniform orthogonal cross-intersections).
 */
export const ROUNDABOUTS: RoundaboutSpec[] = [
  {
    id: "rb-westbank",
    name: "Westbank Medical Circle",
    x: -1150,
    z: 0,
    radius: 23,
    roadWidth: 10,
    islandRadius: 14.5,
    districtId: 3,
  },
  {
    id: "rb-prospect",
    name: "Anarkali Bazaar Circle",
    x: 1140,
    z: 0,
    radius: 23,
    roadWidth: 10,
    islandRadius: 14.5,
    districtId: 2,
  },
  {
    id: "rb-exchange",
    name: "Exchange Civic Roundabout",
    x: 0,
    z: 840,
    radius: 23,
    roadWidth: 10,
    islandRadius: 14.5,
    districtId: 4,
  },
];

/**
 * Organic hierarchical road corridors expanding Northstar beyond the 7 rectangular grids:
 * - Margalla Ringway (curved northern foothill highway linking Prism Quay -> Railway -> Calder Pass)
 * - Southern Coastal Corniche (curved waterfront arterial linking Exchange -> Petrol Oasis -> Prospect Row)
 * - Chinar Valley Rural Road (winding Pakistani countryside road through Chinar Village & eastern hills)
 * - Chinar Farm Dirt Track (dusty rural farm track looping through terraced fields)
 * - Western Pine Dirt Trail (foothill dirt track linking Calder Pass -> Pine Crest Farmstead -> Westbank)
 * - Exchange–Red Hook Southern Causeway (curved industrial collector closing the southern loop)
 */
export const CURVED_CORRIDORS: CurvedCorridor[] = [
  {
    id: "ringway",
    name: "Margalla Northern Ringway",
    roadClass: "highway",
    width: 22,
    lanes: 4,
    speedLimit: 28,
    wear: 0.22,
    allowViaduct: true,
    points: sampleCatmullRom(
      [
        [1140, -1260, 0],
        [1140, -1420, 4],
        [1035, -1580, 14],
        [860, -1655, 20],
        [680, -1620, 22],
        [465, -1585, 20],
        [240, -1525, 14],
        [95, -1455, 6],
        [0, -1380, 2],
      ],
      22,
    ),
  },
  {
    id: "corniche",
    name: "Southern Coastal Corniche",
    roadClass: "arterial",
    width: 20,
    lanes: 4,
    speedLimit: 24,
    wear: 0.34,
    allowViaduct: true,
    points: sampleCatmullRom(
      [
        [432, 840, 0],
        [610, 865, 3],
        [810, 860, 4],
        [995, 825, 3],
        [1140, 760, 2],
        [1190, 620, 1.5],
        [1140, 420, 0],
      ],
      22,
    ),
  },
  {
    id: "chinar",
    name: "Chinar Valley Rural Road",
    roadClass: "rural",
    width: 14,
    lanes: 2,
    speedLimit: 18,
    wear: 0.56,
    allowViaduct: false,
    points: sampleCatmullRom(
      [
        [1140, 760, 2],
        [1340, 755, 5],
        [1545, 705, 9],
        [1715, 620, 12],
        [1820, 540, 14],
        [1915, 390, 19],
        [1945, 210, 22],
        [1895, 55, 16],
        [1745, -10, 7],
        [1576, 0, 0],
      ],
      20,
    ),
  },
  {
    id: "farmtrack",
    name: "Chinar Agricultural Dirt Track",
    roadClass: "dirt",
    width: 10,
    lanes: 2,
    speedLimit: 12,
    wear: 0.85,
    allowViaduct: false,
    points: sampleCatmullRom(
      [
        [1820, 540, 14],
        [1940, 685, 16],
        [2040, 860, 18],
        [1980, 1020, 15],
        [1785, 1075, 12],
        [1560, 1005, 8],
        [1355, 905, 5],
        [1140, 760, 2],
      ],
      20,
    ),
  },
  {
    id: "pinetrail",
    name: "Western Pine Foothill Track",
    roadClass: "dirt",
    width: 10.5,
    lanes: 2,
    speedLimit: 13,
    wear: 0.82,
    allowViaduct: false,
    points: sampleCatmullRom(
      [
        [-1310, -1280, 29],
        [-1410, -1254, 31],
        [-1640, -1235, 34],
        [-1815, -1085, 32],
        [-1920, -910, 28],
        [-1920, -760, 26],
        [-1885, -560, 19],
        [-1780, -355, 8],
        [-1680, -235, 0.8],
        [-1615, -210, 0],
        [-1570, -210, 0],
      ],
      20,
    ),
  },
  {
    id: "southspur",
    name: "Red Hook–Exchange Waterfront Curve",
    roadClass: "collector",
    width: 18,
    lanes: 2,
    speedLimit: 20,
    wear: 0.44,
    allowViaduct: true,
    points: sampleCatmullRom(
      [
        [-718, 1050, 0],
        [-640, 1100, 2.5],
        [-520, 1105, 2.5],
        [-432, 1050, 0],
      ],
      18,
    ),
  },
  // Outer streets meet surveyed pins exactly. All consumers (including the
  // terrain worker, garden setbacks and route graph) use the sampled centreline.
  {
    id: "orchard", name: "Chinar Bagh Road", roadClass: "residential",
    width: 13, lanes: 2, speedLimit: 14, wear: .42,
    points: sampleCatmullRom([
      [-1430,-420,0], [-1450,-540,4], [-1560,-640,9], [-1580,-810,15],
      [-1460,-920,20], [-1390,-1110,25], [-1310,-1280,29],
    ], 15),
  },
  {
    id: "ridge", name: "Daman View", roadClass: "residential",
    width: 12, lanes: 2, speedLimit: 14, wear: .35,
    points: sampleCatmullRom([
      [-1920,-760,26], [-1760,-790,21], [-1580,-810,15], [-1450,-741,12],
      [-1330,-710,10], [-1220,-760,9], [-1150,-647,5],
    ], 15),
  },
  {
    id: "mill", name: "Mill Lane", roadClass: "service",
    width: 11, lanes: 2, speedLimit: 11, wear: .62,
    points: sampleCatmullRom([
      [-1570,-315,0], [-1645,-410,2], [-1730,-572,11], [-1760,-790,21],
      [-1692,-927,26], [-1460,-920,20],
    ], 16),
  },
  {
    id: "viaduct", name: "Westbank Gorge Road", roadClass: "arterial",
    width: 18, lanes: 4, speedLimit: 23, wear: .28, allowViaduct: true,
    points: sampleCatmullRom([
      [-1050,-896,15], [-906,-872,13], [-728,-766,11],
      [-578,-665,7], [-510,-636,3], [-432,-630,0],
    ], 17),
  },
  {
    id: "embankment", name: "River Gardens", roadClass: "collector",
    width: 14, lanes: 2, speedLimit: 16, wear: .37,
    points: sampleCatmullRom([
      [-870,-420,0], [-839,-500,2], [-860,-617,6], [-728,-766,11],
      [-730,-880,14], [-852,-999,18], [-1080,-1130,22],
    ], 17),
  },
  // A fork on the south slope lets both directions of the ringway
  // reach Meridian without sending local traffic through the pass.
  {
    id: "slipWest", name: "Meridian West Ramp", roadClass: "collector",
    width: 12, lanes: 2, speedLimit: 17, wear: .23,
    points: sampleCatmullRom([
      [95,-1455,6], [181,-1470,8], [255,-1441,7],
      [288,-1370,4], [288,-1260,0],
    ], 10),
  },
  {
    id: "slipEast", name: "Meridian East Ramp", roadClass: "collector",
    width: 12, lanes: 2, speedLimit: 17, wear: .23,
    points: sampleCatmullRom([
      [465,-1585,20], [380,-1541,16], [328,-1480,11], [288,-1370,4],
    ], 10),
  },
  {
    id: "link", name: "Quay Link", roadClass: "collector",
    width: 15, lanes: 2, speedLimit: 18, wear: .28, allowViaduct:true,
    points: sampleCatmullRom([
      [860,-1655,20], [903,-1540,15], [873,-1400,7], [760,-1348,4], [732,-1260,0],
    ], 14),
  },
  {
    id: "saddle", name: "Saffron Ridge Highway", roadClass: "highway",
    width: 21, lanes: 4, speedLimit: 27, wear: .32,
    points: sampleCatmullRom([
      [1140,-1420,4], [1280,-1480,10], [1475,-1478,17], [1700,-1385,24],
      [1860,-1140,36], [1965,-870,48], [1940,-580,43],
      [1870,-360,31], [1895,-180,21], [1895,55,16],
    ], 19),
  },
  {
    id: "quarry", name: "Potohar Cut", roadClass: "collector",
    width: 14, lanes: 2, speedLimit: 18, wear: .42,
    points: sampleCatmullRom([
      [1576,-315,0], [1606,-312,0], [1690,-265,6], [1790,-167,14], [1895,-180,21],
    ], 14),
  },
  {
    id: "promontory", name: "Saffron Approach", roadClass: "collector",
    width: 13, lanes: 2, speedLimit: 17, wear: .36,
    points: sampleCatmullRom([
      [1548,-1260,0], [1555,-1320,5], [1620,-1400,16], [1700,-1385,24],
    ], 12),
  },
  {
    id: "garden", name: "Gulshan Drive", roadClass: "residential",
    width: 13, lanes: 2, speedLimit: 14, wear: .39,
    points: sampleCatmullRom([
      [813,420,0], [819,507,2], [895,620,4], [932,705,4], [995,825,3],
    ], 14),
  },
  {
    id: "grove", name: "Canal Road", roadClass: "collector",
    width: 15, lanes: 2, speedLimit: 16, wear: .38,
    points: sampleCatmullRom([
      [1467,420,0], [1465,505,3], [1460,607,6], [1545,705,9],
    ], 13),
  },
];

// Spatial hash for fast O(1) lookups of curved corridors (used by terrain, physics, NPCs, GPS)
interface IndexedEdge {
  corridorIdx: number;
  segIdx: number;
  x1: number;
  z1: number;
  y1: number;
  x2: number;
  z2: number;
  y2: number;
  width: number;
  roadClass: RoadClass;
  wear: number;
  speedLimit: number;
  allowViaduct: boolean;
}

const CORRIDOR_EDGES: IndexedEdge[] = [];
const EDGE_CELLS = new Map<number, number[]>();
const CELL_SZ = 128;
const cellHash = (x: number, z: number) =>
  floor(x / CELL_SZ) * 4096 + floor(z / CELL_SZ);

CURVED_CORRIDORS.forEach((c, ci) => {
  for (let i = 0; i < c.points.length - 1; i++) {
    const a = c.points[i]!;
    const b = c.points[i + 1]!;
    const idx = CORRIDOR_EDGES.length;
    CORRIDOR_EDGES.push({
      corridorIdx: ci,
      segIdx: i,
      x1: a.x,
      z1: a.z,
      y1: a.y,
      x2: b.x,
      z2: b.z,
      y2: b.y,
      width: c.width,
      roadClass: c.roadClass,
      wear: c.wear,
      speedLimit: c.speedLimit,
      allowViaduct: !!c.allowViaduct,
    });
    const mx = (a.x + b.x) * 0.5;
    const mz = (a.z + b.z) * 0.5;
    for (let u = -1; u <= 1; u++) {
      for (let v = -1; v <= 1; v++) {
        const k = cellHash(mx + u * CELL_SZ, mz + v * CELL_SZ);
        let arr = EDGE_CELLS.get(k);
        if (!arr) {
          arr = [];
          EDGE_CELLS.set(k, arr);
        }
        arr.push(idx);
      }
    }
  }
});

export interface NetworkRoadHit {
  distance: number;
  y: number;
  pitch: number;
  width: number;
  roadClass: RoadClass;
  wear: number;
  speedLimit: number;
  allowViaduct: boolean;
  corridorId: string;
  terrainCeiling: number;
}

export function nearestNetworkRoad(x: number, z: number): NetworkRoadHit {
  let bestDistSq = 120 * 120;
  let terrainCeiling=Infinity;
  let best: IndexedEdge | null = null;
  let bestT = 0;
  const ids = EDGE_CELLS.get(cellHash(x, z));
  if (ids) {
    for (let k = 0; k < ids.length; k++) {
      const e = CORRIDOR_EDGES[ids[k]!]!;
      const dx = e.x2 - e.x1;
      const dz = e.z2 - e.z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 1e-4) continue;
      const t = max(0, min(1, ((x - e.x1) * dx + (z - e.z1) * dz) / lenSq));
      const px = e.x1 + t * dx;
      const pz = e.z1 + t * dz;
      const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
      // A grid vertex can border two ramps. Bound it by both projected
      // decks even when the nearer centreline happens to be higher.
      if (dSq<(e.width*.5+17)**2) {
        const gap=max(0,Math.sqrt(dSq)-e.width*.5-8);
        terrainCeiling=min(terrainCeiling,e.y1+t*(e.y2-e.y1)-.65+gap*.026);
      }
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = e;
        bestT = t;
      }
    }
  }
  if (!best) {
    return {
      terrainCeiling,
      distance: 120,
      y: 0,
      pitch: 0,
      width: 14,
      roadClass: "rural",
      wear: 0.4,
      speedLimit: 18,
      allowViaduct: false,
      corridorId: "",
    };
  }
  const len = max(1, hypot(best.x2 - best.x1, best.z2 - best.z1));
  return {
    terrainCeiling,
    distance: Math.sqrt(bestDistSq),
    y: best.y1 + bestT * (best.y2 - best.y1),
    pitch: (best.y2 - best.y1) / len,
    width: best.width,
    roadClass: best.roadClass,
    wear: best.wear,
    speedLimit: best.speedLimit,
    allowViaduct: best.allowViaduct,
    corridorId: CURVED_CORRIDORS[best.corridorIdx]!.id,
  };
}

/** Query smooth countryside terrain flattening for rural villages, stations & oases */
export function settlementPadAt(x: number, z: number): { blend: number; y: number } {
  let blend = 0;
  let y = 0;
  for (let i = 0; i < SETTLEMENT_PADS.length; i++) {
    const pad = SETTLEMENT_PADS[i]!;
    const d = hypot(x - pad.x, z - pad.z);
    if (d >= pad.blendRadius) continue;
    const b = 1 - smooth(pad.radius, pad.blendRadius, d);
    if (b > blend) {
      blend = b;
      y = pad.y;
    }
  }
  return { blend, y };
}

/** Emit authoritative RoadSegment[] for all curved corridors and urban roundabouts */
export function extraRoadSegments(): RoadSegment[] {
  const out: RoadSegment[] = [];
  for (const c of CURVED_CORRIDORS) {
    const kind =
      c.roadClass === "highway" || c.roadClass === "arterial"
        ? "arterial"
        : "local";
    for (let i = 0; i < c.points.length - 1; i++) {
      const a = c.points[i]!;
      const b = c.points[i + 1]!;
      out.push({
        id: `${c.id}_${i}`,
        kind,
        roadClass: c.roadClass,
        lanes: c.lanes,
        speedLimit: c.speedLimit,
        wear: c.wear,
        x1: a.x,
        z1: a.z,
        y1: a.y,
        x2: b.x,
        z2: b.z,
        y2: b.y,
        width: c.width,
      });
    }
  }
  // 16-segment circular roundabout rings inside Westbank, Prospect Row & Exchange plazas
  for (const rb of ROUNDABOUTS) {
    const segs = 16;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      out.push({
        id: `${rb.id}_${i}`,
        kind: "local",
        roadClass: "collector",
        lanes: 2,
        speedLimit: 14,
        wear: 0.28,
        x1: rb.x + cos(a0) * rb.radius,
        z1: rb.z + sin(a0) * rb.radius,
        y1: 0,
        x2: rb.x + cos(a1) * rb.radius,
        z2: rb.z + sin(a1) * rb.radius,
        y2: 0,
        width: rb.roadWidth,
      });
    }
  }
  return out;
}

/** Point & normal along any curved corridor for swept ribbon geometry generation */
export function corridorPoint(
  corridor: CurvedCorridor,
  i: number,
  side: number,
  h = 0,
): [number, number, number] {
  const pts = corridor.points;
  const a = pts[max(0, i - 1)]!;
  const b = pts[min(pts.length - 1, i + 1)]!;
  const p = pts[i]!;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = hypot(dx, dz) || 1;
  return [p.x + (side * dz) / len, p.y + h, p.z - (side * dx) / len];
}

/** Speed-based grip multiplier by road class (asphalt vs worn urban vs rural vs dirt) */
export function roadClassGrip(roadClass: RoadClass | undefined, wetAmt: number): number {
  switch (roadClass) {
    case "dirt":
      return 0.66 - wetAmt * 0.22;
    case "rural":
    case "alley":
      return 0.88 - wetAmt * 0.26;
    case "mountain":
      return 0.94 - wetAmt * 0.28;
    default:
      return 1 - wetAmt * 0.28;
  }
}
