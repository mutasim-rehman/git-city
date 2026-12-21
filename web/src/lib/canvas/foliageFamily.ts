import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvasGround } from "./canvasTerrain";
import { type ColliderItem, GeoBatch, type InstPart, seeded } from "./geoBatch";

/**
 * NORTHSTAR — Project Canvas Botanical & Tree Asset Family
 *
 * Eliminates 3-crossed-disk spherical clusters and stacked cone/triangle pines!
 * Instead:
 *  - Builds organic outward-cupped 10-to-13-card gouache leaf-spray bouquets
 *    around irregular oblate cloud shells with unified outward dome normals
 *    and bottom-to-top interior AO vertex coloring.
 *  - Sweeps continuous curved trunks, smoothly integrated flared roots sinking
 *    into the soil, crooked forked primary boughs, and secondary branches.
 *  - Provides 4 authentic Pakistani foothill species:
 *      1. Grand Chinar (Platanus orientalis) — wide crooked limbs, layered olive/gold/sage crowns
 *      2. Himalayan Deodar Cedar (Cedrus deodara) — gently curved tall trunk, asymmetric horizontal drooping shelves
 *      3. Streamside Weeping Willow / Alder — leaning multi-stem water-edge trees
 *      4. Orchard Apricot / Mulberry — intimate crooked garden & courtyard trees
 */

function remapQuadUV(geo: T.BufferGeometry, qx: 0 | 1, qy: 0 | 1) {
  const uv = geo.attributes.uv;
  const uMin = qx * 0.5 + 0.012;
  const uSpan = 0.476;
  const vMin = (1 - qy) * 0.5 + 0.012;
  const vSpan = 0.476;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uMin + uv.getX(i) * uSpan, vMin + uv.getY(i) * vSpan);
  }
}

function makeCurvedSprayCard(
  w: number,
  h: number,
  cupDepth: number,
  qx: 0 | 1,
  qy: 0 | 1,
): T.BufferGeometry {
  const g = new T.PlaneGeometry(w, h, 2, 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    // Gentle outward dome cup so cards never read as razor-flat intersecting planes from the side!
    const r2 = (px / (w * 0.5)) ** 2 + (py / (h * 0.5)) ** 2;
    pos.setZ(i, cupDepth * (1 - r2 * 0.65));
  }
  remapQuadUV(g, qx, qy);
  return g;
}

/**
 * Builds an organic multi-card gouache foliage bouquet (12 cards distributed over
 * an oblate cloud shell with unified outward dome normals and interior AO shading).
 */
export function buildBroadleafBouquetGeo(qx: 0 | 1 = 0, qy: 0 | 1 = 0, droop = 0): T.BufferGeometry {
  const rand = seeded(9101 + qx * 37 + qy * 91);
  const parts: T.BufferGeometry[] = [];
  const count = 13;
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const yNorm = 1 - (i / (count - 1)) * 1.68; // +1 at crown top -> -0.68 at underside
    const ringR = Math.sqrt(Math.max(0.05, 1 - Math.min(1, yNorm * yNorm)));
    const theta = i * golden + (rand() - 0.5) * 0.32;

    const nx = Math.cos(theta) * ringR;
    const nz = Math.sin(theta) * ringR;
    const ny = yNorm * 0.78;

    const cardSize = 0.76 + rand() * 0.26;
    const card = makeCurvedSprayCard(cardSize, cardSize * (droop > 0 ? 1.15 : 0.96), 0.14, qx, qy);

    // Orient card tangent to the cloud shell (facing outward, NOT slicing through origin!)
    const target = new T.Vector3(nx, ny + (droop > 0 ? -0.25 : 0.22), nz).normalize();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), target);
    const rotJitter = new T.Quaternion().setFromAxisAngle(target, (rand() - 0.5) * 1.4);
    q.premultiply(rotJitter);
    card.applyQuaternion(q);
    card.translate(nx * 0.44, ny * 0.36 - droop * 0.12, nz * 0.44);

    // Unified outward spherical dome normals + soft bottom-to-top internal AO tint
    const pos = card.attributes.position;
    const norm = card.attributes.normal;
    const cols = new Float32Array(pos.count * 3);
    const v = new T.Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k);
      const ao = T.MathUtils.clamp(0.74 + 0.34 * (v.y + 0.45), 0.68, 1.08);
      v.y += 0.38;
      v.normalize();
      norm.setXYZ(k, v.x, v.y, v.z);
      // Slight cool shift in lower interior leaves, warm lift in sunward crown leaves
      cols[k * 3] = ao * (0.96 + 0.06 * Math.max(0, yNorm));
      cols[k * 3 + 1] = ao;
      cols[k * 3 + 2] = ao * (1.03 - 0.05 * Math.max(0, yNorm));
    }
    card.setAttribute("color", new T.BufferAttribute(cols, 3));
    parts.push(card);
  }

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/**
 * Builds an authentic Himalayan Deodar Cedar sweeping bough mass:
 * combines horizontal/drooping cedar shelves with 35-50 degree side-facing
 * gouache needle sprays so boughs look lush and voluminous from BOTH eye-level
 * street cameras and aerial views (eliminates thin flat horizontal gaps!).
 */
