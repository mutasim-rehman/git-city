import { useEffect } from "react";
import * as T from "three";
import { bendPoint, onAnchor } from "./bend";

export type Piece = { group: T.Object3D; centre: T.Vector3; radius: number };
const spot = new T.Vector3(), ball = new T.Sphere(), cone = new T.Frustum(), lens = new T.Matrix4();

/** Things this close behind the reader stay, because their shadows fall ahead. */
export const BEHIND = 26;
/** Once a mesh is on the graphics card its copy in memory is not needed. */
function letGo(this: T.BufferAttribute) {
  this.array = new (this.array.constructor as new (n: number) => T.TypedArray)(0);
}
/** Prepare a finished mesh for the city: hidden by its square, never picked, and its arrays freed after upload. */
export function settle(m: T.Mesh) {
  m.frustumCulled = false;
  m.raycast = () => {};
  for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) if (a instanceof T.BufferAttribute) a.onUpload(letGo);
  return m;
}
/** One sphere round several placed meshes. Call it before `settle` frees their points. */
export function around(meshes: T.Mesh[]) {
  const box = new T.Box3(), part = new T.Box3();
  for (const m of meshes) {
    m.updateMatrixWorld(true);
    box.union(part.setFromBufferAttribute(m.geometry.getAttribute("position") as T.BufferAttribute).applyMatrix4(m.matrixWorld));
  }
  return box.getBoundingSphere(new T.Sphere());
}
/** Things are drawn bent, so hide them by where they appear, not where they are. */
export function useCulling(pieces: () => Iterable<Piece>) {
  useEffect(
    () =>
      onAnchor((camera) => {
        cone.setFromProjectionMatrix(lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        const { x, z } = camera.position;
        for (const p of pieces()) {
          const close = Math.hypot(p.centre.x - x, p.centre.z - z) < p.radius + BEHIND;
          ball.center.copy(bendPoint(spot.copy(p.centre)));
          ball.radius = p.radius + 14;
          p.group.visible = close || cone.intersectsSphere(ball);
        }
      }),
    [pieces],
  );
}
