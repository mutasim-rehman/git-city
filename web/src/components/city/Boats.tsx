import * as T from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {vessel,floatHull} from "@/game/physics/Hydro";
import {windStrength} from "./Surfaces";
import { sea } from "@/lib/city/relief";
import { PALETTE } from "@/lib/city/palette";
import { applyStylizedShader } from "@/lib/city/stylizedShader";

export type VesselKind = "sailboat" | "yacht" | "speedboat" | "trawler" | "ferry";

export interface VesselConfig {
  kind: VesselKind;
  hullColor: string;
  trimColor: string;
  sailColor?: string;
  /** Sails hoisted (for sailboats) vs neatly furled on boom */
  hoisted?: boolean;
}

const _c = new T.Color();

function paint(g: T.BufferGeometry, hex: string): T.BufferGeometry {
  const nonIdx = g.index ? g.toNonIndexed() : g;
  if (!nonIdx.attributes.normal) nonIdx.computeVertexNormals();
  // Remove UVs if inconsistent before merging
  if (nonIdx.attributes.uv) nonIdx.deleteAttribute("uv");
  const count = nonIdx.attributes.position.count;
  const col = new Float32Array(count * 3);
  _c.set(hex);
  for (let i = 0; i < count; i++) {
    col[i * 3] = _c.r;
    col[i * 3 + 1] = _c.g;
    col[i * 3 + 2] = _c.b;
  }
  nonIdx.setAttribute("color", new T.BufferAttribute(col, 3));
  return nonIdx;
}

/**
 * Parametric naval hull lofted along Z:
 * Bow is at +Z (z = +L/2), stern is at -Z (z = -L/2), waterline is y = 0.
 * Returns solid hull + boot stripe + cambered deck geometry with vertex colors.
 */
