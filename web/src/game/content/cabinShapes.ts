import * as T from "three";
import type { CarVariant } from "./cars";
import { CarAssembler, type Vec3 } from "./autoGeometry";
import { MAT, type MatSlot } from "./automotiveMaterials";
import { profiles } from "./vehicleShapes";
import { art } from "./livery";
import { dialOf, onSheet, RIBBON, SWEEP, type Rect } from "./cabinSheet";
import { IN, MOVE } from "./cabinInk";
import { seen } from "@/ink/palette";

/**
 * The inside of each car, cut to fit its own body. Everything is one model. A part that
 * moves carries the point it turns about and its role, and the shader does the turning.
 * Forward is -z. The driver sits on the right, as in Pakistan.
 */

/** The dials and the wheel lean back by this much, so they face the driver. */
const LEAN = 0.42;
const SIN = Math.sin(LEAN), COS = Math.cos(LEAN);
const slot = (n: number) => n as MatSlot;

type Style = {
  top: string; face: string; edge: string; edgeSlot: number; faceSlot: number; low: string; roof: string; door: string; seat: string; inlay: string;
  rim: string; rimSlot: number; radius: number; tube: number; spoke: string;
  strip: number; wool: string[]; bow: number; pillar: number;
};
const STYLE: Record<CarVariant, Style> = {
  // Oxblood leather, a walnut rail and black dials: a coupe for long roads.
  cm1: { top: "#2c2a35", face: "#8c2f2a", edge: "#a5652f", edgeSlot: IN.WOOD, faceSlot: MAT.LEATHER, low: "#4a1f22", roof: "#cdb78f", door: "#8c2f2a", seat: "#9b3a2e", inlay: "#e3c690", rim: "#4a2618", rimSlot: IN.WOOD, radius: 0.39, tube: 0.026, spoke: "#c8ccd0", strip: 0, wool: ["#c4302b", "#e8a62c", "#1c7a74", "#f1dfb6"], bow: 0.1, pillar: 0.085 },
  // Low and technical: charcoal, crimson stitching, a wheel with a flat foot.
  cm3: { top: "#23252f", face: "#30333f", edge: "#a51f2b", edgeSlot: MAT.PAINT_SATIN, faceSlot: MAT.LEATHER, low: "#1b1c25", roof: "#34363f", door: "#30333f", seat: "#a51f2b", inlay: "#e0732f", rim: "#262833", rimSlot: MAT.LEATHER, radius: 0.36, tube: 0.034, spoke: "#4b505c", strip: 3, wool: ["#a51f2b", "#e0732f", "#20222b"], bow: 0.05, pillar: 0.08 },
  // A cab that is somebody's living room: velvet, brocade and beads.
  cm4: { top: "#7a1f3d", face: "#17595a", edge: "#e2a532", edgeSlot: MAT.PAINT_SATIN, faceSlot: MAT.PLASTIC, low: "#123c40", roof: "#e6cd98", door: "#17595a", seat: "#7a1f3d", inlay: "#e2a532", rim: "#23242c", rimSlot: MAT.PLASTIC, radius: 0.41, tube: 0.027, spoke: "#2f323b", strip: 1, wool: ["#c23c68", "#f0a528", "#0e6f6c", "#f9e8c0", "#b3282b"], bow: 0.06, pillar: 0.09 },
  // Tiny and cheerful: bare painted metal, one big dial.
  cm5: { top: "#28476b", face: "#e0a13a", edge: "#f0dfb4", edgeSlot: MAT.PAINT_SATIN, faceSlot: MAT.PAINT_SATIN, low: "#28476b", roof: "#efdcb0", door: "#e0a13a", seat: "#c2452d", inlay: "#c2452d", rim: "#efe0b8", rimSlot: MAT.PLASTIC, radius: 0.37, tube: 0.024, spoke: "#efe0b8", strip: 1, wool: ["#d8472b", "#f3c34a", "#1f7f80", "#f4e6c4"], bow: 0.03, pillar: 0.08 },
  // Upright and rugged: olive metal, black grips, a map and a compass.
  cm6: { top: "#2e3329", face: "#7b7f45", edge: "#22251f", edgeSlot: MAT.RUBBER, faceSlot: MAT.PAINT_SATIN, low: "#3b4028", roof: "#c4b489", door: "#7b7f45", seat: "#8b5a30", inlay: "#d98a2e", rim: "#25272a", rimSlot: MAT.RUBBER, radius: 0.42, tube: 0.034, spoke: "#565b52", strip: 2, wool: ["#a5432b", "#d99a32", "#4f6a3a", "#e6d3a0"], bow: 0, pillar: 0.1 },
  // 1958: a wide shelf of chrome and sea green, and a wheel as thin as a bangle.
  cm7: { top: "#17636a", face: "#2b8c8a", edge: "#dfe2de", edgeSlot: MAT.CHROME, faceSlot: MAT.PAINT_GLOSS, low: "#174a55", roof: "#efe1bf", door: "#2b8c8a", seat: "#e6d5a8", inlay: "#dfe2de", rim: "#f0e2bd", rimSlot: MAT.PLASTIC, radius: 0.44, tube: 0.019, spoke: "#dfe2de", strip: 0, wool: ["#f1e2bd", "#c4302b", "#1f7f80", "#e2a532"], bow: 0.12, pillar: 0.08 },
};

export type CabinPlan = {
  geometry: T.BufferGeometry;
  /** Where the eye is, in the car. */
  eye: Vec3;
  /** Directions the needles, the wheel and the wipers turn about. */
  face: Vec3; blade: Vec3;
  /** First and last angle of the speed needle and of the engine needle. */
  speed: [number, number]; engine: [number, number];
  lamp: Vec3;
  glass: [number, number, number, number]; wide: Vec3;
  pane: T.BufferGeometry; fans: [number, number, number, number];
};

