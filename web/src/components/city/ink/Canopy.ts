import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { applyAtlasRegionUV, LEAF_REGIONS } from "./Atlas";

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Sweep a tapered bent branch tube along a CatmullRomCurve3.
 * Guarantees clean UV, outward normals, and exact contact at the first point.
 */
function sweepBranch(
  points: T.Vector3[],
  rBottom: number,
  rTop: number,
  tubularSegments: number,
  radialSegments: number,
): T.BufferGeometry {
  const curve = new T.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new T.Vector3();
  const N = new T.Vector3();
  const B = new T.Vector3();
  const vert = new T.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    // Slight organic root flare near t=0
    const flare = i === 0 ? 1.24 : i === 1 ? 1.08 : 1.0;
    const radius = T.MathUtils.lerp(rBottom, rTop, Math.pow(t, 0.85)) * flare;

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;
      vert.set(
        P.x + radius * nx,
        i === 0 ? Math.max(0, P.y) : P.y + radius * ny,
        P.z + radius * nz,
      );
      positions.push(vert.x, vert.y, vert.z);
      normals.push(nx, ny, nz);
      uvs.push(j / radialSegments, t);
    }
  }

  const row = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geom.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geom.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

/**
 * Irregular scalloped foliage lobe (zero raw spheres/octahedra).
 * Tilts normals upward within each crown per 05-ASSET-GRAMMAR.md so light groups
 * the canopy into crisp Kite Press sunlit tops and deep blue-green undersides.
 */
function buildScallopedLobe(
  rx: number,
  ry: number,
  rz: number,
  seed: number,
  detail: number,
): T.BufferGeometry {
  const g = new T.IcosahedronGeometry(1, detail);
  const pos = g.attributes.position;
  const rng = makeRng(seed);
  const phaseA = rng() * Math.PI * 2;
  const phaseB = rng() * Math.PI * 2;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const az = Math.atan2(z, x);
    // Scalloped leaf clumps around perimeter + slightly flatter underside
    const scallop =
      1.0 +
      0.16 * Math.cos(5 * az + phaseA) * (1 - Math.abs(y) * 0.4) +
      0.10 * Math.sin(3 * az + y * 4.2 + phaseB);
    const bottomFlatten = y < 0 ? 0.72 : 1.05;
    pos.setXYZ(i, x * rx * scallop, y * ry * bottomFlatten * scallop, z * rz * scallop);
  }
  g.computeVertexNormals();

  // Upward-tilted illustrated canopy normals + vertex tint (deep shade underside -> sunlit olive/yellow-green crown)
  const norm = g.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const shadeCol = new T.Color("#163D37");
  const midCol = new T.Color("#51792E");
  const sunCol = new T.Color("#A9B63A");
  const tmp = new T.Color();
  const n = new T.Vector3();
  const upBias = new T.Vector3(0, 0.85, 0.15).normalize();

  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(norm, i);
    const h = T.MathUtils.clamp((pos.getY(i) / Math.max(0.1, ry) + 0.75) * 0.62, 0, 1);
    n.lerp(upBias, 0.44).normalize();
    norm.setXYZ(i, n.x, n.y, n.z);

    if (h < 0.45) {
      tmp.copy(shadeCol).lerp(midCol, h / 0.45);
    } else {
      tmp.copy(midCol).lerp(sunCol, (h - 0.45) / 0.55);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  return g;
}

/**
 * Build cupped, multi-plane 3D foliage tuft clusters along crown lobe rims mapped to /ink/leaves.png.
 * Two curved intersecting planes per cluster oriented tangentially along the lobe outward normal
 * prevent edge-on paper-card artifacts from any 360 deg camera angle (INK-06).
 */