function buildHullLoft(opts: {
  length: number;
  beam: number;
  draft: number;
  freeboardBow: number;
  freeboardMid: number;
  freeboardStern: number;
  bowSharpness: number; // higher = sharper knife bow
  sternTaper: number; // 0.35..0.85 width factor at transom
  flare: number; // outward flare from chine to gunwale
  hullColor: string;
  bottomColor: string;
  deckColor: string;
  rubRailColor: string;
}): T.BufferGeometry[] {
  const {
    length,
    beam,
    draft,
    freeboardBow,
    freeboardMid,
    freeboardStern,
    bowSharpness,
    sternTaper,
    flare,
    hullColor,
    bottomColor,
    deckColor,
    rubRailColor,
  } = opts;

  const nz = 18;
  const halfL = length * 0.5;
  const halfB = beam * 0.5;

  // Cross-section profile from keel (0) -> chine (1) -> waterline (2) -> mid-topside (3) -> gunwale (4)
  // Evaluate beam & sheer at normalized station t in [-1 (stern) .. +1 (bow)]
  function station(t: number) {
    const z = t * halfL;
    // Beam envelope: full midships, sharp entry at bow, graceful taper to stern
    let wFrac: number;
    if (t >= 0) {
      wFrac = Math.pow(Math.max(0.001, 1 - Math.pow(t, bowSharpness)), 0.62);
    } else {
      const s = -t;
      wFrac = 1 - (1 - sternTaper) * Math.pow(s, 1.75);
    }
    const w = halfB * wFrac;

    // Sheerline height (higher at bow, slight dip midships, modest rise at stern)
    const sheer =
      t >= 0
        ? freeboardMid + (freeboardBow - freeboardMid) * Math.pow(t, 1.65)
        : freeboardMid + (freeboardStern - freeboardMid) * Math.pow(-t, 1.5);

    // Keel rises cleanly toward the bow stem and gently at transom
    const keelY =
      t > 0.55
        ? -draft * (1 - Math.pow((t - 0.55) / 0.45, 1.5) * 0.92)
        : t < -0.7
          ? -draft * (1 - ((-t - 0.7) / 0.3) * 0.55)
          : -draft;

    // Half-widths at 5 height rings (keel, lower bilge, chine/waterline, topside, gunwale)
    const flareAmt = flare * (0.35 + 0.65 * Math.max(0, t));
    const y0 = keelY;
    const y1 = keelY * 0.42;
    const y2 = 0.08;
    const y3 = sheer * 0.55;
    const y4 = sheer;

    const w0 = Math.min(w * 0.06, 0.05);
    const w1 = w * 0.56;
    const w2 = w * (0.86 - flareAmt * 0.25);
    const w3 = w * (0.95 - flareAmt * 0.08);
    const w4 = w * (1.0 + flareAmt * 0.14);

    // Slight deck crown (camber) at centerline
    const crown = Math.min(0.28, w * 0.085);

    return {
      z,
      sheer,
      crown,
      rings: [
        [w0, y0],
        [w1, y1],
        [w2, y2],
        [w3, y3],
        [w4, y4],
      ] as [number, number][],
    };
  }

  const stations = Array.from({ length: nz + 1 }, (_, i) =>
    station(-1 + (2 * i) / nz),
  );

  // Build underwater hull (rings 0..2), topsides (rings 2..4), and deck surface separately so colors stay razor sharp!
  function buildStrip(ringStart: number, ringEnd: number, hex: string) {
    const verts: number[] = [];
    const pushTri = (
      a: [number, number, number],
      b: [number, number, number],
      c: [number, number, number],
    ) => {
      verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };

    for (let i = 0; i < nz; i++) {
      const s0 = stations[i];
      const s1 = stations[i + 1];
      for (let r = ringStart; r < ringEnd; r++) {
        const [x00, y00] = s0.rings[r];
        const [x01, y01] = s0.rings[r + 1];
        const [x10, y10] = s1.rings[r];
        const [x11, y11] = s1.rings[r + 1];

        // Starboard (+X) outward winding
        pushTri([x00, y00, s0.z], [x01, y01, s0.z], [x11, y11, s1.z]);
        pushTri([x00, y00, s0.z], [x11, y11, s1.z], [x10, y10, s1.z]);
        // Port (-X) outward winding
        pushTri([-x00, y00, s0.z], [-x11, y11, s1.z], [-x01, y01, s0.z]);
        pushTri([-x00, y00, s0.z], [-x10, y10, s1.z], [-x11, y11, s1.z]);
      }
    }

    // Transom cap at stern (i = 0)
    const st = stations[0];
    for (let r = ringStart; r < ringEnd; r++) {
      const [xa, ya] = st.rings[r];
      const [xb, yb] = st.rings[r + 1];
      pushTri([-xa, ya, st.z], [xa, ya, st.z], [xb, yb, st.z]);
      pushTri([-xa, ya, st.z], [xb, yb, st.z], [-xb, yb, st.z]);
    }

    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    return paint(g, hex);
  }

  // Cambered main deck + subtle rub rail rim
  function buildDeck(hex: string) {
    const verts: number[] = [];
    const pushTri = (
      a: [number, number, number],
      b: [number, number, number],
      c: [number, number, number],
    ) => {
      verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };
    for (let i = 0; i < nz; i++) {
      const s0 = stations[i];
      const s1 = stations[i + 1];
      const [w0, y0] = s0.rings[4];
      const [w1, y1] = s1.rings[4];
      const c0: [number, number, number] = [0, y0 + s0.crown, s0.z];
      const c1: [number, number, number] = [0, y1 + s1.crown, s1.z];
      // Starboard deck
      pushTri(c0, [w1, y1, s1.z], [w0, y0, s0.z]);
      pushTri(c0, c1, [w1, y1, s1.z]);
      // Port deck
      pushTri(c0, [-w0, y0, s0.z], [-w1, y1, s1.z]);
      pushTri(c0, [-w1, y1, s1.z], c1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    return paint(g, hex);
  }

  // Gunwale rub-rail beading tracing sheerline
  function buildRubRail(hex: string) {
    const parts: T.BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      const pts = stations.map(
        (s) => new T.Vector3(side * (s.rings[4][0] + 0.04), s.rings[4][1] - 0.04, s.z),
      );
      const curve = new T.CatmullRomCurve3(pts);
      const tube = new T.TubeGeometry(curve, 20, 0.075, 5, false);
      parts.push(paint(tube, hex));
    }
    return parts;
  }

  return [
    buildStrip(0, 2, bottomColor),
    buildStrip(2, 4, hullColor),
    buildDeck(deckColor),
    ...buildRubRail(rubRailColor),
  ];
}

/**
 * Curved wind-filled 3D sail (cambered aerodynamic foil, double-sided via slight thickness or front+back faces)
 */
function buildCurvedSail(
  footLen: number,
  luffHeight: number,
  camber: number,
  roach: number,
  hex: string,
  offsetX: number,
  offsetY: number,
  offsetZ: number,
  yaw = 0,
): T.BufferGeometry {
  const nu = 8;
  const nv = 12;
  const verts: number[] = [];

  function pt(u: number, v: number): [number, number, number] {
    // v = 0 at foot (boom), v = 1 at head (masthead)
    // u = 0 at luff (mast), u = 1 at leech (trailing edge)
    const chord = footLen * (1 - v * 0.88) + Math.sin(v * Math.PI) * roach;
    const zLocal = -u * chord;
    const yLocal = v * luffHeight;
    // Aerodynamic camber bellies to one side (+X)
    const belly =
      Math.sin(u * Math.PI) *
      Math.pow(1 - u, 0.35) *
      Math.sin(Math.pow(v, 0.72) * Math.PI) *
      camber;
    // Slight twist near head
    const twist = u * v * 0.42;
    const xLocal = belly + twist;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    return [
      offsetX + xLocal * cy - zLocal * sy,
      offsetY + yLocal,
      offsetZ + xLocal * sy + zLocal * cy,
    ];
  }

  const pushQuadBothSides = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) => {
    verts.push(...a, ...b, ...c, ...a, ...c, ...d);
    verts.push(...a, ...c, ...b, ...a, ...d, ...c);
  };

  for (let iv = 0; iv < nv; iv++) {
    for (let iu = 0; iu < nu; iu++) {
      const a = pt(iu / nu, iv / nv);
      const b = pt((iu + 1) / nu, iv / nv);
      const c = pt((iu + 1) / nu, (iv + 1) / nv);
      const d = pt(iu / nu, (iv + 1) / nv);
      pushQuadBothSides(a, b, c, d);
    }
  }

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  return paint(g, hex);
}

