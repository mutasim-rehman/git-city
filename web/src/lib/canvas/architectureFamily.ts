import type { PositionedBuilding } from "@/lib/types";
import { canvasGround } from "./canvasTerrain";
import {
  type ColliderItem,
  GeoBatch,
  type InstPart,
  SignBatch,
  WindowBatch,
} from "./geoBatch";

/**
 * NORTHSTAR — Project Canvas Modular Architectural Asset Family
 *
 * Replaces repeated single-box houses with multi-mass Arcane × Ghibli × Pakistani
 * foothill heritage buildings featuring:
 *  - Asymmetric multi-wing massing (L-plan courtyards, corner turrets, verandas, dormers, lean-to sheds)
 *  - Recessed 3D shadowed entrance vestibules with stone steps & carved wood doors
 *  - Recessed multi-pane & cusped-arch Pakistani jharokha windows (never flat yellow stickers!)
 *  - Overhanging weathered slate & terracotta roofs with exposed rafter tails & chimneys
 *  - Carved deodar timber balconies, mashrabiya transoms, catenary cloth awnings, and Urdu/English signs
 */

export type BuildingArchetype =
  | "chai_dhaba"
  | "courtyard_haveli"
  | "arcane_guild"
  | "bazaar_shop"
  | "hillside_cottage"
  | "watermill";

export interface BuildingConfig {
  archetype: BuildingArchetype;
  x: number;
  z: number;
  yaw: number;
  w: number;
  d: number;
  floors: number;
  wallCol: string;
  secondaryWallCol?: string;
  roofCol: string;
  trimCol: string;
  awningCol?: string;
  signIdx?: number;
  hangingSign?: boolean;
  label: string;
  devIdx?: number;
}

export interface ArchBuildContext {
  plaster: GeoBatch;
  timber: GeoBatch;
  shingles: GeoBatch;
  stone: GeoBatch;
  cobble: GeoBatch;
  accent: GeoBatch;
  glow: GeoBatch;
  windows: WindowBatch;
  signs: SignBatch;
  shrubClusters: InstPart[];
  lanternOrbs: InstPart[];
  warmLights: Array<[number, number, number, string, number]>;
  colliders: ColliderItem[];
  sourceDevelopers: PositionedBuilding[];
  developerBuildings: PositionedBuilding[];
  rand: () => number;
}

function makeLocalTransform(ax: number, ay: number, az: number, yaw: number) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return (lx: number, ly: number, lz: number): [number, number, number] => [
    ax + lx * c + lz * s,
    ay + ly,
    az - lx * s + lz * c,
  ];
}

/**
 * Places a deeply framed 3D architectural window (projecting stone/wood sill,
 * carved lintel hood, recessed dark timber casing, painted multi-pane interior
 * glass quad, optional angled side shutters, and optional terracotta planter).
 */
function addFramedWindow(
  ctx: ArchBuildContext,
  pt: (lx: number, ly: number, lz: number) => [number, number, number],
  lx: number,
  ly: number,
  lz: number,
  faceYaw: number,
  w: number,
  h: number,
  trimCol: string,
  panelKind: 0 | 1 | 2 | 3,
  opts?: { shutters?: boolean; planter?: boolean; lintelStone?: boolean },
) {
  const { timber, stone, windows, shrubClusters } = ctx;
  const c = Math.cos(faceYaw);
  const s = Math.sin(faceYaw);
  const [wx, wy, wz] = pt(lx, ly, lz);

  // Outer timber casing & recessed frame reveal
  timber.box(wx, wy, wz, w + 0.24, h + 0.22, 0.22, "#422f26", 0, faceYaw);
  // Projecting sill & carved upper weather hood
  const sillBatch = opts?.lintelStone ? stone : timber;
  const sillCol = opts?.lintelStone ? "#b5ab99" : "#593f31";
  sillBatch.box(wx + s * 0.08, wy - h * 0.5 - 0.1, wz + c * 0.08, w + 0.44, 0.15, 0.34, sillCol, 0, faceYaw);
  sillBatch.box(wx + s * 0.1, wy + h * 0.5 + 0.13, wz + c * 0.1, w + 0.5, 0.18, 0.38, sillCol, 0, faceYaw);

  // Painted interior glass pane tucked flush inside frame
  windows.addPane(wx + s * 0.118, wy, wz + c * 0.118, w - 0.04, h - 0.04, faceYaw, panelKind);

  // Weathered painted wooden shutters swung slightly ajar
  if (opts?.shutters) {
    const sw = Math.max(0.32, w * 0.34);
    for (const side of [-1, 1]) {
      const shYaw = faceYaw + side * 0.22;
      const offX = lx + side * (w * 0.5 + sw * 0.46);
      const [sx, sy, sz] = pt(offX, ly, lz + 0.12);
      timber.box(sx, sy, sz, sw, h - 0.04, 0.08, trimCol, 0, shYaw);
    }
  }

  // Terracotta / carved wood flower box with trailing olive greenery & marigold/bougainvillea blooms
  if (opts?.planter) {
    const [px, py, pz] = pt(lx, ly - h * 0.5 - 0.24, lz + 0.22);
    timber.box(px, py, pz, w + 0.22, 0.26, 0.34, "#704936", 0, faceYaw);
    shrubClusters.push([
      px + s * 0.06,
      py + 0.24,
      pz + c * 0.06,
      w * 0.72,
      0.48,
      0.55,
      (Math.abs(Math.round(lx * 7)) % 2 === 0) ? "#c95b6b" : "#d99a3d",
      0,
      0,
      faceYaw,
    ]);
  }
}

