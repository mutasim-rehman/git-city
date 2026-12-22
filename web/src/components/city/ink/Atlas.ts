import * as T from "three";

export interface AtlasRegion {
  readonly id: string;
  readonly col: number;
  readonly row: number;
  readonly cols: number;
  readonly rows: number;
  /** Physical width & height in game metres per repeat */
  readonly physicalWidthM: number;
  readonly physicalHeightM: number;
  /** Safe UV bounds inside the 8 px dilated gutter */
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
  readonly description: string;
}

export interface SignRegion extends AtlasRegion {
  readonly title: string;
  readonly subtitle: string;
  readonly trade: string;
}

export interface InkAtlasBundle {
  trim: T.Texture;
  masks: T.Texture;
  signs: T.Texture;
  leaves: T.Texture;
  decodedBytesEstimate: number;
  gutterPx: number;
  isReady: () => boolean;
  getLoadErrors: () => string[];
  ready: Promise<void>;
  languageReviewStatus: {
    englishReviewed: boolean;
    urduStatus: "pending-native-reviewer";
    note: string;
  };
  dispose: () => void;
}

const TRIM_SIZE = 2048;
const SIGNS_SIZE = 1024;
const LEAVES_SIZE = 1024;
export const INK_ATLAS_GUTTER_PX = 8;

function makeGridRegion(
  id: string,
  col: number,
  row: number,
  cols: number,
  rows: number,
  texW: number,
  texH: number,
  gutterPx: number,
  physicalWidthM: number,
  physicalHeightM: number,
  description: string,
): AtlasRegion {
  const cellW = texW / cols;
  const cellH = texH / rows;
  // WebGL flipY=true maps SVG row 0 (top) to V near 1.0
  const u0 = (col * cellW + gutterPx) / texW;
  const u1 = ((col + 1) * cellW - gutterPx) / texW;
  const v1 = 1 - (row * cellH + gutterPx) / texH;
  const v0 = 1 - ((row + 1) * cellH - gutterPx) / texH;
  return {
    id,
    col,
    row,
    cols,
    rows,
    physicalWidthM,
    physicalHeightM,
    u0,
    v0,
    u1,
    v1,
    description,
  };
}

/**
 * 16 hand-authored Kite Press surface regions on /ink/trim.png & /ink/masks.png (2048x2048).
 * Mask channels (linear, NoColorSpace):
 *   R = hand-authored AO (white = unoccluded)
 *   G = structural/mortar ink linework
 *   B = sunlit edge accent / highlight
 *   A = selective night shop/window emission
 */
export const TRIM_REGIONS = {
  brickA: makeGridRegion("brickA", 0, 0, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 4, 4, "Running bond terracotta brick A"),
  brickB: makeGridRegion("brickB", 1, 0, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 4, 4, "Weathered brick with stepped plaster repair"),
  plaster: makeGridRegion("plaster", 2, 0, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 4, 4, "Warm lime plaster wash with damp tide and fastener crack"),
  stone: makeGridRegion("stone", 3, 0, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 4, 4, "Warm cut limestone coping blocks"),
  tealShutter: makeGridRegion("tealShutter", 0, 1, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 2, 2, "Teal painted timber shutter slats"),
  jharokha: makeGridRegion("jharokha", 1, 1, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 2.4, 2.4, "Mughal arched jharokha screen with night panes"),
  awningRedGold: makeGridRegion("awningRedGold", 2, 1, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 3, 2, "Scalloped crimson-gold bazaar cloth awning"),
  awningTealCream: makeGridRegion("awningTealCream", 3, 1, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 3, 2, "Scalloped teal-cream café awning"),
  salmonPaving: makeGridRegion("salmonPaving", 0, 2, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 4, 4, "Warm salmon staggered walkway tiles"),
  asphalt: makeGridRegion("asphalt", 1, 2, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 4, 4, "Cool slate asphalt with wheel tracks, patch, drain, and ivory stripe"),
  roofTile: makeGridRegion("roofTile", 2, 2, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 4, 4, "Overlapping clay roof courses with chipped corners"),
  soffitHatch: makeGridRegion("soffitHatch", 3, 2, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 2, 2, "Deep arch soffit and balcony underside pen hatch"),
  litShop: makeGridRegion("litShop", 0, 3, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 4, 3, "Recessed timber shopfront with warm interior shelves"),
  jaliRail: makeGridRegion("jaliRail", 1, 3, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 3, 1.2, "Pierced diamond sandstone garden parapet"),
  timber: makeGridRegion("timber", 2, 3, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 2, 2, "Seasoned dark cedar planks for brackets and furniture"),
  quayStone: makeGridRegion("quayStone", 3, 3, 4, 4, TRIM_SIZE, TRIM_SIZE, INK_ATLAS_GUTTER_PX, 4, 4, "Harbor quay masonry with damp waterline tide"),
} as const satisfies Record<string, AtlasRegion>;