/**
 * Helper to place a transformed box/cylinder into a parts list
 */
function addPart(
  list: T.BufferGeometry[],
  geo: T.BufferGeometry,
  hex: string,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  if (rx) geo.rotateX(rx);
  if (ry) geo.rotateY(ry);
  if (rz) geo.rotateZ(rz);
  geo.translate(x, y, z);
  list.push(paint(geo, hex));
}

function addTube(
  list: T.BufferGeometry[],
  pts: [number, number, number][],
  radius: number,
  hex: string,
  segs = 10,
) {
  const curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z)));
  list.push(paint(new T.TubeGeometry(curve, segs, radius, 5, false), hex));
}

/**
 * Build a complete maritime vessel mesh pair:
 * - `solid`: opaque hull, decks, cabins, woodwork, masts, sails, railings (vertex-colored PBR)
 * - `glass`: tinted panoramic marine glazing
 */
export function buildVesselGeometry(cfg: VesselConfig): {
  solid: T.BufferGeometry;
  glass: T.BufferGeometry;
} {
  const solid: T.BufferGeometry[] = [];
  const glass: T.BufferGeometry[] = [];
  const teak = PALETTE.maritime.teakDeck;
  const white = PALETTE.maritime.hullWhite;
  const metal = "#b8c0c8";
  const darkMetal = "#2a313a";
  const bottom = "#5a2420";
  const glassHex = "#182b3a";

  if (cfg.kind === "sailboat") {
    const L = 19.5;
    const B = 5.4;
    solid.push(
      ...buildHullLoft({
        length: L,
        beam: B,
        draft: 1.5,
        freeboardBow: 2.15,
        freeboardMid: 1.55,
        freeboardStern: 1.65,
        bowSharpness: 1.55,
        sternTaper: 0.62,
        flare: 0.16,
        hullColor: cfg.hullColor,
        bottomColor: bottom,
        deckColor: teak,
        rubRailColor: white,
      }),
    );

    // Sculpted white coachroof cabin with sloped front brow
    addPart(solid, new T.BoxGeometry(3.2, 0.92, 7.6), white, 0, 2.02, -0.4);
    addPart(solid, new T.BoxGeometry(2.9, 0.22, 6.9), white, 0, 2.52, -0.5);
    addPart(solid, new T.BoxGeometry(3.0, 0.72, 1.5), white, 0, 1.9, 3.8, 0.42);
    // Cockpit coaming & recessed benches aft
    for (const s of [-1, 1]) {
      addPart(solid, new T.BoxGeometry(0.45, 0.58, 4.4), white, s * 1.62, 1.92, -6.2);
      addPart(solid, new T.BoxGeometry(0.68, 0.14, 4.1), teak, s * 1.15, 1.66, -6.2);
      // Coachroof grab rails
      addPart(solid, new T.CylinderGeometry(0.04, 0.04, 4.6, 6), teak, s * 1.25, 2.66, -0.6, Math.PI / 2);
      // Recessed cabin strip windows (glass pass)
      addPart(glass, new T.BoxGeometry(0.08, 0.36, 4.8), glassHex, s * 1.61, 2.12, -0.4);
    }
    // Forward hatch glass + cockpit companionway
    addPart(glass, new T.BoxGeometry(1.15, 0.1, 1.15), glassHex, 0, 2.24, 5.2);
    addPart(solid, new T.BoxGeometry(1.05, 0.7, 0.32), "#5c3d28", 0, 1.95, -4.15);
    // Helm pedestal & stainless steering wheel
    addPart(solid, new T.CylinderGeometry(0.18, 0.24, 1.05, 8), white, 0, 2.1, -7.2);
    addPart(solid, new T.TorusGeometry(0.62, 0.045, 6, 18), metal, 0, 2.55, -7.52);

    // Stainless bow pulpit + stanchion lifelines
    for (const s of [-1, 1]) {
      addTube(
        solid,
        [
          [s * 0.22, 2.2, 9.4],
          [s * 1.28, 2.65, 7.1],
          [s * 2.28, 2.38, 2.5],
          [s * 2.38, 2.26, -3.5],
          [s * 1.85, 2.36, -8.8],
        ],
        0.04,
        metal,
        14,
      );
      for (const zs of [7.1, 4.0, 0.5, -3.5, -7.8]) {
        const xs = zs > 5 ? 1.28 : zs > 2 ? 2.15 : zs > -5 ? 2.34 : 1.95;
        addPart(solid, new T.CylinderGeometry(0.032, 0.032, 0.76, 5), metal, s * xs, 2.02, zs);
      }
    }

    // Tapered aluminum mast + double spreaders + boom + standing rigging
    const mastZ = 1.6;
    const mastH = 22.8;
    addPart(solid, new T.CylinderGeometry(0.11, 0.22, mastH, 10), "#d2d8de", 0, 2.1 + mastH * 0.5, mastZ);
    // Spreaders (2 tiers)
    for (const [sy, sw] of [
      [10.8, 3.3],
      [16.8, 2.3],
    ]) {
      addPart(solid, new T.CylinderGeometry(0.045, 0.06, sw, 6), metal, 0, sy, mastZ - 0.1, 0, 0, Math.PI / 2);
    }
    // Boom
    const boomLen = 7.4;
    addPart(
      solid,
      new T.CylinderGeometry(0.09, 0.11, boomLen, 8),
      "#cfd6dc",
      0,
      4.15,
      mastZ - boomLen * 0.5,
      Math.PI / 2,
    );
    // Forestay, backstay & side shrouds
    addTube(solid, [[0, 2.15, 9.45], [0, mastH + 1.4, mastZ]], 0.03, "#8b949e", 4);
    addTube(solid, [[0, 1.75, -9.55], [0, mastH + 1.8, mastZ]], 0.03, "#8b949e", 4);
    for (const s of [-1, 1]) {
      addTube(
        solid,
        [
          [s * 2.35, 1.65, mastZ - 0.3],
          [s * 1.65, 10.8, mastZ - 0.1],
          [s * 1.15, 16.8, mastZ - 0.1],
          [0, mastH + 1.2, mastZ],
        ],
        0.026,
        "#8b949e",
        6,
      );
    }

    // Sails: either gracefully hoisted & curved in 3D, or neatly furled under a canvas boom cover!
    const sailCol = cfg.sailColor || PALETTE.maritime.sailCream;
    if (cfg.hoisted) {
      solid.push(
        buildCurvedSail(boomLen - 0.3, mastH - 3.2, 1.15, 0.72, sailCol, 0, 4.3, mastZ - 0.15, 0.16),
      );
      // Curved jib forward of mast
      solid.push(
        buildCurvedSail(6.4, mastH - 4.4, 0.85, 0.2, PALETTE.maritime.sailCream, 0, 3.0, 8.9, -0.22),
      );
    } else {
      // Furled sail bundle neatly lashed in a canvas cover along the boom
      addPart(
        solid,
        new T.CylinderGeometry(0.26, 0.34, boomLen - 0.5, 8),
        cfg.trimColor,
        0,
        4.38,
        mastZ - boomLen * 0.48,
        Math.PI / 2,
      );
      // Furled headsail roll along forestay
      addTube(
        solid,
        [
          [0, 3.4, 8.9],
          [0, mastH - 0.5, mastZ + 0.45],
        ],
        0.13,
        sailCol,
        6,
      );
    }
  } else if (cfg.kind === "yacht") {
    const L = 27.5;
    const B = 6.9;
    solid.push(
      ...buildHullLoft({
        length: L,
        beam: B,
        draft: 1.55,
        freeboardBow: 3.15,
        freeboardMid: 2.35,
        freeboardStern: 2.05,
        bowSharpness: 1.48,
        sternTaper: 0.78,
        flare: 0.2,
        hullColor: cfg.hullColor,
        bottomColor: bottom,
        deckColor: teak,
        rubRailColor: "#c8d0d8",
      }),
    );

    // Teak swim platform at stern
    addPart(solid, new T.BoxGeometry(5.2, 0.32, 2.2), teak, 0, 0.65, -L * 0.5 - 0.75);
    addPart(solid, new T.BoxGeometry(5.3, 0.22, 2.3), white, 0, 0.44, -L * 0.5 - 0.75);

    // Main deck superstructure saloon (two-tier sleek yacht styling)
    addPart(solid, new T.BoxGeometry(5.3, 2.15, 13.8), white, 0, 3.32, -2.4);
    // Raked forward helm windshield brow
    addPart(solid, new T.BoxGeometry(5.0, 1.85, 3.2), white, 0, 3.22, 5.2, 0.55);
    // Extended aft cockpit overhang roof
    addPart(solid, new T.BoxGeometry(5.3, 0.28, 4.4), white, 0, 4.42, -10.8);
    for (const s of [-1, 1]) {
      addPart(solid, new T.BoxGeometry(0.28, 2.15, 0.75), white, s * 2.48, 3.32, -11.9, -0.22);
      // Hull portlight strip windows
      addPart(glass, new T.BoxGeometry(0.1, 0.58, 7.6), glassHex, s * 3.28, 1.45, 0.8);
      // Panoramic saloon side glass
      addPart(glass, new T.BoxGeometry(0.12, 1.18, 10.6), glassHex, s * 2.66, 3.55, -1.6);
    }
    // Sweeping wrap-around bridge windshield
    addPart(glass, new T.BoxGeometry(4.78, 1.18, 0.14), glassHex, 0, 3.68, 5.65, -0.62);

    // Upper flybridge deck, sunpad & radar arch
    addPart(solid, new T.BoxGeometry(4.6, 0.55, 8.8), white, 0, 4.65, -3.2);
    addPart(solid, new T.BoxGeometry(4.2, 0.16, 7.8), teak, 0, 4.95, -3.4);
    // Flybridge tinted windscreen + helm console
    addPart(glass, new T.BoxGeometry(3.8, 0.72, 0.14), glassHex, 0, 5.32, 1.05, -0.58);
    addPart(solid, new T.BoxGeometry(2.8, 0.58, 1.2), cfg.trimColor, 0, 5.18, -0.8);
    // Aft sunpad cushions
    addPart(solid, new T.BoxGeometry(3.3, 0.36, 2.5), "#dfd6c7", 0, 5.18, -6.0);
    // Forward bow sunpad
    addPart(solid, new T.BoxGeometry(3.0, 0.28, 3.6), "#dfd6c7", 0, 2.75, 8.5);

    // Sculpted radar arch + satellite domes
    for (const s of [-1, 1]) {
      addPart(solid, new T.BoxGeometry(0.32, 2.35, 1.1), white, s * 2.15, 5.95, -3.2, -0.28);
    }
    addPart(solid, new T.BoxGeometry(4.75, 0.34, 1.35), white, 0, 7.05, -3.65);
    addPart(solid, new T.SphereGeometry(0.42, 10, 8), white, -1.1, 7.45, -3.6);
    addPart(solid, new T.SphereGeometry(0.35, 10, 8), white, 1.1, 7.4, -3.6);
    addPart(solid, new T.BoxGeometry(1.15, 0.14, 0.22), darkMetal, 0, 7.62, -3.6);
    addPart(solid, new T.CylinderGeometry(0.05, 0.08, 1.9, 6), metal, 0, 8.1, -3.7);

    // Stainless bow rail
    for (const s of [-1, 1]) {
      addTube(
        solid,
        [
          [s * 0.25, 3.65, 13.3],
          [s * 1.95, 3.45, 10.2],
          [s * 3.1, 3.15, 5.5],
          [s * 3.25, 3.0, -1.0],
        ],
        0.05,
        metal,
        12,
      );
    }
  } else if (cfg.kind === "speedboat") {
    const L = 12.6;
    const B = 3.55;
    solid.push(
      ...buildHullLoft({
        length: L,
        beam: B,
        draft: 0.72,
        freeboardBow: 1.35,
        freeboardMid: 1.08,
        freeboardStern: 0.92,
        bowSharpness: 1.5,
        sternTaper: 0.76,
        flare: 0.18,
        hullColor: cfg.hullColor,
        bottomColor: bottom,
        deckColor: "#7c4628", // varnished Riva mahogany deck
        rubRailColor: metal,
      }),
    );

    // Cream inlay center strip along varnished foredeck
    addPart(solid, new T.BoxGeometry(0.24, 0.06, 4.9), "#e8dec8", 0, 1.38, 2.75);
    // Recessed open leather cockpit
    addPart(solid, new T.BoxGeometry(2.55, 0.36, 4.2), "#1f242b", 0, 1.04, -1.9);
    // Saddle-tan leather bench seats & aft sunpad
    addPart(solid, new T.BoxGeometry(2.35, 0.56, 0.72), "#9b643b", 0, 1.36, -0.5);
    addPart(solid, new T.BoxGeometry(2.35, 0.62, 0.85), "#9b643b", 0, 1.38, -3.2);
    addPart(solid, new T.BoxGeometry(2.5, 0.26, 2.0), "#c8ae8d", 0, 1.24, -4.7);
    // Raked wrap-around chrome-framed windshield
    addPart(glass, new T.BoxGeometry(2.58, 0.68, 0.1), glassHex, 0, 1.62, 0.65, -0.72);
    for (const s of [-1, 1]) {
      addPart(glass, new T.BoxGeometry(0.08, 0.55, 1.65), glassHex, s * 1.28, 1.54, -0.25);
      addPart(solid, new T.BoxGeometry(0.08, 0.08, 1.72), metal, s * 1.28, 1.82, -0.25);
    }
    addPart(solid, new T.BoxGeometry(2.64, 0.08, 0.09), metal, 0, 1.88, 0.42);
    // Twin stainless exhaust tips at transom
    for (const s of [-1, 1]) {
      addPart(solid, new T.CylinderGeometry(0.11, 0.11, 0.4, 8), metal, s * 0.62, 0.38, -L * 0.5 - 0.08, Math.PI / 2);
    }
  } else if (cfg.kind === "trawler") {
    const L = 16.8;
    const B = 5.3;
    solid.push(
      ...buildHullLoft({
        length: L,
        beam: B,
        draft: 1.35,
        freeboardBow: 2.55,
        freeboardMid: 1.72,
        freeboardStern: 1.55,
        bowSharpness: 1.4,
        sternTaper: 0.78,
        flare: 0.22,
        hullColor: cfg.hullColor,
        bottomColor: "#3e1d1c",
        deckColor: "#7f6e59",
        rubRailColor: "#24282e",
      }),
    );

    // High protective bulwark rail
    for (const s of [-1, 1]) {
      addPart(solid, new T.BoxGeometry(0.24, 0.62, 12.2), white, s * 2.38, 2.0, -1.2);
      // Black hanging rubber fenders along gunwale
      for (const zf of [2.5, -1.5, -5.2]) {
        addPart(solid, new T.CylinderGeometry(0.22, 0.22, 0.92, 8), "#1e2228", s * 2.66, 1.05, zf);
      }
    }
    // Forward-raked trawler wheelhouse
    addPart(solid, new T.BoxGeometry(3.4, 2.35, 5.2), white, 0, 2.95, 1.4);
    addPart(solid, new T.BoxGeometry(3.75, 0.24, 5.8), cfg.trimColor, 0, 4.18, 1.35);
    addPart(glass, new T.BoxGeometry(2.9, 0.95, 0.14), glassHex, 0, 3.42, 4.02, 0.2);
    for (const s of [-1, 1]) {
      addPart(glass, new T.BoxGeometry(0.1, 0.88, 3.4), glassHex, s * 1.72, 3.42, 1.45);
    }
    // Smokestack + derrick A-frame mast + aft deck crates
    addPart(solid, new T.CylinderGeometry(0.28, 0.34, 1.85, 8), cfg.trimColor, 0, 5.0, -0.4);
    addPart(solid, new T.CylinderGeometry(0.3, 0.3, 0.35, 8), darkMetal, 0, 5.75, -0.4);
    addPart(solid, new T.CylinderGeometry(0.08, 0.12, 6.2, 7), "#8f8474", 0, 6.2, -3.2);
    addPart(solid, new T.CylinderGeometry(0.06, 0.08, 4.6, 6), "#8f8474", 0, 5.2, -5.2, 0.95);
    addPart(solid, new T.BoxGeometry(1.3, 0.72, 1.1), "#9c7046", -0.95, 2.02, -4.6);
    addPart(solid, new T.BoxGeometry(1.1, 0.65, 1.2), "#3a5a68", 0.9, 1.98, -5.2);
  } else {
    // "ferry" — sleek coastal harbor commuter cruiser (for PortLife waterways)
    const L = 25.0;
    const B = 7.4;
    solid.push(
      ...buildHullLoft({
        length: L,
        beam: B,
        draft: 1.45,
        freeboardBow: 2.75,
        freeboardMid: 2.25,
        freeboardStern: 2.15,
        bowSharpness: 1.42,
        sternTaper: 0.84,
        flare: 0.14,
        hullColor: cfg.hullColor,
        bottomColor: bottom,
        deckColor: teak,
        rubRailColor: "#232930",
      }),
    );

    // Lower panoramic passenger cabin
    addPart(solid, new T.BoxGeometry(6.1, 2.45, 15.8), white, 0, 3.45, -1.2);
    // Accent livery band
    addPart(solid, new T.BoxGeometry(6.22, 0.42, 16.0), cfg.trimColor, 0, 2.52, -1.2);
    // Upper sun deck roof + railings
    addPart(solid, new T.BoxGeometry(6.35, 0.28, 16.8), white, 0, 4.78, -1.4);
    for (const s of [-1, 1]) {
      addPart(glass, new T.BoxGeometry(0.12, 1.25, 13.6), glassHex, s * 3.07, 3.65, -1.2);
      addTube(
        solid,
        [
          [s * 2.95, 5.75, 6.2],
          [s * 2.95, 5.75, -9.2],
        ],
        0.055,
        metal,
        6,
      );
      for (let zb = -8.5; zb <= 5.5; zb += 2.8) {
        addPart(solid, new T.CylinderGeometry(0.04, 0.04, 0.9, 5), metal, s * 2.95, 5.3, zb);
      }
    }
    // Forward elevated pilot wheelhouse
    addPart(solid, new T.BoxGeometry(4.4, 2.05, 4.8), white, 0, 5.85, 3.5);
    addPart(solid, new T.BoxGeometry(4.7, 0.24, 5.3), cfg.trimColor, 0, 6.95, 3.45);
    addPart(glass, new T.BoxGeometry(4.0, 0.96, 0.14), glassHex, 0, 6.08, 5.92, -0.35);
    for (const s of [-1, 1]) {
      addPart(glass, new T.BoxGeometry(0.1, 0.92, 3.6), glassHex, s * 2.22, 6.08, 3.6);
    }
    // Upper deck benches + signal mast
    for (let zb = -7.2; zb <= -0.8; zb += 2.1) {
      addPart(solid, new T.BoxGeometry(4.2, 0.45, 0.55), teak, 0, 5.15, zb);
    }
    addPart(solid, new T.CylinderGeometry(0.08, 0.13, 4.6, 7), metal, 0, 9.1, 3.2);
    addPart(solid, new T.BoxGeometry(2.2, 0.12, 0.18), darkMetal, 0, 9.8, 3.2);
  }

  const mergedSolid = mergeGeometries(solid)!;
  solid.forEach((g) => g.dispose());
  const mergedGlass = mergeGeometries(glass)!;
  glass.forEach((g) => g.dispose());
  return { solid: mergedSolid, glass: mergedGlass };
}