function buildEdgeLeafSprays(
  anchors: Array<{ pos: T.Vector3; radius: number }>,
  region: (typeof LEAF_REGIONS)[keyof typeof LEAF_REGIONS],
  seed: number,
  clustersPerAnchor: number,
): T.BufferGeometry {
  const rng = makeRng(seed);
  const cards: T.BufferGeometry[] = [];
  const up = new T.Vector3(0, 1, 0);

  const makeCurvedPatch = (w: number, h: number) => {
    const q = new T.PlaneGeometry(w, h, 2, 2);
    const p = q.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i) / (w * 0.5);
      const py = p.getY(i) / (h * 0.5);
      // Gentle outward convex cup so leaves wrap around the canopy silhouette
      const cup = -(px * px + py * py) * 0.14 * Math.min(w, h);
      p.setZ(i, cup);
    }
    q.computeVertexNormals();
    applyAtlasRegionUV(q, region, 2, 1024);
    return q;
  };

  for (const a of anchors) {
    for (let i = 0; i < clustersPerAnchor; i++) {
      const ang = (i / clustersPerAnchor) * Math.PI * 2 + rng() * 0.65;
      const elev = 0.05 + rng() * 0.62;
      const cosE = Math.cos(elev);
      const outDir = new T.Vector3(
        Math.cos(ang) * cosE,
        Math.sin(elev),
        Math.sin(ang) * cosE,
      ).normalize();

      // Nestle cluster tightly on the lobe margin (no floating edge fins)
      const dist = a.radius * (0.76 + rng() * 0.14);
      const size = a.radius * (0.78 + rng() * 0.22);
      const center = new T.Vector3(
        a.pos.x + outDir.x * dist,
        a.pos.y + outDir.y * dist * 0.72,
        a.pos.z + outDir.z * dist,
      );

      // Pair 2 crossed cupped leaf patches: one tangential facing outward, one tilted 52 deg
      // so there is ALWAYS a broad leaf silhouette facing the camera at any azimuth!
      const baseMat = new T.Matrix4().lookAt(
        center.clone().add(outDir),
        center,
        up,
      );
      const baseQuat = new T.Quaternion().setFromRotationMatrix(baseMat);

      for (const tilt of [
        new T.Euler(0.18, 0, (rng() - 0.5) * 0.7),
        new T.Euler(-0.32, 0.92, (rng() - 0.5) * 0.7),
      ]) {
        const patch = makeCurvedPatch(size, size * 0.92);
        const q = baseQuat.clone().multiply(new T.Quaternion().setFromEuler(tilt));
        const m = new T.Matrix4().compose(center, q, new T.Vector3(1, 1, 1));
        patch.applyMatrix4(m);
        // Upward-biased smooth canopy normals so sprays integrate cleanly with lobe shading
        const norm = patch.attributes.normal;
        for (let k = 0; k < norm.count; k++) {
          norm.setXYZ(k, outDir.x * 0.32, 0.9, outDir.z * 0.32);
        }
        cards.push(patch);
      }
    }
  }
  const merged = mergeGeometries(cards, false)!;
  cards.forEach((c) => c.dispose());
  return merged;
}

export interface InkTreeKit {
  trunk: T.BufferGeometry;
  lobes: T.BufferGeometry;
  sprays: T.BufferGeometry | null;
  shadowProxy: T.BufferGeometry;
  stats: {
    trunkTriangles: number;
    lobeTriangles: number;
    sprayTriangles: number;
    shadowTriangles: number;
    rootMinY: number;
  };
  dispose: () => void;
}

function triCount(g: T.BufferGeometry | null): number {
  if (!g) return 0;
  return g.index ? g.index.count / 3 : g.attributes.position.count / 3;
}

/**
 * INK-06 Broadleaf Kite Press Tree (05-ASSET-GRAMMAR.md):
 * - Sweeping bent trunk rooted strictly at y = 0, splitting into two uneven forks
 *   and subordinate limbs so negative sky space separates the crown clusters.
 * - 7 asymmetric scalloped lobes (near) or 3 merged lobes (mid) with upward-tilted normals.
 * - Sparse cutout silhouette sprays along lobe boundaries (near LOD).
 * - Low-poly shadow proxy sharing exact root contact point.
 */
