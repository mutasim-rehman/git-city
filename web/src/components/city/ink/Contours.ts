import * as T from "three";
import type { InkUniformBank } from "./InkMaterial";

/**
 * Weld vertex positions within `toleranceM` (default 1 mm = 0.001 m) and compute
 * smooth area-weighted extrusion normals for closed silhouette proxy shells.
 * Never uses face-split normals as extrusion vectors (03-RENDERING-SPECIFICATION.md).
 */
export function createSilhouetteProxyGeometry(
  source: T.BufferGeometry,
  opts: { toleranceM?: number; edgeWeight?: number } = {},
): T.BufferGeometry {
  const tolerance = opts.toleranceM ?? 0.001;
  const weight = opts.edgeWeight ?? 1.0;

  const geom = source.clone();
  const pos = geom.attributes.position;
  const count = pos.count;
  const invTol = 1 / tolerance;

  const keyOf = (i: number) =>
    `${Math.round(pos.getX(i) * invTol)},${Math.round(pos.getY(i) * invTol)},${Math.round(pos.getZ(i) * invTol)}`;

  // Accumulate area-weighted face normals per welded spatial bucket
  const accum = new Map<string, T.Vector3>();
  const buckets = new Array<string>(count);
  for (let i = 0; i < count; i++) {
    const k = keyOf(i);
    buckets[i] = k;
    if (!accum.has(k)) accum.set(k, new T.Vector3());
  }

  const index = geom.index;
  const triCount = index ? index.count / 3 : count / 3;
  const a = new T.Vector3();
  const b = new T.Vector3();
  const c = new T.Vector3();
  const ab = new T.Vector3();
  const ac = new T.Vector3();
  const faceN = new T.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(pos, i0);
    b.fromBufferAttribute(pos, i1);
    c.fromBufferAttribute(pos, i2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    // Cross product length = 2 * triangle area (area-weighted)
    faceN.crossVectors(ab, ac);
    accum.get(buckets[i0])!.add(faceN);
    accum.get(buckets[i1])!.add(faceN);
    accum.get(buckets[i2])!.add(faceN);
  }

  for (const v of accum.values()) {
    if (v.lengthSq() > 1e-10) v.normalize();
    else v.set(0, 1, 0);
  }

  const smoothNormals = new Float32Array(count * 3);
  const edgeWeights = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const sn = accum.get(buckets[i])!;
    smoothNormals[i * 3] = sn.x;
    smoothNormals[i * 3 + 1] = sn.y;
    smoothNormals[i * 3 + 2] = sn.z;
    edgeWeights[i] = weight;
  }

  geom.setAttribute("smoothNormal", new T.BufferAttribute(smoothNormals, 3));
  geom.setAttribute("edgeWeight", new T.BufferAttribute(edgeWeights, 1));
  return geom;
}

/**
 * Perspective screen-space silhouette hull material (03-RENDERING-SPECIFICATION.md).
 * - Front-face culled (BackSide), depth-tested against owner, no shadow casting.
 * - Expands along welded smoothNormal in projected screen space with nonuniform-scale
 *   instance safety, distance fade (22..105 m), near-plane guard, and sub-0.8px shadow blend.
 */