export function buildDeodarShelfGeo(): T.BufferGeometry {
  const rand = seeded(9407);
  const parts: T.BufferGeometry[] = [];
  const count = 14;

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.32;
    const isCrownLayer = i < 5;
    const rad = isCrownLayer ? 0.18 + rand() * 0.18 : 0.34 + (i % 3) * 0.11;
    const w = isCrownLayer ? 0.92 : 1.04 + rand() * 0.22;
    const h = isCrownLayer ? 0.78 : 0.74 + rand() * 0.18;
    const card = makeCurvedSprayCard(w, h, 0.14, 0, 1);

    // Pitch between -0.45 and -0.78 rad so every bough has thick painterly vertical silhouette body!
    const pitch = isCrownLayer ? -0.46 - rand() * 0.18 : -0.68 + (i % 2) * 0.16;
    const m = new T.Matrix4();
    const q = new T.Quaternion().setFromEuler(
      new T.Euler(pitch, -a + Math.PI * 0.5, (rand() - 0.5) * 0.26, "YXZ"),
    );
    m.compose(
      new T.Vector3(
        Math.cos(a) * rad,
        isCrownLayer ? 0.22 - (i % 2) * 0.08 : -0.06 - (i % 3) * 0.09,
        Math.sin(a) * rad,
      ),
      q,
      new T.Vector3(1, 1, 1),
    );
    card.applyMatrix4(m);

    const pos = card.attributes.position;
    const norm = card.attributes.normal;
    const cols = new Float32Array(pos.count * 3);
    const v = new T.Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k);
      const ao = T.MathUtils.clamp(0.74 + 0.36 * (v.y + 0.35), 0.68, 1.08);
      v.set(v.x * 0.72, 0.58 + v.y * 0.52, v.z * 0.72).normalize();
      norm.setXYZ(k, v.x, v.y, v.z);
      cols[k * 3] = ao * 0.96;
      cols[k * 3 + 1] = ao;
      cols[k * 3 + 2] = ao * 1.02;
    }
    card.setAttribute("color", new T.BufferAttribute(cols, 3));
    parts.push(card);
  }

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Natural arched meadow grass / streamside sedge / woodland fern tuft */
export function buildBotanicalTuftGeo(kind: "grass" | "fern" | "reed"): T.BufferGeometry {
  const verts: number[] = [];
  const norms: number[] = [];
  const uvs: number[] = [];
  const cols: number[] = [];
  const blades = kind === "reed" ? 9 : kind === "fern" ? 8 : 7;

  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + i * 0.51;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const rx = ca * (kind === "reed" ? 0.14 : 0.18);
    const rz = sa * (kind === "reed" ? 0.14 : 0.18);
    const w = kind === "fern" ? 0.13 : kind === "reed" ? 0.048 : 0.068;
    const h =
      kind === "reed"
        ? 1.15 + (i % 3) * 0.24
        : kind === "fern"
          ? 0.68 + (i % 3) * 0.14
          : 0.56 + (i % 3) * 0.16;
    const arch = kind === "fern" ? 0.62 : kind === "reed" ? 0.18 : 0.30;
    const px = -sa * w;
    const pz = ca * w;

    const mx = rx + ca * arch * 0.44;
    const mz = rz + sa * arch * 0.44;
    const my = h * 0.56;
    const tx = rx + ca * arch;
    const tz = rz + sa * arch;
    const ty = kind === "fern" ? h * 0.72 : h;

    verts.push(
      rx - px, 0, rz - pz,
      rx + px, 0, rz + pz,
      mx + px * 0.62, my, mz + pz * 0.62,
      rx - px, 0, rz - pz,
      mx + px * 0.62, my, mz + pz * 0.62,
      mx - px * 0.62, my, mz - pz * 0.62,
      mx - px * 0.62, my, mz - pz * 0.62,
      mx + px * 0.62, my, mz + pz * 0.62,
      tx, ty, tz,
    );
    const ys = [0, 0, 0.56, 0, 0.56, 0.56, 0.56, 0.56, 1];
    for (let k = 0; k < 9; k++) {
      norms.push(ca * 0.25, 0.94, sa * 0.25);
      uvs.push(0.5, ys[k]);
      const baseAo = 0.68 + 0.36 * ys[k];
      cols.push(baseAo, baseAo, baseAo);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(norms, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  return g;
}

export interface TreeBuildContext {
  bark: GeoBatch;
  chinarLeafs: InstPart[];
  willowLeafs: InstPart[];
  deodarShelves: InstPart[];
  shrubClusters: InstPart[];
  colliders: ColliderItem[];
  rand: () => number;
}

/**
 * 1. Grand Pakistani Chinar (Platanus orientalis) / Broadleaf Shade Tree
 * Swept curved trunk, natural buttress roots curving seamlessly from trunk into soil,
 * asymmetric crooked boughs, secondary twigs, and 3-tone layered gouache foliage clouds.
 */
export function placeGrandChinar(
  ctx: TreeBuildContext,
  x: number,
  z: number,
  scale: number,
  palette: [string, string, string], // [deepShadow, midMain, sunCrown]
  registerCollider = true,
) {
  const { bark, chinarLeafs, colliders, rand } = ctx;
  const y0 = canvasGround(x, z);
  const leanX = (rand() - 0.5) * 0.9 * scale;
  const leanZ = (rand() - 0.5) * 0.9 * scale;
  const trunkH = (4.8 + rand() * 0.9) * scale;
  const rBase = 0.64 * scale;
  const forkY = y0 + trunkH;
  const forkX = x + leanX;
  const forkZ = z + leanZ;

  // Continuous curved trunk with flared base buried 0.45m into earth
  bark.curvedLimb(
    [
      [x, y0 - 0.45, z],
      [x + leanX * 0.18, y0 + trunkH * 0.25, z + leanZ * 0.18],
      [x + leanX * 0.58, y0 + trunkH * 0.64, z + leanZ * 0.58],
      [forkX, forkY, forkZ],
    ],
    [rBase * 1.42, rBase * 0.94, rBase * 0.78, rBase * 0.66],
    9,
    "#7d6b5d",
    0.14,
  );

  // 4-5 curved buttress roots emerging organically from trunk heart and diving into ground!
  const roots = 4 + Math.floor(rand() * 2);
  for (let r = 0; r < roots; r++) {
    const a = (r / roots) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const reach = (1.35 + rand() * 0.65) * scale;
    const mx = x + Math.cos(a) * reach * 0.52;
    const mz = z + Math.sin(a) * reach * 0.52;
    const ex = x + Math.cos(a) * reach;
    const ez = z + Math.sin(a) * reach;
    const ey = canvasGround(ex, ez);
    bark.curvedLimb(
      [
        [x + Math.cos(a) * rBase * 0.35, y0 + 0.95 * scale, z + Math.sin(a) * rBase * 0.35],
        [mx, Math.max(y0, ey) + 0.26 * scale, mz],
        [ex, ey - 0.32, ez],
      ],
      [rBase * 0.42, rBase * 0.28, rBase * 0.11],
      6,
      "#6e5d50",
      0.08,
    );
  }

  // 3-4 asymmetrical crooked primary boughs + forked secondary sub-branches
  const boughCount = 3 + (rand() > 0.35 ? 1 : 0);
  const baseAng = rand() * Math.PI * 2;
  for (let b = 0; b < boughCount; b++) {
    const a = baseAng + (b / boughCount) * Math.PI * 2 + (rand() - 0.5) * 0.42;
    const reach = (2.8 + rand() * 1.55) * scale;
    const rise = (2.2 + rand() * 1.35) * scale;
    const mx = forkX + Math.cos(a) * reach * 0.52;
    const mz = forkZ + Math.sin(a) * reach * 0.52;
    const my = forkY + rise * 0.48 + (rand() - 0.3) * 0.5 * scale;
    const tx = forkX + Math.cos(a + 0.18) * reach;
    const tz = forkZ + Math.sin(a + 0.18) * reach;
    const ty = forkY + rise;

    bark.curvedLimb(
      [
        [forkX, forkY - 0.25 * scale, forkZ],
        [mx, my, mz],
        [tx, ty, tz],
      ],
      [rBase * 0.52, rBase * 0.34, rBase * 0.16],
      7,
      "#786759",
      0.09,
    );

    // Secondary twig fork creating visible branch structure between foliage clouds
    const subA = a + (b % 2 === 0 ? 0.65 : -0.65);
    const sx = mx + Math.cos(subA) * reach * 0.55;
    const sz = mz + Math.sin(subA) * reach * 0.55;
    const sy = my + rise * 0.42;
    bark.curvedLimb(
      [
        [mx, my, mz],
        [sx, sy, sz],
      ],
      [rBase * 0.26, rBase * 0.11],
      5,
      "#736255",
      0.06,
    );

    // Layered multi-tone gouache foliage bouquets around limb tips (not concentric balls!)
    const sMain = (2.6 + rand() * 0.85) * scale;
    // Lower cool interior shadow mass
    chinarLeafs.push([
      tx - Math.cos(a) * 0.4 * scale,
      ty - 0.35 * scale,
      tz - Math.sin(a) * 0.4 * scale,
      sMain * 1.05,
      sMain * 0.68,
      sMain * 1.05,
      palette[0],
      (rand() - 0.5) * 0.18,
      (rand() - 0.5) * 0.18,
      rand() * 6.28,
    ]);
    // Mid-tone main leaf cloud
    chinarLeafs.push([
      tx + Math.cos(a) * 0.35 * scale,
      ty + 0.42 * scale,
      tz + Math.sin(a) * 0.35 * scale,
      sMain * 0.96,
      sMain * 0.72,
      sMain * 0.92,
      palette[1],
      0,
      0,
      rand() * 6.28,
    ]);
    // Secondary branch puff (asymmetric silhouette break!)
    chinarLeafs.push([
      sx,
      sy + 0.25 * scale,
      sz,
      sMain * 0.78,
      sMain * 0.62,
      sMain * 0.78,
      b % 2 === 0 ? palette[1] : palette[2],
      0,
      0,
      rand() * 6.28,
    ]);
  }

  // Sun-kissed asymmetric upper crown bouquets
  const crownY = forkY + (3.1 + rand() * 0.8) * scale;
  chinarLeafs.push([
    forkX + (rand() - 0.5) * 0.8 * scale,
    crownY,
    forkZ + (rand() - 0.5) * 0.8 * scale,
    3.1 * scale,
    2.1 * scale,
    2.9 * scale,
    palette[1],
    0,
    0,
    rand() * 6.28,
  ]);
  chinarLeafs.push([
    forkX + 0.55 * scale,
    crownY + 0.75 * scale,
    forkZ - 0.45 * scale,
    2.45 * scale,
    1.65 * scale,
    2.35 * scale,
    palette[2],
    0,
    0,
    rand() * 6.28,
  ]);

  if (registerCollider) {
    colliders.push({
      x,
      z,
      hw: rBase * 0.95,
      hd: rBase * 0.95,
      h: trunkH + 2,
      y: y0,
      yaw: 0,
      kind: "trunk",
      label: "Chinar Tree",
    });
  }
}

/**
 * 2. Himalayan Deodar Cedar (Cedrus deodara)
 * Tall S-curved trunk, bare lower bark with subtle broken branch stubs,
 * and asymmetric alternating horizontal/drooping needle shelves (NEVER stacked cones!).
 */
export function placeHimalayanDeodar(
  ctx: TreeBuildContext,
  x: number,
  z: number,
  height: number,
  palette: [string, string, string],
  registerCollider = true,
) {
  const { bark, deodarShelves, colliders, rand } = ctx;
  const y0 = canvasGround(x, z);
  const rBase = Math.max(0.32, height * 0.026);
  const swayA = rand() * Math.PI * 2;
  const bow = (0.45 + rand() * 0.65) * (height / 20);
  const dx = Math.cos(swayA) * bow;
  const dz = Math.sin(swayA) * bow;

  // Gently S-curved cedar trunk with flared root base
  bark.curvedLimb(
    [
      [x, y0 - 0.45, z],
      [x + dx * 0.4, y0 + height * 0.25, z + dz * 0.4],
      [x + dx, y0 + height * 0.58, z + dz],
      [x + dx * 0.65, y0 + height * 0.96, z + dz * 0.65],
    ],
    [rBase * 1.45, rBase * 0.88, rBase * 0.54, rBase * 0.14],
    8,
    "#54433b",
    0.1,
  );

  // Subtle natural root spurs
  for (let r = 0; r < 3; r++) {
    const a = (r / 3) * Math.PI * 2 + rand() * 0.7;
    const reach = rBase * (2.2 + rand() * 0.9);
    const ex = x + Math.cos(a) * reach;
    const ez = z + Math.sin(a) * reach;
    bark.curvedLimb(
      [
        [x + Math.cos(a) * rBase * 0.3, y0 + rBase * 1.4, z + Math.sin(a) * rBase * 0.3],
        [ex, canvasGround(ex, ez) - 0.28, ez],
      ],
      [rBase * 0.38, rBase * 0.1],
      5,
      "#4c3c35",
      0.06,
    );
  }

  // Lush overlapping asymmetric cedar bough masses stepping up upper 74% of trunk
  const shelves = Math.max(9, Math.round(height * 0.58));
  for (let s = 0; s < shelves; s++) {
    const f = s / (shelves - 1);
    const sy = y0 + height * (0.24 + f * 0.73);
    const trunkFrac = 0.24 + f * 0.73;
    const tx = x + dx * Math.sin(trunkFrac * Math.PI * 0.85);
    const tz = z + dz * Math.sin(trunkFrac * Math.PI * 0.85);

    const a = s * 2.399 + rand() * 0.45;
    const armOut = height * (0.15 - f * 0.11) * (0.75 + rand() * 0.48);
    const span = height * (0.31 - f * 0.18) * (0.88 + rand() * 0.32);

    if (s < shelves - 2 && s % 2 === 0) {
      bark.curvedLimb(
        [
          [tx, sy + 0.12, tz],
          [tx + Math.cos(a) * armOut * 1.25, sy - 0.18, tz + Math.sin(a) * armOut * 1.25],
        ],
        [rBase * (0.30 - f * 0.15), rBase * 0.08],
        5,
        "#54433b",
        0.04,
      );
    }

    const col = f < 0.34 ? palette[0] : f < 0.74 ? palette[1] : palette[2];
    deodarShelves.push([
      tx + Math.cos(a) * armOut,
      sy,
      tz + Math.sin(a) * armOut,
      span,
      span * 0.74,
      span * (0.86 + rand() * 0.24),
      col,
      (rand() - 0.5) * 0.12,
      (rand() - 0.5) * 0.12,
      a,
    ]);
  }

  if (registerCollider) {
    colliders.push({
      x,
      z,
      hw: rBase * 0.9,
      hd: rBase * 0.9,
      h: height,
      y: y0,
      yaw: 0,
      kind: "trunk",
      label: "Deodar Cedar",
    });
  }
}

/**
 * 3. Streamside Weeping Willow / Mountain Alder leaning gracefully over water
 */
export function placeStreamsideWillow(
  ctx: TreeBuildContext,
  x: number,
  z: number,
  leanYaw: number,
  scale: number,
) {
  const { bark, willowLeafs, rand } = ctx;
  const y0 = canvasGround(x, z);
  const lx = -Math.sin(leanYaw);
  const lz = -Math.cos(leanYaw);

  // Twin leaning stems emerging from mossy stream bank
  for (let st = 0; st < 2; st++) {
    const side = st === 0 ? 1 : -0.65;
    const reach = (2.8 + st * 0.8) * scale;
    const h = (4.2 - st * 0.7) * scale;
    const ang = leanYaw + (st === 0 ? 0.14 : -0.38);
    const dx = -Math.sin(ang) * reach;
    const dz = -Math.cos(ang) * reach;

    bark.curvedLimb(
      [
        [x + side * 0.18, y0 - 0.35, z],
        [x + dx * 0.45, y0 + h * 0.52, z + dz * 0.45],
        [x + dx, y0 + h, z + dz],
      ],
      [0.36 * scale, 0.24 * scale, 0.11 * scale],
      7,
      "#6b6052",
      0.1,
    );

    for (let k = 0; k < 3; k++) {
      const ka = ang + (k - 1) * 0.58;
      const kx = x + dx * 0.75 - Math.sin(ka) * 1.35 * scale;
      const kz = z + dz * 0.75 - Math.cos(ka) * 1.35 * scale;
      const ky = y0 + h * (0.82 + k * 0.1);
      const col = k === 0 ? "#4e6e58" : k === 1 ? "#6c8c62" : "#87a36d";
      willowLeafs.push([
        kx,
        ky,
        kz,
        2.35 * scale,
        2.25 * scale,
        2.35 * scale,
        col,
        0,
        0,
        rand() * 6.28,
      ]);
    }
  }
  void lx;
  void lz;
}

/**
 * 4. Crooked Courtyard Orchard Tree (Apricot / Mulberry / Flowering Almond)
 */
export function placeOrchardTree(
  ctx: TreeBuildContext,
  x: number,
  z: number,
  scale: number,
  blossom = false,
) {
  const { bark, chinarLeafs, shrubClusters, rand } = ctx;
  const y0 = canvasGround(x, z);
  const h = 2.65 * scale;
  const bendA = rand() * Math.PI * 2;
  const bx = Math.cos(bendA) * 0.65 * scale;
  const bz = Math.sin(bendA) * 0.65 * scale;

  bark.curvedLimb(
    [
      [x, y0 - 0.3, z],
      [x + bx * 0.5, y0 + h * 0.55, z + bz * 0.5],
      [x + bx, y0 + h, z + bz],
    ],
    [0.28 * scale, 0.2 * scale, 0.12 * scale],
    7,
    "#634d42",
    0.1,
  );

  const target = blossom ? shrubClusters : chinarLeafs;
  const cols = blossom
    ? ["#d99b96", "#ebd0c8", "#f5e6dc"]
    : ["#476b4b", "#658752", "#839e5d"];

  for (let b = 0; b < 3; b++) {
    const a = bendA + b * 2.1 + (rand() - 0.5) * 0.3;
    const tx = x + bx + Math.cos(a) * 1.35 * scale;
    const tz = z + bz + Math.sin(a) * 1.35 * scale;
    const ty = y0 + h + (0.65 + (b % 2) * 0.35) * scale;
    bark.curvedLimb(
      [
        [x + bx, y0 + h - 0.15, z + bz],
        [tx, ty, tz],
      ],
      [0.13 * scale, 0.06 * scale],
      5,
      "#634d42",
      0.05,
    );
    target.push([tx, ty + 0.25 * scale, tz, 1.85 * scale, 1.35 * scale, 1.85 * scale, cols[b], 0, 0, rand() * 6.28]);
  }
  target.push([x + bx, y0 + h + 1.15 * scale, z + bz, 2.05 * scale, 1.45 * scale, 2.05 * scale, cols[2], 0, 0, rand() * 6.28]);
}