/**
 * Reusable single moving Harbor Vessel (for PortLife in Archipelago.tsx)
 * with curved parametric hull, navigation lights, and tapered V-wake foam!
 */
export function HarborVessel({
  kind,
  hullColor,
  trimColor,
  sailColor,
  scale = 1,
  showWake = true,
}: {
  kind: VesselKind;
  hullColor: string;
  trimColor: string;
  sailColor?: string;
  scale?: number;
  showWake?: boolean;
}) {
  const { solid, glass } = useMemo(
    () =>
      buildVesselGeometry({
        kind,
        hullColor,
        trimColor,
        sailColor,
        hoisted: kind === "sailboat",
      }),
    [kind, hullColor, trimColor, sailColor],
  );

  return (
    <group scale={scale}>
      <mesh geometry={solid} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.54}
          metalness={0.04}
          customProgramCacheKey={() => "canvas-boat-solid"}
          onBeforeCompile={(shader) =>
            applyStylizedShader(shader, {
              rampStrength: 0.84,
              shadowTintStrength: 0.62,
              rimStrength: 0.3,
              brushStrength: 0.12,
              brushScale: 0.25,
            })
          }
        />
      </mesh>
      <mesh geometry={glass}>
        <meshPhysicalMaterial
          color="#29526b"
          roughness={0.14}
          metalness={0.08}
          clearcoat={0.62}
          clearcoatRoughness={0.14}
        />
      </mesh>
      {showWake && (
        <group name="wake" position={[0, 0.18, -14.5]}>
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              position={[s * 3.8, 0, -4.5]}
              rotation={[-Math.PI / 2, 0, s * -0.22]}
            >
              <planeGeometry args={[1.65, 24]} />
              <meshBasicMaterial
                color="#dce7ea"
                transparent
                opacity={0.28}
                depthWrite={false}
              />
            </mesh>
          ))}
          <mesh position={[0, -0.02, -3.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.4, 18]} />
            <meshBasicMaterial
              color="#d4e2e6"
              transparent
              opacity={0.2}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