/** `whole` adds the driver's own seat, for a camera that looks forward from the back. */
export function planCabin(id: CarVariant, whole = false): CabinPlan {
  const [W, , Bt, Rf, F, H, RH] = profiles[id] as [number, number, number, number, number, number, number];
  const s = STYLE[id], a = new CarAssembler();
  a.livery = 0;
  const ink = (c: string) => seen(c), black = ink("#22232b");
  const eye: Vec3 = [W * 0.34, Bt + 0.54 * (Rf - Bt), F + 1.85], [ex, , ez] = eye;
  // The rim ends just under the road, however tall the car is. The dials and the dashboard follow the wheel.
  const R = s.radius, column = eye[1] - 0.335 * (0.7 + R * SIN) - R * COS, lift = column - Bt - 0.03;
  /** A point on the glass: 0 at the foot, 1 at the header. */
  const onGlass = (t: number, x = 0, out = 0): Vec3 => {
    const rise = Rf - Bt, run = H - F, l = Math.hypot(rise, run);
    return [x, Bt + rise * t + (out * run) / l, F + run * t - (out * rise) / l];
  };
  const half = (t: number) => W * (0.86 - 0.2 * t);
  const turnFrom = (p: Vec3, role: number) => { a.hub = [p[0], p[1], p[2], role]; };
  const still = () => { a.hub = null; };
  /** A picture on a small flat board. `lean` tips it back, `yaw` turns it. */
  const picture = (p: Vec3, w: number, h: number, rect: Rect, lean = LEAN, yaw = 0, roll = 0) => {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(-lean, yaw, roll, "YXZ")), at = (x: number, y: number): Vec3 => {
      const v = new T.Vector3(x * w * 0.5, y * h * 0.5, 0).applyMatrix4(m);
      return [p[0] + v.x, p[1] + v.y, p[2] + v.z];
    };
    a.picture(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), rect);
  };
  const ball = (p: Vec3, r: number, c: string, m: number, wide = 10, squash = 1) => {
    const g = new T.SphereGeometry(r, wide, Math.max(5, Math.round(wide * 0.7)));
    if (squash !== 1) g.scale(1, squash, 1);
    a.add(g, c, slot(m), ...p);
    g.dispose();
  };
  /** A round disc or ring that faces the driver. */
  const drum = (p: Vec3, r: number, deep: number, c: string, m: number, lean = LEAN, sides = 28) => {
    const g = new T.CylinderGeometry(r, r, deep, sides);
    g.rotateX(Math.PI / 2);
    a.add(g, c, slot(m), ...p, -lean);
    g.dispose();
  };
  const hoop = (p: Vec3, r: number, tube: number, c: string, m: number, lean = LEAN, sides = 40) => {
    const g = new T.TorusGeometry(r, tube, 10, sides);
    a.add(g, c, slot(m), ...p, -lean);
    g.dispose();
  };
  /** A soft limb through a row of points. */
  const limb = (path: [T.Vector3, number][], c: string, m: number, sides = 16) => {
    const rows: Vec3[][] = [], side = new T.Vector3(), up = new T.Vector3(), dir = new T.Vector3();
    path.forEach(([p, r], i) => {
      dir.copy(path[Math.min(i + 1, path.length - 1)]![0]).sub(path[Math.max(i - 1, 0)]![0]).normalize();
      // Carry the last cross direction along, so a bent finger never twists.
      if (i) side.addScaledVector(dir, -side.dot(dir)).normalize();
      else side.crossVectors(dir, Math.abs(dir.z) > 0.8 ? up.set(0, 1, 0) : up.set(0, 0, 1)).normalize();
      up.crossVectors(side, dir);
      const row: Vec3[] = [];
      for (let k = 0; k <= sides; k++) {
        const t = (k / sides) * Math.PI * 2;
        row.push([p.x + (side.x * Math.cos(t) + up.x * Math.sin(t)) * r, p.y + (side.y * Math.cos(t) + up.y * Math.sin(t)) * r, p.z + (side.z * Math.cos(t) + up.z * Math.sin(t)) * r]);
      }
      rows.push(row);
    });
    a.patch(rows, c, slot(m), { creaseDeg: 50 });
  };

  // ---- Dashboard: one shape pulled across the car, in bands of colour.
  const band = (points: [number, number][], c: string, m: number, reach = 0.93) => {
    const rows = points.map(([z, y]) => {
      const row: Vec3[] = [], near = Math.max(0, (z - 0.35) / 0.6);
      for (let i = 0; i <= 14; i++) {
        const u = i / 7 - 1;
        row.push([u * W * reach, Bt + y + lift * 0.62 * Math.min(1, z / 0.42), F + z + s.bow * near * (0.5 - u * u)]);
      }
      return row;
    });
    a.patch(rows, c, slot(m), { creaseDeg: 30 });
  };
  const upright = id === "cm6", crest = upright ? 0.16 : id === "cm5" ? 0.08 : 0.11;
  band([[0.0, -0.05], [0.16, 0.0], [0.42, crest - 0.02], [0.6, crest]], ink(s.top), MAT.PLASTIC);
  band([[0.6, crest], [0.625, crest + 0.02], [0.665, crest + 0.02], [0.7, crest - 0.015]], ink(s.edge), s.edgeSlot);
  if (upright) band([[0.7, crest - 0.015], [0.72, crest - 0.05], [0.8, -0.3]], ink(s.face), s.faceSlot);
  else band([[0.7, crest - 0.015], [0.74, crest - 0.05], [0.9, -0.1], [0.96, -0.2]], ink(s.face), s.faceSlot);
  band(upright ? [[0.8, -0.3], [0.94, -0.33], [0.94, -0.4], [0.7, -0.85]] : [[0.96, -0.2], [0.97, -0.26], [0.86, -0.36], [0.6, -0.85]], ink(s.low), MAT.LEATHER);
  /** A spot on the sloping face of the dashboard: 0 at the crest, 1 at the lower edge. */
  const faceLean = upright ? 0.24 : 0.7, onFace = (x: number, t: number, out = 0.012): Vec3 => {
    const u = x / (W * 0.93), z = upright ? 0.72 + 0.08 * t : 0.74 + 0.2 * t, y = upright ? crest - 0.05 - (crest + 0.25) * t : crest - 0.05 - (crest + 0.11) * t, near = Math.max(0, (z - 0.35) / 0.6);
    return [x, Bt + y + lift * 0.62 + out * Math.sin(faceLean), F + z + s.bow * near * (0.5 - u * u) + out * Math.cos(faceLean) + 0.004];
  };
  const crown = (x: number, z = 0.46): Vec3 => [x, Bt + crest + lift * 0.62 - 0.01, F + z];
  // The black tray under the glass, and the rubber the glass stands in.
  a.quad([-W * 0.93, Bt - 0.045, F + 0.06], [W * 0.93, Bt - 0.045, F + 0.06], [W * 0.93, Bt + 0.012, F - 0.13], [-W * 0.93, Bt + 0.012, F - 0.13], black, MAT.RUBBER);
  // Under the back edge of the bonnet, so no road shows through the gap.
  if (id === "cm1") for (const [y0, z0, y1, z1] of [[0.005, -0.1, -0.03, -0.4], [-0.03, -0.4, -0.22, -0.8]] as const) a.quad([-W * 0.78, Bt + y0, F + z0], [W * 0.78, Bt + y0, F + z0], [W * 0.76, Bt + y1, F + z1], [-W * 0.76, Bt + y1, F + z1], black, MAT.RUBBER);
  a.tube([-W * 0.86, Bt - 0.012, F], [W * 0.86, Bt - 0.012, F], 0.02, 0.02, 8, black, MAT.RUBBER);
  for (const k of [-1, 0, 1]) a.box(k * W * 0.5, Bt + 0.0, F + 0.14, W * 0.3, 0.012, 0.035, black, MAT.RUBBER, 0.3);

  // Air vents at both ends, and a seam of thread along the top of the face.
  for (const x of [ex + 0.76, -W * 0.8]) {
    const p = onFace(x, 0.42, 0.01), square = id === "cm3" || upright, bright = s.edgeSlot === MAT.CHROME || id === "cm1" || id === "cm4";
    if (square && x < 0) continue;
    if (square) a.chamferBox(...p, 0.36, 0.15, 0.03, 0.012, black, MAT.RUBBER, -faceLean);
    else { drum(p, 0.088, 0.02, black, MAT.RUBBER, faceLean); hoop(p, 0.09, 0.014, ink(bright ? "#d6d9d8" : s.inlay), bright ? MAT.CHROME : MAT.PAINT_SATIN, faceLean); }
    for (const k of [-1, 0, 1]) { const q = onFace(x, 0.42, 0.03); a.add(new T.BoxGeometry(square ? 0.32 : 0.155 - Math.abs(k) * 0.03, 0.014, 0.012), ink(id === "cm3" ? "#a51f2b" : "#8d9197"), MAT.ALUMINUM, q[0], q[1] + k * 0.042 * Math.cos(faceLean), q[2] - k * 0.042 * Math.sin(faceLean), -faceLean); }
  }
  if (s.faceSlot === MAT.LEATHER) for (let i = 0; i < 60; i++) { const x = -W * 0.9 + (i / 59) * W * 1.8; a.add(new T.BoxGeometry(0.034, 0.007, 0.006), ink(s.inlay), slot(IN.BEAD), ...onFace(x, 0.1, 0.004), -faceLean); }

  // ---- The housing of the dials.
  const D: Vec3 = [ex, column + 0.1, ez - 0.99], onDials = (x: number, y: number, k = 0): Vec3 => [D[0] + x, D[1] + y * COS + k * SIN, D[2] - y * SIN + k * COS];
  const wideOf = { cm1: 0.36, cm3: 0.33, cm4: 0.37, cm5: 0.26, cm6: 0.38, cm7: 0.52 }[id], tall = id === "cm7" ? 0.13 : 0.175, corner = { cm1: 0.17, cm3: 0.1, cm4: 0.12, cm5: 0.175, cm6: 0.05, cm7: 0.125 }[id];
  const arch: [number, number][] = [[-wideOf, -0.24]];
  for (let i = 0; i <= 8; i++) { const t = Math.PI - (i / 8) * (Math.PI / 2); arch.push([-wideOf + corner + Math.cos(t) * corner, tall - corner + Math.sin(t) * corner]); }
  for (let i = 0; i <= 8; i++) { const t = Math.PI / 2 - (i / 8) * (Math.PI / 2); arch.push([wideOf - corner + Math.cos(t) * corner, tall - corner + Math.sin(t) * corner]); }
  arch.push([wideOf, -0.24]);
  const hood = (grow: number, k: number, sink = 1) => arch.map(([x, y]) => onDials(x * (1 + grow / wideOf), y > 0 ? (y + grow) * sink : y, k));
  const hoodPaint = id === "cm5" ? s.face : id === "cm7" ? s.face : s.top, hoodSlot = id === "cm5" || id === "cm7" || id === "cm6" ? MAT.PAINT_SATIN : MAT.LEATHER;
  a.patch([hood(0.035, 0.1), hood(0.035, -0.16, 0.95), hood(0.02, -0.42, 0.5)], ink(hoodPaint), hoodSlot, { creaseDeg: 35 });
  a.patch([hood(0.035, 0.1), hood(0.02, 0.125), hood(0, 0.1)], ink(s.edge), slot(s.edgeSlot), { creaseDeg: 20 });
  a.patch([hood(0, 0.1), hood(0, -0.03)], ink("#191a21"), MAT.RUBBER, { creaseDeg: 35 });
  const plate = { cm1: "#241a1c", cm3: "#14161d", cm4: "#17595a", cm5: "#28476b", cm6: "#3b4028", cm7: "#174a55" }[id];
  a.patch([arch.map(([x, y]) => onDials(x, y, -0.02)), arch.map(([x]) => onDials(x, -0.24, -0.02))], ink(plate), MAT.PAINT_MATTE, { creaseDeg: null });
  const speedo = (x: number, y: number, r: number, kind: 0 | 1) => {
    picture(onDials(x, y, 0.004), r * 2, r * 2, dialOf(id, kind));
    hoop(onDials(x, y, 0.012), r, 0.011, ink(id === "cm3" ? "#a51f2b" : id === "cm6" ? "#22251f" : "#d6d9d8"), id === "cm3" || id === "cm6" ? MAT.PAINT_SATIN : MAT.CHROME);
    const p = onDials(x, y, 0.022), g = new T.BoxGeometry(r * 0.98, r * 0.075, 0.008), turn = Math.PI * 1.25;
    turnFrom(p, kind ? MOVE.ENGINE : MOVE.SPEED);
    a.add(g, ink("#e2512c"), slot(IN.NEEDLE), ...onDials(x + Math.cos(turn) * r * 0.32, y + Math.sin(turn) * r * 0.32, 0.022), -LEAN, 0, turn);
    g.dispose();
    drum(p, r * 0.12, 0.018, ink("#23242c"), MAT.PLASTIC, LEAN, 14);
    still();
  };
  const gauge = (x: number, y: number, r: number, i: number) => { picture(onDials(x, y, 0.004), r * 2, r * 2, onSheet("gauge", i)); };
  let speed: [number, number] = [0, -SWEEP];
  if (id === "cm1") { speedo(-0.172, 0, 0.148, 1); speedo(0.172, 0, 0.148, 0); }
  else if (id === "cm3") { speedo(-0.138, 0, 0.132, 1); speedo(0.138, 0, 0.132, 0); }
  else if (id === "cm4") { speedo(-0.165, 0, 0.15, 0); speedo(0.17, 0, 0.13, 1); }
  else if (id === "cm5") { speedo(0, -0.005, 0.165, 0); speedo(0.0, -0.33, 0.07, 1); }
  else if (id === "cm6") { speedo(-0.18, 0, 0.145, 0); speedo(0.18, 0, 0.145, 1); gauge(0, 0.08, 0.055, 0); gauge(0, -0.05, 0.055, 1); }
  else {
    // A ribbon of numbers. Its needle hangs from a point far below, so it seems to slide.
    const w = 0.76, h = 0.17, arm = 1.6, x = -0.11, travel = Math.asin((w * (RIBBON[1] - RIBBON[0])) / 2 / arm);
    picture(onDials(x, 0, 0.004), w, h, onSheet("ribbon"));
    for (const k of [-1, 1]) a.add(new T.BoxGeometry(w + 0.03, 0.014, 0.02), ink("#dfe2de"), MAT.CHROME, ...onDials(x, k * h * 0.5, 0.01), -LEAN);
    turnFrom(onDials(x, -arm, 0.016), MOVE.SPEED);
    a.add(new T.BoxGeometry(0.013, 0.135, 0.008), ink("#c8302b"), slot(IN.NEEDLE), ...onDials(x, 0.0, 0.016), -LEAN);
    still();
    speed = [travel, -travel];
    speedo(0.395, 0, 0.098, 1);
  }

  // ---- Steering wheel.
  const C: Vec3 = [ex, column, ez - 0.7], onWheel = (x: number, y: number, k = 0): Vec3 => [C[0] + x, C[1] + y * COS + k * SIN, C[2] - y * SIN + k * COS];
  // The column does not turn.
  a.tube(onWheel(0, 0, -0.03), onWheel(0, -0.03, -0.4), 0.075, 0.095, 16, ink(s.low), MAT.PLASTIC);
  for (const k of [-1, 1]) {
    a.tube(onWheel(k * 0.07, 0.0, -0.13), onWheel(k * 0.29, 0.07, -0.12), 0.014, 0.011, 8, ink(id === "cm7" || id === "cm5" ? "#dfe2de" : "#30323b"), id === "cm7" ? MAT.CHROME : MAT.PLASTIC);
    ball(onWheel(k * 0.3, 0.075, -0.12), 0.024, ink(k > 0 ? s.inlay : "#30323b"), MAT.PLASTIC);
  }
  turnFrom(C, MOVE.WHEEL);
  {
    const g = new T.TorusGeometry(R, s.tube, 12, 56);
    if (id === "cm3") {
      // The foot of the wheel is flat.
      const p = g.getAttribute("position");
      for (let i = 0; i < p.count; i++) if (p.getY(i) < -R * 0.72) p.setY(i, -R * 0.72 + (p.getY(i) + R * 0.72) * 0.25);
      g.computeVertexNormals();
    }
    a.add(g, ink(s.rim), slot(s.rimSlot), ...C, -LEAN);
    g.dispose();
  }
  const spoke = (deg: number, wide: number, c = s.spoke, m: number = MAT.ALUMINUM, from = 0.05) => {
    const t = (deg * Math.PI) / 180, l = R - from, g = new T.BoxGeometry(l, wide, 0.016), mid = from + l / 2;
    a.add(g, ink(c), slot(m), ...onWheel(Math.cos(t) * mid, Math.sin(t) * mid, -0.004), -LEAN, 0, t);
    g.dispose();
  };
  if (id === "cm1") {
    for (const deg of [0, 180, 270]) {
      spoke(deg, 0.07);
      const t = (deg * Math.PI) / 180;
      for (const [i, r] of [0.15, 0.215, 0.275].entries()) drum(onWheel(Math.cos(t) * r, Math.sin(t) * r, 0.006), 0.024 - i * 0.004, 0.006, black, MAT.RUBBER, LEAN, 14);
    }
    // Rivets in the wooden rim.
    for (let i = 0; i < 18; i++) { const t = ((i + 0.5) / 18) * Math.PI * 2; drum(onWheel(Math.cos(t) * R, Math.sin(t) * R, s.tube * 0.9), 0.0065, 0.01, ink("#e6d9b0"), MAT.ALUMINUM, LEAN, 8); }
  } else if (id === "cm3") {
    for (const deg of [4, 176]) spoke(deg, 0.085, s.spoke, MAT.PLASTIC);
    for (const deg of [256, 284]) spoke(deg, 0.035, s.spoke, MAT.PLASTIC);
    a.add(new T.BoxGeometry(0.26, 0.15, 0.05), ink("#262833"), MAT.LEATHER, ...onWheel(0, 0, 0.01), -LEAN);
    for (const k of [-1, 1]) for (const y of [0.032, -0.03]) drum(onWheel(k * 0.165, y, 0.014), 0.019, 0.02, ink(y > 0 ? "#c8302b" : "#e0732f"), MAT.PLASTIC, LEAN, 12);
    // A crimson mark at the top, so you can see where straight ahead is.
    a.add(new T.TorusGeometry(R, s.tube * 1.1, 10, 6, 0.16), ink("#c8302b"), MAT.PAINT_SATIN, ...C, -LEAN, 0, Math.PI / 2 - 0.08);
  } else if (id === "cm4") {
    for (const deg of [8, 172]) spoke(deg, 0.085, s.spoke, MAT.PLASTIC);
    spoke(270, 0.075, s.spoke, MAT.PLASTIC);
    // Bright tape wound round the rim, as every careful cabbie does.
    for (let i = 0; i < 22; i++) a.add(new T.TorusGeometry(R, s.tube * 1.12, 8, 3, 0.075), ink(["#c23c68", "#e2a532", "#17807c"][i % 3]!), slot(IN.WOOL), ...C, -LEAN, 0, (i / 22) * Math.PI * 2);
  } else if (id === "cm5") {
    for (const deg of [-12, 192]) spoke(deg, 0.04, s.spoke, MAT.PLASTIC);
    a.add(new T.TorusGeometry(R * 0.55, 0.009, 8, 30, Math.PI), ink("#dfe2de"), MAT.CHROME, ...onWheel(0, 0, 0.012), -LEAN, 0, Math.PI);
  } else if (id === "cm6") {
    for (const deg of [0, 180, 240, 300]) spoke(deg, 0.05, s.spoke, MAT.PAINT_SATIN);
    for (let i = 0; i < 30; i++) { const t = (i / 30) * Math.PI * 2; drum(onWheel(Math.cos(t) * (R + 0.004), Math.sin(t) * (R + 0.004), -0.012), s.tube * 1.06, 0.012, ink("#17181b"), MAT.RUBBER, LEAN, 10); }
  } else {
    for (const deg of [0, 180]) spoke(deg, 0.036, "#f0e2bd", MAT.PLASTIC);
    // The horn ring.
    a.add(new T.TorusGeometry(R * 0.44, 0.01, 8, 40), ink("#dfe2de"), MAT.CHROME, ...onWheel(0, 0, 0.016), -LEAN);
  }
  if (id !== "cm3") { drum(onWheel(0, 0, 0.01), id === "cm7" ? 0.085 : 0.075, 0.05, ink(id === "cm5" || id === "cm7" ? s.rim : s.spoke), id === "cm1" ? MAT.ALUMINUM : MAT.PLASTIC); }
  picture(onWheel(0, 0, 0.038), 0.115, 0.115, onSheet("badge", ["cm1", "cm3", "cm4", "cm5", "cm6", "cm7"].indexOf(id), false));

  // ---- Two hands on the wheel, in the sleeves of whoever drives. Paint comes from the wardrobe.
  const white = "#ffffff", grips: T.Vector3[] = [];
  const V = (p: Vec3) => new T.Vector3(...p), n = new T.Vector3(0, SIN, COS);
  for (const k of [-1, 1]) {
    const t = Math.PI / 2 - k * 1.0, cos = Math.cos(t), sin = Math.sin(t), G = V(onWheel(cos * R, sin * R));
    const out = V(onWheel(cos, sin)).sub(V(C)), along = V(onWheel(-sin * k, cos * k)).sub(V(C));
    grips.push(G);
    // `along` runs up the rim, from the little finger to the thumb.
    const at = (o: number, l: number, h: number) => G.clone().addScaledVector(out, o).addScaledVector(along, l).addScaledVector(n, h);
    const elbow = new T.Vector3(ex + k * 0.5, column - 0.55, ez - 0.16), wrist = at(0.06, -0.115, 0.062), dir = elbow.clone().sub(wrist).normalize(), tube = s.tube;
    // Back of the hand: a flat pebble between the knuckles and the wrist.
    limb([[at(0.044, 0.075, tube + 0.004), 0.004], [at(0.044, 0.066, tube + 0.006), 0.026], [at(0.046, 0.03, tube + 0.016), 0.044], [at(0.05, -0.02, tube + 0.022), 0.052], [at(0.054, -0.07, tube + 0.028), 0.047], [wrist.clone().addScaledVector(dir, 0.0), 0.04], [wrist.clone().addScaledVector(dir, 0.1), 0.04]], white, IN.SKIN, 16);
    // Four fingers go round the back of the rim and show their tips inside it. The thumb lies along the front.
    for (let i = 0; i < 4; i++) {
      const l = 0.072 - i * 0.039, r = (i === 3 ? 0.0175 : 0.0205) * 1.05;
      limb([[at(0.05, l - 0.012, tube + 0.022), r * 0.5], [at(0.083 - (i === 3 ? 0.008 : 0), l, tube + 0.012), r * 1.08], [at(0.082 - (i === 3 ? 0.008 : 0), l + 0.004, -0.008), r * 1.08], [at(0.05, l + 0.008, -tube - 0.02), r], [at(-0.01, l + 0.01, -tube - 0.02), r], [at(-0.044, l + 0.012, -tube + 0.002), r * 0.92], [at(-0.05, l + 0.012, -tube + 0.02), r * 0.55], [at(-0.05, l + 0.012, -tube + 0.026), 0.002]], white, IN.SKIN, 12);
    }
    limb([[at(0.05, -0.05, tube + 0.05), 0.012], [at(0.032, -0.025, tube + 0.044), 0.03], [at(0.006, 0.03, tube + 0.034), 0.0265], [at(-0.006, 0.075, tube + 0.022), 0.0235], [at(-0.002, 0.115, tube + 0.016), 0.019], [at(0.002, 0.134, tube + 0.013), 0.011], [at(0.003, 0.14, tube + 0.012), 0.002]], white, IN.SKIN, 14);
    // A thumbnail.
    limb([[at(-0.001, 0.1, tube + 0.031), 0.003], [at(-0.0, 0.106, tube + 0.031), 0.0095], [at(0.001, 0.122, tube + 0.027), 0.0085], [at(0.002, 0.128, tube + 0.025), 0.002]], "#ffe9dc", IN.SKIN, 10);
    // Cuff and sleeve, with folds where the cloth bunches.
    const arm = (d: number, r: number): [T.Vector3, number] => [wrist.clone().addScaledVector(dir, d), r];
    limb([arm(0.075, 0.052), arm(0.07, 0.064), arm(0.12, 0.066), arm(0.125, 0.056)], ink("#e9d9b2"), MAT.FABRIC, 18);
    limb([arm(0.118, 0.06), arm(0.15, 0.076), arm(0.2, 0.069), arm(0.25, 0.086), arm(0.31, 0.078), arm(0.4, 0.098), arm(0.62, 0.112), arm(0.95, 0.12)], white, IN.SLEEVE, 18);
    if (k < 0) {
      // A steel watch on the left wrist.
      limb([arm(0.052, 0.043), arm(0.056, 0.05), arm(0.076, 0.05), arm(0.08, 0.043)], ink("#c9ccc8"), MAT.CHROME, 16);
    }
  }
  still();

  // ---- What stands and hangs on the dashboard.
  const sticker = (x: number, t: number, size: number, i: number, roll = 0) => picture(onFace(x, t), size, size, art("tile", i), faceLean, 0, roll);
  const mark: Vec3 = crown(ex - (id === "cm7" ? 0.92 : 0.7), 0.48);
  {
    // The markhor: the goat with the corkscrew horns nods at every bump.
    const coat = ink("#d2a870"), pale = ink("#f0dfb8"), [x, y, z] = mark, at = (dx: number, dy: number, dz: number): Vec3 => [x + dx, y + dy, z + dz];
    drum(at(0, 0.014, 0), 0.085, 0.028, ink(s.inlay), MAT.PAINT_SATIN, Math.PI / 2, 20);
    for (const [dx, dz] of [[-0.03, -0.045], [0.03, -0.045], [-0.03, 0.045], [0.03, 0.045]] as const) a.tube(at(dx, 0.02, dz), at(dx * 0.9, 0.09, dz * 0.9), 0.012, 0.016, 15, coat, slot(IN.BEAD));
    const body = new T.SphereGeometry(0.052, 14, 10);
    body.scale(0.85, 0.85, 1.5);
    a.add(body, coat, slot(IN.BEAD), ...at(0, 0.115, 0));
    turnFrom(at(0, 0.14, 0.05), MOVE.NOD);
    // It looks back at the driver.
    a.tube(at(0, 0.12, 0.05), at(0.012, 0.19, 0.085), 0.034, 0.025, 16, pale, slot(IN.BEAD));
    const head = new T.SphereGeometry(0.03, 12, 9);
    head.scale(0.8, 0.85, 1.5);
    a.add(head, coat, slot(IN.BEAD), ...at(0.015, 0.2, 0.1), 0.45, 0.3);
    a.tube(at(0.024, 0.182, 0.125), at(0.022, 0.12, 0.115), 0.016, 0.004, 15, pale, slot(IN.BEAD));
    for (const k of [-1, 1]) {
      const horn: [T.Vector3, number][] = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12, w = t * 11 * k; horn.push([new T.Vector3(...at(0.01 + k * (0.016 + t * 0.07) + Math.cos(w) * 0.014 * (1 - t * 0.5), 0.215 + t * 0.17, 0.088 - t * 0.02 + Math.sin(w) * 0.014 * (1 - t * 0.5))), 0.0145 * (1 - t * 0.8)]); }
      limb(horn, ink("#4a3328"), IN.BEAD, 7);
      a.tube(at(0.012 + k * 0.018, 0.205, 0.08), at(0.012 + k * 0.058, 0.198, 0.075), 0.01, 0.003, 6, coat, slot(IN.BEAD));
      ball(at(0.017 + k * 0.021, 0.208, 0.113), 0.0055, black, IN.BEAD, 6);
    }
    still();
  }
  /** Tassels in a row between two points. */
  const fringe = (from: Vec3, to: Vec3, many: number, long: number, colours: string[]) => {
    for (let i = 0; i < many; i++) {
      const t = (i + 0.5) / many, p: Vec3 = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t], c = ink(colours[i % colours.length]!);
      turnFrom(p, MOVE.FRINGE);
      a.tube([p[0], p[1] - long, p[2]], [p[0], p[1] - long * 0.2, p[2]], long * 0.24, long * 0.1, 14, c, slot(IN.WOOL));
    }
    still();
  };
  if (id === "cm1") {
    [-0.62, -0.88, -1.14].forEach((x, i) => { const p = onFace(x, 0.42); picture(p, 0.19, 0.19, onSheet("gauge", i), faceLean); hoop(p, 0.094, 0.01, ink("#d6d9d8"), MAT.CHROME, faceLean); });
    picture(onFace(-0.13, 0.5), 0.5, 0.125, onSheet("radio", 0), faceLean);
    for (const k of [-0.42, 0.16]) drum(onFace(k, 0.5, 0.03), 0.032, 0.05, ink("#d6d9d8"), MAT.CHROME, faceLean, 16);
    sticker(-1.5, 0.45, 0.2, 1, 0.08);
  } else if (id === "cm3") {
    picture(onFace(-0.2, 0.5), 0.52, 0.24, onSheet("screen"), faceLean);
    for (let i = 0; i < 4; i++) { a.add(new T.BoxGeometry(0.05, 0.075, 0.03), ink(i === 3 ? "#c8302b" : "#4b505c"), MAT.PLASTIC, ...onFace(-0.62 - i * 0.09, 0.4, 0.02), -faceLean); }
    for (const x of [-1.2, -1.62]) { a.add(new T.BoxGeometry(0.32, 0.12, 0.02), black, MAT.RUBBER, ...onFace(x, 0.42), -faceLean); for (const y of [-0.03, 0.005, 0.04]) a.add(new T.BoxGeometry(0.3, 0.012, 0.03), ink("#a51f2b"), MAT.PAINT_SATIN, ...onFace(x, 0.42 - y * 4, 0.02), -faceLean); }
    // A roll cage tube across the cowl.
    a.tube([-W * 0.84, crown(0)[1] + 0.03, F + 0.34], [ex - 0.62, crown(0)[1] + 0.03, F + 0.34], 0.025, 0.025, 14, ink("#a51f2b"), MAT.PAINT_SATIN);
  } else if (id === "cm4") {
    // The meter, with its little flag.
    const m = crown(ex - 1.13, 0.5);
    a.chamferBox(m[0], m[1] + 0.13, m[2], 0.4, 0.25, 0.2, 0.03, ink("#2b2d35"), MAT.PAINT_SATIN, 0, 0.3);
    picture([m[0] + 0.031, m[1] + 0.13, m[2] + 0.101], 0.36, 0.19, onSheet("meter"), 0, 0.3);
    a.tube([m[0] - 0.15, m[1] + 0.25, m[2]], [m[0] - 0.15, m[1] + 0.33, m[2]], 0.007, 0.007, 6, ink("#c9ccc8"), MAT.CHROME);
    a.box(m[0] - 0.09, m[1] + 0.31, m[2], 0.12, 0.06, 0.008, ink("#c8302b"), MAT.PAINT_SATIN, 0, 0.3);
    // A brocade runner with a fringe that covers the whole edge.
    const y0 = Bt + crest + lift * 0.62 - 0.02, z0 = F + 0.7;
    for (let i = 0; i < 6; i++) { const x0 = -W * 0.9 + i * 0.4, x1 = x0 + 0.4; if (x1 > ex - 0.38) break; a.picture([x0, y0 - 0.085, z0 + 0.1], [x1, y0 - 0.085, z0 + 0.1], [x1, y0 + 0.03, z0 + 0.012], [x0, y0 + 0.03, z0 + 0.012], half4(art("border", 0), i)); }
    fringe([-W * 0.88, y0 - 0.085, z0 + 0.105], [ex - 0.42, y0 - 0.085, z0 + 0.105], 22, 0.085, ["#e2a532", "#f1dfb6"]);
    for (const [i, x] of [-0.35, -0.95, -1.35].entries()) sticker(x, 0.86, 0.15, [4, 1, 0][i]!, i * 0.2 - 0.15);
  } else if (id === "cm5") {
    for (const [x, i, roll] of [[-0.3, 2, 0.1], [-0.62, 5, -0.16], [-1.32, 1, 0.12]] as const) sticker(x, 0.45, 0.2, i, roll);
    // A glovebox with a round knob.
    a.add(new T.BoxGeometry(0.44, 0.2, 0.02), ink("#efe0b8"), MAT.PAINT_SATIN, ...onFace(-0.98, 0.5), -faceLean);
    ball(onFace(-0.98, 0.62, 0.04), 0.024, ink("#d6d9d8"), MAT.CHROME);
    // A jar of flowers by the glass.
    const v = crown(ex - 1.08, 0.42);
    a.tube(v, [v[0], v[1] + 0.13, v[2]], 0.04, 0.05, 14, ink("#1f7f80"), MAT.PAINT_GLOSS);
    for (const [dx, dy, c] of [[-0.05, 0.26, "#d8472b"], [0.04, 0.3, "#f3c34a"], [0.0, 0.22, "#f4e6c4"]] as const) { a.tube([v[0], v[1] + 0.1, v[2]], [v[0] + dx, v[1] + dy, v[2]], 0.005, 0.005, 5, ink("#4f6a3a"), slot(IN.WOOL)); for (let i = 0; i < 6; i++) { const t = (i / 6) * 6.283; ball([v[0] + dx + Math.cos(t) * 0.028, v[1] + dy + Math.sin(t) * 0.028, v[2] + 0.01], 0.018, ink(c), IN.WOOL, 7); } ball([v[0] + dx, v[1] + dy, v[2] + 0.025], 0.015, ink("#8a4a22"), IN.WOOL, 7); }
  } else if (id === "cm6") {
    // Grab rail, compass, a folded map and a rally plate.
    const y = Bt + lift * 0.62 + 0.02, z = F + 0.86;
    a.tube([-1.6, y, z], [-0.95, y, z], 0.027, 0.027, 12, ink("#22251f"), MAT.RUBBER);
    for (const x of [-1.6, -0.95]) a.tube([x, y, z], [x, y, z - 0.11], 0.03, 0.034, 12, ink("#565b52"), MAT.PAINT_SATIN);
    const c = crown(ex - 1.0, 0.5);
    ball([c[0], c[1] + 0.085, c[2]], 0.075, ink("#22251f"), MAT.PLASTIC, 16);
    drum([c[0], c[1] + 0.02, c[2]], 0.07, 0.04, ink("#d98a2e"), MAT.PAINT_SATIN, Math.PI / 2, 18);
    picture([c[0] + 0.012, c[1] + 0.095, c[2] + 0.077], 0.1, 0.1, onSheet("badge", 4, false), 0.2, 0.25);
    const m = crown(ex - 1.5, 0.46);
    picture([m[0], m[1] + 0.012, m[2] + 0.02], 0.46, 0.34, onSheet("chart", 0, false), Math.PI / 2 - 0.12, 0.2);
    picture(onFace(-0.5, 0.5), 0.3, 0.15, onSheet("rally", 0, false), faceLean);
    for (let i = 0; i < 5; i++) { const p = onFace(-0.16 + (i % 5) * 0.085 - 0.02, 0.72, 0.03); a.tube(p, [p[0], p[1] + 0.03, p[2] + 0.05], 0.007, 0.011, 8, ink("#e6d3a0"), MAT.ALUMINUM); }
    for (let i = 0; i < 9; i++) drum(onFace(-1.8 + i * 0.22, 0.1, 0.004), 0.011, 0.014, ink("#22251f"), MAT.ALUMINUM, faceLean, 8);
  } else {
    // Chrome speed lines run the whole width, with a radio and a clock in the middle.
    for (const t of [0.12, 0.24, 0.36]) a.tube(onFace(-W * 0.86, t, 0.01), onFace(-0.52, t, 0.012), 0.009, 0.009, 8, ink("#dfe2de"), MAT.CHROME);
    picture(onFace(-0.2, 0.42), 0.52, 0.13, onSheet("radio", 1), faceLean);
    for (const k of [-0.52, 0.12]) drum(onFace(k, 0.42, 0.03), 0.036, 0.05, ink("#dfe2de"), MAT.CHROME, faceLean, 16);
    const p = onFace(-1.0, 0.62, 0.02);
    picture(p, 0.2, 0.2, onSheet("clock"), faceLean);
    hoop(p, 0.1, 0.014, ink("#dfe2de"), MAT.CHROME, faceLean);
    sticker(-1.45, 0.7, 0.16, 7, 0.1);
  }

  // ---- The strip along the top of the windscreen, with its row of pompoms.
  // It starts where the driver, looking ahead, can just see it.
  let low = 0.6;
  while (low < 0.9) { const p = onGlass(low); if ((p[1] - eye[1]) / (eye[2] - p[2]) > (id === "cm3" ? 0.44 : 0.42)) break; low += 0.005; }
  const high = Math.min(1, low + 0.3), long = half(low) * 2.06;
  if (id === "cm3") {
    a.quad(onGlass(low, -half(low), -0.01), onGlass(low, half(low), -0.01), onGlass(high, half(high), -0.01), onGlass(high, -half(high), -0.01), ink("#a51f2b"), MAT.PAINT_SATIN);
    a.quad(onGlass(low, -half(low), -0.014), onGlass(low, half(low), -0.014), onGlass(low + 0.018, half(low), -0.014), onGlass(low + 0.018, -half(low), -0.014), ink("#e0732f"), MAT.PAINT_SATIN);
  } else {
    const tiles = Math.round(long / 1.15);
    for (let i = 0; i < tiles; i++) {
      const u0 = (i / tiles) * 2 - 1, u1 = ((i + 1) / tiles) * 2 - 1, mid = low + 0.062;
      a.picture(onGlass(low, u0 * half(low), -0.012), onGlass(low, u1 * half(low), -0.012), onGlass(mid, u1 * half(mid), -0.012), onGlass(mid, u0 * half(mid), -0.012), art("border", s.strip));
      a.quad(onGlass(mid, u0 * half(mid), -0.01), onGlass(mid, u1 * half(mid), -0.01), onGlass(high, u1 * half(high), -0.01), onGlass(high, u0 * half(high), -0.01), ink(s.wool[0]!), MAT.FABRIC);
    }
  }
  const poms = Math.round(long / (id === "cm3" ? 0.13 : 0.112));
  for (let i = 0; i < poms; i++) {
    const x = ((i + 0.5) / poms - 0.5) * long, p = onGlass(low, x, -0.016), drop = (i % 2 ? 0.05 : 0.068) * (id === "cm3" ? 0.6 : 1), c = ink(s.wool[i % s.wool.length]!);
    turnFrom(p, MOVE.FRINGE);
    a.tube([p[0], p[1] - drop, p[2]], p, 0.0045, 0.0045, 14, ink("#f1dfb6"), slot(IN.WOOL));
    if (id === "cm3") a.tube([p[0], p[1] - drop - 0.06, p[2]], [p[0], p[1] - drop, p[2]], 0.0125, 0.007, 16, c, slot(IN.WOOL));
    else {
      ball([p[0], p[1] - drop - 0.02, p[2]], 0.026, c, IN.WOOL, 12);
    }
  }
  still();

  // ---- The mirror, and what hangs from it.
  {
    const p = onGlass(low - 0.08, ex - 0.6, -0.17), yaw = 0.34, tip = -0.12, w = id === "cm7" ? 0.46 : 0.42, h = id === "cm3" ? 0.11 : 0.13;
    a.tube(onGlass(low + 0.05, p[0], -0.02), [p[0], p[1] + 0.02, p[2] - 0.02], 0.009, 0.013, 10, black, MAT.PLASTIC);
    a.chamferBox(p[0], p[1], p[2], w, h, 0.05, 0.022, ink(id === "cm7" || id === "cm4" ? "#dfe2de" : "#2a2c35"), id === "cm7" || id === "cm4" ? MAT.CHROME : MAT.PLASTIC, tip * -1, yaw);
    // The glass itself carries plain 0 to 1 coordinates, for the picture of the street behind.
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(-tip, yaw, 0, "YXZ")), at = (x: number, y: number): Vec3 => { const v = new T.Vector3(x * (w - 0.045) * 0.5, y * (h - 0.036) * 0.5, 0.029).applyMatrix4(m); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; };
    a.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), white, slot(IN.MIRROR));
    const hook: Vec3 = [p[0], p[1] - h * 0.5, p[2] + 0.02];
    turnFrom(hook, MOVE.MIRROR);
    if (id === "cm3") {
      // A pair of dice would be a cliche. A crimson tassel and a brass key will do.
      a.tube([hook[0], hook[1] - 0.1, hook[2]], hook, 0.004, 0.004, 5, ink("#e0732f"), slot(IN.WOOL));
      a.tube([hook[0], hook[1] - 0.25, hook[2]], [hook[0], hook[1] - 0.1, hook[2]], 0.032, 0.012, 16, ink("#c8302b"), slot(IN.WOOL));
      ball([hook[0], hook[1] - 0.1, hook[2]], 0.017, ink("#e2a532"), IN.BEAD, 9);
    } else {
      // Jasmine, threaded that morning, with a rose where the two ends meet.
      const loop = 0.17;
      for (let i = 0; i <= 22; i++) {
        const t = (i / 22) * Math.PI, x = -Math.cos(t) * 0.072 * (0.5 + 0.5 * Math.sin(t)), y = -Math.sin(t / 1) * loop;
        ball([hook[0] + x, hook[1] + y * (i % 2 ? 1 : 0.985), hook[2] + (i % 2) * 0.012], i % 2 ? 0.0145 : 0.0125, ink(i % 5 === 2 ? "#e9d9a4" : "#fbf3dd"), IN.WOOL, 7);
      }
      for (let i = 0; i < 5; i++) { const t = (i / 5) * 6.283; ball([hook[0] + Math.cos(t) * 0.019, hook[1] - loop - 0.022 + Math.sin(t) * 0.019, hook[2] + 0.012], 0.02, ink("#c22b34"), IN.WOOL, 8); }
      ball([hook[0], hook[1] - loop - 0.022, hook[2] + 0.027], 0.014, ink("#e6584f"), IN.WOOL, 7);
      a.tube([hook[0], hook[1] - loop - 0.1, hook[2]], [hook[0], hook[1] - loop - 0.04, hook[2]], 0.017, 0.006, 15, ink("#e2a532"), slot(IN.WOOL));
      if (id === "cm4") for (const [k, x] of [-0.17, -0.14].entries()) {
        // Glass beads, blue against envy.
        for (let i = 0; i < 9; i++) ball([hook[0] + x * 1.1, hook[1] - 0.01 - i * 0.031, hook[2] - 0.0 + x * -0.4], 0.0135, ink(["#24509c", "#f0a528", "#1c8a86"][(i + k) % 3]!), IN.BEAD, 8);
      }
    }
    still();
  }

  // ---- Wipers on the outside of the glass.
  const reach = Math.min(0.86, half(0) * 0.62), pivots = [ex + 0.42, -W * 0.18];
  pivots.forEach((x, i) => {
    const p = onGlass(0.0, x, 0.035);
    turnFrom(p, i ? MOVE.WIPER_FAR : MOVE.WIPER_NEAR);
    const tip: Vec3 = [p[0] - reach, p[1], p[2]];
    a.tube(p, [p[0] - reach * 0.55, p[1] + 0.012, p[2]], 0.013, 0.009, 7, black, MAT.PLASTIC);
    a.tube([p[0] - reach * 0.2, p[1], p[2]], tip, 0.009, 0.009, 6, black, MAT.RUBBER);
  });
  still();

  // ---- Pillars, roof and doors, for the driver who looks around.
  const trim = ink(s.roof), mid = ez + 0.62, back = Math.max(mid + 0.9, RH), roofY = Rf - 0.12;
  a.pillar([half(0), Bt - 0.03, F + 0.02], [half(1), roofY, H], s.pillar, 0.07, id === "cm6" || id === "cm5" ? ink(s.door) : trim, id === "cm6" || id === "cm5" ? MAT.PAINT_SATIN : MAT.PLASTIC, true);
  a.box(0, roofY + 0.02, H + 0.03, half(1) * 2, 0.09, 0.14, trim, MAT.PLASTIC);
  const ceiling: Vec3[][] = [];
  for (let i = 0; i <= 6; i++) { const row: Vec3[] = [], z = H + (back - H) * (i / 6); for (let k = 0; k <= 8; k++) { const u = k / 4 - 1; row.push([u * half(1), roofY + 0.07 * (1 - u * u * u * u), z]); } ceiling.push(row); }
  a.patch(ceiling, trim, MAT.FABRIC, { creaseDeg: 40 });
  for (const z of [H + (back - H) * 0.33, H + (back - H) * 0.66]) a.box(0, roofY + 0.055, z, half(1) * 1.7, 0.012, 0.03, ink(s.edge), s.edgeSlot === MAT.CHROME ? MAT.CHROME : MAT.PLASTIC);
  drum([0, roofY + 0.045, ez + 0.1], 0.1, 0.03, ink("#f4e6c4"), MAT.PLASTIC, -Math.PI / 2, 18);
  for (const k of [-1, 1]) {
    const x = k * W * 0.9, sill = Bt + 0.01, floor = 0.42, front = F + 0.1, tail = back + 0.9;
    a.tube([k * half(1), roofY, H], [k * half(1), roofY - 0.02, back], 0.05, 0.05, 10, trim, MAT.PLASTIC);
    a.pillar([k * W * 0.87, sill, mid], [k * half(1), roofY, mid], 0.07, 0.17, trim, MAT.PLASTIC);
    a.pillar([k * W * 0.87, sill, tail - 0.1], [k * half(1), roofY, back], 0.09, 0.26, trim, MAT.PLASTIC);
    // Door card: padded top, a coloured panel, a pocket.
    a.box(x, sill - 0.02, (front + tail) / 2, 0.13, 0.07, tail - front, ink(s.top), MAT.LEATHER);
    a.quad([x, floor, front], [x, floor, tail], [x, sill, tail], [x, sill, front], ink(s.door), s.faceSlot === MAT.LEATHER ? MAT.LEATHER : MAT.PAINT_SATIN);
    a.box(x - k * 0.012, Bt - 0.2, ez + 0.0, 0.02, 0.03, 1.3, ink(s.inlay), s.edgeSlot === MAT.CHROME ? MAT.CHROME : MAT.PLASTIC);
    a.chamferBox(x - k * 0.08, Bt - 0.36, ez + 0.05, 0.17, 0.09, 0.72, 0.03, ink(s.top), MAT.LEATHER);
    a.tube([x - k * 0.03, Bt - 0.13, ez - 0.42], [x - k * 0.05, Bt - 0.13, ez - 0.24], 0.013, 0.013, 8, ink("#c9ccc8"), MAT.CHROME);
    // Pleats, or ribs pressed into bare metal.
    for (let i = 0; i < 9; i++) a.box(x - k * 0.006, Bt - 0.62, ez - 0.75 + i * 0.24, 0.012, 0.62, 0.016, ink(s.low), MAT.PLASTIC);
    // Window winder.
    a.tube([x, Bt - 0.5, ez - 0.35], [x - k * 0.06, Bt - 0.5, ez - 0.35], 0.03, 0.03, 12, ink("#c9ccc8"), MAT.CHROME);
    a.tube([x - k * 0.05, Bt - 0.5, ez - 0.35], [x - k * 0.05, Bt - 0.42, ez - 0.22], 0.012, 0.012, 8, ink("#c9ccc8"), MAT.CHROME);
    // The door mirror outside.
    const mx = k * (W + 0.14), my = Bt + 0.14, mz = F + 0.62;
    a.tube([k * W * 0.95, Bt + 0.02, mz - 0.03], [mx, my - 0.05, mz - 0.05], 0.022, 0.018, 8, black, MAT.PLASTIC);
    a.chamferBox(mx, my, mz - 0.04, 0.3, 0.19, 0.1, 0.035, ink(id === "cm7" ? "#dfe2de" : "#2a2c35"), id === "cm7" ? MAT.CHROME : MAT.PLASTIC, 0, -k * 0.2);
    const cx = Math.cos(k * 0.2) * 0.12, cz = Math.sin(k * 0.2) * 0.12;
    a.quad([mx - cx, my - 0.07, mz + 0.022 - cz], [mx + cx, my - 0.07, mz + 0.022 + cz], [mx + cx, my + 0.07, mz + 0.022 + cz], [mx - cx, my + 0.07, mz + 0.022 - cz], white, slot(IN.MIRROR));
  }
  a.quad([-W * 0.9, 0.43, back + 0.9], [W * 0.9, 0.43, back + 0.9], [W * 0.9, 0.43, F + 0.1], [-W * 0.9, 0.43, F + 0.1], ink(s.low), MAT.FABRIC);
  // Seats: one beside you, a bench behind.
  /** A padded cushion, fat in the middle and round at every edge. `lean` tips it back. */
  const cushion = (x: number, y: number, z: number, w: number, h: number, d: number, lean: number, c: string, top = 1) => {
    const power = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e, grid: Vec3[][] = [], cl = Math.cos(lean), sl = Math.sin(lean);
    for (let i = 0; i <= 14; i++) {
      const v = (i / 14 - 0.5) * Math.PI, ring = Math.max(1e-9, Math.cos(v)) ** 0.34, up = (power(Math.sin(v), 0.62) * h) / 2, slim = 1 - (1 - top) * (i / 14) ** 2, row: Vec3[] = [];
      for (let k = 0; k <= 24; k++) { const u = (k / 24) * Math.PI * 2, px = (power(Math.cos(u), 0.42) * ring * slim * w) / 2, pz = (power(Math.sin(u), 0.7) * ring * d) / 2; row.push([x + px, y + up * cl - pz * sl, z + up * sl + pz * cl]); }
      grid.push(row);
    }
    a.patch(grid, c, MAT.LEATHER, { creaseDeg: 60 });
  };
  const seat = (x: number, z: number, w: number) => {
    const c = ink(s.seat), pipe = ink(s.inlay);
    cushion(x, Bt - 0.78, z - 0.42, w, 0.26, 1.0, 0.06, c);
    cushion(x, Bt - 0.32, z + 0.14, w, 1.04, 0.28, 0.22, c, w < 1 ? 0.86 : 1);
    for (let i = 1; i < 6; i++) a.box(x - w / 2 + (i / 6) * w, Bt - 0.34, z + 0.0, 0.014, 0.74, 0.02, pipe, MAT.LEATHER, 0.22);
    if (w > 1) return;
    // The head rest stands on two posts.
    for (const k of [-1, 1]) a.tube([x + k * 0.12, Bt + 0.1, z + 0.24], [x + k * 0.12, Bt + 0.26, z + 0.275], 0.013, 0.013, 8, ink("#c9ccc8"), MAT.CHROME);
    cushion(x, Bt + 0.34, z + 0.29, w * 0.62, 0.25, 0.19, 0.2, c);
  };
  seat(-ex, ez + 0.42, 0.86);
  if (whole) seat(ex, ez + 0.42, 0.86);
  if (back - mid > 0.7) seat(0, Math.min(back - 0.1, mid + 1.6), W * 1.5);
  a.box(0, Bt - 0.02, back + 0.45, W * 1.76, 0.05, 0.86, ink(s.top), MAT.FABRIC);
  // Hand brake and gear lever between the seats.
  a.box(-0.02, 0.6, ez - 0.2, 0.34, 0.36, 1.5, ink(s.low), MAT.LEATHER);
  a.tube([-0.02, 0.78, ez - 0.62], [0.0, Bt - 0.42, ez - 0.7], 0.018, 0.014, 8, ink("#c9ccc8"), MAT.CHROME);
  ball([0, Bt - 0.4, ez - 0.7], 0.045, ink(s.inlay), MAT.PLASTIC, 12);

  const geometry = a.build();
  // Sleeves give way towards the elbow. The number behind the point is how much of the turn a corner takes.
  const hub = geometry.getAttribute("hub"), part = geometry.getAttribute("part"), pos = geometry.getAttribute("position"), uv = geometry.getAttribute("uv"), q = new T.Vector3();
  const mirrorCorner = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
  let run = 0;
  for (let i = 0; i < pos.count; i++) {
    const m = Math.round(part.getX(i)) % 32;
    if (m === IN.MIRROR) { const c = mirrorCorner[run++ % 6]!; uv.setXY(i, c[0]!, c[1]!); }
    if (Math.abs(hub.getW(i) - MOVE.WHEEL) > 0.01 || (m !== IN.SLEEVE && m !== MAT.FABRIC && m !== IN.SKIN && m !== MAT.CHROME)) continue;
    q.fromBufferAttribute(pos, i);
    const far = Math.min(...grips.map((g) => g.distanceTo(q)));
    if (m === MAT.CHROME && (id === "cm7" || id === "cm5") && far > 0.24) continue;
    const k = 1 - T.MathUtils.smoothstep(far, 0.13, 0.75);
    if (k < 0.995) hub.setW(i, MOVE.WHEEL + Math.max(0.006, 0.98 * k));
  }

  // Glass for the rain: flat coordinates in units of length.
  const rise = Math.hypot(Rf - Bt, H - F), pane = new T.BufferGeometry(), corners: [number, number][] = [[-1, 0], [1, 0], [1, low], [-1, low]];
  pane.setAttribute("position", new T.Float32BufferAttribute(corners.flatMap(([u, t]) => onGlass(t, u * half(t), 0.02)), 3));
  pane.setAttribute("uv", new T.Float32BufferAttribute(corners.flatMap(([u, t]) => [u * half(t), t * rise]), 2));
  pane.setIndex([0, 1, 2, 0, 2, 3]);

  const up = new T.Vector3(0, Rf - Bt, H - F).normalize();
  return {
    geometry, eye, face: [0, SIN, COS], blade: [0, up.z, -up.y],
    speed, engine: [0, -SWEEP],
    lamp: onDials(0, 0.02, 0.06), glass: [F, H, Bt, Rf], wide: [W, back, mid],
    pane, fans: [pivots[0]!, pivots[1]!, 0.0, reach],
  };
}
/** A quarter of a long border, so its motifs keep their shape on a short piece. */
function half4([u0, v0, u1, v1]: Rect, i: number): Rect {
  const w = (u1 - u0) / 4, k = i % 4;
  return [u0 + w * k, v0, u0 + w * (k + 1), v1];
}
