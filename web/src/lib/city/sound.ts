import { pass,harbors } from "./relief";
import { extraRoadSegments, ROUNDABOUTS, type RoadClass } from "./roadNetwork";
import type { Building, PositionedBuilding } from "../types";
import type { CityLayoutResult, RoadSegment } from "./layout";

// Half-block counts, block pitch and residential density define each shore.
export const shores = [
  {
    name: "Crown Park",
    x: 0,
    z: 0,
    n: 3,
    m: 4,
    w: 144,
    d: 105,
    color: "#ffd47b",
    voice: "The park is open again.",
  },
  {
    name: "Meridian",
    x: 0,
    z: -840,
    n: 3,
    m: 4,
    w: 144,
    d: 105,
    color: "#ffbc52",
    voice: "The clock is moving again.",
  },
  {
    name: "Prospect Row",
    x: 1140,
    z: 0,
    n: 4,
    m: 4,
    w: 109,
    d: 105,
    color: "#ff9272",
    voice: "The night market is open.",
  },
  {
    name: "Westbank",
    x: -1150,
    z: 0,
    n: 3,
    m: 4,
    w: 140,
    d: 105,
    color: "#75deb9",
    voice: "The fountains are running again.",
  },
  {
    name: "Exchange Point",
    x: 0,
    z: 840,
    n: 3,
    m: 4,
    w: 144,
    d: 105,
    color: "#73d5ff",
    voice: "The home fleet has a signal.",
  },
  {
    name: "Prism Quay",
    x: 1140,
    z: -840,
    n: 3,
    m: 4,
    w: 136,
    d: 105,
    color: "#b6afff",
    voice: "The first broadcast in days.",
  },
  {
    name: "Red Hook Works",
    x: -1150,
    z: 840,
    n: 4,
    m: 4,
    w: 108,
    d: 105,
    color: "#ff8049",
    voice: "The furnaces are warm.",
  },
];
export const crossings = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 5],
  [2, 5],
  [3, 6],
  [4, 6],
];
export function coast(i: number) {
  const { x, z, n, m, w, d } = shores[i];
  return {
    minX: x - n * w - 20,
    maxX: x + n * w + 20,
    minZ: z - m * d - 20,
    maxZ: z + m * d + 20,
  };
}
// Survey offsets are constant within a run of blocks. Side streets end at
// a cross street, then resume at a different setback. Keep the civic axis,
// transfer streets, pier ends and mission approaches in their original place.
export function streetX(id:number, column:number, row:number) {
  const s = shores[id];
  const x = s.x + column*s.w;
  if (!column || Math.abs(column) >= s.n || id === 0 || id === 1) return x;
  if ((id===3 && column===-2) || (id===4 && row>=2)) return x;
  if (id===3 && row===-4 && column===2) return x;
  if (id===2 && row===3 && (column===-3 || column===3)) return x;
  const band = row < -2 ? 0 : row < 0 ? 1 : row < 3 ? 2 : 3;
  const jog = [0,0,15,26,18,21,18][id];
  // Keep adjoining frontages wide enough even at the tightest stagger.
  return x + Math.round(jog*Math.sin(id*17 + column*1.42 + band*3.24));
}
// Plan lots before allocating residents. Preserve the old allocation weights,
// even when the street moves, so an address keeps its developer group.
export function parcels() {
  return shores.flatMap(({ n, m, w, d, x, z }, id) => {
    const slots = [];
    for (let a = -n; a < n; a++)
      for (let b = -m; b < m; b++) {
        const u = Math.abs(a + 0.5),
          v = Math.abs(b + 0.5);
        if (!id && u < 1 && v < 3) continue;
        if (id && u + v === 1) continue;
        if (
          (id === 1 && b === -4 && u > 2) ||
          (id === 4 && b >= 2 && u > 4 - b) ||
          (id === 6 && b === 3 && a >= 1) ||
          (id === 3 && a === -3 && v < 1)
        )
          continue;
        for (let row = 0; row < 2; row++) {
          const rand = (k: number) => {
            const t =
              Math.sin(317 * a + 19 * b + id * 103 + row * 41 + k * 97) * 7318;
            return t - Math.floor(t);
          };
          const count =
            id === 2 ? 5 : id === 6 ? 2 : id === 5 ? 2 : rand(1) > 0.44 ? 3 : 2;
          const left=streetX(id,a,b), right=streetX(id,a+1,b);
          const width = (right - left - 32) / count;
          for (let j = 0; j < count; j++) {
            const r = rand(j + 5),
              t = rand(j + 10);
            const px = left + 16 + width * (j + 0.5),
              allocationX = x + a*w + 16 + (w-32)/count*(j+.5),
              pz = z + b * d + 29 + row * (d - 58);
            const core = Math.exp(-((allocationX - x) ** 2 + (pz - z) ** 2) / 99000);
            const waterfrontStepDown = id === 5 && a === n - 1;
            const kind =
              id === 2
                ? "row"
                : id === 6
                  ? "mill"
                  : waterfrontStepDown
                    ? r < 0.55
                      ? "loft"
                      : "row"
                    : id === 5
                      ? r < 0.68
                        ? "prism"
                        : "slab"
                      : id === 3
                        ? r < 0.51
                          ? "slab"
                          : "loft"
                        : id === 0
                          ? r < 0.57
                            ? "loft"
                            : "gothic"
                          : r < 0.22
                            ? "loft"
                            : r < 0.43
                              ? "gothic"
                              : r < 0.67
                                ? "prism"
                                : "deco";
            const stories = Math.floor(
              waterfrontStepDown
                ? 5 + t * 8
                : kind === "row"
                  ? 4 + r * 3
                  : kind === "mill"
                    ? 4 + 7 * r
                    : kind === "loft"
                      ? 8 + t * 11
                      : kind === "slab"
                        ? 12 + t * 19
                        : id === 0
                          ? 16 + t * 18
                          : 11 + t * (14 + core * 53),
            );
            const floors = Math.min(
              87,
              Math.floor(
                stories * (kind === "row" || kind === "mill" || waterfrontStepDown ? 1 : 1.5),
              ),
            );
            slots.push({
              id,
              x: px,
              // Set back garden rows and vary the enclosing street wall
              // within the existing lot. Leave through alleys at the rear.
              z: pz + (1 - row * 2) * (id===3 ? 2+4*r : id===2 ? 1.8*t : 3.3*r),
              width: width - (kind === "row" ? 0.3 : 1.6),
              depth: id===3?22+t*4:26 + t * 5,
              kind,
              floors,
              seed: Math.floor(r * 10000),
              weight: floors,
            });
          }
        }
      }
    return slots;
  });
}
export function soundLayout(lots: Building[]): CityLayoutResult {
  const roads: RoadSegment[] = [];
  const road = (
    id: string,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    width: number,
    roadClass: RoadClass = "residential",
    kind: "arterial" | "local" = "local",
    speedLimit = 17,
    wear = 0.35,
  ) =>
    roads.push({
      id,
      x1,
      z1,
      x2,
      z2,
      width,
      kind,
      roadClass,
      lanes: width >= 20 ? 4 : 2,
      speedLimit,
      wear,
    });
  const sectors = shores.map(({ x, z, n, m, w, d, name }, id) => {
    const rb = ROUNDABOUTS.find((r) => r.districtId === id);
    const districtWear =
      id === 6 ? 0.62 : id === 2 ? 0.48 : id === 5 ? 0.18 : id === 1 ? 0.24 : 0.34;
    for (let i = -n; i <= n; i++) {
      if (!id && i === 0) continue;
      const isSpine = i === 0;
      const isEdge = Math.abs(i) === n;
      const cls: RoadClass = isSpine
        ? "avenue"
        : isEdge
          ? "arterial"
          : id === 6
            ? "service"
            : id === 2
              ? "commercial"
              : "residential";
      const spd = isSpine ? 22 : isEdge ? 20 : id === 6 ? 16 : 15;
      const rw = isSpine ? 20 : 15;
      const rKind = isSpine || isEdge ? "arterial" : "local";
      if (rb && isSpine) {
        // Split central spine at the roundabout perimeter so traffic & GPS circulate cleanly
        road(id + "v" + i + "n", x, z - m * d, x, rb.z - rb.radius, rw, cls, rKind, spd, districtWear);
        road(id + "v" + i + "s", x, rb.z + rb.radius, x, z + m * d, rw, cls, rKind, spd, districtWear);
      } else {
        for (let start=-m; start<m;) {
          const X=streetX(id,i,start);
          let end=start+1;
          while (end<m && streetX(id,i,end)===X) end++;
          road(id+"v"+i+(start===-m?"":"@"+start),X,z+start*d,X,z+end*d,rw,cls,rKind,spd,districtWear);
          start=end;
        }
      }
    }
    for (let i = -m; i <= m; i++) {
      // Neighbouring sectors meet on one continuous road, not two overlapping decks.
      if ((id===1 && i===m) || (id===4 && i===-m) || (id===5 && i===m) || (id===3 && i===m)) continue;
      if (!id && Math.abs(i) < 3 && i !== 0) {
        for (const sign of [-1, 1])
          road(
            "edge" + i + "-" + sign,
            sign * w,
            z + i * d,
            sign * n * w,
            z + i * d,
            16,
            "collector",
            "local",
            18,
            districtWear,
          );
        continue;
      }
      const isSpine = i === 0;
      const isEdge = Math.abs(i) === m;
      const cls: RoadClass = isSpine
        ? "avenue"
        : isEdge
          ? "arterial"
          : id === 2
            ? "commercial"
            : id === 6
              ? "service"
              : "residential";
      const spd = isSpine ? 22 : isEdge ? 20 : 15;
      const rw = isSpine ? 20 : 15;
      const rKind = isSpine || isEdge ? "arterial" : "local";
      if (rb && isSpine) {
        road(id + "h" + i + "w", x - n * w, z, rb.x - rb.radius, z, rw, cls, rKind, spd, districtWear);
        road(id + "h" + i + "e", rb.x + rb.radius, z, x + n * w, z, rw, cls, rKind, spd, districtWear);
      } else {
        road(id + "h" + i, x - n * w, z + i * d, x + n * w, z + i * d, rw, cls, rKind, spd, districtWear);
      }
    }
    if (!id) {
      road("promenade", 0, -420, 0, 420, 20, "avenue", "arterial", 22, 0.2);
    }
    return { id, label: name, rect: coast(id), centerX: x, centerZ: z };
  });
  // Reach one block inland on both sides so the bridge is joined by perpendicular roads.
  crossings.forEach(([i, j], k) => {
    const a = shores[i],
      b = shores[j],
      sx = Math.sign(b.x - a.x),
      sz = Math.sign(b.z - a.z);
    if (sz) return;
    road(
      "span" + k,
      a.x + sx * a.n * a.w,
      a.z + sz * a.m * a.d,
      b.x - sx * b.n * b.w,
      b.z - sz * b.m * b.d,
      26,
      "bridge",
      "arterial",
      25,
      0.26,
    );
  });
  pass.slice(1).forEach((b, i) => {
    const a = pass[i];
    road("calder" + i, a.x, a.z, b.x, b.z, 20, "mountain", "arterial", 24, 0.42);
  });
  harbors.forEach(({ path }, k) =>
    path.slice(1).forEach((b, i) =>
      road("pier" + k + "-" + i, path[i].x, path[i].z, b.x, b.z, 18, "pier", "local", 15, 0.3),
    ),
  );
  // Append organic curved ringway, coastal corniche, rural valley roads, dirt tracks, and roundabouts!
  roads.push(...extraRoadSegments());
  const slots = parcels();
  const buildings: PositionedBuilding[] = lots.map((lot, i) => {
    const { id, x, z } = slots[i],
      s = shores[id];

    return {
      ...lot,
      sectorId: id,
      sectorLabel: s.name,
      x,
      z,
      architecture: slots[i].kind,
      width: slots[i].width,
      depth: slots[i].depth,
      rotationY: 0,
    };
  });
  const bounds = { minX: -1680, maxX: 1680, minZ: -1500, maxZ: 1500 };
  const outer = { minX: -2300, maxX: 2300, minZ: -2100, maxZ: 2100 };
  return {
    buildings,
    roads,
    sectors,
    park: { minX: -144, maxX: 144, minZ: -315, maxZ: 315 },
    cityBounds: bounds,
    bounds:{minX:-2300,maxX:2100,minZ:-3300,maxZ:1760},
    greenBelts: [],
    greenSpaces: [],
    lake: { ...bounds, minZ: 1500, maxZ: 1800 },
    forest: outer,
    mountainRing: { inner: bounds, outer },
  };
}