export type TrimRegionKey = keyof typeof TRIM_REGIONS;

/** 8 legible hand-shaped trade fascia boards on /ink/signs.png (1024x1024). */
export const SIGN_REGIONS: readonly SignRegion[] = [
  { ...makeGridRegion("sign-chai", 0, 0, 2, 4, SIGNS_SIZE, SIGNS_SIZE, INK_ATLAS_GUTTER_PX, 3.6, 1.2, "Tea stall fascia"), title: "MARGALLA CHAI", subtitle: "TEA & PARATHA", trade: "tea" },
  { ...makeGridRegion("sign-books", 1, 0, 2, 4, SIGNS_SIZE, SIGNS_SIZE, INK_ATLAS_GUTTER_PX, 3.6, 1.2, "Bookshop fascia"), title: "KITAAB GHAR", subtitle: "BOOKS & PRESS", trade: "books" },
  { ...makeGridRegion("sign-cloth", 0, 1, 2, 4, SIGNS_SIZE, SIGNS_SIZE, INK_ATLAS_GUTTER_PX, 3.6, 1.2, "Fabric shop fascia"), title: "ANARKALI SILK", subtitle: "CLOTH & TAILOR", trade: "fabric" },
  { ...makeGridRegion("sign-bakery", 1, 1, 2, 4, SIGNS_SIZE, SIGNS_SIZE, INK_ATLAS_GUTTER_PX, 3.6, 1.2, "Bakery fascia"), title: "KOHSAR BAKERY", subtitle: "FRESH NAAN & RUSK", trade: "bakery" },
  { ...makeGridRegion("sign-repair", 0, 2, 2, 4, SIGNS_SIZE, SIGNS_SIZE, INK_ATLAS_GUTTER_PX, 3.6, 1.2, "Repair fascia"), title: "RAVI MOTORS", subtitle: "CYCLE & AUTO REPAIR", trade: "repair" },
  { ...makeGridRegion("sign-cafe", 1, 2, 2, 4, SIGNS_SIZE, SIGNS_SIZE, INK_ATLAS_GUTTER_PX, 3.6, 1.2, "Café fascia"), title: "SHALIMAR CAFE", subtitle: "QAHWA & SWEETS", trade: "cafe" },
  { ...makeGridRegion("sign-optics", 0, 3, 2, 4, SIGNS_SIZE, SIGNS_SIZE, INK_ATLAS_GUTTER_PX, 3.6, 1.2, "Optics fascia"), title: "SADDAR OPTICS", subtitle: "FRAMES & WATCHES", trade: "optics" },
  { ...makeGridRegion("sign-fish", 1, 3, 2, 4, SIGNS_SIZE, SIGNS_SIZE, INK_ATLAS_GUTTER_PX, 3.6, 1.2, "Quay fishery fascia"), title: "QUAY FISHERY", subtitle: "NETS & FRESH CATCH", trade: "fish" },
];

