import * as THREE from "three";
import type { CityLayoutResult, LayoutRect, RoadSegment } from "@/lib/city/layout";
import { LANE_WIDTH, MEDIAN_WIDTH } from "@/lib/city/layout";
import { privateRoads } from "@/lib/city/genesis/homes";

const ARTERIAL_LANE_OFFSET = MEDIAN_WIDTH / 2 + LANE_WIDTH / 2;

export type RoadNodeId = string;

export type RoadNode = {
  id: RoadNodeId;
  x: number;
  z: number;
};

export type RoadEdge = {
  to: RoadNodeId;
  cost: number;
};

export type RoadGraph = {
  nodes: Map<RoadNodeId, RoadNode>;
  edges: Map<RoadNodeId, RoadEdge[]>;
  bounds: LayoutRect;
  segments: RoadSegment[];
  /** Places on private drives. A route can lead there, but traffic keeps out. */
  quiet: Set<RoadNodeId>;
};

function dist2D(ax: number, az: number, bx: number, bz: number) {
  const dx = ax - bx;
  const dz = az - bz;
  return Math.sqrt(dx * dx + dz * dz);
}

function addUndirectedEdge(
  edges: Map<RoadNodeId, RoadEdge[]>,
  a: RoadNodeId,
  b: RoadNodeId,
  cost: number,
) {
  edges.get(a)!.push({ to: b, cost });
  edges.get(b)!.push({ to: a, cost });
}

function sampleSegment(
  seg: RoadSegment,
  step: number,
): { x: number; z: number }[] {
  const len = dist2D(seg.x1, seg.z1, seg.x2, seg.z2);
  if (len < 1) return [{ x: seg.x1, z: seg.z1 }];
  const n = Math.max(2, Math.ceil(len / step) + 1);
  const pts: { x: number; z: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    pts.push({
      x: seg.x1 + (seg.x2 - seg.x1) * t,
      z: seg.z1 + (seg.z2 - seg.z1) * t,
    });
  }
  return pts;
}

const WAYPOINT_SPACING = 55;
const CELL_SIZE = 10;

/**
 * Navigation graph from V2 rectangular sector roads (arterial + local).
 */
export function createGridRoadGraph(layout: CityLayoutResult): RoadGraph {
  const nodes = new Map<RoadNodeId, RoadNode>();
  const edges = new Map<RoadNodeId, RoadEdge[]>();
  const cellToNode = new Map<string, RoadNodeId>();
  let nodeCounter = 0;

  const cellKey = (x: number, z: number) =>
    `${Math.round(x / CELL_SIZE)}_${Math.round(z / CELL_SIZE)}`;

  const ensureNode = (x: number, z: number): RoadNodeId => {
    const key = cellKey(x, z);
    const existing = cellToNode.get(key);
    if (existing) return existing;

    const id = `n${nodeCounter++}`;
    nodes.set(id, { id, x, z });
    edges.set(id, []);
    cellToNode.set(key, id);
    return id;
  };

  // The private drives of Genesis Heights hang on the road that climbs the hill.
  const roads = layout.roads.some((r) => r.id.startsWith("founders_")) ? [...layout.roads, ...privateRoads()] : layout.roads;
  const quiet = new Set<RoadNodeId>();
  const points = roads.map(seg =>
    sampleSegment(
      seg,
      seg.roadClass === "dirt" || seg.roadClass === "rural" || seg.id.startsWith("rb-")
        ? 26
        : seg.kind === "arterial"
          ? WAYPOINT_SPACING
          : WAYPOINT_SPACING * 1.4,
    ),
  );
  const connectors: [{ x: number; z: number }, { x: number; z: number }][] = [];
  const vertical = roads.flatMap((r, i) => (Math.abs(r.x1 - r.x2) < 0.1 ? [{ r, i }] : []));
  const horizontal = roads.flatMap((r, i) => (Math.abs(r.z1 - r.z2) < 0.1 ? [{ r, i }] : []));
  const angled = roads.flatMap((r, i) =>
    Math.abs(r.x1 - r.x2) >= 0.1 && Math.abs(r.z1 - r.z2) >= 0.1 ? [{ r, i }] : [],
  );
  const clamp = (v: number, a: number, b: number) =>
    Math.max(Math.min(a, b), Math.min(v, Math.max(a, b)));
  for (const { r: v, i } of vertical) {
    for (const { r: h, i: j } of horizontal) {
      const x = v.x1,
        z = h.z1;
      const alongV = clamp(z, v.z1, v.z2),
        alongH = clamp(x, h.x1, h.x2);
      if (
        Math.abs(z - alongV) > (h.width >= 48 ? h.width / 2 + 0.1 : 0.5) ||
        Math.abs(x - alongH) > (v.width >= 48 ? v.width / 2 + 0.1 : 0.5)
      )
        continue;
      const vp = { x, z: alongV },
        hp = { x: alongH, z };
      points[i].push(vp);
      points[j].push(hp);
      if (vp.z !== hp.z || vp.x !== hp.x) connectors.push([vp, hp]);
    }
  }
  // General 2D segment intersection for curved, diagonal, rural, and roundabout links!
  const segIntersect = (a: RoadSegment, b: RoadSegment) => {
    const d1x = a.x2 - a.x1,
      d1z = a.z2 - a.z1;
    const d2x = b.x2 - b.x1,
      d2z = b.z2 - b.z1;
    const denom = d1x * d2z - d1z * d2x;
    if (Math.abs(denom) < 1e-4) return null;
    const t = ((b.x1 - a.x1) * d2z - (b.z1 - a.z1) * d2x) / denom;
    const u = ((b.x1 - a.x1) * d1z - (b.z1 - a.z1) * d1x) / denom;
    if (t >= -0.02 && t <= 1.02 && u >= -0.02 && u <= 1.02) {
      return { x: a.x1 + Math.max(0, Math.min(1, t)) * d1x, z: a.z1 + Math.max(0, Math.min(1, t)) * d1z };
    }
    return null;
  };
  for (const { r: a, i } of angled) {
    for (let j = 0; j < roads.length; j++) {
      if (j === i) continue;
      const b = roads[j]!;
      // Fast AABB reject
      if (
        Math.max(a.x1, a.x2) + 2 < Math.min(b.x1, b.x2) ||
        Math.min(a.x1, a.x2) - 2 > Math.max(b.x1, b.x2) ||
        Math.max(a.z1, a.z2) + 2 < Math.min(b.z1, b.z2) ||
        Math.min(a.z1, a.z2) - 2 > Math.max(b.z1, b.z2)
      )
        continue;
      const hit = segIntersect(a, b);
      if (hit) {
        points[i].push(hit);
        points[j].push(hit);
      }
    }
  }
  function join(a: RoadNodeId, b: RoadNodeId, speedLimit = 18) {
    if (a === b) return;
    const from = nodes.get(a)!,
      to = nodes.get(b)!;
    // Weight travel cost inversely by road speed hierarchy (prefer highways/avenues over dirt/alleys)
    const speedFactor = 18 / Math.max(8, speedLimit);
    addUndirectedEdge(edges, a, b, dist2D(from.x, from.z, to.x, to.z) * speedFactor);
  }
  for (const [i, seg] of roads.entries()) {
    const dx = seg.x2 - seg.x1,
      dz = seg.z2 - seg.z1;
    points[i].sort((a, b) => (a.x - b.x) * dx + (a.z - b.z) * dz);
    let prev: RoadNodeId | undefined;
    for (const { x, z } of points[i]) {
      const before = nodeCounter,
        id = ensureNode(x, z);
      if (i >= layout.roads.length && nodeCounter > before) quiet.add(id);
      if (prev !== undefined) join(prev, id, seg.speedLimit ?? 18);
      prev = id;
    }
  }
  for (const [from, to] of connectors) join(ensureNode(from.x, from.z), ensureNode(to.x, to.z), 18);

  return {
    nodes,
    edges,
    bounds: layout.bounds,
    segments: roads,
    quiet,
  };
}