/**
 * Places a 3D recessed entrance alcove (shadowed stone/timber vestibule reveal,
 * stepped stone threshold, panelled double timber door, transom window & warm lantern).
 */
function addRecessedEntrance(
  ctx: ArchBuildContext,
  pt: (lx: number, ly: number, lz: number) => [number, number, number],
  lx: number,
  lzFront: number,
  yaw: number,
  doorW: number,
  doorH: number,
  trimCol: string,
  arched = false,
) {
  const { stone, timber, accent, windows, lanternOrbs } = ctx;
  // Stepped threshold stones leading up to doorway
  for (let st = 0; st < 3; st++) {
    const [sx, sy, sz] = pt(lx, 0.11 + st * 0.13, lzFront + 0.78 - st * 0.26);
    stone.box(sx, sy, sz, doorW + 0.9 - st * 0.18, 0.18, 0.38, "#aba08e", 0, yaw);
  }
  // Deep recessed vestibule surround (jamb piers + deep shadowed back door leaf)
  for (const side of [-1, 1]) {
    const [jx, jy, jz] = pt(lx + side * (doorW * 0.5 + 0.18), 0.38 + doorH * 0.5, lzFront + 0.14);
    (arched ? stone : timber).box(jx, jy, jz, 0.34, doorH + 0.2, 0.42, arched ? "#9e9484" : "#4a3429", 0, yaw);
  }
  if (arched) {
    const [ax, ay, az] = pt(lx, 0.38 + doorH - 0.35, lzFront + 0.16);
    stone.stoneArch(ax, ay, az, doorW + 0.05, 0.52, 0.28, 0.46, 7, "#a89d8b", yaw);
  } else {
    const [hx, hy, hz] = pt(lx, 0.38 + doorH + 0.14, lzFront + 0.18);
    timber.box(hx, hy, hz, doorW + 0.85, 0.26, 0.48, "#453025", 0, yaw);
  }
  // Recessed dark vestibule shadow box + carved timber door inset
  const [vx, vy, vz] = pt(lx, 0.38 + doorH * 0.5, lzFront - 0.04);
  accent.box(vx, vy, vz, doorW + 0.04, doorH, 0.28, "#261e21", 0, yaw);
  const [dx, dy, dz] = pt(lx, 0.38 + doorH * 0.44, lzFront - 0.12);
  timber.box(dx, dy, dz, doorW - 0.12, doorH * 0.84, 0.14, trimCol, 0, yaw);
  // Warm lit transom window above door leaf
  const [tx, ty, tz] = pt(lx, 0.38 + doorH * 0.88, lzFront + 0.04);
  windows.addPane(tx, ty, tz, doorW - 0.2, doorH * 0.2, yaw, 1);

  // Wrought-iron bracket & warm brass entrance lantern
  const [bx, by, bz] = pt(lx + doorW * 0.5 + 0.45, 0.38 + doorH * 0.82, lzFront + 0.36);
  accent.box(bx, by + 0.18, bz, 0.1, 0.08, 0.42, "#2b282e", 0, yaw);
  lanternOrbs.push([bx, by, bz, 0.26, 0.34, 0.26, "#f5c776"]);
}

/**
 * Projecting Pakistani carved deodar timber Jharokha (oriel bay window) on corbels
 */
