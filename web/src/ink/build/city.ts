import type { PositionedBuilding } from "@/lib/types";
import {opaqueFaces} from "./visibility";
import { landmarks } from "./landmarks";
import { tile, type Lot, type Tile } from "./tile";

/** The city is cut into squares. Each square is built at one of three levels of detail. */
export const CELL = 144;
export type Cell = { key: string; x: number; z: number; lots: Lot[]; marks: number[]; /** Landmarks wider than the square: middle and reach. */ spots: [number, number, number][] };
export type Order = { cells: Cell[]; detail: 0 | 1 | 2 };
export type Built = Tile & { faces?: Float32Array; key: string; detail: 0 | 1 | 2; ms: number };

export function cells(buildings: Pick<PositionedBuilding, "id" | "x" | "z" | "width" | "depth" | "floors" | "sectorId" | "architecture">[], pads: { x: number; z: number }[] = []) {
  const map = new Map<string, Cell>();
  const at = (x: number, z: number) => {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), key = i + "," + j;
    if (!map.has(key)) map.set(key, { key, x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, lots: [], marks: [], spots: [] });
    return map.get(key)!;
  };
  for (const { id, x, z, width, depth, floors, sectorId, architecture } of buildings)
    at(x, z).lots.push({ id, x, z, width, depth, floors, sectorId, architecture, pad: pads.some((p) => Math.hypot(p.x - x, p.z - z) < 2) });
  landmarks().forEach((l, i) => { const c = at(l.x, l.z); c.marks.push(i); if (l.reach) c.spots.push([l.x, l.z, l.reach]); });
  return [...map.values()];
}
export function build(cell: Cell, detail: 0 | 1 | 2): Built {
  const from = performance.now(), all = landmarks();
  const made = tile(cell.lots, detail, (p, high, out) => {
    // One broken drawing leaves a gap in the street. It never takes the city down.
    for (const i of cell.marks) try { all[i]!.draw(p, high, detail, out); } catch (e) { console.error("Could not draw " + (all[i]!.name ?? "a landmark"), e); }
  });
  return { ...made, faces: detail===2 ? opaqueFaces(made.solid,2) : undefined, key: cell.key, detail, ms: performance.now() - from };
}
export function parts(b: Built): ArrayBuffer[] {
  return (b.faces?[b.faces.buffer as ArrayBuffer]:[]).concat([b.solid, b.high].flatMap((p) => (p ? [p.position, p.normal, p.tint, p.pen, p.uv, p.index].map((a) => a.buffer as ArrayBuffer) : [])));
}
