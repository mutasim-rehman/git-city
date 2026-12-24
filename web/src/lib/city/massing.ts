import { shores } from "./sound";
import type { PositionedBuilding } from "../types";

/**
 * How a developer building stands on its plot. The street gets a wall of narrow
 * houses, each with its own height. A tall building rises behind them as a tower.
 * Everything that needs a height or a wall position asks here.
 */
export const GROUND = 6.4, STOREY = 4.5;

/** Tall towers fit several data floors into two drawn storeys, so the skyline stays readable. */
export const drawnStoreys = (floors: number) => (floors <= 8 ? Math.max(1, Math.round(floors)) : 8 + Math.round((floors - 8) * 0.62));
export const heightOf = (floors: number) => GROUND + drawnStoreys(floors) * STOREY;
/** The drawn storey, from 1, that holds a data floor. */
export const storeyAt = (floors: number, level: number) => Math.min(drawnStoreys(floors), level <= 8 ? Math.max(1, level) : 8 + Math.ceil((level - 8) * 0.62));
export const levelY = (floors: number, level: number) => GROUND + (storeyAt(floors, level) - 0.5) * STOREY;

export type Side = "street" | "lane" | "wall" | "none";
export type House = { x: number; w: number; storeys: number; seed: number };
export type Tower = { x: number; z: number; w: number; d: number; from: number; storeys: number };
export type Mass = {
  /** Footprint, and which way the front faces: 1 is south, -1 is north. */
  w: number; d: number; front: 1 | -1; storeys: number; podium: number;
  houses: House[]; tower: Tower | null; east: Side; west: Side; seed: number;
};

const mix = (n: number) => {
  let v = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
};
export function massing(b: Pick<PositionedBuilding, "x" | "z" | "width" | "depth" | "floors" | "sectorId" | "architecture">): Mass {
  const s = shores[b.sectorId]!, seed = Math.abs(Math.floor(b.x * 13 + b.z * 41)) % 99991, r = (k: number) => mix(seed * 31 + k * 977);
  const w = b.width, d = b.depth * 0.85, storeys = drawnStoreys(b.floors);
  const street = Math.round((b.z - s.z) / s.d) * s.d + s.z, front = street > b.z ? 1 : -1;
  const side = (sign: 1 | -1): Side => {
    const x = b.x + (sign * w) / 2, road = s.x + Math.round((x - s.x) / s.w) * s.w;
    return Math.abs(x - road) <= 18.6 && Math.sign(road - x) === sign ? "street" : "wall";
  };
  const mill = b.architecture === "mill", tall = storeys > 6 && !mill;
  const podium = tall ? 3 + Math.floor(r(1) * 3) : storeys;
  const n = mill ? 1 : Math.max(1, Math.min(4, Math.round(w / (15 + r(2) * 4)))), parts = Array.from({ length: n }, (_, i) => 0.8 + 0.45 * r(10 + i));
  const sum = parts.reduce((a, c) => a + c, 0), houses: House[] = [];
  let x = -w / 2;
  parts.forEach((part, i) => {
    const wide = (w * part) / sum;
    // Neighbours differ by a storey. A low building keeps its full height somewhere.
    const drop = tall ? Math.floor(r(20 + i) * 3) - 1 : i === Math.floor(r(3) * n) ? 0 : Math.floor(r(20 + i) * 2);
    houses.push({ x: x + wide / 2, w: wide, storeys: Math.max(tall ? 3 : 1, podium - (tall ? -drop : drop)), seed: seed * 7 + i * 101 });
    x += wide;
  });
  const tower: Tower | null = tall
    ? { x: (r(5) - 0.5) * w * 0.12, z: -front * d * 0.05, w: Math.min(w * (0.6 + 0.16 * r(6)), 34), d: d * 0.74, from: podium, storeys: storeys - podium }
    : null;
  return { w, d, front, storeys, podium, houses, tower, east: side(1), west: side(-1), seed };
}

/** Distance from the middle of the plot to the front wall at a data floor, and how wide that wall is. */
export function frontAt(b: PositionedBuilding, level: number) {
  const m = massing(b), at = storeyAt(b.floors, level);
  if (!m.tower || at <= m.podium) return { front: m.d / 2, span: m.w * 0.8, x: 0, face: m.front };
  const cut = towerTiers(m.tower.storeys), up = at - m.podium;
  let k = 1, base = 0;
  for (const t of cut) { k = t.scale; base += t.storeys; if (up <= base) break; }
  return { front: (m.tower.d / 2) * k + m.front * m.tower.z, span: m.tower.w * k * 0.8, x: m.tower.x, face: m.front };
}
/** Towers step in as they rise. */
export function towerTiers(storeys: number) {
  if (storeys < 7) return [{ storeys, scale: 1 }];
  if (storeys < 18) { const a = Math.round(storeys * 0.68); return [{ storeys: a, scale: 1 }, { storeys: storeys - a, scale: 0.78 }]; }
  const a = Math.round(storeys * 0.52), b = Math.round(storeys * 0.3);
  return [{ storeys: a, scale: 1 }, { storeys: b, scale: 0.8 }, { storeys: storeys - a - b, scale: 0.6 }];
}