export function createSilhouetteHullMaterial(
  bank: InkUniformBank,
  opts: { linePx?: number; fadeStart?: number; fadeEnd?: number } = {},
): T.ShaderMaterial {
  return new T.ShaderMaterial({
    side: T.BackSide,
    depthTest: true,
    depthWrite: true,
    toneMapped: false,
    uniforms: {
      uInkPigment: bank.uInkPigment,
      uShade: bank.uShade,
      uHaze: bank.uHaze,
      uFogRange: bank.uFogRange,
      uHeight: bank.uHeight,
      uViewport: bank.uViewport,
      uScale: bank.uScale,
      uLinePx: { value: opts.linePx ?? 1.8 },
      uFadeStart: { value: opts.fadeStart ?? 22.0 },
      uFadeEnd: { value: opts.fadeEnd ?? 105.0 },
    },
    vertexShader: `
      attribute vec3 smoothNormal;
      attribute float edgeWeight;

      uniform vec2 uViewport;
      uniform float uScale;
      uniform float uLinePx;
      uniform float uFadeStart;
      uniform float uFadeEnd;

      varying float vEyeDepth;
      varying float vPxWidth;

      void main() {
        vec3 transformed = position;
        vec3 nObj = smoothNormal;

        #ifdef USE_INSTANCING
          mat3 im = mat3(instanceMatrix);
          nObj /= max(vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])), vec3(1e-6));
          nObj = im * nObj;
          vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(transformed, 1.0);
        #else
          vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        #endif

        vec3 smoothNormalV = normalize(normalMatrix * nObj);
        float d = max(0.0, -mvPosition.z);
        vEyeDepth = d;

        float fade = 1.0 - smoothstep(uFadeStart, uFadeEnd, d);
        float nearGuard = smoothstep(0.55, 1.35, d);
        float px = uLinePx * uScale * edgeWeight * fade * nearGuard;
        vPxWidth = px;

        vec4 c = projectionMatrix * mvPosition;
        vec4 q = projectionMatrix * vec4(smoothNormalV, 0.0);
        vec2 dir = (q.xy * c.w - c.xy * q.w) * uViewport;
        float dirLen = length(dir);
        if (px > 0.01 && dirLen > 1e-5) {
          c.xy += c.w * (2.0 * px / uViewport) * (dir / dirLen);
        }
        // Push infinitesimally behind coplanar face to prevent z-fighting at seams
        c.z += 0.00018 * c.w;
        gl_Position = c;
      }
    `,
    fragmentShader: `
      uniform vec3 uInkPigment;
      uniform vec3 uShade;
      uniform vec3 uHaze;
      uniform vec2 uFogRange;
      uniform float uHeight;

      varying float vEyeDepth;
      varying float vPxWidth;

      void main() {
        if (vPxWidth < 0.06) discard;
        // Blend pigment toward local shadow as projected width drops below 0.8 px
        float subPx = smoothstep(0.12, 0.8, vPxWidth);
        vec3 col = mix(uShade, uInkPigment, subPx);

        float hazeT = smoothstep(uFogRange.x, uFogRange.y + 2.0 * max(uHeight, 0.0), vEyeDepth);
        col = mix(col, uHaze, hazeT);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

export interface StructuralCreaseResult {
  geometry: T.BufferGeometry;
  keptEdgeCount: number;
  rejectedCoplanarCount: number;
  rejectedConcaveCount: number;
}

/**
 * Authored structural crease extractor (03-RENDERING-SPECIFICATION & INK-05):
 * - Welds vertex positions within 1 mm in the same part.
 * - Collects adjacent triangles across shared edges.
 * - Keeps ONLY exterior folds with dihedral angle > minAngleDeg (default 48 deg).
 * - Explicitly rejects triangulation diagonals, coplanar UV splits, and internal concave seams
 *   (unless `includeConcave` is true for specifically tagged inner reveals).
 * - Emits narrow inset ribbon quads offset slightly along the bisector normal.
 */
export function buildStructuralCreaseGeometry(
  source: T.BufferGeometry,
  opts: {
    toleranceM?: number;
    minAngleDeg?: number;
    stripWidthM?: number;
    normalOffsetM?: number;
    includeConcave?: boolean;
  } = {},
): StructuralCreaseResult {
  const tol = opts.toleranceM ?? 0.001;
  const minAngleRad = ((opts.minAngleDeg ?? 48) * Math.PI) / 180;
  const maxDot = Math.cos(minAngleRad);
  const halfW = (opts.stripWidthM ?? 0.022) * 0.5;
  const lift = opts.normalOffsetM ?? 0.006;
  const includeConcave = opts.includeConcave ?? false;

  const pos = source.attributes.position;
  const index = source.index;
  const count = pos.count;
  const triCount = index ? index.count / 3 : count / 3;
  const invTol = 1 / tol;

  // Map each vertex to a welded canonical vertex ID
  const bucketToId = new Map<string, number>();
  const canonicalPos: T.Vector3[] = [];
  const vertToCanon = new Int32Array(count);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = `${Math.round(x * invTol)},${Math.round(y * invTol)},${Math.round(z * invTol)}`;
    let id = bucketToId.get(k);
    if (id === undefined) {
      id = canonicalPos.length;
      bucketToId.set(k, id);
      canonicalPos.push(new T.Vector3(x, y, z));
    }
    vertToCanon[i] = id;
  }

  interface EdgeEntry {
    a: number;
    b: number;
    faces: Array<{ normal: T.Vector3; centroid: T.Vector3 }>;
  }
  const edges = new Map<string, EdgeEntry>();

  const v0 = new T.Vector3();
  const v1 = new T.Vector3();
  const v2 = new T.Vector3();
  const e1 = new T.Vector3();
  const e2 = new T.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    const c0 = vertToCanon[i0];
    const c1 = vertToCanon[i1];
    const c2 = vertToCanon[i2];
    if (c0 === c1 || c1 === c2 || c2 === c0) continue;

    v0.copy(canonicalPos[c0]);
    v1.copy(canonicalPos[c1]);
    v2.copy(canonicalPos[c2]);
    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    const n = new T.Vector3().crossVectors(e1, e2);
    if (n.lengthSq() < 1e-12) continue;
    n.normalize();
    const centroid = new T.Vector3().add(v0).add(v1).add(v2).multiplyScalar(1 / 3);

    const pairs: [number, number][] = [
      [c0, c1],
      [c1, c2],
      [c2, c0],
    ];
    for (const [p, q] of pairs) {
      const lo = Math.min(p, q);
      const hi = Math.max(p, q);
      const ek = `${lo}:${hi}`;
      let entry = edges.get(ek);
      if (!entry) {
        entry = { a: lo, b: hi, faces: [] };
        edges.set(ek, entry);
      }
      entry.faces.push({ normal: n, centroid });
    }
  }

  const outPos: number[] = [];
  const outNorm: number[] = [];
  let keptEdgeCount = 0;
  let rejectedCoplanarCount = 0;
  let rejectedConcaveCount = 0;

  const edgeDir = new T.Vector3();
  const bisector = new T.Vector3();
  const side = new T.Vector3();
  const mid = new T.Vector3();
  const toCentroids = new T.Vector3();

  for (const entry of edges.values()) {
    if (entry.faces.length !== 2) continue;
    const fA = entry.faces[0];
    const fB = entry.faces[1];
    const d = fA.normal.dot(fB.normal);
    if (d > maxDot) {
      rejectedCoplanarCount++;
      continue;
    }

    const pA = canonicalPos[entry.a];
    const pB = canonicalPos[entry.b];
    mid.addVectors(pA, pB).multiplyScalar(0.5);
    bisector.addVectors(fA.normal, fB.normal);
    if (bisector.lengthSq() < 1e-6) continue;
    bisector.normalize();

    // Exterior convex check: centroids lie BEHIND bisector relative to edge midpoint
    toCentroids
      .addVectors(fA.centroid, fB.centroid)
      .multiplyScalar(0.5)
      .sub(mid);
    const isConvex = toCentroids.dot(bisector) <= 0.0005;
    if (!isConvex && !includeConcave) {
      rejectedConcaveCount++;
      continue;
    }

    edgeDir.subVectors(pB, pA);
    if (edgeDir.lengthSq() < 1e-6) continue;
    edgeDir.normalize();
    side.crossVectors(edgeDir, bisector).normalize();

    // Emit two slightly angled ribbon strips straddling the fold
    const pA0 = pA.clone().addScaledVector(bisector, lift).addScaledVector(side, -halfW);
    const pA1 = pA.clone().addScaledVector(bisector, lift).addScaledVector(side, halfW);
    const pB0 = pB.clone().addScaledVector(bisector, lift).addScaledVector(side, -halfW);
    const pB1 = pB.clone().addScaledVector(bisector, lift).addScaledVector(side, halfW);

    outPos.push(
      pA0.x, pA0.y, pA0.z,
      pB0.x, pB0.y, pB0.z,
      pB1.x, pB1.y, pB1.z,
      pA0.x, pA0.y, pA0.z,
      pB1.x, pB1.y, pB1.z,
      pA1.x, pA1.y, pA1.z,
    );
    for (let k = 0; k < 6; k++) {
      outNorm.push(bisector.x, bisector.y, bisector.z);
    }
    keptEdgeCount++;
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(outPos, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(outNorm, 3));
  geometry.computeBoundingSphere();
  return { geometry, keptEdgeCount, rejectedCoplanarCount, rejectedConcaveCount };
}

/**
 * Shared material for tagged structural ink crease strips (lintels, brackets, arch returns).
 * Distance-faded and polygonOffset-biased for crisp glancing-angle stability.
 */
export function createCreaseStripMaterial(bank: InkUniformBank): T.ShaderMaterial {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    depthTest: true,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: -1.5,
    polygonOffsetUnits: -2.0,
    toneMapped: false,
    uniforms: {
      uInkPigment: bank.uInkPigment,
      uHaze: bank.uHaze,
      uFogRange: bank.uFogRange,
      uHeight: bank.uHeight,
    },
    vertexShader: `
      varying float vEyeDepth;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vEyeDepth = max(0.0, -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uInkPigment;
      uniform vec3 uHaze;
      uniform vec2 uFogRange;
      uniform float uHeight;
      varying float vEyeDepth;
      void main() {
        if (vEyeDepth > 110.0) discard;
        float hazeT = smoothstep(uFogRange.x, uFogRange.y + 2.0 * max(uHeight, 0.0), vEyeDepth);
        vec3 col = mix(uInkPigment, uHaze, hazeT);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}