export function buildInkBroadleafTree(
  seed = 42,
  lod: "near" | "mid" = "near",
): InkTreeKit {
  const rng = makeRng(seed);
  const seg = lod === "near" ? 8 : 5;
  const radSeg = lod === "near" ? 7 : 5;

  // Main bent sweeping trunk (rooted strictly at y = 0)
  const mainTrunk = sweepBranch(
    [
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.14, 1.05, -0.08),
      new T.Vector3(-0.08, 2.25, 0.12),
      new T.Vector3(0.06, 3.15, 0.04),
    ],
    0.34,
    0.19,
    seg,
    radSeg,
  );

  // Two uneven primary forks + 2 subordinate boughs opening negative space between clusters
  const forkA = sweepBranch(
    [
      new T.Vector3(-0.02, 2.55, 0.08),
      new T.Vector3(-0.95, 3.45, 0.35),
      new T.Vector3(-1.82, 4.18, 0.58),
    ],
    0.17,
    0.06,
    seg - 1,
    radSeg - 1,
  );
  const forkB = sweepBranch(
    [
      new T.Vector3(0.05, 2.75, 0.02),
      new T.Vector3(1.02, 3.68, -0.32),
      new T.Vector3(1.78, 4.52, -0.54),
    ],
    0.16,
    0.055,
    seg - 1,
    radSeg - 1,
  );
  const forkC = sweepBranch(
    [
      new T.Vector3(0.02, 3.02, 0.05),
      new T.Vector3(-0.18, 4.15, -0.78),
      new T.Vector3(-0.34, 4.95, -1.25),
    ],
    0.13,
    0.05,
    5,
    5,
  );
  const forkD = sweepBranch(
    [
      new T.Vector3(-0.62, 3.18, 0.25),
      new T.Vector3(-0.22, 4.12, 1.05),
      new T.Vector3(0.28, 4.65, 1.48),
    ],
    0.11,
    0.045,
    5,
    5,
  );

  const trunkParts = lod === "near" ? [mainTrunk, forkA, forkB, forkC, forkD] : [mainTrunk, forkA, forkB];
  const trunk = mergeGeometries(trunkParts, false)!;
  trunkParts.forEach((p) => p.dispose());
  trunk.computeBoundingBox();

  // Asymmetric scalloped canopy lobe positions leaving clear gaps around the forks.
  // Mid LOD uses 5 sculpted scalloped lobes (never 3 coarse faceted lumps!) sharing root contact.
  const lobeSpecs =
    lod === "near"
      ? [
          { p: new T.Vector3(-1.95, 4.45, 0.65), r: [1.45, 0.92, 1.28] },
          { p: new T.Vector3(1.85, 4.78, -0.58), r: [1.52, 0.96, 1.32] },
          { p: new T.Vector3(-0.32, 5.45, -1.18), r: [1.38, 0.95, 1.24] },
          { p: new T.Vector3(0.32, 4.95, 1.42), r: [1.32, 0.86, 1.18] },
          { p: new T.Vector3(0.15, 5.95, 0.08), r: [1.62, 1.02, 1.46] },
          { p: new T.Vector3(-1.12, 5.28, -0.25), r: [1.18, 0.82, 1.08] },
          { p: new T.Vector3(1.18, 4.18, 0.85), r: [1.05, 0.72, 0.98] },
        ]
      : [
          { p: new T.Vector3(-1.78, 4.48, 0.55), r: [1.42, 0.92, 1.26] },
          { p: new T.Vector3(1.72, 4.78, -0.52), r: [1.46, 0.94, 1.28] },
          { p: new T.Vector3(-0.28, 5.38, -1.08), r: [1.34, 0.9, 1.2] },
          { p: new T.Vector3(0.26, 4.88, 1.28), r: [1.26, 0.84, 1.14] },
          { p: new T.Vector3(0.12, 5.88, 0.05), r: [1.54, 0.98, 1.38] },
        ];

  const lobeDetail = 2;
  const lobeMeshes = lobeSpecs.map((spec, idx) => {
    const g = buildScallopedLobe(spec.r[0], spec.r[1], spec.r[2], seed + idx * 31, lobeDetail);
    g.translate(spec.p.x, spec.p.y, spec.p.z);
    return g;
  });
  const lobes = mergeGeometries(lobeMeshes, false)!;
  lobeMeshes.forEach((m) => m.dispose());

  // Cupped multi-plane silhouette foliage tufts along lobe rims (near only)
  const sprays =
    lod === "near"
      ? buildEdgeLeafSprays(
          lobeSpecs.map((s) => ({ pos: s.p, radius: s.r[0] })),
          LEAF_REGIONS.broadleafSpray,
          seed + 777,
          3,
        )
      : null;

  // Simplified closed shadow proxy sharing exact contact point y = 0 (mirrors trunk forks + crown lobes)
  const shadowParts = [
    new T.CylinderGeometry(0.18, 0.34, 3.2, 6).translate(0, 1.6, 0),
    new T.IcosahedronGeometry(1.48, 1).scale(1.12, 0.72, 1.02).translate(-1.82, 4.48, 0.58),
    new T.IcosahedronGeometry(1.52, 1).scale(1.12, 0.74, 1.02).translate(1.78, 4.78, -0.54),
    new T.IcosahedronGeometry(1.38, 1).scale(1.06, 0.74, 1.02).translate(-0.28, 5.4, -1.12),
    new T.IcosahedronGeometry(1.32, 1).scale(1.06, 0.72, 1.02).translate(0.28, 4.92, 1.34),
    new T.IcosahedronGeometry(1.62, 1).scale(1.08, 0.76, 1.02).translate(0.14, 5.92, 0.06),
  ];
  // Normalize attributes before merge (avoid redundant toNonIndexed warnings)
  const shadowClean = shadowParts.map((g) => {
    const c = g.index ? g.toNonIndexed() : g.clone();
    c.deleteAttribute("uv");
    return c;
  });
  const shadowProxy = mergeGeometries(shadowClean, false)!;
  shadowParts.forEach((p) => p.dispose());
  shadowClean.forEach((p) => p.dispose());

  const stats = {
    trunkTriangles: triCount(trunk),
    lobeTriangles: triCount(lobes),
    sprayTriangles: triCount(sprays),
    shadowTriangles: triCount(shadowProxy),
    rootMinY: Number((trunk.boundingBox?.min.y ?? 0).toFixed(4)),
  };
  void rng;

  return {
    trunk,
    lobes,
    sprays,
    shadowProxy,
    stats,
    dispose() {
      trunk.dispose();
      lobes.dispose();
      sprays?.dispose();
      shadowProxy.dispose();
    },
  };
}

