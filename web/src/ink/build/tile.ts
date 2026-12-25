import { massing, GROUND, STOREY, type Side } from "@/lib/city/massing";
import { mohalla } from "@/lib/city/mohalla";
import { nightlife } from "@/lib/city/nightlife";
import type { PositionedBuilding } from "@/lib/types";
import { seen } from "../palette";
import { M, PIECE, Press, type Printed } from "./press";
import { PAINTS, extras, iron, look, rnd, type Extras, type Named } from "./facade";
import { homeLook } from "./homes";
import { house, tower } from "./house";

export type Lot = Pick<PositionedBuilding, "id" | "x" | "z" | "width" | "depth" | "floors" | "sectorId" | "architecture"> & { /** Keep the roof clear for a landing pad. */ pad?: boolean };

// How often each kind of house turns up. Every city and quarter has its own mix.
const CITY: Record<string, [Named, number][]> = {
  lahore: [["brick", 5], ["haveli", 3], ["mall", 2], ["deco", 0.5], ["saddar", 0.5]],
  karachi: [["saddar", 4], ["deco", 2.4], ["mall", 1.6], ["haveli", 1.2], ["brick", 1.2]],
  islamabad: [["brick", 4], ["mall", 2.2], ["haveli", 1.6], ["studio", 1.6], ["saddar", 1.2], ["deco", 0.5]],
};
const QUARTER: Partial<Record<Named, number>>[] = [
  { mall: 1.6, brick: 1.3 },
  { brick: 1.5, haveli: 1.4 },
  { brick: 1.4, haveli: 1.8, studio: 0.3 },
  { studio: 2.4, saddar: 1.6, brick: 0.7 },
  { saddar: 2, mall: 1.6 },
  { deco: 2.6, studio: 1.6, mall: 1.2 },
  { brick: 3, studio: 1.5 },
];
export function lookFor(id: string, sector: number, seed: number): Named {
  const city = id.split("-")[0]!, list = CITY[city] ?? CITY.islamabad!, bias = QUARTER[sector] ?? {};
  let at = rnd(seed * 3 + 17)() * list.reduce((n, [k, w]) => n + w * (bias[k] ?? 1), 0);
  for (const [k, w] of list) if ((at -= w * (bias[k] ?? 1)) <= 0) return k;
  return list[0]![0];
}

/** Sawtooth sheds and a chimney for the works. */
function works(p: Press, w: number, d: number, H: number, seed: number, wall: string) {
  const n = Math.max(2, Math.round(w / 9)), b = w / n, tin = seen("#7f9a98"), glass = seen("#3a7f86");
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + i * b;
    p.ink(tin, M.tin).quad(x + 0.4, H, d / 2 - 0.6, x + b - 0.2, H + 3.6, d / 2 - 0.6, x + b - 0.2, H + 3.6, -d / 2 + 0.6, x + 0.4, H, -d / 2 + 0.6);
    p.ink(glass, M.glass, { phase: (seed + i * 31) & 255 }).quad(x + b - 0.2, H, d / 2 - 0.6, x + b - 0.2, H, -d / 2 + 0.6, x + b - 0.2, H + 3.6, -d / 2 + 0.6, x + b - 0.2, H + 3.6, d / 2 - 0.6, [0, 0, 12, 0, 12, 3, 0, 3]);
    p.ink(wall, M.brick);
    for (const e of [-1, 1]) p.plate(e > 0 ? [[x + 0.4, H], [x + b - 0.2, H], [x + b - 0.2, H + 3.6]] : [[x + 0.4, H], [x + b - 0.2, H], [x + b - 0.2, H + 3.6]], e * (d / 2 - 0.7) - 0.15, e * (d / 2 - 0.7) + 0.15, true);
  }
  if (seed % 2) {
    p.ink(wall, M.brick).lathe([[1.7, 0], [1.25, 20], [1.15, 24]], -w * 0.36, H, -d * 0.28, 12, true);
    p.ink(seen("#efe0c0")).lathe([[1.25, 20.5], [1.5, 21], [1.45, 22.4], [1.2, 22.8]], -w * 0.36, H, -d * 0.28, 12, false);
  }
}

/** One developer building: a run of houses on the street and, for the busy ones, a tower behind. */
export function plot(p: Press, high: Press, b: Lot, detail: 0 | 1 | 2, out: Extras) {
  const m = massing(b), street = b.z + m.front * b.depth * 0.42, late = nightlife(b.x, street), old = mohalla(b.x, street);
  p.at(b.x, 0, b.z, m.front === 1 ? 0 : Math.PI, () => {
    const left: Side = m.front === 1 ? m.west : m.east, right: Side = m.front === 1 ? m.east : m.west;
    m.houses.forEach((h, i) => {
      const x = h.x * m.front, first = m.front === 1 ? i === 0 : i === m.houses.length - 1, last = m.front === 1 ? i === m.houses.length - 1 : i === 0;
      const near = (j: number) => m.houses[j];
      const kind: Named = b.architecture === "mill" ? "brick" : lookFor(b.id, b.sectorId, h.seed), k = old ? homeLook(h.seed) : { ...look(kind, h.seed), ...late };
      // A wall shows above a lower neighbour.
      const seenOver = (j: number): Side => { const n = near(j); return n && n.storeys < h.storeys ? "wall" : "none"; };
      const a = m.front === 1 ? i - 1 : i + 1, c = m.front === 1 ? i + 1 : i - 1;
      const sides = { front: "street" as Side, back: "lane" as Side, left: first ? left : seenOver(a), right: last ? right : seenOver(c) };
      const over = { left: first ? 0 : near(a)?.storeys ?? 0, right: last ? 0 : near(c)?.storeys ?? 0 };
      const corner = sides.left === "street" && sides.right === "street" ? 2 : sides.left === "street" ? -1 : sides.right === "street" ? 1 : 0;
      p.at(x, 0, 0, 0, () => {
        house(p, { w: h.w, d: m.d, storeys: h.storeys, look: k, seed: h.seed, sides, detail, corner: (h.seed % 3 && k.crown !== "garden" && k.crown !== "step" ? corner : 0) as 0, bare: !!m.tower || b.architecture === "mill", over }, out);
        if (b.architecture === "mill") works(p, h.w, m.d, GROUND + h.storeys * STOREY, h.seed, k.wall);
      });
    });
    if (m.tower) {
      const t = m.tower, y = GROUND + t.from * STOREY;
      high.at(b.x, 0, b.z, m.front === 1 ? 0 : Math.PI, () => high.at(t.x * m.front, 0, t.z * m.front, 0, () => tower(high, b.architecture ?? "gothic", t.w, t.d, y - STOREY, t.storeys + 1, m.seed, detail, b.pad)));
    }
  });
}

/** Towers are kept apart: they stand in the light but throw no shadow, so the street stays sunny. */
export type Tile = { solid: Printed; high: Printed | null; extras: Extras };
/** Everything built in one square of the city. */
export function tile(lots: Lot[], detail: 0 | 1 | 2, more?: (p: Press, high: Press, out: Extras) => void): Tile {
  const p = new Press(), high = new Press(), out = extras();
  if (detail > 1) p.piece = high.piece = PIECE[2];
  for (const b of lots) plot(p, high, b, detail, out);
  // Special places carry painted bands that must show from further away too.
  p.piece = high.piece = PIECE[detail];
  more?.(p, high, out);
  return { solid: p.done(), high: high.n ? high.done() : null, extras: out };
}
export { PAINTS, iron };
