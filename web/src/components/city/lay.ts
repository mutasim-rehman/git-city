import * as T from "three";
import type { Space } from "@/game/airspace";
import { box } from "@/game/physics/Footprints";
import { solid } from "@/ink/build/masonry";
import { shine } from "@/ink/lamplight";
import type { Ground } from "@/ink/build/works";
import { boxOf, piece, settle, type Piece } from "./cull";

export type Tile = Piece & { mesh: T.Mesh };
/**
 * Puts finished ground into the scene, and everything solid on it into the physics.
 * With `keep` the drawing can be used again later, so its arrays stay in memory.
 * Returns a function that takes it all out.
 */
export function lay({ flat, tall, rails, blocks }: Ground, root: T.Group, tiles: Tile[], space: Space, name: string, keep = false) {
  const solids = blocks.map(([x, z, w, d, h, kind, yaw, y = 0], i) => {
    const id = name + " " + i;
    if (!yaw && y >= 0) return space.add(x, z, w, d, y + h, kind, id);
    const off = [space.physical.add(box(kind, id, x, z, w, d, h, y, yaw ?? 0))];
    // A house that is turned, or stands below street level, is still in the way of a helicopter.
    if (kind === "building" && y + h > 0) { const r = Math.min(w, d); off.push(space.add(x, z, r, r, y + h)); }
    return () => off.forEach((f) => f());
  });
  for (const [list, high, rail] of [[flat, false, false], [tall, true, false], [rails, false, true]] as const)
    for (const p of list) {
      const mesh = solid(p, false, rail);
      tiles.push({ mesh, ...piece(mesh, boxOf(mesh), high ? mesh : undefined) });
      root.add(settle(mesh, keep));
    }
  const dark = shine(name, [...flat, ...tall].flatMap((p) => p.lamps));
  return () => {
    dark();
    for (const t of tiles.splice(0)) { t.group.removeFromParent(); t.mesh.geometry.dispose(); }
    for (const off of solids.splice(0)) off();
  };
}
