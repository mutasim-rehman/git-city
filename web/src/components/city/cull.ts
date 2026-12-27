import { useEffect } from "react";
import * as T from "three";
import { bendPoint, bentSpot, onAnchor } from "./bend";
import { hidden, outline, raiseHorizon, type Outline } from "./horizon";

/** Something in the city that is shown or left out as a whole. */
export type Piece = {
  group: T.Object3D;
  /** Its middle, before the bend, and how far it reaches from there as drawn. */
  centre: T.Vector3;
  radius: number;
  top: number;
  outline: Outline;
  /** What throws its shadow, if anything does. */
  shade?: T.Object3D;
};
const spot = new T.Vector3(), place = { x: 0, y: 0, z: 0 }, cone = new T.Frustum(), lens = new T.Matrix4();

/** Once a mesh is on the graphics card its copy in memory is not needed. */
function letGo(this: T.BufferAttribute | T.InterleavedBuffer) {
  this.array = new (this.array.constructor as new (n: number) => T.TypedArray)(0);
}
/** Prepare a finished mesh for the city: hidden by its piece, never picked, and its arrays freed after upload. */
export function settle(m: T.Mesh, keep = false) {
  m.frustumCulled = false;
  m.raycast = () => {};
  if (!keep) for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) {
    if (a instanceof T.BufferAttribute) a.onUpload(letGo);
    else if (a instanceof T.InterleavedBufferAttribute) a.data.onUpload(letGo);
  }
  return m;
}
/** The box round a placed mesh. Ask before `settle` frees its points. */
export function boxOf(m: T.Mesh) {
  m.updateMatrixWorld(true);
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  return m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld);
}
export function piece(group: T.Object3D, box: T.Box3, shade?: T.Object3D): Piece {
  const centre = box.getCenter(new T.Vector3()), edge = outline(box), { x, y, z } = bentSpot(centre.x, centre.z, place);
  let wide = 0;
  for (let i = 0; i < edge.length - 1; i += 2) wide = Math.max(wide, Math.hypot(edge[i]! - x, edge[i + 1]! - z));
  return { group, centre, radius: Math.hypot(wide + 1, (box.max.y - box.min.y) / 2 + Math.max(0, edge[edge.length - 1]! - box.max.y - y)) + 1, top: box.max.y, outline: edge, shade };
}

/** The ground the one shadow map covers: its middle, the way to the sun and half its width. `Daylight` keeps it. */
export const sunBox = { at: new T.Vector3(), sun: new T.Vector3(0, 1, 0), reach: 76 };
/** Can the light carry the shadow of this thing onto that ground? */
function throwsIn({ x, y, z }: T.Vector3, r: number, top: number) {
  const { at, sun, reach } = sunBox, dx = x - at.x, dy = y - at.y, dz = z - at.z, flat = Math.hypot(sun.x, sun.z) || 1e-6;
  const level = (dx * sun.x + dz * sun.z) / flat;
  return (
    Math.abs(dx * sun.z - dz * sun.x) / flat < reach + r &&
    Math.abs(dy * flat - level * sun.y) < reach + r &&
    Math.abs(dy * sun.y + level * flat) < 440 + r &&
    // Low things throw short shadows.
    Math.hypot(dx, dz) < r + reach * 1.42 + (Math.max(4, top - at.y) * flat) / Math.max(0.12, sun.y)
  );
}

/** Things out of sight whose shadow falls into the picture. They are drawn into the shadow map and nowhere else. */
const unseen: T.Object3D[] = [];
/** Of a mesh with many copies, only the first ones stand near enough to throw a shadow into the picture. */
export const casters = new Map<T.InstancedMesh, number>();
const ready = new WeakSet<object>();
/** Call it once before each picture, when the bend is set and before anything is shown or hidden. */
export function beginPicture(gl: T.WebGLRenderer, camera: T.Camera) {
  unseen.length = 0;
  raiseHorizon(camera);
  cone.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const map = gl.shadowMap;
  if (ready.has(map)) return;
  ready.add(map);
  const own = map.render;
  map.render = (lights, scene, view) => {
    for (const o of unseen) o.visible = true;
    casters.forEach((few, m) => { casters.set(m, m.count); m.count = Math.min(few, m.count); });
    own.call(map, lights, scene, view);
    casters.forEach((all, m) => { casters.set(m, m.count); m.count = all; });
    for (const o of unseen) o.visible = false;
  };
}
function sift(pieces: Iterable<Piece>) {
  for (const p of pieces) {
    // Things are drawn bent, so judge them by where they appear, not where they are.
    const at = bendPoint(spot.copy(p.centre)), seen = cone.planes.every((side) => side.distanceToPoint(at) > -p.radius) && !hidden(p.outline);
    p.group.visible = seen;
    if (!p.shade) continue;
    p.shade.castShadow = throwsIn(at, p.radius, p.top);
    if (!seen && p.shade.castShadow) unseen.push(p.group);
  }
}
/** Shows only what is in the picture and not behind the houses in front. */
export function useCulling(pieces: () => Iterable<Piece>) {
  useEffect(() => onAnchor(() => sift(pieces())), [pieces]);
}
