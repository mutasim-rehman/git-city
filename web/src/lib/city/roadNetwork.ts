import type { RoadSegment } from "./layout";
import { GARAGES } from "./garages";
import { DRIVES, FOUNDERS, HALF, PALACE_DRIVE, SHOULDER } from "./genesis/drive";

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
  /** How much the surface rises for each metre to the left. Bends lean inwards. */
  bank?: number;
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
  /** Set for the roads of Genesis Heights: their hill is shaped round them in genesis/hill.ts, and they are drawn in ink/build/genesis/road.ts */
  estate?: boolean;
  /** A private drive. Traffic does not pass through it, and where it meets a road the road counts. */
  quiet?: boolean;
  /** Level ground from the middle of the road to where the land takes over. Other roads take it from their width. */
  edge?: number;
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
  ...GARAGES.flatMap((g) => (g.y === undefined ? [] : [{ id: g.id, name: g.name, x: g.x, z: g.z, y: g.y, radius: 22, blendRadius: 44 }])),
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
        [-1440, -1305, 32],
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
  { id: "founders", name: "Founder's Drive", roadClass: "residential", width: HALF.road * 2, lanes: 2, speedLimit: 16, wear: 0.1, points: FOUNDERS, estate: true, edge: HALF.road + SHOULDER },
  { id: "palaceway", name: "Palace Way", roadClass: "residential", width: HALF.avenue * 2, lanes: 2, speedLimit: 10, wear: 0, points: PALACE_DRIVE, estate: true, quiet: true, edge: HALF.avenue + SHOULDER },
  ...DRIVES.map((d): CurvedCorridor => ({ id: "drive-" + d.home.key, name: d.home.title, roadClass: "service", width: HALF.drive * 2, lanes: 1, speedLimit: 8, wear: 0, points: d.points, estate: true, quiet: true, edge: HALF.drive + 1.2 })),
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
  /** Bank at both ends. */
  b1: number;
  b2: number;
  /** The way the road runs at both ends, half way between this piece and its neighbour. */
  ax: number;
  az: number;
  bx: number;
  bz: number;
  estate: boolean;
  quiet: boolean;
  edge: number;
}

/** How far from its middle a road carries level ground. */
export const edgeOf = (c: CurvedCorridor) => c.edge ?? c.width * 0.55 + 1.5;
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
    const p = c.points[max(0, i - 1)]!, n = c.points[min(c.points.length - 1, i + 2)]!;
    const from = max(1e-6, hypot(b.x - p.x, b.z - p.z)), to = max(1e-6, hypot(n.x - a.x, n.z - a.z));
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
      b1: a.bank ?? 0,
      b2: b.bank ?? 0,
      ax: (b.x - p.x) / from,
      az: (b.z - p.z) / from,
      bx: (n.x - a.x) / to,
      bz: (n.z - a.z) / to,
      estate: !!c.estate,
      quiet: !!c.quiet,
      edge: edgeOf(c),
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
  /** Distance at which the level ground beside the road ends. */
  edge: number;
  y: number;
  pitch: number;
  width: number;
  roadClass: RoadClass;
  wear: number;
  speedLimit: number;
  allowViaduct: boolean;
  corridorId: string;
}

/** The nearest road. With `open` the roads of Genesis Heights are left out, because they bring their own ground. */
export function nearestNetworkRoad(x: number, z: number, open = false): NetworkRoadHit {
  let bestDistSq = 120 * 120;
  let best: IndexedEdge | null = null;
  let bestT = 0;
  // The nearest through road. Where a drive joins, the carriageway stays as it is.
  let mainDistSq = Infinity;
  let main: IndexedEdge | null = null;
  let mainT = 0;
  const ids = EDGE_CELLS.get(cellHash(x, z));
  if (ids) {
    for (let k = 0; k < ids.length; k++) {
      const e = CORRIDOR_EDGES[ids[k]!]!;
      const dx = e.x2 - e.x1;
      const dz = e.z2 - e.z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 1e-4 || (open && e.estate)) continue;
      const t = max(0, min(1, ((x - e.x1) * dx + (z - e.z1) * dz) / lenSq));
      const px = e.x1 + t * dx;
      const pz = e.z1 + t * dz;
      const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = e;
        bestT = t;
      }
      if (!e.quiet && dSq < mainDistSq && dSq <= e.width * e.width * 0.25) {
        mainDistSq = dSq;
        main = e;
        mainT = t;
      }
    }
  }
  if (main && best?.quiet) {
    bestDistSq = mainDistSq;
    best = main;
    bestT = mainT;
  }
  if (!best) {
    return {
      distance: 120,
      edge: 9,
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
  // In a bend the height is read along the same lines the surface is drawn with, so it never jumps from one piece to the next.
  const u = (x - best.x1) * best.ax + (z - best.z1) * best.az, v = (best.x2 - x) * best.bx + (best.z2 - z) * best.bz;
  if (u + v > 1e-3) bestT = max(0, min(1, u / (u + v)));
  const bank = best.b1 + bestT * (best.b2 - best.b1);
  const left = bank ? ((x - best.x1) * (best.z2 - best.z1) - (z - best.z1) * (best.x2 - best.x1)) / len : 0;
  return {
    distance: Math.sqrt(bestDistSq),
    edge: best.edge,
    y: best.y1 + bestT * (best.y2 - best.y1) + bank * max(-best.width / 2, min(best.width / 2, left)),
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
    if (c.quiet) continue;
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