export interface SlipPlacement {
  x: number;
  z: number;
  yaw: number;
  scale: number;
  preset: number;
  phase: number;
}

const FLEET_PRESETS: VesselConfig[] = [
  // 0: Classic Navy Cruising Sloop (hoisted cream sails)
  {
    kind: "sailboat",
    hullColor: PALETTE.maritime.hullNavy,
    trimColor: "#1d3142",
    sailColor: PALETTE.maritime.sailCream,
    hoisted: true,
  },
  // 1: Ivory Sloop (furled terracotta boom cover)
  {
    kind: "sailboat",
    hullColor: PALETTE.maritime.hullWhite,
    trimColor: PALETTE.maritime.sailTanbark,
    sailColor: PALETTE.maritime.sailCream,
    hoisted: false,
  },
  // 2: Forest-Teal Sloop (hoisted warm sand sails)
  {
    kind: "sailboat",
    hullColor: PALETTE.maritime.hullForest,
    trimColor: "#1b3f3d",
    sailColor: "#eadfc8",
    hoisted: true,
  },
  // 3: Terracotta-Red Sloop (furled navy boom cover)
  {
    kind: "sailboat",
    hullColor: PALETTE.maritime.hullBurgundy,
    trimColor: PALETTE.maritime.hullNavy,
    sailColor: PALETTE.maritime.sailCream,
    hoisted: false,
  },
  // 4: Luxury Slate-Blue Flybridge Motor Yacht
  {
    kind: "yacht",
    hullColor: "#25384a",
    trimColor: "#c8b79d",
  },
  // 5: Luxury Champagne & Ivory Motor Yacht
  {
    kind: "yacht",
    hullColor: "#d9d0c0",
    trimColor: "#334759",
  },
  // 6: Riva Classic Mahogany & Navy Runabout
  {
    kind: "speedboat",
    hullColor: "#1e3044",
    trimColor: "#8b5230",
  },
  // 7: Classic Burgundy Sport Runabout
  {
    kind: "speedboat",
    hullColor: "#6d2723",
    trimColor: "#9c663a",
  },
  // 8: Harbor Fishing Trawler (ochre/slate)
  {
    kind: "trawler",
    hullColor: "#2e4858",
    trimColor: "#b46834",
  },
  // 9: Harbor Expedition Trawler (crimson/ivory)
  {
    kind: "trawler",
    hullColor: "#7a3228",
    trimColor: "#2b3e4c",
  },
];