/** 4 botanical foliage quadrants on /ink/leaves.png (1024x1024). */
export const LEAF_REGIONS = {
  broadleafSpray: makeGridRegion("broadleafSpray", 0, 0, 2, 2, LEAVES_SIZE, LEAVES_SIZE, INK_ATLAS_GUTTER_PX, 1.8, 1.8, "Broadleaf silhouetted edge spray"),
  pineBough: makeGridRegion("pineBough", 1, 0, 2, 2, LEAVES_SIZE, LEAVES_SIZE, INK_ATLAS_GUTTER_PX, 2.2, 2.2, "Deodar pine staggered drooping bough"),
  bougainvillea: makeGridRegion("bougainvillea", 0, 1, 2, 2, LEAVES_SIZE, LEAVES_SIZE, INK_ATLAS_GUTTER_PX, 2.0, 2.0, "Bougainvillea flowering vine spray"),
  canopyCluster: makeGridRegion("canopyCluster", 1, 1, 2, 2, LEAVES_SIZE, LEAVES_SIZE, INK_ATLAS_GUTTER_PX, 1.8, 1.8, "Scalloped broadleaf cluster"),
} as const satisfies Record<string, AtlasRegion>;

/**
 * Remap a BufferGeometry's unit [0,1] UVs cleanly into a safe atlas region
 * inside its 8 px dilated gutter, clamping against edge bleed.
 */
export function applyAtlasRegionUV(
  geometry: T.BufferGeometry,
  region: AtlasRegion,
  insetTexels = 1.5,
  atlasSize = TRIM_SIZE,
): T.BufferGeometry {
  const uv = geometry.attributes.uv;
  if (!uv) return geometry;
  const eps = insetTexels / atlasSize;
  const u0 = region.u0 + eps;
  const u1 = region.u1 - eps;
  const v0 = region.v0 + eps;
  const v1 = region.v1 - eps;
  for (let i = 0; i < uv.count; i++) {
    const u = T.MathUtils.clamp(uv.getX(i), 0, 1);
    const v = T.MathUtils.clamp(uv.getY(i), 0, 1);
    uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
  }
  uv.needsUpdate = true;
  return geometry;
}

/**
 * Verify all 28 regions across trim.png (2048²), signs.png (1024²), and
 * leaves.png (1024²) have strictly non-overlapping safe UV bounds and at least
 * 8 px source gutter margin on every edge (INK-04 gutter test).
 */
export function verifyAtlasGutters(): {
  ok: boolean;
  regionsChecked: number;
  minGutterPx: number;
  perSheet: Record<string, { count: number; minGutterPx: number }>;
  errors: string[];
} {
  const errors: string[] = [];
  let minGutterPx = Infinity;

  const checkGroup = (
    sheetName: string,
    regions: readonly AtlasRegion[],
    texW: number,
    texH: number,
  ) => {
    let sheetMin = Infinity;
    for (const r of regions) {
      const cellU = 1 / r.cols;
      const cellV = 1 / r.rows;
      const leftGutter = (r.u0 - r.col * cellU) * texW;
      const rightGutter = ((r.col + 1) * cellU - r.u1) * texW;
      const topGutter = (1 - r.row * cellV - r.v1) * texH;
      const botGutter = (r.v0 - (1 - (r.row + 1) * cellV)) * texH;
      const localMin = Math.min(leftGutter, rightGutter, topGutter, botGutter);
      sheetMin = Math.min(sheetMin, localMin);
      minGutterPx = Math.min(minGutterPx, localMin);
      if (localMin < INK_ATLAS_GUTTER_PX - 0.01) {
        errors.push(`${sheetName}/${r.id}: gutter ${localMin.toFixed(2)}px < ${INK_ATLAS_GUTTER_PX}px`);
      }
      if (r.u0 >= r.u1 || r.v0 >= r.v1) {
        errors.push(`${sheetName}/${r.id}: inverted UV bounds`);
      }
    }
    return { count: regions.length, minGutterPx: Number(sheetMin.toFixed(2)) };
  };

  const perSheet = {
    "trim+masks": checkGroup("trim+masks", Object.values(TRIM_REGIONS), TRIM_SIZE, TRIM_SIZE),
    signs: checkGroup("signs", SIGN_REGIONS, SIGNS_SIZE, SIGNS_SIZE),
    leaves: checkGroup("leaves", Object.values(LEAF_REGIONS), LEAVES_SIZE, LEAVES_SIZE),
  };

  return {
    ok: errors.length === 0,
    regionsChecked:
      perSheet["trim+masks"].count + perSheet.signs.count + perSheet.leaves.count,
    minGutterPx: Number(minGutterPx.toFixed(2)),
    perSheet,
    errors,
  };
}