export function nearestRoadNode(graph: RoadGraph, x: number, z: number): RoadNodeId {
  let best: RoadNodeId = graph.nodes.keys().next().value ?? "n0";
  let bestD = Infinity;
  for (const [id, n] of graph.nodes) {
    const d = dist2D(n.x, n.z, x, z);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

export function nodeWorldPosition(graph: RoadGraph, id: RoadNodeId): THREE.Vector3 {
  const n = graph.nodes.get(id);
  if (!n) return new THREE.Vector3(0, 1.5, 0);
  return new THREE.Vector3(n.x, 1.5, n.z);
}

function closestPointOnSegment(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
): { x: number; z: number; segDx: number; segDz: number } {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return { x: x1, z: z1, segDx: 1, segDz: 0 };

  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return { x: x1 + t * dx, z: z1 + t * dz, segDx: dx, segDz: dz };
}

/** Snap a world XZ point onto the nearest drivable lane (not the arterial median). */
export function snapToDrivingLane(
  graph: RoadGraph,
  x: number,
  z: number,
): { x: number; z: number; headingX:number; headingZ:number } {
  let bestX = x;
  let bestZ = z;
  let bestDistSq = Infinity;
  let headingX=0,headingZ=0;

  for (const seg of graph.segments) {
    const hit = closestPointOnSegment(x, z, seg.x1, seg.z1, seg.x2, seg.z2);
    let sx = hit.x;
    let sz = hit.z;

    if (seg.kind === "arterial" && seg.width >= 48) {
      const len = Math.hypot(hit.segDx, hit.segDz);
      if (len > 1e-6) {
        const nx = -hit.segDz / len;
        const nz = hit.segDx / len;
        const lx = sx + nx * ARTERIAL_LANE_OFFSET;
        const lz = sz + nz * ARTERIAL_LANE_OFFSET;
        const rx = sx - nx * ARTERIAL_LANE_OFFSET;
        const rz = sz - nz * ARTERIAL_LANE_OFFSET;
        if ((x - lx) ** 2 + (z - lz) ** 2 <= (x - rx) ** 2 + (z - rz) ** 2) {
          sx = lx;
          sz = lz;
        } else {
          sx = rx;
          sz = rz;
        }
      }
    }

    const dSq = (x - sx) ** 2 + (z - sz) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = sx;
      bestZ = sz;
      headingX=hit.segDx;headingZ=hit.segDz;
    }
  }

  return { x: bestX, z: bestZ, headingX,headingZ };
}
