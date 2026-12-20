import { generateTerrain } from "./terrain";
import type { BufferGeometry } from "three";

function pack() {
  const buffers: Transferable[] = [];
  const { tiles, heights, route } = generateTerrain((n) => postMessage(n));
  function geometry(g: BufferGeometry) {
    const index = g.index!.array;
    buffers.push(index.buffer as ArrayBuffer);
    const attributes = Object.entries(g.attributes).map(([name, a]) => {
      buffers.push(a.array.buffer as ArrayBuffer);
      return { name, size: a.itemSize, data: a.array };
    });
    return { attributes, index };
  }
  buffers.push(heights.buffer);
  const world = {
    heights,
    route: { ...route, geo: geometry(route.geo) },
    tiles: tiles.map(({ g, soil, sea }) => ({
      g,
      soil: geometry(soil),
      sea: sea ? geometry(sea) : null,
    })),
  };
  return { world, buffers };
}
export type TerrainPacket = ReturnType<typeof pack>["world"];
self.onmessage = () => {
  const { world, buffers } = pack();
  postMessage(world, { transfer: buffers });
};