function configureTexture(
  tex: T.Texture,
  colorSpace: T.ColorSpace,
  anisotropy: number,
): T.Texture {
  tex.colorSpace = colorSpace;
  tex.wrapS = T.ClampToEdgeWrapping;
  tex.wrapT = T.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = Math.min(8, anisotropy);
  // Note: Do NOT set tex.needsUpdate = true before TextureLoader's onload callback fires,
  // or Three.js attempts to upload an empty image and logs WebGL warnings.
  return tex;
}

/**
 * Load all four runtime Ink atlases with exact color-space discipline:
 * - trim.png, signs.png, leaves.png -> SRGBColorSpace
 * - masks.png -> NoColorSpace (linear data RGBA)
 */
export function loadInkAtlases(maxAnisotropy = 8): InkAtlasBundle {
  const loader = new T.TextureLoader();
  let loadedCount = 0;
  const loadErrors: string[] = [];
  let resolveReady!: () => void;
  const ready = new Promise<void>((res) => {
    resolveReady = res;
  });

  const markDone = (url: string, failed = false) => {
    if (failed) loadErrors.push(url);
    loadedCount++;
    if (loadedCount >= 4) resolveReady();
  };

  const loadTracked = (url: string, colorSpace: T.ColorSpace) =>
    configureTexture(
      loader.load(
        url,
        (t) => {
          t.needsUpdate = true;
          markDone(url, false);
        },
        undefined,
        () => markDone(url, true),
      ),
      colorSpace,
      maxAnisotropy,
    );

  const trim = loadTracked("/ink/trim.png", T.SRGBColorSpace);
  const masks = loadTracked("/ink/masks.png", T.NoColorSpace);
  const signs = loadTracked("/ink/signs.png", T.SRGBColorSpace);
  const leaves = loadTracked("/ink/leaves.png", T.SRGBColorSpace);

  // RGBA8 with full mip chain (~1.333x base): 2x 2048^2 + 2x 1024^2
  const mipFactor = 4 / 3;
  const decodedBytesEstimate = Math.round(
    (2 * (TRIM_SIZE * TRIM_SIZE * 4) +
      SIGNS_SIZE * SIGNS_SIZE * 4 +
      LEAVES_SIZE * LEAVES_SIZE * 4) *
      mipFactor,
  );

  return {
    trim,
    masks,
    signs,
    leaves,
    decodedBytesEstimate,
    gutterPx: INK_ATLAS_GUTTER_PX,
    isReady: () => loadedCount >= 4 && loadErrors.length === 0,
    getLoadErrors: () => [...loadErrors],
    ready,
    languageReviewStatus: {
      englishReviewed: true,
      urduStatus: "pending-native-reviewer",
      note: "Short verified English trade fascias and painted trade emblems authored; Urdu shaping/RTL held until fluent native typography sign-off per 05-ASSET-GRAMMAR and 10-DECISION-LOG.",
    },
    dispose() {
      trim.dispose();
      masks.dispose();
      signs.dispose();
      leaves.dispose();
    },
  };
}
