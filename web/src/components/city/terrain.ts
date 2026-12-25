import type { Ground } from "@/ink/build/works";
import { drawCountry } from "@/ink/land/country";
import { patch, type Stone, type Wild } from "@/ink/land/hills";
import { gridX, gridZ } from "@/lib/city/relief";
import type { Garden } from "@/ink/nature/garden";

/**
 * The open country, made once for every city: ground and water in large squares,
 * everything that grows there, loose rocks, and a small map of heights.
 */
const { floor } = Math;
export type Soil = { position: Float32Array; normal: Float32Array; index: Uint32Array };
/** Water. `shore` holds its depth and the distance from the quay wall. */
export type Sea = { position: Float32Array; shore: Float32Array; index: Uint32Array };
export type Landscape = { tiles: { soil: Soil; sea: Sea | null }[]; garden: Garden; stones: Stone[]; heights: Uint8Array; works: Ground };

/** Joins pieces into one and leaves out the points no triangle uses. */
function join<K extends string>(pieces: (Record<NoInfer<K>, Float32Array> & { index: Uint32Array })[], sizes: Record<K, number>) {
  const keys = Object.keys(sizes) as K[], lists = Object.fromEntries(keys.map((k) => [k, [] as number[]])) as Record<K, number[]>, index = new Uint32Array(pieces.reduce((n, p) => n + p.index.length, 0));
  let count = 0, to = 0;
  for (const p of pieces) {
    const seat = new Int32Array(p[keys[0]!].length / sizes[keys[0]!]).fill(-1);
    for (const i of p.index) {
      if (seat[i]! < 0) {
        seat[i] = count++;
        for (const k of keys) for (let j = 0; j < sizes[k]; j++) lists[k].push(p[k][i * sizes[k] + j]!);
      }
      index[to++] = seat[i]!;
    }
  }
  return { ...(Object.fromEntries(keys.map((k) => [k, Float32Array.from(lists[k])])) as Record<K, Float32Array>), index };
}

export function generateTerrain(progress?: (n: number) => void): Landscape {
  const wild: Wild = { garden: {}, stones: [] }, heights = new Uint8Array(512 * 512), squares = new Map<string, ReturnType<typeof patch>[]>();
  for (let Z = -12, n = 0; Z < 12; Z++)
    for (let X = -12; X < 12; X++, n++) {
      if (n % 16 === 0) progress?.(n / 16);
      // Close to the city the ground is finer, so its squares are smaller.
      const side = gridX(X) === 12 && gridZ(Z) === 12 ? 2 : 4, id = side + ":" + floor(X / side) + ":" + floor(Z / side);
      const list = squares.get(id) ?? [];
      list.push(patch(X, Z, wild, heights));
      squares.set(id, list);
    }
  const tiles = [...squares.values()].map((list) => {
    const wet = list.flatMap((p) => (p.sea ? [p.sea] : []));
    return { soil: join(list.map((p) => p.soil), { position: 3, normal: 3 }), sea: wet.length ? join(wet, { position: 3, shore: 2 }) : null };
  }).filter((t) => t.soil.index.length || t.sea);
  const works = drawCountry(wild.garden, wild.stones);
  return { tiles, garden: wild.garden, stones: wild.stones, heights, works };
}
