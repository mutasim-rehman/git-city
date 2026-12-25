import * as T from "three";

/**
 * Where the reader stands and which way they look, seen from above. Things that are
 * placed one by one (parked cars, street furniture, people) ask here before they are drawn.
 */
export type View = { eye: T.Vector3; x: number; z: number; cos: number };
const way = new T.Vector3();
type Live = Window & { __view?: number[] };

/** `spare` widens the view by that many radians on each side. */
export function look(camera: T.Camera, v: View, spare = 0.2) {
  v.eye.setFromMatrixPosition(camera.matrixWorld);
  camera.getWorldDirection(way);
  if (process.env.NEXT_PUBLIC_RENDER_TEST === "1") {
    // Test builds hang the camera elsewhere just before the picture is drawn.
    const at = typeof window === "undefined" ? undefined : (window as Live).__view;
    if (at) way.set(at[3]! - v.eye.set(at[0]!, at[1]!, at[2]!).x, at[4]! - at[1]!, at[5]! - at[2]!).normalize();
  }
  const flat = Math.hypot(way.x, way.z), lens = camera as T.PerspectiveCamera;
  v.x = way.x / (flat || 1);
  v.z = way.z / (flat || 1);
  // Looking steeply down or up, everything around may be in the picture.
  v.cos = flat < 0.8 || !lens.fov ? -2 : Math.cos(Math.min(3.1, Math.atan(Math.tan((lens.fov * Math.PI) / 360) * lens.aspect) / flat + spare));
  return v;
}
export const view = (): View => ({ eye: new T.Vector3(), x: 0, z: -1, cos: -2 });
/** Close things always count: their shadow may fall into the picture. */
export function inView(v: View, x: number, z: number, close = 40) {
  const dx = x - v.eye.x, dz = z - v.eye.z, d = Math.hypot(dx, dz);
  return d < close || dx * v.x + dz * v.z > d * v.cos;
}
