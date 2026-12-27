import * as T from "three";
import { bendState, bentSpot } from "./bend";

// Only fully covered cells count. Every entry is the farthest depth of a real,
// front-facing opaque quad, projected again for this exact camera and bend.
// Missing information (including partial coverage) always means draw.
const W = 128,
  H = 72,
  depth = new Float32Array(W * H);
const X = new Float64Array(4),
  Y = new Float64Array(4),
  lens = new T.Matrix4(),
  turn = new T.Matrix4();
const bentFaces = new WeakMap<Float32Array, Float32Array>();
function warped(faces: Float32Array) {
  if (!bendState.value[7]) return faces;
  let baked = bentFaces.get(faces);
  if (!baked) {
    baked = new Float32Array(faces.length);
    const spot = new T.Vector3();
    for (let i = 0; i < faces.length; i += 3) {
      bentSpot(faces[i]!, faces[i + 2]!, spot);
      baked[i] = spot.x;
      baked[i + 1] = faces[i + 1]! + spot.y;
      baked[i + 2] = spot.z;
    }
    bentFaces.set(faces, baked);
  }
  return baked;
}
let active = false,
  used = false,
  near = 0,
  far = 0;
export function resetCoverage(camera: T.Camera) {
  const c = camera as T.PerspectiveCamera;
  active =
    !!c.isPerspectiveCamera &&
    !(
      process.env.NEXT_PUBLIC_RENDER_TEST === "1" &&
      typeof window !== "undefined" &&
      ((window as Window & { __all?: boolean }).__all || (window as Window & { __velocityOff?: boolean }).__velocityOff)
    );
  used = false;
  const s = bendState.value;
  // Keep everything during transitions between the straight and curved worlds.
  if (s[7] !== 0 && s[7] !== 1) active = false;
  if (!active) return;
  near = c.near + 0.05;
  far = c.far - 0.05;
  lens.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  if (s[7]) {
    const x = s[0]! + s[2]!,
      z = s[1]! + s[3]!,
      c = s[4]!,
      sn = s[5]!;
    // All static vertices share the camera-dependent translation and rotation.
    lens.multiply(
      turn.set(c, 0, sn, s[0]! - c * x - sn * z, 0, 1, 0, -s[6]!, -sn, 0, c, s[1]! + sn * x - c * z, 0, 0, 0, 1),
    );
  }
  depth.fill(Infinity);
}

export function cover(faces: Float32Array, camera: T.Camera) {
  if (!active) return;
  const m = lens.elements,
    eye = camera.position;
  faces = warped(faces);
  next: for (let i = 0; i < faces.length; i += 12) {
    if (
      Math.abs(faces[i]! - eye.x) > 62 ||
      Math.abs(faces[i + 2]! - eye.z) > 62 ||
      Math.abs(faces[i + 1]! - eye.y) > 48
    )
      continue;
    let minY = H,
      maxY = 0,
      back = 0,
      front = Infinity;
    for (let j = 0; j < 4; j++) {
      const k = i + j * 3;
      const x = faces[k]!,
        y = faces[k + 1]!,
        z = faces[k + 2]!;
      const w = x * m[3] + y * m[7] + z * m[11] + m[15];
      if (w <= near || w >= far) continue next;
      front = Math.min(front, w);
      back = Math.max(back, w);
      X[j] = (1 + (x * m[0] + y * m[4] + z * m[8] + m[12]) / w) * W * 0.5;
      Y[j] = (1 + (x * m[1] + y * m[5] + z * m[9] + m[13]) / w) * H * 0.5;
      minY = Math.min(minY, Y[j]!);
      maxY = Math.max(maxY, Y[j]!);
    }
    if (maxY < 1 || minY > H - 1 || maxY - minY < 1) continue;
    // Inscribe whole rows in the convex projected polygon. For each half plane
    // test the least favourable corner of the cell, inset for CPU vs GLSL rounding.
    const pad = 0.05 + (0.02 * Math.max(W * Math.abs(m[0]), H * Math.abs(m[5]), W, H)) / front;
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) & 3,
        l = (j + 2) & 3;
      if ((X[k]! - X[j]!) * (Y[l]! - Y[k]!) <= (Y[k]! - Y[j]!) * (X[l]! - X[k]!)) continue next;
    }
    for (let row = Math.max(0, Math.ceil(minY + pad)); row < Math.min(H, Math.floor(maxY - pad)); row++) {
      let a = 0,
        b = W;
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) & 3,
          dx = X[k]! - X[j]!,
          dy = Y[k]! - Y[j]!;
        if (dy === 0) continue;
        const x = X[j]! + (dx * ((dx > 0 ? row - pad : row + 1 + pad) - Y[j]!)) / dy;
        if (dy > 0) b = Math.min(b, Math.floor(x - pad));
        else a = Math.max(a, Math.ceil(x + pad));
      }
      if (b <= a) continue;
      used = true;
      for (let k = row * W + a; k < row * W + b; k++) depth[k] = Math.min(depth[k]!, back + 0.1);
    }
  }
}

// A world-aligned box around the source, expanded by maximum wave slopes and
// lift, then turned with the shader. Projection intervals include all corners.
const room = new T.Vector3();
export function outside(x: number, y: number, z: number, w: number, h: number, d: number, local = false) {
  if (!active) return false;
  const s = bendState.value,
    t = s[7]!,
    m = lens.elements;
  // Absolute limits on the two sideways harmonics and terrain lift.
  if (local && t) {
    // Tighter bounds at room scale, from the maximum slopes of the waves.
    bentSpot(x, z, room);
    x = room.x;
    y += room.y;
    z = room.z;
    h += 0.25 * (w + d);
    const u = w + 0.2 * d;
    d += 0.17 * w;
    w = u;
  } else {
    w += 11.6 * t;
    d += 10.4 * t;
    h += 8.7 * t;
  }
  w += 0.05;
  d += 0.05;
  h += 0.05;
  const cz = x * m[3] + y * m[7] + z * m[11] + m[15],
    rz = w * Math.abs(m[3]) + h * Math.abs(m[7]) + d * Math.abs(m[11]);
  const lo = cz - rz,
    hi = cz + rz;
  if (hi < 0 || lo > far + 1) return true;
  const cx = x * m[0] + y * m[4] + z * m[8] + m[12],
    rx = w * Math.abs(m[0]) + h * Math.abs(m[4]) + d * Math.abs(m[8]);
  const cy = x * m[1] + y * m[5] + z * m[9] + m[13],
    ry = w * Math.abs(m[1]) + h * Math.abs(m[5]) + d * Math.abs(m[9]);
  if (Math.abs(cx) > hi + rx || Math.abs(cy) > hi + ry) return true;
  if (!used || lo <= near) return false;
  const a = Math.max(0, Math.floor((1 + (cx - rx) / (cx < rx ? lo : hi)) * W * 0.5)),
    b = Math.min(W - 1, Math.floor((1 + (cx + rx) / (cx < -rx ? hi : lo)) * W * 0.5));
  const c = Math.max(0, Math.floor((1 + (cy - ry) / (cy < ry ? lo : hi)) * H * 0.5)),
    e = Math.min(H - 1, Math.floor((1 + (cy + ry) / (cy < -ry ? hi : lo)) * H * 0.5));
  for (let j = c; j <= e; j++) for (let i = j * W + a; i <= j * W + b; i++) if (depth[i]! >= lo) return false;
  return true;
}