/**
 * INK-06 Himalayan Deodar Pine (05-ASSET-GRAMMAR.md):
 * - Bent leader trunk with staggered off-center drooping bough fans leaving
 *   visible trunk gaps (never stacked traffic cones!).
 */
export function buildInkDeodarPine(
  seed = 91,
  lod: "near" | "mid" = "near",
): InkTreeKit {
  const rng = makeRng(seed);
  const trunk = sweepBranch(
    [
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.08, 2.2, -0.05),
      new T.Vector3(-0.12, 4.8, 0.08),
      new T.Vector3(0.04, 7.6, -0.04),
    ],
    0.26,
    0.05,
    lod === "near" ? 9 : 5,
    6,
  );
  trunk.computeBoundingBox();

  // Staggered off-center bough whorls with exposed trunk holes
  const tiers = lod === "near" ? 6 : 4;
  const lobeMeshes: T.BufferGeometry[] = [];
  const sprayCards: T.BufferGeometry[] = [];

  for (let i = 0; i < tiers; i++) {
    const f = i / Math.max(1, tiers - 1);
    const y = 1.9 + f * 5.1;
    const baseRadius = (2.15 - f * 1.42) * (0.9 + rng() * 0.22);
    const boughsInTier = lod === "near" ? (i < 4 ? 4 : 3) : 3;
    const tierAngle = i * 2.15 + rng() * 0.5;

    for (let b = 0; b < boughsInTier; b++) {
      const a = tierAngle + (b / boughsInTier) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const r = baseRadius * (0.78 + rng() * 0.32);
      const droop = -0.32 * (1 - f * 0.55);

      // Sculpted drooping bough pad
      const pad = buildScallopedLobe(r * 0.52, 0.28 + (1 - f) * 0.14, r * 0.36, seed + i * 19 + b * 7, 1);
      pad.rotateZ(droop);
      pad.rotateY(-a);
      pad.translate(Math.cos(a) * r * 0.54, y + (rng() - 0.5) * 0.24, Math.sin(a) * r * 0.54);
      lobeMeshes.push(pad);

      if (lod === "near") {
        const fan = new T.PlaneGeometry(r * 1.18, r * 0.95);
        applyAtlasRegionUV(fan, LEAF_REGIONS.pineBough, 2, 1024);
        fan.rotateX(-Math.PI * 0.34 - f * 0.12);
        fan.rotateY(-a + Math.PI * 0.5);
        fan.translate(Math.cos(a) * r * 0.62, y + 0.08, Math.sin(a) * r * 0.62);
        sprayCards.push(fan);
      }
    }
  }

  // Asymmetric top crown leader tuft
  const crownTop = buildScallopedLobe(0.62, 0.72, 0.58, seed + 555, 1);
  crownTop.translate(0.04, 7.65, -0.04);
  lobeMeshes.push(crownTop);

  const lobes = mergeGeometries(lobeMeshes, false)!;
  lobeMeshes.forEach((m) => m.dispose());
  const sprays = sprayCards.length ? mergeGeometries(sprayCards, false)! : null;
  sprayCards.forEach((c) => c.dispose());

  const shadowParts = [
    new T.CylinderGeometry(0.06, 0.24, 7.4, 5).translate(0, 3.7, 0),
    new T.ConeGeometry(1.9, 5.6, 7).translate(0, 4.9, 0),
  ].map((g) => {
    const c = g.index ? g.toNonIndexed() : g.clone();
    c.deleteAttribute("uv");
    return c;
  });
  const shadowProxy = mergeGeometries(shadowParts, false)!;
  shadowParts.forEach((p) => p.dispose());

  return {
    trunk,
    lobes,
    sprays,
    shadowProxy,
    stats: {
      trunkTriangles: triCount(trunk),
      lobeTriangles: triCount(lobes),
      sprayTriangles: triCount(sprays),
      shadowTriangles: triCount(shadowProxy),
      rootMinY: Number((trunk.boundingBox?.min.y ?? 0).toFixed(4)),
    },
    dispose() {
      trunk.dispose();
      lobes.dispose();
      sprays?.dispose();
      shadowProxy.dispose();
    },
  };
}