function addJharokhaBay(
  ctx: ArchBuildContext,
  pt: (lx: number, ly: number, lz: number) => [number, number, number],
  lx: number,
  ly: number,
  lzFront: number,
  yaw: number,
  trimCol: string,
  roofCol: string,
) {
  const { timber, shingles, windows } = ctx;
  const bayW = 2.55;
  const bayH = 2.45;
  const bayD = 0.92;
  // Curved corbel timber brackets supporting bay
  for (const bx of [-0.88, 0, 0.88]) {
    const [cx, cy, cz] = pt(lx + bx, ly - bayH * 0.5 - 0.28, lzFront + bayD * 0.42);
    timber.box(cx, cy, cz, 0.18, 0.52, bayD * 0.85, "#453025", 0.38, yaw);
  }
  // Carved deodar bay box
  const [jx, jy, jz] = pt(lx, ly, lzFront + bayD * 0.48);
  timber.box(jx, jy, jz, bayW, bayH, bayD, trimCol, 0, yaw);
  timber.box(jx, jy - bayH * 0.36, jz, bayW + 0.12, 0.55, bayD + 0.1, "#4a3328", 0, yaw);
  // Front & side cusped-arch jharokha lattice windows
  const [fwx, fwy, fwz] = pt(lx, ly + 0.18, lzFront + bayD + 0.02);
  windows.addPane(fwx, fwy, fwz, bayW - 0.44, 1.48, yaw, 1);
  // Mini overhanging pitched jharokha hood roof
  const [rx, ry, rz] = pt(lx, ly + bayH * 0.5 + 0.05, lzFront + bayD * 0.52);
  shingles.pitchedRoof(rx, ry, rz, bayW + 0.72, 0.85, bayD + 0.65, roofCol, yaw, { swoop: 0.28 });
}

/**
 * Draped cloth bazaar awning on slender iron/bamboo poles with catenary sag
 */
function addDrapedAwning(
  ctx: ArchBuildContext,
  pt: (lx: number, ly: number, lz: number) => [number, number, number],
  lx: number,
  ly: number,
  lzFront: number,
  yaw: number,
  w: number,
  proj: number,
  colA: string,
  colB = "#efe3cb",
) {
  const { accent, timber } = ctx;
  const panels = Math.max(4, Math.round(w / 0.85));
  const pw = w / panels;
  for (let i = 0; i < panels; i++) {
    const pxLocal = lx - w * 0.5 + (i + 0.5) * pw;
    const col = i % 2 === 0 ? colA : colB;
    // Upper + lower catenary cloth slope
    const [u1x, u1y, u1z] = pt(pxLocal, ly - 0.14, lzFront + proj * 0.28);
    accent.box(u1x, u1y, u1z, pw + 0.01, 0.06, proj * 0.58, col, 0.34, yaw);
    const [u2x, u2y, u2z] = pt(pxLocal, ly - 0.42, lzFront + proj * 0.76);
    accent.box(u2x, u2y, u2z, pw + 0.01, 0.06, proj * 0.52, col, 0.22, yaw);
    // Soft hanging cloth valance tab
    const [vx, vy, vz] = pt(pxLocal, ly - 0.64, lzFront + proj + 0.01);
    accent.box(vx, vy, vz, pw - 0.04, 0.26, 0.05, col, 0, yaw);
  }
  // Slender front support poles
  for (const side of [-1, 1]) {
    const [sx, sy, sz] = pt(lx + side * (w * 0.46), (ly - 0.55) * 0.5 + 0.15, lzFront + proj - 0.08);
    timber.cyl(sx, sy, sz, 0.055, 0.065, ly - 0.45, 6, "#3b2c24");
  }
}

/** Traditional Pakistani woven Charpai daybed with wooden legs & bolster pillow */
export function addCharpai(
  ctx: { timber: GeoBatch; accent: GeoBatch },
  x: number,
  y: number,
  z: number,
  yaw: number,
  weaveCol = "#d9c6a5",
  bolsterCol = "#a83e36",
) {
  const pt = makeLocalTransform(x, y, z, yaw);
  const w = 1.92;
  const d = 1.08;
  ctx.accent.box(...pt(0, 0.46, 0), w - 0.14, 0.08, d - 0.14, weaveCol, 0, yaw);
  for (const sz of [-d * 0.5, d * 0.5]) {
    ctx.timber.box(...pt(0, 0.47, sz), w, 0.1, 0.1, "#5c3f2f", 0, yaw);
  }
  for (const sx of [-w * 0.5, w * 0.5]) {
    ctx.timber.box(...pt(sx, 0.47, 0), 0.1, 0.1, d, "#5c3f2f", 0, yaw);
    for (const sz of [-d * 0.5, d * 0.5]) {
      ctx.timber.cyl(...pt(sx, 0.31, sz), 0.065, 0.055, 0.62, 6, "#543829");
    }
  }
  // Cylindrical bolster cushion
  ctx.accent.cyl(...pt(-w * 0.34, 0.58, 0), 0.13, 0.13, d * 0.78, 8, bolsterCol, Math.PI * 0.5, yaw);
}

