import * as T from "three";
import { generateTerrain } from "./terrain";
import type { TerrainPacket } from "./terrain.worker";

let built: ReturnType<typeof generateTerrain> | undefined;
let pending: Promise<void> | undefined;

// Every roster inhabits the same watershed. Transfer buffers once per page,
// leaving only GPU upload and roster-specific height stamping at spawn.
export function landscape() {
  return (built ??= generateTerrain());
}
function unpack({ tiles, route, heights }: TerrainPacket) {
  function geometry(raw: TerrainPacket["route"]["geo"]) {
    const g = new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(raw.index, 1));
    for (const { name, data, size } of raw.attributes)
      g.setAttribute(name, new T.BufferAttribute(data, size));
    return g;
  }
  return {
    route: { ...route, geo: geometry(route.geo) },
    heights,
    tiles: tiles.map(({ g, soil, sea }) => ({
      g,
      soil: geometry(soil),
      sea: sea ? geometry(sea) : null,
    })),
  };
}
export function prepareTerrain(progress: (n: number) => void) {
  if (built) return Promise.resolve();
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
      worker.onmessage = ({ data }: { data: TerrainPacket | number }) => {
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
