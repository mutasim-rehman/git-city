import * as T from "three";
import { Press, type Printed } from "./press";

/** A geometry in metres with its origin kept, ready for instancing with the masonry material. */
export function stamp(d: Printed) {
  const g = new T.BufferGeometry(), n = d.position.length / 4, pos = new Float32Array(n * 3);
  // Points are stored in centimetres and the centre in whole metres.
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = d.position[i * 4 + k]! / 100 + d.centre[k]!;
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.BufferAttribute(d.normal, 4, true));
  g.setAttribute("tint", new T.BufferAttribute(d.tint, 4, true));
  g.setAttribute("pen", new T.BufferAttribute(d.pen, 4));
  g.setAttribute("uv", new T.BufferAttribute(d.uv, 2));
  g.setIndex(new T.BufferAttribute(d.index, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}
export const model = (draw: (p: Press) => void) => {
  const p = new Press();
  draw(p);
  return stamp(p.done());
};
