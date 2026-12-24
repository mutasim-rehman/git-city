import * as T from "three";
import { bundle } from "@/ink/nature/garden";
import { prepareLeaves } from "@/ink/nature/sheet";
import { generateTerrain, type Landscape } from "./terrain";

type Built = Omit<Landscape, "tiles"> & { tiles: { soil: T.BufferGeometry; sea: T.BufferGeometry | null }[] };
let built: Built | undefined;
let pending: Promise<void> | undefined;

/** Every city stands in the same country, so it is made once for each visit to the page. */
export function landscape() {
  if (!built) { const made = generateTerrain(); built = unpack({ ...made, garden: bundle(made.garden) }); }
  return built;
}
function geometry(index: Uint32Array, parts: Record<string, [Float32Array, number]>) {
  const g = new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(index, 1));
  for (const [name, [a, size]] of Object.entries(parts)) g.setAttribute(name, new T.BufferAttribute(a, size));
  g.computeBoundingSphere();
  return g;
}
const unpack = ({ tiles, ...rest }: Landscape): Built => ({
  ...rest,
  tiles: tiles.map(({ soil, sea }) => ({
    soil: geometry(soil.index, { position: [soil.position, 3], normal: [soil.normal, 3] }),
    sea: sea && geometry(sea.index, { position: [sea.position, 3], shore: [sea.shore, 2] }),
  })),
});
export function prepareTerrain(progress: (n: number) => void) {
  if (built) return Promise.resolve();
  void prepareLeaves();
  return (pending ??= new Promise<void>((resolve, reject) => {
    let worker: Worker | undefined;
    const fallback = () => {
      clearTimeout(timer);
      worker?.terminate();
      try {
        landscape();
        resolve();
      } catch (e) {
        reject(e);
      }
    };
    const timer = setTimeout(fallback, 30000);
    try {
      worker = new Worker(new URL("./terrain.worker.ts", import.meta.url));
      worker.onmessage = ({ data }: { data: Landscape | number }) => {
        if (typeof data === "number") {
          progress(data);
          return;
        }
        clearTimeout(timer);
        worker?.terminate();
        try {
          built = unpack(data);
          resolve();
        } catch {
          fallback();
        }
      };
      worker.onerror = fallback;
      worker.onmessageerror = fallback;
      worker.postMessage(null);
    } catch {
      fallback();
    }
  }));
}