/**
 * Saffron Marina moored fleet — renders 26+ bespoke curved-hull vessels
 * grouped by shared preset geometries, with gentle live ocean buoyancy.
 */
export function MarinaFleet({
  slips,
  originX,
  originZ,
}: {
  slips: SlipPlacement[];
  originX: number;
  originZ: number;
}) {
  const presets = useMemo(
    () => FLEET_PRESETS.map((cfg) => buildVesselGeometry(cfg)),
    [],
  );
  const refs = useRef<(T.Group | null)[]>([]);
  const motion=useMemo(()=>slips.map(s=>vessel(s.phase,true)),[slips]);
  useFrame(({ clock },dt) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < slips.length; i++) {
      const g = refs.current[i];
      if (!g) continue;
      const s = slips[i];
      const b=motion[i];
      floatHull(b,t,dt,windStrength.value);
      g.position.set(s.x-originX+b.x*Math.cos(s.yaw),sea+.05+b.heave,s.z-originZ-b.x*Math.sin(s.yaw));
      g.rotation.set(b.pitch,s.yaw+b.yaw,b.roll,"YXZ");
    }
  });

  return (
    <group>
      {slips.map((s, i) => {
        const mesh = presets[s.preset % presets.length];
        return (
          <group
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            position={[s.x - originX, sea + 0.05, s.z - originZ]}
            rotation={[0, s.yaw, 0]}
            scale={s.scale}
          >
            <mesh geometry={mesh.solid} castShadow receiveShadow>
              <meshStandardMaterial
                vertexColors
                roughness={0.54}
                metalness={0.04}
                customProgramCacheKey={() => "canvas-boat-fleet"}
                onBeforeCompile={(shader) =>
                  applyStylizedShader(shader, {
                    rampStrength: 0.84,
                    shadowTintStrength: 0.62,
                    rimStrength: 0.3,
                    brushStrength: 0.12,
                    brushScale: 0.25,
                  })
                }
              />
            </mesh>
            <mesh geometry={mesh.glass}>
              <meshPhysicalMaterial
                color="#29526b"
                roughness={0.14}
                metalness={0.08}
                clearcoat={0.62}
                clearcoatRoughness={0.14}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