/**
 * INK-06 Bougainvillea Flowering Vine (P2 café awning corner):
 * Angular woody branch sweeps + clustered magenta blossom sprays mapped to /ink/leaves.png.
 */
export function buildBougainvilleaVine(seed = 303): {
  branches: T.BufferGeometry;
  blossoms: T.BufferGeometry;
  dispose: () => void;
} {
  const rng = makeRng(seed);
  const b1 = sweepBranch(
    [
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.25, 1.15, 0.12),
      new T.Vector3(0.08, 2.35, 0.32),
      new T.Vector3(1.15, 2.85, 0.65),
      new T.Vector3(2.35, 2.68, 0.72),
    ],
    0.075,
    0.025,
    10,
    5,
  );
  const b2 = sweepBranch(
    [
      new T.Vector3(0.18, 2.25, 0.30),
      new T.Vector3(-0.65, 2.72, 0.55),
      new T.Vector3(-1.32, 2.52, 0.68),
    ],
    0.048,
    0.02,
    6,
    5,
  );
  const branches = mergeGeometries([b1, b2], false)!;
  b1.dispose();
  b2.dispose();

  const anchors = [
    new T.Vector3(0.45, 2.78, 0.58),
    new T.Vector3(1.25, 2.88, 0.72),
    new T.Vector3(2.05, 2.74, 0.78),
    new T.Vector3(-0.45, 2.68, 0.58),
    new T.Vector3(-1.05, 2.55, 0.68),
  ];
  const cards: T.BufferGeometry[] = [];
  for (const a of anchors) {
    for (let k = 0; k < 2; k++) {
      const q = new T.PlaneGeometry(1.18 + rng() * 0.32, 1.08 + rng() * 0.28);
      applyAtlasRegionUV(q, LEAF_REGIONS.bougainvillea, 2, 1024);
      q.rotateX(-0.22 + (rng() - 0.5) * 0.45);
      q.rotateY((k === 0 ? 0.2 : -0.45) + (rng() - 0.5) * 0.4);
      q.rotateZ((rng() - 0.5) * 0.5);
      q.translate(a.x + (rng() - 0.5) * 0.25, a.y + (rng() - 0.5) * 0.18, a.z + 0.12);
      cards.push(q);
    }
  }
  const blossoms = mergeGeometries(cards, false)!;
  cards.forEach((c) => c.dispose());

  return {
    branches,
    blossoms,
    dispose() {
      branches.dispose();
      blossoms.dispose();
    },
  };
}
