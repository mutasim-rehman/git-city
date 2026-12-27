import { useEffect } from "react";
import * as T from "three";
import { bendOffset, bendPoint, onAnchor } from "./bend";
import { cover, outside, resetCoverage } from "./coverage";
import { hidden, outline, raiseHorizon, type Outline } from "./horizon";

/** Something in the city that is shown or left out as a whole. */
export type Piece = {
  group: T.Object3D;
  extent?: T.Vector3;
  faces?: Float32Array;
  /** Its middle, before the bend, and how far it reaches from there as drawn. */
  centre: T.Vector3;
  offset: T.Vector3;
  radius: number;
  top: number;
  outline: Outline;
  /** What throws its shadow, if anything does. */
  shade?: T.Object3D;
};
const spot = new T.Vector3(),
  cone = new T.Frustum(),
  lens = new T.Matrix4();

/** Once a mesh is on the graphics card its copy in memory is not needed. */
function letGo(this: T.BufferAttribute | T.InterleavedBuffer) {
  this.array = new (this.array.constructor as new (n: number) => T.TypedArray)(0);
}
/** Prepare a finished mesh for the city: hidden by its piece, never picked, and its arrays freed after upload. */
export function settle(m: T.Mesh, keep = false) {
  m.frustumCulled = false;
  m.raycast = () => {};
  if (!keep)
    for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) {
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
  const centre = box.getCenter(new T.Vector3()),
    edge = outline(box),
    offset = bendOffset(centre);
  const x = centre.x + offset.x,
    z = centre.z + offset.z,
    y = offset.y;
  let wide = 0;
  for (let i = 0; i < edge.length - 1; i += 2) wide = Math.max(wide, Math.hypot(edge[i]! - x, edge[i + 1]! - z));
  const extent =
    group instanceof T.Mesh && group.geometry.hasAttribute("pen")
      ? box.getSize(new T.Vector3()).multiplyScalar(0.5)
      : undefined;
  return {
    group,
    centre,
    offset,
    extent,
    radius: Math.hypot(wide + 1, (box.max.y - box.min.y) / 2 + Math.max(0, edge[edge.length - 1]! - box.max.y - y)) + 1,
    top: box.max.y,
    outline: edge,
    shade,
  };
}

/** The ground the one shadow map covers: its middle, the way to the sun and half its width. `Daylight` keeps it. */
export const sunBox = { at: new T.Vector3(), sun: new T.Vector3(0, 1, 0), reach: 76 };
/** Can the light carry the shadow of this thing onto that ground? */
function throwsIn({ x, y, z }: T.Vector3, r: number, top: number) {
  const { at, sun, reach } = sunBox,
    dx = x - at.x,
    dy = y - at.y,
    dz = z - at.z,
    flat = Math.hypot(sun.x, sun.z) || 1e-6;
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
const candidates: Piece[] = [];
const facades: Float32Array[] = [];
const ready = new WeakSet<object>();
/** Call it once before each picture, when the bend is set and before anything is shown or hidden. */
export function beginPicture(gl: T.WebGLRenderer, camera: T.Camera) {
  unseen.length = candidates.length = facades.length = 0;
  resetCoverage(camera);
  raiseHorizon(camera);
  cone.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const map = gl.shadowMap;
  if (ready.has(map)) return;
  ready.add(map);
  const own = map.render;
  map.render = (lights, scene, view) => {
    for (const o of unseen) o.visible = true;
    casters.forEach((few, m) => {
      casters.set(m, m.count);
      m.count = Math.min(few, m.count);
    });
    own.call(map, lights, scene, view);
    casters.forEach((all, m) => {
      casters.set(m, m.count);
      m.count = all;
    });
    for (const o of unseen) o.visible = false;
  };
}
function sift(pieces: Iterable<Piece>) {
  for (const p of pieces) {
    // Things are drawn bent, so judge them by where they appear, not where they are.
    const at = bendPoint(spot.copy(p.centre), p.offset);
    let seen = true;
    for (let i = 0; i < 6; i++) {
      if (cone.planes[i]!.distanceToPoint(at) <= -p.radius) {
        seen = false;
        break;
      }
    }
    if (seen) seen = !hidden(p.outline);
    p.group.visible = seen;
    if (seen && p.extent) {
      if (p.faces?.length) facades.push(p.faces);
      else candidates.push(p);
    }
    if (!p.shade) continue;
    p.shade.castShadow = throwsIn(at, p.radius, p.top);
    if (!seen && p.shade.castShadow) unseen.push(p.group);
  }
}
/** The horizon already does most of the work in narrow streets. Projecting
 * facades there cost more than the handful of draws saved in the city profile.
 * A sparse view simply keeps its original draws. Room masks are independent. */
export function finishCoverage(camera: T.Camera) {
  if (candidates.length < 128) {
    candidates.length = facades.length = 0;
    return;
  }
  for (const faces of facades) cover(faces, camera);
  facades.length = 0;
  for (const p of candidates) {
    const { centre: c, extent: e } = p;
    if (e && outside(c.x, c.y, c.z, e.x, e.y, e.z)) {
      p.group.visible = false;
      if (p.shade?.castShadow) unseen.push(p.group);
    }
  }
  candidates.length = 0;
}
/** Shows only what is in the picture and not behind the houses in front. */
export function useCulling(pieces: () => Iterable<Piece>) {
  useEffect(() => onAnchor(() => sift(pieces())), [pieces]);
}