/**
 * Master multi-mass heritage building composer.
 */
export function composeVillageBuilding(ctx: ArchBuildContext, cfg: BuildingConfig): {
  waterwheelAnchor?: [number, number, number, number];
} {
  const {
    archetype,
    x,
    z,
    yaw,
    w,
    d,
    floors,
    wallCol,
    secondaryWallCol = "#dfd5c3",
    roofCol,
    trimCol,
    awningCol,
    signIdx,
    hangingSign,
    label,
    devIdx,
  } = cfg;
  const {
    plaster,
    timber,
    shingles,
    stone,
    cobble,
    accent,
    signs,
    lanternOrbs,
    warmLights,
    colliders,
    sourceDevelopers,
    developerBuildings,
  } = ctx;

  const baseY = canvasGround(x, z);
  const pt = makeLocalTransform(x, baseY, z, yaw);
  const floorH = 3.35;
  const totalH = floors * floorH;

  // 1. Grounded stone foundation plinth + flagstone lot apron (eliminates floating on raw grass!)
  stone.box(...pt(0, -0.75, 0), w + 0.68, 2.35, d + 0.68, "#8f877b", 0, yaw, 0, 0.38);
  const apronExtraFront = archetype === "chai_dhaba" ? 3.8 : archetype === "bazaar_shop" ? 2.6 : 1.9;
  cobble.box(
    ...pt(0, -0.18, apronExtraFront * 0.42),
    w + 2.4,
    0.58,
    d + 1.4 + apronExtraFront,
    "#b8aa93",
    0,
    yaw,
    0,
    0.34,
  );

  // 2. Primary ground story with weathered corner stone quoins & deodar timber posts
  const gCenterY = 0.42 + floorH * 0.5;
  plaster.box(...pt(0, gCenterY, 0), w, floorH, d, wallCol, 0, yaw, 0, 0.24);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      // Stepped corner stone quoins (Arcane masonry craft)
      for (let q = 0; q < 4; q++) {
        const qw = q % 2 === 0 ? 0.52 : 0.38;
        stone.box(
          ...pt(sx * (w * 0.5 - qw * 0.42), 0.72 + q * 0.78, sz * (d * 0.5 - qw * 0.42)),
          qw + 0.08,
          0.62,
          qw + 0.08,
          "#9c9283",
          0,
          yaw,
        );
      }
    }
  }
  // Horizontal timber tie-course beam (kat-ki-kuni Himalayan joinery)
  timber.box(...pt(0, 0.42 + floorH, 0), w + 0.28, 0.26, d + 0.28, "#4c362a", 0, yaw);

  // Ground entrance & front windows
  const doorOffset = archetype === "bazaar_shop" ? -w * 0.26 : archetype === "arcane_guild" ? -w * 0.18 : 0;
  addRecessedEntrance(
    ctx,
    pt,
    doorOffset,
    d * 0.5,
    yaw,
    archetype === "arcane_guild" ? 1.85 : 1.45,
    2.45,
    trimCol,
    archetype === "arcane_guild" || archetype === "courtyard_haveli",
  );

  if (archetype === "bazaar_shop" || archetype === "chai_dhaba") {
    // Deep recessed ground-floor shop display window + counter with goods!
    const shopX = archetype === "chai_dhaba" ? w * 0.26 : w * 0.2;
    const shopW = Math.min(3.5, w * 0.44);
    addFramedWindow(ctx, pt, shopX, 2.02, d * 0.5, yaw, shopW, 1.78, trimCol, 2, { lintelStone: true });
    // Wooden display counter shelf + spice sacks / clay pots outside
    timber.box(...pt(shopX, 0.86, d * 0.5 + 0.55), shopW + 0.2, 0.78, 0.72, "#634432", 0, yaw);
    const sackCols = ["#b85239", "#d49c3d", "#4f756b", "#c97b4b"];
    for (let s = 0; s < 3; s++) {
      accent.cyl(
        ...pt(shopX - shopW * 0.3 + s * (shopW * 0.3), 1.42, d * 0.5 + 0.54),
        0.24,
        0.28,
        0.42,
        8,
        sackCols[(s + Math.abs(Math.round(x))) % 4],
      );
    }
  } else {
    for (const side of [-1, 1]) {
      if (Math.abs(side * w * 0.3 - doorOffset) < 1.55) continue;
      addFramedWindow(ctx, pt, side * w * 0.31, 2.05, d * 0.5, yaw, 1.38, 1.52, trimCol, 3, {
        shutters: true,
        planter: true,
      });
    }
  }
  // Side ground windows so buildings look complete from every 360-degree gameplay angle!
  for (const side of [-1, 1]) {
    addFramedWindow(
      ctx,
      pt,
      side * (w * 0.5),
      2.08,
      0,
      yaw + side * Math.PI * 0.5,
      1.35,
      1.48,
      trimCol,
      3,
      { shutters: true },
    );
  }

  // 3. Cantilevered Upper Stories with Varied Articulation
  for (let f = 1; f < floors; f++) {
    const cantFront = archetype === "bazaar_shop" || archetype === "courtyard_haveli" ? 0.52 : 0.25;
    const uw = w + (f === 1 ? 0.38 : 0.2);
    const ud = d + cantFront;
    const fy = 0.42 + f * floorH + floorH * 0.5;
    const zShift = cantFront * 0.35;

    plaster.box(...pt(0, fy, zShift), uw, floorH, ud, f % 2 === 1 ? secondaryWallCol : wallCol, 0, yaw, 0, 0.24);
    // Curved corbel brackets supporting front cantilever
    if (cantFront > 0.3) {
      const nBr = Math.max(3, Math.round(uw / 2.4));
      for (let bi = 0; bi < nBr; bi++) {
        const bx = ((bi / (nBr - 1)) - 0.5) * (uw - 1.1);
        timber.box(...pt(bx, 0.42 + f * floorH - 0.2, d * 0.5 + 0.22), 0.2, 0.48, 0.62, "#4a3328", 0.35, yaw);
      }
    }

    // Upper facade: either projecting carved Jharokha bay + side casements, or timber balcony!
    const hasJharokha =
      f === 1 && (archetype === "courtyard_haveli" || (archetype === "bazaar_shop" && Math.round(Math.abs(x)) % 2 === 0));

    if (hasJharokha) {
      addJharokhaBay(ctx, pt, 0, fy + 0.08, zShift + ud * 0.5, yaw, trimCol, roofCol);
      if (uw > 8.2) {
        for (const side of [-1, 1]) {
          addFramedWindow(ctx, pt, side * (uw * 0.34), fy + 0.1, zShift + ud * 0.5, yaw, 1.25, 1.55, trimCol, 0, {
            shutters: true,
          });
        }
      }
    } else {
      const winCount = Math.max(2, Math.floor(uw / 3.3));
      for (let wi = 0; wi < winCount; wi++) {
        const wxL = ((wi + 0.5) / winCount - 0.5) * (uw - 1.8);
        addFramedWindow(ctx, pt, wxL, fy + 0.12, zShift + ud * 0.5, yaw, 1.36, 1.62, trimCol, f === 1 ? 1 : 0, {
          shutters: true,
          planter: f === 1 && wi % 2 === 0,
        });
      }
      // Carved wooden upper balcony on story 1
      if (f === 1 && (archetype === "bazaar_shop" || archetype === "chai_dhaba")) {
        const balY = 0.42 + floorH + 0.08;
        const balW = uw * 0.76;
        timber.box(...pt(0, balY, zShift + ud * 0.5 + 0.58), balW, 0.2, 1.18, "#5e4131", 0, yaw);
        timber.box(...pt(0, balY + 0.92, zShift + ud * 0.5 + 1.12), balW, 0.13, 0.13, "#453025", 0, yaw);
        const posts = Math.max(4, Math.round(balW / 1.1));
        for (let pi = 0; pi <= posts; pi++) {
          const pxL = ((pi / posts) - 0.5) * (balW - 0.16);
          timber.box(...pt(pxL, balY + 0.48, zShift + ud * 0.5 + 1.12), 0.11, 0.86, 0.11, trimCol, 0, yaw);
        }
        // Handwoven Pakistani shawl / carpet draped colorfully over upper wooden balcony rail
        const rugCols = ["#9e383b", "#2a696b", "#c48435", "#6e3854"];
        accent.box(
          ...pt(balW * 0.22, balY + 0.62, zShift + ud * 0.5 + 1.18),
          1.25,
          0.68,
          0.09,
          rugCols[Math.abs(Math.round(x)) % 4],
          0,
          yaw,
        );
      }
    }

    // Side & rear upper windows so no wall is ever blank!
    for (const side of [-1, 1]) {
      addFramedWindow(
        ctx,
        pt,
        side * (uw * 0.5),
        fy + 0.12,
        zShift,
        yaw + side * Math.PI * 0.5,
        1.28,
        1.48,
        trimCol,
        0,
        { shutters: true },
      );
    }
    addFramedWindow(ctx, pt, 0, fy + 0.12, zShift - ud * 0.5, yaw + Math.PI, 1.38, 1.48, trimCol, 0, {
      shutters: true,
    });
  }

  // 4. Primary Asymmetric Roof, Exposed Rafter Tails, Ridge Crest & Weathered Stone Chimney
  const roofY = 0.42 + totalH;
  const roofW = w + 1.95;
  const roofD = d + 2.05;
  const roofH = archetype === "bazaar_shop" ? 2.15 + (Math.abs(Math.round(x)) % 3) * 0.45 : Math.max(2.35, w * 0.31);
  const ridgeOff = archetype === "hillside_cottage" ? 0.16 : archetype === "bazaar_shop" ? -0.1 : 0;

  shingles.pitchedRoof(...pt(0, roofY, 0.12), roofW, roofH, roofD, roofCol, yaw, {
    swoop: 0.24,
    ridgeOffset: ridgeOff,
    ridgeSag: 0.16,
  });
  // Dark ridge beam, carved gable kingpost & collar-tie timber joinery, and overhanging rafters
  const ridgeWorldX = ridgeOff * roofW * 0.5;
  timber.box(...pt(ridgeWorldX, roofY + roofH + 0.04, 0.12), 0.34, 0.32, roofD + 0.45, "#3b2922", 0, yaw);
  for (const gzSide of [-1, 1]) {
    const gzL = 0.12 + gzSide * (roofD * 0.5 - 0.22);
    // Collar tie beam + vertical carved kingpost finial on gable faces (Arcane / Himalayan timber craft!)
    timber.box(...pt(ridgeWorldX * 0.4, roofY + roofH * 0.42, gzL), roofW * 0.52, 0.2, 0.22, "#453025", 0, yaw);
    timber.box(...pt(ridgeWorldX, roofY + roofH * 0.72, gzL), 0.22, roofH * 0.78, 0.24, "#3b2922", 0, yaw);
  }
  for (let rf = -3; rf <= 3; rf++) {
    const rzL = (rf / 3) * (d * 0.44);
    for (const side of [-1, 1]) {
      timber.box(...pt(side * (roofW * 0.46), roofY - 0.14, rzL), 0.65, 0.14, 0.16, "#422e24", 0, yaw);
    }
  }
  // Stone chimney with terracotta flue pots
  const chX = -w * 0.28;
  const chZ = -d * 0.22;
  stone.box(...pt(chX, roofY + roofH * 0.62, chZ), 1.08, 2.65, 1.08, "#94897a", 0, yaw);
  stone.box(...pt(chX, roofY + roofH * 0.62 + 1.38, chZ), 1.34, 0.22, 1.34, "#594b45", 0, yaw);
  accent.cyl(...pt(chX - 0.22, roofY + roofH * 0.62 + 1.72, chZ), 0.14, 0.17, 0.55, 8, "#a65c46");
  accent.cyl(...pt(chX + 0.22, roofY + roofH * 0.62 + 1.66, chZ), 0.14, 0.17, 0.45, 8, "#94503d");

  // 5. Archetype-Specific Multi-Mass Secondary Wings & Cultural Details!
  let waterwheelAnchor: [number, number, number, number] | undefined;

  if (archetype === "chai_dhaba") {
    // Deep pillared front Chai Veranda + charpais + steaming brick tea samovar hearth!
    const verD = 3.1;
    const verW = w + 0.8;
    const verZ = d * 0.5 + verD * 0.5;
    shingles.pitchedRoof(...pt(0, 3.65, verZ), verW + 0.6, 1.15, verD + 0.5, roofCol, yaw, {
      singleSlope: true,
      swoop: 0.2,
    });
    const cols = 4;
    for (let ci = 0; ci < cols; ci++) {
      const cxL = ((ci / (cols - 1)) - 0.5) * (verW - 0.5);
      timber.cyl(...pt(cxL, 1.92, d * 0.5 + verD - 0.15), 0.13, 0.15, 3.1, 8, "#4c3529");
      // Carved capital bracket
      timber.box(...pt(cxL, 3.38, d * 0.5 + verD - 0.15), 0.68, 0.2, 0.24, trimCol, 0, yaw);
    }
    // Two woven Charpais under the veranda + brass samovar hearth
    addCharpai({ timber, accent }, ...pt(-verW * 0.26, 0.1, d * 0.5 + 1.65), yaw + 0.04, "#dfd0b4", "#9e3b33");
    addCharpai({ timber, accent }, ...pt(verW * 0.26, 0.1, d * 0.5 + 1.7), yaw - 0.05, "#dfd0b4", "#2e6965");
    stone.box(...pt(verW * 0.42, 0.68, d * 0.5 + 0.72), 1.15, 0.95, 0.95, "#9c624c", 0, yaw);
    accent.cyl(...pt(verW * 0.42, 1.42, d * 0.5 + 0.72), 0.22, 0.28, 0.62, 10, "#d49b4b"); // gleaming brass samovar!
    for (let li = -1; li <= 1; li++) {
      lanternOrbs.push([...pt(li * 2.4, 3.18, d * 0.5 + verD - 0.2), 0.32, 0.38, 0.32, "#f7c974"]);
    }
    warmLights.push([...pt(0, 3.1, d * 0.5 + 1.8), "#ffbe6b", 22]);
  } else if (archetype === "courtyard_haveli") {
    // Perpendicular L-wing + low stone courtyard parapet enclosing a private garden court!
    const wingW = 4.4;
    const wingD = 4.8;
    const wxL = w * 0.5 + wingW * 0.42;
    const wzL = d * 0.22;
    stone.box(...pt(wxL, -0.5, wzL), wingW + 0.4, 1.8, wingD + 0.4, "#8f877b", 0, yaw);
    plaster.box(...pt(wxL, 0.42 + floorH * 0.48, wzL), wingW, floorH * 0.96, wingD, secondaryWallCol, 0, yaw);
    shingles.pitchedRoof(
      ...pt(wxL, 0.42 + floorH * 0.96, wzL),
      wingD + 1.3,
      1.85,
      wingW + 1.4,
      roofCol,
      yaw + Math.PI * 0.5,
      { swoop: 0.22 },
    );
    addFramedWindow(ctx, pt, wxL, 2.0, wzL + wingD * 0.5, yaw, 1.32, 1.45, trimCol, 1, {
      shutters: true,
      planter: true,
    });
  } else if (archetype === "arcane_guild") {
    // Chamfered Arcane-style corner clock/lantern tower rising 1.5 stories above main roof!
    const turR = 2.15;
    const turH = totalH + 4.4;
    const txL = w * 0.5 - 0.35;
    const tzL = d * 0.5 - 0.35;
    stone.cyl(...pt(txL, 1.4, tzL), turR * 1.04, turR * 1.12, 3.8, 8, "#8c857b", 0, yaw);
    plaster.cyl(...pt(txL, 0.42 + turH * 0.5, tzL), turR * 0.95, turR, turH, 8, secondaryWallCol, 0, yaw);
    timber.cyl(...pt(txL, 0.42 + turH - 0.65, tzL), turR * 1.08, turR * 1.04, 1.35, 8, "#4c362a", 0, yaw);
    // Illuminated belfry lantern slits + steep tiered octagonal slate spire
    for (let a = 0; a < 4; a++) {
      const ang = yaw + a * Math.PI * 0.5;
      const [lwx, lwy, lwz] = pt(txL + Math.sin(a * 1.57) * (turR + 0.04), 0.42 + turH - 0.65, tzL + Math.cos(a * 1.57) * (turR + 0.04));
      ctx.windows.addPane(lwx, lwy, lwz, 0.82, 1.05, ang, 1);
    }
    shingles.cyl(...pt(txL, 0.42 + turH + 1.55, tzL), 0.14, turR * 1.38, 3.1, 8, roofCol, 0, yaw);
    accent.cyl(...pt(txL, 0.42 + turH + 3.45, tzL), 0.04, 0.12, 0.9, 6, "#c9964c");
    warmLights.push([...pt(txL, 0.42 + turH - 0.5, tzL), "#ffca75", 24]);
  } else if (archetype === "hillside_cottage") {
    // Off-center roof dormer + side lean-to timber woodshed stacked with split deodar logs!
    const dmX = w * 0.18;
    plaster.box(...pt(dmX, roofY + 0.95, d * 0.26), 2.15, 1.65, 2.2, wallCol, 0, yaw);
    shingles.pitchedRoof(...pt(dmX, roofY + 1.75, d * 0.28), 2.75, 1.05, 2.6, roofCol, yaw, { swoop: 0.18 });
    addFramedWindow(ctx, pt, dmX, roofY + 0.98, d * 0.26 + 1.1, yaw, 1.05, 1.1, trimCol, 3);

    // Side lean-to woodshed & stacked firewood
    const shX = -w * 0.5 - 1.15;
    shingles.pitchedRoof(
      ...pt(shX, 2.45, -0.2),
      d * 0.65,
      0.85,
      2.4,
      roofCol,
      yaw - Math.PI * 0.5,
      { singleSlope: true },
    );
    for (const sz of [-d * 0.26, d * 0.18]) {
      timber.cyl(...pt(shX - 0.85, 1.25, sz), 0.1, 0.11, 2.2, 6, "#4a3428");
    }
    for (let row = 0; row < 4; row++) {
      for (let colI = 0; colI < 5; colI++) {
        timber.cyl(
          ...pt(shX - 0.35, 0.48 + row * 0.25, -0.8 + colI * 0.32 + (row % 2) * 0.14),
          0.12,
          0.13,
          0.85,
          6,
          row % 2 === 0 ? "#7a573e" : "#664732",
          0,
          yaw,
          Math.PI * 0.5,
        );
      }
    }
  } else if (archetype === "watermill") {
    // Timber millrace flume & anchor point for animated wooden waterwheel on the stream side (-Z local)
    const wheelPos = pt(0, -0.15, -d * 0.5 - 0.68);
    waterwheelAnchor = [wheelPos[0], wheelPos[1], wheelPos[2], yaw];
    // Elevated timber flume chute feeding water over the wheel
    timber.box(...pt(-2.8, 2.15, -d * 0.5 - 0.68), 4.8, 0.45, 0.92, "#5c4030", 0, yaw, -0.06);
    for (const fx of [-4.6, -2.4]) {
      timber.cyl(...pt(fx, 0.6, -d * 0.5 - 0.68), 0.12, 0.14, 3.2, 6, "#473125");
    }
  }

  // 6. Draped cloth awning & heritage Pakistani Urdu/English signboards
  if (awningCol && archetype !== "chai_dhaba") {
    addDrapedAwning(ctx, pt, 0, 3.38, d * 0.5, yaw, w * 0.84, 1.85, awningCol);
    lanternOrbs.push([...pt(-w * 0.34, 2.75, d * 0.5 + 1.55), 0.25, 0.3, 0.25, "#f7c772"]);
    lanternOrbs.push([...pt(w * 0.34, 2.75, d * 0.5 + 1.55), 0.25, 0.3, 0.25, "#eb885e"]);
  }

  if (signIdx !== undefined) {
    // Mount front heritage signboard clearly visible on balcony fascia or shop lintel (never hidden behind balcony!)
    const hasFrontBalcony = floors >= 2 && (archetype === "bazaar_shop" || archetype === "chai_dhaba");
    const signZ = archetype === "chai_dhaba" ? d * 0.5 + 3.12 : hasFrontBalcony ? d * 0.5 + 1.38 : d * 0.5 + 0.26;
    const signY = archetype === "chai_dhaba" ? 3.55 : hasFrontBalcony ? 3.92 : 3.68;
    const [sgx, sgy, sgz] = pt(0, signY, signZ);
    timber.box(sgx, sgy, sgz, Math.min(3.4, w * 0.46) + 0.16, 1.32, 0.08, "#3b2922", 0, yaw);
    signs.addSign(sgx, sgy, sgz, Math.min(3.3, w * 0.45), 1.22, yaw, signIdx, true);

    if (hangingSign) {
      const [bx, by, bz] = pt(w * 0.5 + 0.92, 4.55, d * 0.5 + 0.35);
      accent.box(...pt(w * 0.5 + 0.48, 5.34, d * 0.5 + 0.35), 1.35, 0.09, 0.09, "#29252b", 0, yaw);
      signs.addSign(bx, by, bz, 1.35, 1.38, yaw + Math.PI * 0.5, (signIdx + 4) % 16, true);
    }
  }

  // Lush climbing Bougainvillea & jasmine vine clusters on sunny corner walls
  if (Math.abs(Math.round(x + z)) % 2 === 0 && archetype !== "watermill") {
    const cSide = Math.round(x) % 2 === 0 ? 1 : -1;
    const vineCol = Math.round(z) % 2 === 0 ? "#c74c68" : "#d98948";
    ctx.shrubClusters.push([...pt(cSide * (w * 0.48), 1.25, d * 0.48), 1.05, 1.25, 0.95, "#4d7048", 0, 0, yaw]);
    ctx.shrubClusters.push([...pt(cSide * (w * 0.48), 2.35, d * 0.52), 1.15, 1.15, 1.05, vineCol, 0, 0, yaw + 1.1]);
  }

  colliders.push({
    x,
    z,
    hw: w * 0.52,
    hd: d * 0.52,
    h: totalH + roofH,
    y: baseY,
    yaw,
    kind: "building",
    label,
  });

  if (devIdx !== undefined && sourceDevelopers.length > 0) {
    const src = sourceDevelopers[devIdx % sourceDevelopers.length];
    developerBuildings.push({
      ...src,
      id: `canvas-${devIdx}-${src.id}`,
      x,
      z,
      width: w,
      depth: d,
      height: totalH + roofH,
      floors,
    });
  }

  return { waterwheelAnchor };
}
