import { seen } from "../palette";
import type { Air } from "../chapters";
import type { Garden } from "../nature/garden";
import type { Garage } from "@/lib/city/garages";
import { LENS, LIFT, type Eye, type Note } from "./cutaway";
import { extras, rnd, type Extras } from "./facade";
import { MIXED, W, ball, bookcase, box, cable, cat, cup, cut, deskLamp, disc, hang, hoop, pinned, plant, swivel, teapot, tube, type Room, type Stand, type V3 } from "./fittings";
import { M, Press, hole, hood, reveal, wall, type Arch, type Matter, type Printed, type Pt } from "./press";
import { PLACES } from "./garages";

/**
 * A garage cut open for the reader: one tall hall, a drawing office in the
 * rafters, and the place outside. All eight share this frame. The kit below says
 * what each is made of, which hour it lives in and how the light comes in.
 *
 * The hall runs from x -13 to 13 and from its back wall at z = 0 to the reader at
 * z = 12. The chosen car stands on a turning disc in the middle.
 */
const s = seen, { sin, cos, PI, max, min, floor, round, hypot, sqrt } = Math;
type RGB = [number, number, number];
export const HALF = 13, DEEP = 12, SKIN = 0.6;
/** The drawing office: its floor, its right edge and how far it comes forward. */
export const LOFT = { y: 5, x: -5.6, z: 5.2 };
export const STAGE = { x: 1.5, z: 6.5, r: 5.7 };
/** Where the reader stands to see the whole page. `open` is the free width of the screen over its height. */
export function pageView(roof: Roof, open: number, swing: number, lift: number): Eye {
  const half = Math.tan((LENS / 360) * PI), up = roof.top + 4.4, down = 9.7, d = max((up + down) / 2 / half, 15.6 / (half * open)), x = d * sin(swing), z = DEEP + 3.2 + d * cos(swing);
  // The ground always ends at the foot of the page. Whatever room is left goes to the sky.
  const middle = half * d - down, y = middle + 3.6 + 16 * (lift - LIFT), aim: [number, number, number] = [0, middle, DEEP], tilt = -(y - middle) / hypot(x, z - DEEP), line = (roof.eaves - y) / (z - DEEP) - tilt;
  return { x, y, z, aim, turn: -Math.atan2(x, z - DEEP), tilt, rise: (f: number) => line + f * (half - line) };
}
/** The big sheet on the wall with the drawing of the car, placed to suit each roof. */
export const sheetFor = (roof: RoofKind) => {
  const [x, y, w] = { gable: [-0.75, 5.58, 7.9], saw: [-0.6, 4.5, 7.3], vaults: [0, 5.05, 7.1], flat: [0, 4.98, 7.3], steep: [-0.75, 4.85, 7.9], barrel: [-0.75, 5.58, 7.9] }[roof] as [number, number, number];
  return { x, y, z: 0.2, w, h: (w * 940) / 2048 };
};
/** Where the other two cars wait: x, z and the way they face. */
export const REST: [number, number, number][] = [[-9.05, 5.7, 0.42], [9.45, 6.3, -0.34]];

export type PaperKind = "cream" | "blue" | "kraft" | "night" | "white";
export type RoofKind = "gable" | "saw" | "vaults" | "flat" | "steep" | "barrel";
export type Kit = {
  roof: RoofKind;
  air: Air;
  /** Towards the sun or the moon, from the middle of the hall. */
  from: V3;
  /** Colour of the sun that falls in through the windows of the missing front. Left out after dark. */
  sun?: RGB;
  /** What the sun has to pass. */
  screen: "steel" | "arches" | "leaves" | "gaps" | "none";
  lamp: { at: V3; reach: number; hue: RGB; shade: RGB };
  side: { at: V3; reach: number; hue: RGB };
  loft: { hue: RGB; shade: RGB; hue2: RGB };
  wall: [string, Matter]; dado: [string, Matter]; trim: string; iron: string;
  ceil: [string, Matter]; over: [string, Matter]; cut: [string, Matter]; floor: [string, Matter];
  studio: string; accent: string;
  window: [Arch, "steel" | "wood" | "jali"];
  letters: [string, string];
  paper: PaperKind;
  /** Everyday things this garage does without: tools, bench, engine, rack, chest, trolley, lamps, crew. */
  without?: string;
  /** At most two lamps in the street outside. */
  outside?: { at: V3; color: string; reach: number; power: number }[];
};
/** A small thing that moves by itself: a train, a fish, the blades of a fan. */
export type Mover = { p: Press; at: V3; go: (t: number) => { x?: number; y?: number; z?: number; yaw?: number; pitch?: number; roll?: number; k?: number }; indoors?: boolean };

const clear = (hour: number, more: Partial<Air> = {}): Air => ({ hour, cloud: 0, rain: 0, mist: 0, snow: 0, ...more });
export const KITS: Record<string, Kit> = {
  // A railway shed by the park, late in the afternoon.
  northstar: {
    roof: "gable", air: clear(16.7), from: [-20, 17, 30], sun: [1.52, 1.06, 0.6], screen: "steel",
    lamp: { at: [1.5, 9.2, 8.6], reach: 21, hue: [0.86, 0.82, 0.78], shade: [0.24, 0.28, 0.39] }, side: { at: [8.4, 4.4, 2.6], reach: 8.5, hue: [0.92, 0.52, 0.2] }, loft: { hue: [1.2, 0.84, 0.44], shade: [0.2, 0.14, 0.18], hue2: [0.62, 0.62, 0.6] },
    wall: [s("#b8604a"), M.brick], dado: [s("#2e7a78"), M.block], trim: s("#f0dcb4"), iron: s("#24595c"), ceil: [s("#c4895a"), M.plank], over: [s("#4d8a80"), M.tin], cut: [s("#7d4234"), M.brick], floor: [s("#b9947a"), M.paving],
    studio: s("#dfa94e"), accent: s("#dd9d2c"), window: ["segment", "steel"], letters: ["#ffd089", "#1c4d52"], paper: "cream",
  },
  // Glass and brass at dusk.
  midtown: {
    roof: "flat", air: clear(19.35), from: [13, 30, 44], screen: "none",
    lamp: { at: [1.5, 7.4, 8.0], reach: 18, hue: [1.24, 0.95, 0.6], shade: [0.12, 0.12, 0.23] }, side: { at: [7.4, 5.4, 1.4], reach: 8.5, hue: [0.3, 0.5, 1.06] }, loft: { hue: [1.24, 0.84, 0.42], shade: [0.12, 0.09, 0.2], hue2: [0.4, 0.56, 0.95] },
    wall: [s("#33407f"), M.plaster], dado: [s("#232d55"), M.tile], trim: s("#e0a53c"), iron: s("#e0a53c"), ceil: [s("#e2cfa8"), M.paint], over: [s("#e2cfa8"), M.block], cut: [s("#4a4e78"), M.block], floor: [s("#232d55"), M.tile],
    studio: s("#a8343a"), accent: s("#d8432f"), window: ["flat", "steel"], letters: ["#ffd9a0", "#c2352f"], paper: "blue",
    without: "tools bench engine rack trolley crew lamps chest", outside: [{ at: [15.4, 8.6, 13.4], color: "#ff8a5a", reach: 16, power: 1.1 }, { at: [-20, 4, 13], color: "#ffc070", reach: 15, power: 0.9 }],
  },
  // Behind the night market.
  lantern: {
    roof: "steep", air: clear(20.9), from: [13, 30, 44], screen: "none",
    lamp: { at: [1.5, 7.6, 8.2], reach: 17, hue: [1.3, 0.76, 0.32], shade: [0.17, 0.075, 0.13] }, side: { at: [8.2, 2.4, 3.2], reach: 7.5, hue: [1.3, 0.5, 0.14] }, loft: { hue: [1.3, 0.8, 0.34], shade: [0.18, 0.07, 0.12], hue2: [0.9, 0.4, 0.16] },
    wall: [s("#a8343a"), M.plaster], dado: [s("#1f5358"), M.plank], trim: s("#dd9d2c"), iron: s("#54321f"), ceil: [s("#8a4a2c"), M.plank], over: [s("#8f3f30"), M.roof], cut: [s("#5a2c26"), M.brick], floor: [s("#a8583e"), M.brick],
    studio: s("#2e7a78"), accent: s("#ff9c42"), window: ["cusp", "wood"], letters: ["#ffc56a", "#8f1f2c"], paper: "kraft",
    without: "rack lamps chest", outside: [{ at: [-20, 4.4, 13.6], color: "#ffa04a", reach: 17, power: 1.2 }, { at: [14.2, 9.6, 12.6], color: "#ff9a50", reach: 13, power: 1.1 }],
  },
  // An old haveli court, early.
  fountain: {
    roof: "vaults", air: clear(8.3), from: [-22, 19, 30], sun: [1.36, 1.14, 0.8], screen: "arches",
    lamp: { at: [1.5, 7.6, 8.6], reach: 21, hue: [0.84, 0.86, 0.8], shade: [0.27, 0.34, 0.4] }, side: { at: [8.6, 3.4, 2.4], reach: 8, hue: [0.8, 0.5, 0.24] }, loft: { hue: [1.12, 0.9, 0.56], shade: [0.2, 0.2, 0.22], hue2: [0.62, 0.66, 0.6] },
    wall: [s("#d9a05a"), M.plaster], dado: [s("#2f7d84"), M.tile], trim: s("#f0dcb4"), iron: s("#3f6436"), ceil: [s("#b8604a"), M.brick], over: [s("#c98a5a"), M.roof], cut: [s("#8d5140"), M.brick], floor: [s("#b4573c"), M.tile],
    studio: s("#4f7d5a"), accent: s("#cc5a72"), window: ["cusp", "jali"], letters: ["#ffe0a8", "#2c6b4a"], paper: "cream",
    without: "rack engine chest lamps crew",
  },
  // Rain on the quay, music inside.
  prism: {
    roof: "saw", air: clear(21.8, { rain: 0.85 }), from: [13, 30, 44], screen: "none",
    lamp: { at: [0.4, 5.8, 9.2], reach: 15, hue: [1.24, 0.3, 0.78], shade: [0.075, 0.055, 0.21] }, side: { at: [6.4, 5.6, 1.8], reach: 12, hue: [0.16, 0.86, 1.22] }, loft: { hue: [0.3, 0.86, 1.16], shade: [0.09, 0.05, 0.2], hue2: [1.2, 0.3, 0.7] },
    wall: [s("#33407f"), M.block], dado: [s("#232d55"), M.block], trim: s("#ff4f9a"), iron: s("#2f3238"), ceil: [s("#4a3f7a"), M.tin], over: [s("#3f4678"), M.tin], cut: [s("#34355c"), M.block], floor: [s("#5a5580"), M.paint],
    studio: s("#5a2a62"), accent: s("#ff4f9a"), window: ["flat", "steel"], letters: ["#ff9fd0", "#5a1a9a"], paper: "night",
    without: "tools bench engine rack chest lamps crew trolley", outside: [{ at: [15, 9, 14], color: "#ff5aa8", reach: 15, power: 1.2 }, { at: [-18, 8, 14], color: "#4fd0f0", reach: 18, power: 1.1 }],
  },
  // The boat shed at sundown.
  docknine: {
    roof: "saw", air: clear(18.15), from: [-24, 12, 28], sun: [1.66, 0.8, 0.36], screen: "gaps",
    lamp: { at: [1.5, 6.6, 8.6], reach: 19, hue: [0.86, 0.62, 0.52], shade: [0.2, 0.19, 0.33] }, side: { at: [8.2, 3.0, 2.8], reach: 8, hue: [1.1, 0.55, 0.18] }, loft: { hue: [1.24, 0.74, 0.32], shade: [0.17, 0.12, 0.2], hue2: [0.5, 0.42, 0.56] },
    wall: [s("#a84f35"), M.tin], dado: [s("#2c3a44"), M.plank], trim: s("#e8d3a8"), iron: s("#b8443a"), ceil: [s("#7f8f92"), M.tin], over: [s("#5d7684"), M.tin], cut: [s("#54423c"), M.block], floor: [s("#a07a58"), M.plank],
    studio: s("#3d6f8c"), accent: s("#f0b02e"), window: ["flat", "steel"], letters: ["#ffe2a0", "#b8342c"], paper: "kraft",
    without: "engine trolley",
  },
  // Timber and stone on the pass, just after first light.
  azure: {
    roof: "steep", air: clear(7.2), from: [-22, 15, 30], sun: [1.44, 1.02, 0.7], screen: "steel",
    lamp: { at: [1.5, 8.6, 8.6], reach: 21, hue: [0.72, 0.8, 0.88], shade: [0.23, 0.3, 0.42] }, side: { at: [10.2, 2.6, 3.0], reach: 9.5, hue: [1.36, 0.6, 0.18] }, loft: { hue: [1.24, 0.82, 0.4], shade: [0.18, 0.15, 0.2], hue2: [0.5, 0.6, 0.74] },
    wall: [s("#a86a3e"), M.plank], dado: [s("#8a7f76"), M.block], trim: s("#f0dcb4"), iron: s("#54321f"), ceil: [s("#b5804e"), M.plank], over: [s("#2f6f78"), M.roof], cut: [s("#6b4a34"), M.plank], floor: [s("#b88a5c"), M.plank],
    studio: s("#c2543a"), accent: s("#ffb566"), window: ["flat", "wood"], letters: ["#ffe6b8", "#7a3a22"], paper: "cream",
    without: "rack chest",
  },
  // White vault, blue doors, noon.
  corniche: {
    roof: "barrel", air: clear(12.4), from: [-15, 27, 27], sun: [1.42, 1.28, 1.02], screen: "leaves",
    lamp: { at: [1.5, 9.4, 8.6], reach: 22, hue: [0.86, 0.94, 0.96], shade: [0.34, 0.46, 0.56] }, side: { at: [8.4, 4.2, 2.4], reach: 8, hue: [0.6, 0.52, 0.36] }, loft: { hue: [0.98, 0.94, 0.84], shade: [0.28, 0.34, 0.42], hue2: [0.5, 0.56, 0.6] },
    wall: [s("#efe6d2"), M.plaster], dado: [s("#2f62a8"), M.plank], trim: s("#f7efdc"), iron: s("#2f62a8"), ceil: [s("#efe6d2"), M.plank], over: [s("#efe6d2"), M.block], cut: [s("#d8c39a"), M.block], floor: [s("#dcbf8c"), M.paving],
    studio: s("#3f8fae"), accent: s("#e8694a"), window: ["round", "wood"], letters: ["#ffffff", "#1f5aa0"], paper: "white",
    without: "rack trolley",
  },
};

/* ---- the roof, seen from its cut end ---- */
export type Roof = {
  /** The line of the ceiling from left to right, and of the roof above it. */
  inner: Pt[]; outer: Pt[];
  /** Where the walls end and the highest point. */
  eaves: number; top: number;
  /** Stretches of `inner` that are glass. */
  glass: Set<number>;
  /** Height of the roof's upper side, and of the ceiling, over a point. */
  over: (x: number) => number;
  under: (x: number) => number;
};
const heightOf = (line: Pt[]) => (x: number) => { let y = -99; for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1]!, [c, d] = line[i]!; if (x >= min(a, c) && x <= max(a, c)) y = max(y, a === c ? max(b, d) : b + ((d - b) * (x - a)) / (c - a)); } return y; };
export function roofOf(kind: RoofKind): Roof {
  let inner: Pt[], outer: Pt[], eaves = 7.4;
  const glass = new Set<number>();
  if (kind === "gable") {
    // A raised lantern along the ridge lets the smoke out and the day in.
    inner = [[-14.6, 6.88], [-2.6, 10.76], [-2.6, 12.1], [0, 12.94], [2.6, 12.1], [2.6, 10.76], [14.6, 6.88]];
    outer = [[-14.7, 7.32], [-2.95, 11.1], [-2.95, 11.98], [-3.5, 11.8], [-3.5, 12.24], [0, 13.38], [3.5, 12.24], [3.5, 11.8], [2.95, 11.98], [2.95, 11.1], [14.7, 7.32]];
    glass.add(2).add(5);
  } else if (kind === "saw") {
    eaves = 6.5;
    inner = [[-13, 6.5]];
    outer = [[-13.6, 6.2]];
    for (let i = 0; i < 4; i++) { const x = -13 + i * 6.5; inner.push([x, 9.8], [x + 6.5, 6.5]); outer.push([x - (i ? 0.35 : 0.6), 10.25], [i === 3 ? 13.6 : x + 6.15, i === 3 ? 6.62 : 6.95]); glass.add(1 + i * 2); }
  } else if (kind === "vaults") {
    eaves = 6.2;
    inner = [];
    outer = [[-13.6, 6]];
    for (let j = 0; j < 3; j++) { const c = -8.67 + 8.67 * j; for (let i = 0; i <= 14; i++) { const a = PI * (1 - i / 14); inner.push([c + 4.02 * cos(a), 6.2 + 2.7 * sin(a)]); } for (let i = 0; i <= 12; i++) { const a = PI * (0.93 - (0.86 * i) / 12); outer.push([c + 4.5 * cos(a), 6.35 + 3.15 * sin(a)]); } }
    inner[0] = [-13, 6.2]; inner[inner.length - 1] = [13, 6.2];
    outer.push([13.6, 6]);
  } else if (kind === "flat") {
    eaves = 8.6;
    inner = [[-13, 8.6], [13, 8.6]];
    outer = [[-13.6, 8.2], [-13.6, 10.5], [-13.05, 10.5], [-13.05, 9.35], [13.05, 9.35], [13.05, 10.5], [13.6, 10.5], [13.6, 8.2]];
  } else if (kind === "steep") {
    eaves = 7;
    inner = [[-15.2, 5.73], [0, 14.5], [15.2, 5.73]];
    outer = [[-15.5, 6.18], [0, 15.12], [15.5, 6.18]];
  } else {
    eaves = 6.4;
    inner = Array.from({ length: 29 }, (_, i): Pt => { const x = -13 + (26 * i) / 28; return [x, 6.4 + 4.6 * sqrt(max(0, 1 - (x / 13) ** 2))]; });
    outer = [[-13.6, 6], ...Array.from({ length: 27 }, (_, i): Pt => { const x = -13.6 + (27.2 * (i + 0.001)) / 26.002; return [x, 6.7 + 4.9 * sqrt(max(0, 1 - (x / 13.62) ** 2))]; }), [13.6, 6]];
  }
  return { inner, outer, eaves, glass, top: max(...outer.map(([, y]) => y)), over: heightOf(outer), under: heightOf(inner) };
}

/* ---- what is being drawn ---- */
export type Hall = {
  g: Garage; k: Kit; roof: Roof; eye: Eye;
  /** Furniture, walls, ground, things close by and things far off. */
  p: Press; w: Press; yard: Press; near: Press; far: Press;
  /** Never seen: it only throws the shadow of the missing front wall. */
  blind: Press;
  /** More floor, for when the reader has stepped inside. */
  apron: Press;
  garden: Garden; out: Extras; people: Stand[]; notes: Note[]; movers: Mover[]; r: () => number;
  /** The hall as a room, for the furniture in fittings.ts. */
  room: Room;
};
export type Workshop = {
  shell: Printed; things: Printed; yard: Printed; near: Printed; far: Printed; apron: Printed; blind: Printed | null; disc: Printed;
  garden: Garden; out: Extras; people: Stand[]; notes: Note[]; roof: Roof; kit: Kit;
  movers: (Omit<Mover, "p"> & { shape: Printed })[];
};

/** A flat shape, whichever way round its points run. */
export function sheetOf(p: Press, o: Pt[], z: number) {
  let area = 0;
  o.forEach(([x, y], i) => { const [u, v] = o[(i + 1) % o.length]!; area += x * v - u * y; });
  return p.flat(area < 0 ? [...o].reverse() : o, z);
}
/** Everything between a floor and the ceiling, from one side to the other. */
export const under = (roof: Roof, x0: number, x1: number, y: number): Pt[] => [[x0, y], [x1, y], [x1, roof.under(x1 - 0.001)], ...roof.inner.filter(([x]) => x > x0 + 0.01 && x < x1 - 0.01).reverse(), [x0, roof.under(x0 + 0.001)]];
/** A thin border that follows a line. */
function edging(p: Press, line: Pt[], z: number, t = 0.09) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1]!, [c, d] = line[i]!, l = hypot(c - a, d - b);
    if (l < 1e-4) continue;
    const nx = (-(d - b) / l) * t, ny = ((c - a) / l) * t, ex = ((c - a) / l) * t * 0.5, ey = ((d - b) / l) * t * 0.5;
    p.quad(a - ex, b - ey, z, c + ex, d + ey, z, c + ex + nx, d + ey + ny, z, a - ex + nx, b - ey + ny, z);
  }
}

/* ---- the shell ---- */
/** The windows of the back wall. The world outside is seen through them. */
type Light = { x: number; w: number; foot: number; spring: number; rise: number };
const lights = (k: Kit, eaves: number): { hall: Light; office?: Light } => {
  const flat = k.window[0] === "flat", rise = flat ? 0 : k.window[0] === "segment" ? 0.6 : k.window[0] === "round" ? 1.55 : 1.7, top = min(eaves - 0.5, 6.7);
  const hall = { x: 5.95, w: 3.1, foot: 2.1, spring: top - rise, rise };
  // Under a low roof the drawing office has no wall left for a window.
  return eaves < 6.9 ? { hall } : { hall, office: { x: -9.3, w: 2.5, foot: LOFT.y + 1.1, spring: min(eaves - 0.35, 7.9) - rise * 0.62, rise: rise * 0.62 } };
};
function shell(h: Hall) {
  const { w, p, k, roof } = h, { inner, outer, eaves } = roof, [kind, bars] = k.window;
  // Floor and its cut edge.
  w.ink(...k.floor, { line: 1 }).slab(-HALF, HALF, 0, DEEP, 0);
  w.ink(...k.cut).face(-HALF - SKIN, HALF + SKIN, -0.5, 0, DEEP).ink(k.trim).box(-HALF - SKIN, HALF + SKIN, -0.09, 0, DEEP - 0.04, DEEP + 0.05, "b");
  // Back wall up to the ceiling.
  const { hall: big, office: small } = lights(k, eaves), ls = small ? [small, big] : [big], holes = ls.map((l) => hole(kind, l.x, l.w, l.foot, l.spring, l.rise));
  w.ink(...k.wall, { phase: 120 });
  wall(w, -HALF, HALF, 0, eaves, holes, 0);
  const above = inner.filter(([x]) => x >= -HALF - 1e-6 && x <= HALF + 1e-6);
  if (roof.inner[0]![0] < -HALF) { above.unshift([-HALF, eaves]); above.push([HALF, eaves]); }
  if (above.length > 2) sheetOf(w, above, 0);
  // Side walls.
  const sides = (paint: [string, Matter], y0: number, y1: number, out: number) => { w.ink(...paint, { phase: 120 }).at(-HALF, 0, DEEP, PI / 2, () => w.face(0, DEEP, y0, y1, out)).at(HALF, 0, 0, -PI / 2, () => w.face(0, DEEP, y0, y1, out)); };
  sides(k.wall, 0, eaves, 0);
  sides(k.dado, 0, 1.85, 0.05);
  w.ink(...k.dado, { phase: 120 }).face(-HALF, HALF, 0, 1.85, 0.05).ink(k.trim).box(-HALF, HALF, 1.85, 1.97, 0, 0.13, "blr");
  for (const e of [-1, 1]) w.box(e < 0 ? -HALF : HALF - 0.13, e < 0 ? -HALF + 0.13 : HALF, 1.85, 1.97, 0.13, DEEP, "bd");
  // Window frames.
  ls.forEach((l, i) => {
    const q = holes[i]!, a = l.x - l.w / 2, b = l.x + l.w / 2, up = l.spring + l.rise;
    w.ink(k.trim, M.paint, { hollow: 0.05 });
    reveal(w, q, -0.5, 0);
    w.ink(k.trim);
    hood(w, q, 0.2, 0, 0.09, l.spring - l.foot);
    p.ink(k.trim).box(a - 0.3, b + 0.3, l.foot - 0.16, l.foot, 0, 0.34, "b");
    if (bars === "jali") w.ink(k.trim, M.jali, { phase: 60 }).face(a, b, l.foot, l.foot + 1.1, -0.3);
    const n = max(2, round(l.w / (bars === "steel" ? 0.62 : 0.95))), m = max(2, round((l.spring - l.foot) / (bars === "steel" ? 0.78 : 1.1)));
    w.ink(k.iron, bars === "steel" ? M.iron : M.paint, { line: 1 });
    const t = bars === "steel" ? 0.028 : 0.05;
    for (let j = 0; j <= n; j++) { const x = a + (l.w * j) / n; let y = l.spring; for (let c = 1; c < q.head.length; c++) { const [x0, y0] = q.head[c - 1]!, [x1, y1] = q.head[c]!; if (x >= min(x0, x1) && x <= max(x0, x1) && x0 !== x1) y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); } w.box(x - t, x + t, l.foot, l.rise ? y : up, -0.36, -0.3, "bud"); }
    for (let j = 0; j <= m; j++) w.box(a, b, l.foot + ((l.spring - l.foot) * j) / m - t, l.foot + ((l.spring - l.foot) * j) / m + t, -0.36, -0.3, "blr");
  });
  // The ceiling, and glass where the roof has it.
  const night = !k.sun;
  for (let i = 1; i < inner.length; i++) {
    const [ax, ay] = inner[i - 1]!, [bx, by] = inner[i]!;
    if (roof.glass.has(i)) {
      w.ink(s(night ? "#2c4a72" : "#ffe6bd"), M.lamp, { phase: 8, line: 1 }).quad(ax, ay, 0, bx, by, 0, bx, by, DEEP, ax, ay, DEEP);
      p.ink(k.iron, M.iron, { line: 1 });
      const o = by > ay ? 0.03 : -0.03, n = 9;
      for (let j = 0; j <= n; j++) p.rod(ax + o, ay, (DEEP * j) / n, bx + o, by, (DEEP * j) / n, 0.035);
      for (const f of [0.02, 0.5, 0.98]) p.rod(ax + o, ay + (by - ay) * f, 0, ax + o, ay + (by - ay) * f, DEEP, 0.04);
    } else w.ink(...k.ceil).quad(ax, ay, 0, bx, by, 0, bx, by, DEEP, ax, ay, DEEP);
  }
  // Roof covering, then the cut through walls and roof with its pale border.
  h.near.ink(...k.over);
  for (let i = 1; i < outer.length; i++) { const [ax, ay] = outer[i - 1]!, [bx, by] = outer[i]!; h.near.quad(ax, ay, DEEP, bx, by, DEEP, bx, by, -0.6, ax, ay, -0.6); }
  w.ink(...k.cut);
  sheetOf(w, [...inner, ...[...outer].reverse()], DEEP);
  const { under } = roof;
  for (const e of [-1, 1]) w.face(e < 0 ? -HALF - SKIN : HALF, e < 0 ? -HALF : HALF + SKIN, 0, max(eaves, under(e * (HALF + 0.3))) + 0.3, DEEP - 0.004);
  w.ink(k.trim, M.paint, { line: 2 });
  edging(w, inner.filter(([x]) => x >= -HALF - 0.001 && x <= HALF + 0.001).length > 2 && inner[0]![0] < -HALF ? [[-HALF, 0], [-HALF, eaves], ...inner.slice(1, -1), [HALF, eaves], [HALF, 0]] : [[-HALF, 0], ...inner, [HALF, 0]], DEEP + 0.05, 0.1);
  edging(h.near, outer, DEEP + 0.02, 0.12);
  // Outside walls.
  const [paint, stuff] = k.wall;
  for (const e of [-1, 1]) h.near.at(e * (HALF + SKIN), 0, DEEP / 2 - 0.3, (e * PI) / 2, () => { h.near.ink(paint, stuff, { phase: 120 }).face(-DEEP / 2 - 0.3, DEEP / 2 + 0.3, -0.5, eaves + 0.2, 0).ink(k.trim).box(-DEEP / 2 - 0.3, DEEP / 2 + 0.3, eaves - 0.35, eaves - 0.1, 0, 0.14, "b").box(-DEEP / 2 - 0.3, DEEP / 2 + 0.3, -0.5, 0.1, 0, 0.12, "b"); });
}

/** The front wall that was taken away still stands in the sun's way. */
function blindOf(h: Hall) {
  const { k, roof, blind: b } = h, H = HALF + SKIN, z = DEEP + 0.4, holes = [];
  if (!k.sun) return;
  b.ink("#000000");
  const n = k.screen === "arches" ? 4 : k.screen === "gaps" ? 3 : 4, span = (2 * HALF) / n, rise = k.screen === "arches" ? 1.7 : k.screen === "leaves" ? 1.6 : 0, wide = k.screen === "arches" ? 3.7 : k.screen === "gaps" ? 6.4 : 4.9, top = min(roof.eaves + (k.screen === "gaps" ? 0.1 : 0.4), 7.5) - rise;
  for (let i = 0; i < n; i++) holes.push(hole(rise ? (k.screen === "arches" ? "cusp" : "round") : "flat", -HALF + span * (i + 0.5), wide, k.screen === "gaps" ? 0.4 : 1.5, top, rise));
  wall(b, -H, H, -0.6, max(roof.eaves + 1.2, top + rise + 0.4), holes, z);
  sheetOf(b, [[-H, roof.eaves + 1], ...roof.outer.map(([x, y]): Pt => [max(-H, min(H, x)), y + 0.5]), [H, roof.eaves + 1]], z);
  for (const q of holes) {
    const a = q.head[0]![0], c = q.head[q.head.length - 1]![0], l = min(a, c), r = max(a, c);
    if (k.screen === "steel") { for (let i = 1; i < 5; i++) b.box(l + ((r - l) * i) / 5 - 0.055, l + ((r - l) * i) / 5 + 0.055, 1.5, top, z - 0.05, z + 0.05, ""); for (let i = 1; i < 6; i++) b.box(l, r, 1.5 + ((top - 1.5) * i) / 6 - 0.055, 1.5 + ((top - 1.5) * i) / 6 + 0.055, z - 0.05, z + 0.05, ""); }
    // Loose boards of an old shed, one or two of them missing.
    else if (k.screen === "gaps") { for (let x = l, i = 0; x < r; i++) { const wd = 0.5 + 0.5 * h.r(); if (i % 4 !== 2) b.box(x, min(r, x + wd), 0.4, top, z - 0.04, z + 0.04, ""); x += wd + 0.34 + 0.5 * h.r(); } b.box(l, r, 3.4, 3.7, z - 0.05, z + 0.05, ""); }
    else if (k.screen === "arches") { b.box((l + r) / 2 - 0.08, (l + r) / 2 + 0.08, 1.5, top + rise, z - 0.05, z + 0.05, "").box(l, r, top - 0.1, top + 0.1, z - 0.05, z + 0.05, ""); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.plate(star(l + ((r - l) * (i + 0.5)) / 4, 1.9 + j * 0.8, 0.27), z - 0.02, z + 0.02, true); }
    // Palm leaves hang outside.
    else for (let i = 0; i < 5; i++) { const x = l + (r - l) * h.r(), y = top + rise - 0.2, lean = (h.r() - 0.5) * 2.4; for (let j = 1; j < 9; j++) { const t = j / 9, cx = x + lean * t, cy = y - 3.4 * t * t; for (const e of [-1, 1]) b.plate([[cx, cy], [cx + e * (0.95 - 0.5 * t), cy - 0.72], [cx + e * (0.72 - 0.4 * t), cy - 0.74], [cx, cy - 0.16]], z - 0.02, z + 0.02, true); } }
  }
  // Roof, back and sides keep the rest of the light out.
  for (let i = 1; i < roof.outer.length; i++) { const [ax, ay] = roof.outer[i - 1]!, [bx, by] = roof.outer[i]!; b.quad(ax, ay, z, bx, by, z, bx, by, -0.6, ax, ay, -0.6); }
  for (const e of [-1, 1]) b.at(e * H, 0, 0, (e * PI) / 2, () => b.quad(e < 0 ? -0.6 : -z, -0.6, 0, e < 0 ? z : 0.6, -0.6, 0, e < 0 ? z : 0.6, roof.eaves + 0.6, 0, e < 0 ? -0.6 : -z, roof.eaves + 0.6, 0));
}
const star = (x: number, y: number, r: number): Pt[] => Array.from({ length: 16 }, (_, i): Pt => { const a = (i / 16) * 2 * PI, q = i % 2 ? r * 0.72 : r; return [x + q * cos(a), y + q * sin(a)]; });

/* ---- steel and timber overhead ---- */
function rafters(h: Hall) {
  const { p, k, roof } = h, { eaves } = roof;
  if (k.roof === "gable") {
    for (const z of [0.9, 4.3, 7.7]) {
      p.ink(k.iron, M.iron);
      const y = eaves + 0.02, top = (x: number) => 10.76 + ((x < 0 ? x + 2.6 : 2.6 - x) * 3.88) / 12 - 0.12;
      p.rod(-HALF, y, z, HALF, y, z, 0.1);
      for (const e of [-1, 1]) {
        p.rod(e * HALF, y - 0.1, z, e * 2.6, 10.62, z, 0.11).rod(e * 2.6, y, z, e * 2.6, 12.1, z, 0.08).rod(e * 2.6, 12.05, z, 0, 12.85, z, 0.09);
        const xs = [HALF, 10.4, 7.8, 5.2, 2.6]; for (let i = 1; i < xs.length; i++) { const a = xs[i - 1]!, b = xs[i]!; if (i < 4) p.rod(e * b, y, z, e * b, top(-b), z, 0.055); p.rod(e * b, y, z, e * a, top(-a), z, 0.055); }
      }
      p.rod(-2.6, 10.62, z, 2.6, 10.62, z, 0.09).rod(-2.6, 10.6, z, 0, y, z, 0.055).rod(2.6, 10.6, z, 0, y, z, 0.055);
      p.ink(k.accent, M.iron); for (const e of [-1, 1]) disc(p, e * 2.6, y, z + 0.09, 0.2, 0.05, 10);
    }
  } else if (k.roof === "saw") {
    for (const z of [0.6, 4.2, 7.8, 11.4]) for (let i = 0; i < 4; i++) { const x = -HALF + i * 6.5; p.ink(k.iron, M.iron).rod(x, 6.55, z, x + 6.5, 6.55, z, 0.09).rod(x + 0.05, 9.68, z, x + 6.4, 6.5, z, 0.09).rod(x + 2.2, 6.55, z, x + 0.05, 9.4, z, 0.05).rod(x + 2.2, 6.55, z, x + 2.2, 8.6, z, 0.05).rod(x + 4.3, 6.55, z, x + 2.2, 8.6, z, 0.05).rod(x + 4.3, 6.55, z, x + 4.3, 7.55, z, 0.05); }
    // One painted column under every valley.
    for (const x of [-6.5, 6.5]) { p.ink(k.iron, M.iron).box(x - 0.13, x + 0.13, 0, 6.5, 0.12, 0.38, "").ink(k.accent).box(x - 0.16, x + 0.16, 0, 1.2, 0.1, 0.4, "").ink(W.iron); for (let i = 0; i < 3; i++) p.quad(x - 0.165, 0.1 + i * 0.4, 0.405, x + 0.165, 0.3 + i * 0.4, 0.405, x + 0.165, 0.48 + i * 0.4, 0.405, x - 0.165, 0.28 + i * 0.4, 0.405); }
  } else if (k.roof === "vaults") {
    // Brick ribs, and columns against the back wall.
    for (let j = 0; j < 3; j++) for (const z of [0.3, 4.1, 7.9, 11.7]) { const c = -8.67 + 8.67 * j, n = 12; p.ink(k.trim, M.ring); for (let i = 0; i < n; i++) { const a = PI * (1 - i / n), b = PI * (1 - (i + 1) / n), q = (t: number, r: number): Pt => [c + (4.02 - r) * cos(t), 6.2 + (2.7 - r) * sin(t)], A = q(a, 0.24), B = q(b, 0.24), C = q(b, 0), E = q(a, 0); p.quad(...A, z + 0.22, ...B, z + 0.22, ...C, z + 0.22, ...E, z + 0.22, [i, 0, i + 1, 0, i + 1, 1, i, 1]).quad(...A, z - 0.22, ...B, z - 0.22, ...B, z + 0.22, ...A, z + 0.22); } }
    for (const x of [-4.33, 4.33]) { p.ink(k.trim).lathe([[0.52, 0], [0.54, 0.24], [0.4, 0.36], [0.44, 0.5], [0.34, 0.66], [0.3, 4.9], [0.36, 5.04], [0.32, 5.14], [0.56, 5.7], [0.6, 6.2]], x, 0, 0.62, 12, true); }
  } else if (k.roof === "flat") {
    // Stepped beams, each with a lit edge.
    for (const x of [-8.67, 0, 8.67]) { p.ink(k.ceil[0]).box(x - 0.55, x + 0.55, 8.1, 8.6, 0, DEEP, "bu").box(x - 0.3, x + 0.3, 7.8, 8.1, 0, DEEP, "bu").ink(W.glow, M.lamp, { phase: 8, line: 1 }).box(x - 0.68, x - 0.56, 8.34, 8.42, 0.2, DEEP - 0.1, "u").box(x + 0.56, x + 0.68, 8.34, 8.42, 0.2, DEEP - 0.1, "u"); }
    for (const x of [-4.33, 4.33]) { p.ink(k.wall[0]).lathe([[0.5, 0], [0.5, 0.3], [0.36, 0.34], [0.36, 7.2], [0.5, 7.5], [0.5, 7.7], [0.7, 8.1], [0.7, 8.6]], x, 0, 0.6, 14, true).ink(k.trim, M.iron); for (const y of [0.36, 0.5, 6.9, 7.05, 7.62]) p.lathe([[0.38, 0], [0.42, 0.04], [0.38, 0.08]], x, y, 0.6, 14, true); }
  } else if (k.roof === "steep") {
    for (const z of [0.9, 4.4, 7.9, 11.3]) {
      p.ink(k.iron, M.paint); const y = eaves - 0.1;
      p.box(-HALF, HALF, y - 0.26, y + 0.12, z - 0.17, z + 0.17, "").box(-0.2, 0.2, y, 13.9, z - 0.15, z + 0.15, "");
      for (const e of [-1, 1]) { p.rod(e * (HALF + 1.4), 6.1, z, 0, 14.25, z, 0.17); p.rod(e * 0.2, y + 0.9, z, e * 5.2, 11.3, z, 0.13); p.rod(e * 7.3, y, z, e * 7.3, 9.9, z, 0.11); p.rod(e * HALF, y - 1.7, z, e * (HALF - 1.8), y - 0.2, z, 0.14); }
      p.ink(W.brass, M.iron).plate(star(0, y - 0.05, 0.34), z + 0.17, z + 0.24);
    }
  } else {
    // Bent ribs, like a boat turned over.
    for (const z of [0.4, 3.2, 6, 8.8, 11.6]) { const n = 22; p.ink(k.iron); for (let i = 0; i < n; i++) { const q = (t: number): V3 => { const a = PI * (1 - t / n); return [12.9 * cos(a), 6.4 + 4.48 * sin(a), z]; }; p.rod(...q(i), ...q(i + 1), 0.11); } }
    p.ink(k.trim, M.iron); for (const z of [3.2, 8.8]) p.rod(-12.6, 7.2, z, 12.6, 7.2, z, 0.05);
  }
}

/* ---- things every garage has ---- */
/** A cast-iron stair that winds up to the drawing office. */
export function winding(p: Press, x: number, z: number, high: number, paint: string, wood: string) {
  const n = 18, R = 1.28, from = 0.5, turn = -PI / 2 - 0.5 - 2 * PI;
  p.ink(paint, M.iron).lathe([[0.24, 0], [0.2, 0.1], [0.09, 0.2], [0.09, high + 1.2], [0.17, high + 1.3], [0.12, high + 1.45], [0.02, high + 1.55]], x, 0, z, 9, true);
  let last: V3 | null = null;
  for (let i = 1; i <= n; i++) {
    const a = from + (turn * i) / n, y = (high * i) / n;
    p.at(x, y, z, a, () => {
      p.ink(paint).quad(-0.34, 0, R, 0.34, 0, R, 0.07, 0, 0.08, -0.07, 0, 0.08).quad(-0.07, -0.08, 0.08, 0.07, -0.08, 0.08, 0.34, -0.08, R, -0.34, -0.08, R).quad(-0.34, -0.08, R, 0.34, -0.08, R, 0.34, 0, R, -0.34, 0, R).quad(0.34, -0.08, R, 0.07, -0.08, 0.08, 0.07, 0, 0.08, 0.34, 0, R).quad(-0.07, -0.08, 0.08, -0.34, -0.08, R, -0.34, 0, R, -0.07, 0, 0.08);
      p.ink(paint, M.iron, { line: 1 }).rod(0, 0, R - 0.07, 0, 1.05, R - 0.07, 0.024);
    });
    const top: V3 = [x + (R - 0.07) * sin(a), y + 1.07, z + (R - 0.07) * cos(a)];
    if (last) p.ink(wood).rod(...last, ...top, 0.045);
    last = top;
  }
}
/** A wheel standing upright and facing the reader. */
export function wheel(p: Press, x: number, y: number, z: number, r: number, wide = 0.34, rim = W.steel, spokes = 5) {
  p.ink(W.iron); tube(p, [x, y, z - wide], [x, y, z], r, r, 18, false); disc(p, x, y, z - 0.01, r, 0.02, 18);
  p.ink(rim); disc(p, x, y, z + 0.01, r * 0.66, 0.03, 16);
  p.ink(W.iron, M.paint, { line: 1 }); disc(p, x, y, z + 0.04, r * 0.52, 0.01, 14);
  p.ink(rim); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 2 * PI + 0.3, c = cos(a), q = sin(a), t = r * 0.07; p.quad(x - q * t, y + c * t, z + 0.06, x + q * t, y - c * t, z + 0.06, x + c * r * 0.6 + q * t, y + q * r * 0.6 - c * t, z + 0.06, x + c * r * 0.6 - q * t, y + q * r * 0.6 + c * t, z + 0.06); }
  disc(p, x, y, z + 0.05, r * 0.15, 0.04, 8);
}
/** A tin of paint with a run down its side. */
export function tin(p: Press, x: number, y: number, z: number, paint: string, k = 1, open = false) {
  p.ink(W.steel).lathe([[0.2 * k, 0], [0.2 * k, 0.4 * k], [0.21 * k, 0.42 * k], [0.02, 0.42 * k]], x, y, z, 11, true).ink(paint).lathe([[0.206 * k, 0.1 * k], [0.206 * k, 0.32 * k]], x, y, z, 11, true);
  p.box(x - 0.03 * k, x + 0.05 * k, y + 0.16 * k, y + 0.42 * k, z + 0.19 * k, z + 0.215 * k, "b");
  if (open) p.lathe([[0.18 * k, 0.425 * k], [0.02, 0.43 * k]], x, y, z, 11, true);
}
/** A small model of a car, whittled and painted. */
export function toy(p: Press, x: number, y: number, z: number, yaw: number, paint: string, k = 1) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.iron); for (const e of [-0.42, 0.42]) tube(p, [e * k, 0.11 * k, -0.24 * k], [e * k, 0.11 * k, 0.25 * k], 0.12 * k, 0.12 * k, 9);
    p.ink(paint).box(-0.74 * k, 0.74 * k, 0.1 * k, 0.32 * k, -0.22 * k, 0.22 * k, "");
    const o: Pt[] = [[-0.42, 0.32], [0.5, 0.32], [0.3, 0.52], [-0.24, 0.52]].map(([a, b]) => [a! * k, b! * k]);
    p.plate(o, -0.19 * k, 0.19 * k, true).ink(W.ice, M.paint, { line: 1 }).plate(([[-0.32, 0.34], [0.38, 0.34], [0.25, 0.48], [-0.2, 0.48]] as Pt[]).map(([a, b]): Pt => [a * k, b * k]), 0.19 * k, 0.2 * k);
  });
}
/** An engine out of its car, with everything on the outside. */
export function engine(p: Press, x: number, y: number, z: number, yaw: number, paint: string, k = 1) {
  p.at(x, y, z, yaw, () => {
    const b = (a: number, c: number, d: number, e: number, f: number, g: number) => p.box(a * k, c * k, d * k, e * k, f * k, g * k, "");
    p.ink(W.steel); b(-0.7, 0.7, 0, 0.3, -0.34, 0.34); p.ink(paint); b(-0.8, 0.8, 0.3, 0.85, -0.42, 0.42);
    for (const e of [-1, 1]) { p.ink(W.red); p.at(0, 0, 0, 0, () => { p.quad(-0.74 * k, 0.84 * k, e * 0.5 * k + 0.16 * k, 0.74 * k, 0.84 * k, e * 0.5 * k + 0.16 * k, 0.74 * k, 1.12 * k, e * 0.4 * k + 0.12 * k, -0.74 * k, 1.12 * k, e * 0.4 * k + 0.12 * k); b(-0.74, 0.74, 0.8, 1.06, e * 0.44 - 0.14, e * 0.44 + 0.14); }); p.ink(W.dark, M.iron); for (let i = 0; i < 4; i++) p.rod((-0.5 + i * 0.34) * k, 0.94 * k, e * 0.56 * k, (-0.42 + i * 0.3) * k, 0.4 * k, e * 0.72 * k, 0.055 * k); }
    p.ink(W.iron).lathe([[0.36 * k, 1.12 * k], [0.4 * k, 1.16 * k], [0.4 * k, 1.34 * k], [0.36 * k, 1.38 * k], [0.02, 1.38 * k]], 0, 0, 0, 14, true).ink(W.brass).lathe([[0.1 * k, 1.38 * k], [0.02, 1.44 * k]], 0, 0, 0, 8, true);
    p.at(0.82 * k, 0, 0, PI / 2, () => { p.ink(W.iron); disc(p, 0, 0.34 * k, 0, 0.24 * k, 0.1 * k, 14); disc(p, -0.24 * k, 0.86 * k, 0, 0.16 * k, 0.09 * k, 12); p.ink(W.steel); disc(p, 0, 0.34 * k, 0.1 * k, 0.12 * k, 0.03 * k, 10); disc(p, -0.24 * k, 0.86 * k, 0.09 * k, 0.07 * k, 0.03 * k, 8); });
  });
}
/** Spanners in order of size, hammers and a saw, each over its painted outline. */
export function toolwall(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, board: string, seed: number) {
  const r = rnd(seed + 19), H = y1 - y0;
  p.ink(board).box(x0, x1, y0, y1, z, z + 0.06, "b").ink(W.dark).box(x0 - 0.08, x1 + 0.08, y1, y1 + 0.09, z, z + 0.12, "b");
  let x = x0 + 0.3;
  const Z = z + 0.1, bar = (paint: string, a: number, b: number, c: number, d: number, t = 0.06) => { p.ink(paint, M.paint, { line: 1 }).box(a, b, c, d, Z, Z + t, "b"); };
  for (let i = 0; x < x1 - 0.2; i++) {
    const kind = i % 9, top = y1 - 0.16;
    if (kind < 4) { const l = H * (0.82 - kind * 0.11); bar(W.steel, x - 0.045, x + 0.045, top - l, top - 0.1); p.ink(W.steel, M.paint, { line: 1 }); disc(p, x, top - 0.1, Z, 0.12 - kind * 0.012, 0.06, 9); disc(p, x, top - l, Z, 0.11 - kind * 0.012, 0.06, 9); p.ink(board, M.paint, { line: 0 }); disc(p, x, top - 0.1, Z + 0.062, 0.055, 0.005, 8); p.box(x - 0.045, x + 0.045, top - l - 0.13, top - l + 0.01, Z + 0.06, Z + 0.068, "b"); x += 0.34; }
    else if (kind === 4) { bar(W.pale, x - 0.05, x + 0.05, top - H * 0.76, top - 0.16); bar(W.iron, x - 0.22, x + 0.2, top - 0.24, top, 0.14); x += 0.62; }
    else if (kind === 5 || kind === 6) { const c = kind === 5 ? W.crimson : W.mustard; bar(W.steel, x - 0.025, x + 0.025, top - H * 0.74, top - 0.4, 0.04); bar(c, x - 0.075, x + 0.075, top - 0.44, top, 0.1); x += 0.34; }
    else if (kind === 7) { p.ink(W.steel, M.paint, { line: 1 }); cut(p, [[x - 0.1, top - H * 0.8], [x + 0.08, top - H * 0.8], [x + 0.26, top - 0.4], [x - 0.1, top - 0.4]], Z, Z + 0.03); bar(W.wood, x - 0.12, x + 0.3, top - 0.42, top - 0.04, 0.08); p.ink(board, M.paint, { line: 1 }).box(x + 0.0, x + 0.18, top - 0.32, top - 0.14, Z + 0.08, Z + 0.086, "b"); x += 0.66; }
    else { p.ink(W.crimson, M.iron, { line: 1 }); for (const e of [-1, 1]) p.rod(x + e * 0.12, top - H * 0.62, Z + 0.03, x + e * 0.02, top - 0.32, Z + 0.03, 0.035); p.ink(W.steel, M.iron, { line: 1 }).rod(x - 0.02, top - 0.32, Z + 0.03, x + 0.06, top - 0.06, Z + 0.03, 0.04).rod(x + 0.02, top - 0.32, Z + 0.03, x - 0.06, top - 0.06, Z + 0.03, 0.04); x += 0.5; }
    if (r() < 0.12) x += 0.2;
  }
}
/** A heavy bench with a vice, an open tin or two and whatever is being mended. */
export function workbench(p: Press, x0: number, x1: number, z: number, top: string, seed: number, busy = true) {
  const r = rnd(seed + 7), m = (x0 + x1) / 2, w = x1 - x0;
  p.ink(top, M.plank); box(p, m, 1.18, z, w, 0.16, 1.34);
  p.ink(W.dark); for (const x of [x0 + 0.2, m, x1 - 0.2]) for (const e of [-0.5, 0.5]) box(p, x, 0, z + e, 0.2, 1.18, 0.2, "u"); box(p, m, 0.34, z, w - 0.3, 0.08, 1.1);
  for (let x = x0 + 0.5; x < x1 - 0.4; x += 0.75) { const c = MIXED[floor(r() * 8)]!; if (r() < 0.6) { p.ink(c); box(p, x, 0.42, z + 0.1, 0.6, 0.4 + r() * 0.2, 0.7); } else tin(p, x, 0.42, z + 0.3, c, 1.2); }
  if (!busy) return;
  // The vice.
  p.at(x1 - 0.55, 1.34, z + 0.5, 0, () => { p.ink(W.teal).box(-0.2, 0.2, 0, 0.16, -0.2, 0.2, "d").box(-0.1, 0.1, 0.16, 0.3, -0.14, 0.14, "").ink(W.steel).box(-0.3, 0.3, 0.3, 0.52, -0.1, 0.06, "").box(-0.3, 0.3, 0.3, 0.52, 0.12, 0.26, "").ink(W.iron, M.iron).rod(0, 0.34, 0.26, 0, 0.34, 0.5, 0.04).rod(-0.26, 0.34, 0.5, 0.26, 0.34, 0.5, 0.025); });
  for (let i = 0; i < 5; i++) tin(p, x0 + 0.35 + i * 0.44, 1.34, z - 0.3 + 0.16 * (i % 2), MIXED[(i * 3 + seed) % 8]!, 0.9, i % 2 === 0);
  p.ink(W.steel).lathe([[0.14, 0], [0.15, 0.12], [0.02, 0.36]], x0 + 2.7, 1.34, z + 0.1, 9, true); p.ink(W.steel, M.iron).rod(x0 + 2.7, 1.66, z + 0.1, x0 + 2.96, 1.8, z + 0.16, 0.02);
}
/** Dozens of small drawers with brass knobs. */
export function drawers(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, nx: number, ny: number, paints: string[], seed: number) {
  const r = rnd(seed + 3), a = (x1 - x0) / nx, b = (y1 - y0) / ny;
  p.ink(W.dark).box(x0 - 0.1, x1 + 0.1, y0, y1 + 0.1, z - 0.6, z, "b");
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + a * i, y = y0 + b * j, out = r() < 0.05 ? 0.4 : 0.05;
    p.ink(paints[floor(r() * paints.length)]!, M.paint, { line: 1 }).box(x + 0.035, x + a - 0.035, y + 0.035, y + b - 0.035, z, z + out, "b");
    p.ink(W.brass, M.iron, { line: 0 }).box(x + a / 2 - 0.05, x + a / 2 + 0.05, y + b / 2 - 0.035, y + b / 2 + 0.035, z + out, z + out + 0.05, "b");
  }
}
/** A stack of racking: tyres above, boxes and tins below. */
export function racking(p: Press, x0: number, x1: number, paint: string, seed: number, rows = 4, step = 1.62) {
  const r = rnd(seed + 29), w = x1 - x0;
  p.ink(paint, M.iron); for (const x of [x0, x1]) for (const z of [0.16, 1.2]) p.box(x - 0.05, x + 0.05, 0, rows * step + 0.3, z - 0.05, z + 0.05, "");
  for (let j = 0; j <= rows; j++) p.ink(paint).box(x0, x1, j * step + 0.12, j * step + 0.22, 0.12, 1.26, "lr");
  for (let j = 0; j < rows; j++) {
    const y = j * step + 0.22;
    if (j % 2) { const n = floor(w / 1.32); for (let i = 0; i < n; i++) wheel(p, x0 + (w * (i + 0.5)) / n, y + 0.64, 1.1, 0.63, 0.6, [W.steel, W.brass, W.cream][(i + j + seed) % 3]!, 5 + (i % 3)); }
    else for (let x = x0 + 0.1; x < x1 - 0.5; ) { const k = 0.5 + r() * 0.5, c = r() < 0.4 ? s("#b98a58") : MIXED[floor(r() * 8)]!; p.ink(c).box(x, min(x1 - 0.05, x + k), y, y + 0.45 + r() * 0.75, 0.4, 1.12, "b").ink(W.cream, M.paint, { line: 0 }).box(x + k * 0.2, x + k * 0.62, y + 0.12, y + 0.32, 1.12, 1.126, "b"); x += k + 0.07; }
  }
}
/** A tool chest on wheels, with a rag over its side. */
export function trolley(p: Press, x: number, z: number, yaw: number, paint: string) {
  p.at(x, 0, z, yaw, () => {
    p.ink(W.iron); for (const a of [-0.56, 0.56]) for (const b of [-0.3, 0.3]) tube(p, [a - 0.06, 0.13, b], [a + 0.06, 0.13, b], 0.13, 0.13, 9);
    p.ink(paint).box(-0.72, 0.72, 0.26, 1.28, -0.42, 0.42, "").ink(W.dark).box(-0.78, 0.78, 1.28, 1.36, -0.48, 0.48, "");
    for (const [y, t] of [[0.34, 0.34], [0.72, 0.2], [0.96, 0.24]] as const) p.ink(y === 0.72 ? W.cream : W.mustard, M.paint, { line: 1 }).box(-0.64, 0.64, y, y + t, 0.42, 0.46, "b").ink(W.iron, M.iron, { line: 1 }).box(-0.26, 0.26, y + t * 0.6, y + t * 0.6 + 0.05, 0.46, 0.54, "b");
    p.ink(paint, M.iron).rod(0.72, 1.02, -0.3, 0.92, 1.12, -0.3, 0.03).rod(0.72, 1.02, 0.3, 0.92, 1.12, 0.3, 0.03).rod(0.92, 1.12, -0.34, 0.92, 1.12, 0.34, 0.04);
    p.ink(W.crimson, M.cloth).quad(-0.7, 0.86, 0.5, -0.3, 0.8, 0.5, -0.34, 1.37, 0.49, -0.68, 1.37, 0.49).slab(-0.68, -0.34, 0.1, 0.49, 1.375);
    p.ink(W.steel, M.iron, { line: 1 }); for (let i = 0; i < 4; i++) p.rod(-0.16 + i * 0.13, 1.39, -0.3, -0.1 + i * 0.13, 1.39, 0.3 - i * 0.05, 0.026);
    tin(p, 0.5, 1.36, -0.05, W.cream, 0.9, true); p.ink(W.wood, M.iron).rod(0.5, 1.5, -0.05, 0.66, 2.02, -0.16, 0.026);
  });
}

/* ---- the drawing office ---- */
/** The profile of a car in a few pen lines, u from 0 to 1 and v upwards on the same scale. */
const PROFILE: Pt[][] = [
  [[0.03, 0.1], [0.02, 0.2], [0.09, 0.25], [0.3, 0.27], [0.42, 0.38], [0.66, 0.39], [0.82, 0.28], [0.96, 0.26], [0.98, 0.12], [0.88, 0.1]],
  [[0.72, 0.09], [0.3, 0.09]], [[0.34, 0.27], [0.44, 0.355], [0.64, 0.36], [0.76, 0.28], [0.34, 0.27]], [[0.53, 0.36], [0.54, 0.1]],
];
function sketch(at: (u: number, v: number) => V3, line: (a: V3, b: V3) => void) {
  for (const l of PROFILE) for (let i = 1; i < l.length; i++) line(at(...l[i - 1]!), at(...l[i]!));
  for (const x of [0.21, 0.79]) for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, b = ((i + 1) / 12) * 2 * PI; line(at(x + 0.085 * cos(a), 0.095 + 0.085 * sin(a)), at(x + 0.085 * cos(b), 0.095 + 0.085 * sin(b))); }
}
/** A tilted board with a car on it, a sliding rule and a lamp on an arm. */
export function drafting(p: Press, x: number, z: number, yaw: number, paper: string, pen: string) {
  p.at(x, 0, z, yaw, () => {
    const w = 2.5, l = 1.75, t = 1.05, c = cos(t), q = sin(t), at = (u: number, v: number, o = 0): V3 => [-w / 2 + w * u, 0.92 + l * v * q + o * c, 0.36 - l * v * c + o * q];
    p.ink(W.dark, M.iron); for (const e of [-0.95, 0.95]) p.rod(e, 0, 0.5, e, 1.9, -0.2, 0.06).rod(e, 0, -0.62, e, 1.7, 0.02, 0.06); p.rod(-0.95, 0.3, 0.36, 0.95, 0.3, 0.36, 0.05);
    const face = (u0: number, u1: number, v0: number, v1: number, o: number) => p.quad(...at(u0, v0, o), ...at(u1, v0, o), ...at(u1, v1, o), ...at(u0, v1, o));
    p.ink(W.pale); face(0, 1, 0, 1, 0.07); p.quad(...at(1, 0, 0), ...at(0, 0, 0), ...at(0, 1, 0), ...at(1, 1, 0)).quad(...at(0, 0, 0), ...at(1, 0, 0), ...at(1, 0, 0.07), ...at(0, 0, 0.07)).quad(...at(0, 1, 0.07), ...at(1, 1, 0.07), ...at(1, 1, 0), ...at(0, 1, 0)).quad(...at(1, 0, 0), ...at(1, 1, 0), ...at(1, 1, 0.07), ...at(1, 0, 0.07)).quad(...at(0, 1, 0), ...at(0, 0, 0), ...at(0, 0, 0.07), ...at(0, 1, 0.07));
    p.ink(paper, M.paint, { line: 1 }); face(0.07, 0.93, 0.1, 0.94, 0.08);
    p.ink(pen, M.paint, { line: 0 }); sketch((u, v) => at(0.13 + 0.74 * u, 0.26 + v * 1.06, 0.09), (a, b) => p.rod(...a, ...b, 0.011));
    p.ink(W.mustard); face(0, 1, 0.1, 0.17, 0.12);
  });
}
/** A chest of wide thin drawers for finished sheets. */
export function planChest(p: Press, x: number, z: number, w: number, rows: number, paint: string, yaw = 0) {
  p.at(x, 0, z, yaw, () => {
    const h = rows * 0.2 + 0.24;
    p.ink(paint); box(p, 0, 0, 0, w, h, 1.0); p.box(-w / 2 - 0.06, w / 2 + 0.06, h, h + 0.08, -0.54, 0.56, "");
    for (let i = 0; i < rows; i++) { p.ink(W.dark, M.paint, { line: 0 }).box(-w / 2 + 0.06, w / 2 - 0.06, 0.15 + i * 0.2, 0.165 + i * 0.2, 0.5, 0.506, "b"); p.ink(W.brass, M.iron, { line: 1 }); for (const e of [-0.28, 0.28]) p.box(e * w - 0.09, e * w + 0.09, 0.22 + i * 0.2, 0.26 + i * 0.2, 0.5, 0.55, "b"); }
  });
}
function office(h: Hall) {
  const { p, w, k, roof } = h, { y, x: X, z: Z } = LOFT, m = (-HALF + X) / 2, wide = X + HALF, over = min(roof.eaves, y + 4.4);
  // Floor on joists, with a painted steel edge.
  p.ink(W.wood, M.plank, { line: 1 }).slab(-HALF, X, 0, Z, y).ink(W.dark).slab(-HALF, X, 0, Z, y - 0.2, true);
  for (let i = 0; i < 6; i++) p.box(-HALF + ((i + 0.5) * wide) / 6 - 0.1, -HALF + ((i + 0.5) * wide) / 6 + 0.1, y - 0.46, y - 0.2, 0, Z, "bu");
  p.ink(k.iron).box(-HALF, X + 0.14, y - 0.5, y + 0.02, Z - 0.02, Z + 0.12, "b").box(X, X + 0.14, y - 0.5, y + 0.02, 0, Z, "b").ink(k.accent, M.iron, { line: 0 }); for (let i = 0; i < 16; i++) disc(p, -HALF + 0.3 + i * 0.48, y - 0.24, Z + 0.12, 0.055, 0.03, 6);
  // One iron column at the corner and brackets along the wall.
  p.ink(k.iron, M.iron).lathe([[0.3, 0], [0.3, 0.14], [0.18, 0.3], [0.15, 0.5], [0.13, y - 1.1], [0.2, y - 1.0], [0.16, y - 0.9], [0.34, y - 0.56], [0.36, y - 0.5]], X - 0.06, 0, Z - 0.12, 10, true); p.rod(X - 0.06, y - 1.5, Z - 0.12, X - 1.1, y - 0.5, Z - 0.12, 0.06);
  // Its own colour on the wall, and a rail.
  const back = lights(k, roof.eaves).office, q = back && hole(k.window[0], back.x, back.w, back.foot, back.spring, back.rise);
  w.ink(k.studio, M.plaster, { phase: 120 }); if (q) wall(w, -HALF, X, y, over, [q], 0.05); else sheetOf(w, under(roof, -HALF, X, y), 0.05); w.at(-HALF, 0, Z, PI / 2, () => w.face(0, Z, y, over, 0.05));
  w.ink(k.trim).box(-HALF, X, y + 1.0, y + 1.08, 0, 0.12, "blr").box(X - 0.12, X, y, over, 0, 0.16, "bl");
  p.ink(k.iron, M.iron, { line: 1 }); const n = 22; for (let i = 0; i <= n; i++) { const x = -HALF + 0.1 + ((wide - 0.1) * i) / n; p.rod(x, y, Z, x, y + 1.05, Z, 0.022); if (i < n && i % 2 === 0) hoop(p, x + wide / n / 2, y + 0.8, Z, 0.11, PI / 2, 0, 0.016, 8); }
  for (let i = 1; i < 4; i++) p.rod(X, y, Z - i * 0.45, X, y + 1.05, Z - i * 0.45, 0.022); p.ink(W.wood).rod(-HALF, y + 1.08, Z, X, y + 1.08, Z, 0.055).rod(X, y + 1.08, Z, X, y + 1.08, Z - 1.4, 0.055);
  p.at(0, y, 0, 0, () => {
    const c = h.room;
    drafting(p, X - 2.0, 2.7, -0.42, k.paper === "blue" || k.paper === "night" ? s("#2b5288") : W.paper, k.paper === "blue" || k.paper === "night" ? W.paper : W.iron);
    c.people.push({ x: X - 3.1, y, z: 3.5, yaw: 2.35, pose: 7, who: 1, look: "office" });
    planChest(p, -HALF + 1.5, 0.62, 2.4, 6, W.wood); toy(p, -HALF + 1.0, 1.52, 0.66, 0.2, k.accent, 0.9); toy(p, -HALF + 2.1, 1.52, 0.6, -0.16, W.teal, 0.8);
    p.ink(W.clay).lathe([[0.2, 0], [0.24, 0.5], [0.22, 0.52]], -HALF + 3.2, 0, 0.5, 9, true); p.ink(W.paper); for (let i = 0; i < 5; i++) tube(p, [-HALF + 3.1 + i * 0.05, 0.1, 0.46 + 0.04 * (i % 2)], [-HALF + 2.98 + i * 0.13, 1.35 + 0.12 * (i % 3), 0.4 + 0.08 * (i % 3)], 0.05, 0.05, 6);
    pinned(p, -HALF + 1.6, 2.35, 0.08, 4, 2, 0.5, 0.62, h.g.id.length * 7);
    if (roof.eaves > 7) bookcase(p, X - 0.62, 0.05, 0.95, 2, 9, { deep: 0.5, high: 0.72, paint: W.wood });
    deskLamp(p, -HALF + 0.5, 1.52, 0.7, 0.7, k.accent);
    swivel(p, -HALF + 1.8, 2.5, 0.5, W.teal); plant(p, -HALF + 0.6, 0, 4.4, 1.7, "broad", W.clay, 5);
    { const top = h.roof.under(X - 2.4) - y; p.at(0, top - 4.6, 0, 0, () => hang(p, X - 2.4, 3.1 - top + 4.6, 3.0, "enamel", k.accent)); }
  });
  // Under it, the parts counter and somewhere to drink tea.
  drawers(p, -HALF + 0.4, X - 1.5, 0.3, 3.5, 0.62, 9, 7, [W.teal, W.deep, W.teal, W.mustard, W.clay], 11);
  p.ink(W.wood); box(p, -HALF + 3.2, 3.62, 0.36, 5.2, 0.1, 0.7); for (let i = 0; i < 9; i++) tin(p, -HALF + 0.9 + i * 0.56, 3.72, 0.36, MIXED[(i * 5) % 8]!, 1.05);
}

/** The hall's own furniture along the back and right walls. */
function hall(h: Hall) {
  const { p, w, k } = h, S = sheetFor(k.roof), room = S.y - S.h / 2 - 2.35, has = (what: string) => !k.without?.includes(what);
  // The sheet hangs from a batten on two cords.
  p.ink(W.wood).box(S.x - S.w / 2 - 0.2, S.x + S.w / 2 + 0.2, S.y + S.h / 2, S.y + S.h / 2 + 0.17, 0.06, S.z + 0.12, "").box(S.x - S.w / 2 - 0.12, S.x + S.w / 2 + 0.12, S.y - S.h / 2 - 0.12, S.y - S.h / 2 + 0.02, 0.08, S.z + 0.1, "").ink(W.brass); for (const e of [-1, 1]) ball(p, S.x + e * (S.w / 2 + 0.26), S.y + S.h / 2 + 0.085, S.z, 0.12, 0.12, 8);
  w.ink(W.iron, M.paint, { line: 0 }).face(S.x - S.w / 2 - 0.1, S.x + S.w / 2 + 0.14, S.y - S.h / 2 - 0.2, S.y + S.h / 2, 0.03);
  if (room > 0.9 && has("tools")) toolwall(p, -3.2, 2.4, 2.1, 2.1 + min(1.6, room), 0.02, s("#e0b878"), h.g.id.length);
  if (has("bench")) workbench(p, -3.3, 3.6, 0.86, W.pale, h.g.id.length * 3);
  if (has("engine")) engine(p, 1.2, 1.34, 0.8, 0.2, k.accent, 0.82);
  if (has("rack")) racking(p, 8.4, 12.7, k.iron, h.g.id.length * 5, roof4(h));
  winding(p, -4.42, 3.25, LOFT.y, k.iron, W.wood);
  // Red cabinet under the window.
  if (has("chest")) p.at(6, 0, 0.72, 0, () => { p.ink(W.crimson).box(-1.35, 1.35, 0.22, 1.66, -0.5, 0.5, ""); p.ink(W.iron); for (const a of [-1.1, 1.1]) tube(p, [a - 0.07, 0.12, 0.3], [a + 0.07, 0.12, 0.3], 0.12, 0.12, 9); p.ink(W.dark, M.paint, { line: 0 }); for (let i = 0; i < 5; i++) p.box(-1.28, 1.28, 0.4 + i * 0.25, 0.415 + i * 0.25, 0.5, 0.506, "b"); p.box(-0.01, 0.01, 0.25, 1.62, 0.5, 0.506, "b"); p.ink(W.steel, M.iron, { line: 1 }); for (let i = 0; i < 5; i++) for (const e of [-0.66, 0.66]) p.box(e - 0.36, e + 0.36, 0.52 + i * 0.25, 0.56 + i * 0.25, 0.5, 0.56, "b"); teapot(p, -0.7, 1.68, 0, 0.3, W.teal, 0.9); cup(p, -0.1, 1.68, 0.16); cup(p, 0.2, 1.68, 0.1, W.sky); });
  if (has("chest")) cat(p, 6.95, 1.68, 0.74, 0.4, W.orange, true);
  // Work lamps over the disc.
  if (has("lamps")) for (const x of [-1.6, 1.5, 4.6]) { const top = h.roof.under(x), y = min(top - 0.9, max(S.y + S.h / 2 + 0.7, h.roof.eaves - 0.6)); p.at(0, top - 4.6, 0, 0, () => hang(p, x, y - top + 4.6, 8.6, "enamel", k.accent)); }
  // A trolley, and a tin of paint left where somebody will kick it.
  if (!has("trolley")) return crew();
  trolley(p, -5.1, 9.9, 0.5, W.teal);
  tin(p, 7.15, 0, 10.9, k.accent, 1.3, true); p.ink(W.wood).rod(7.1, 0.5, 10.9, 7.5, 1.05, 10.7, 0.03);
  crew();
  function crew() { if (has("crew")) h.people.push({ x: 7.05, y: 0, z: 2.5, yaw: -0.9, pose: 4, who: 2, look: "worker" }, { x: -3.0, y: 0, z: 2.3, yaw: 2.9, pose: 7, who: 3, look: "worker" }); }
}
const roof4 = (h: Hall) => (h.roof.eaves > 6.9 ? 4 : 3);

/** The disc the chosen car turns on: planks in a brass ring, marked in degrees like a drawing tool. */
function turning(k: Kit) {
  const p = new Press(), R = STAGE.r, n = 48;
  p.ink(W.iron).lathe([[R, 0.01], [R, 0.09]], 0, 0, 0, n, true);
  const ring = (r0: number, r1: number, y: number, paint: string, stuff: Matter = M.paint, line = 1) => { p.ink(paint, stuff, { line }); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; p.quad(r0 * sin(a), y, r0 * cos(a), r1 * sin(a), y, r1 * cos(a), r1 * sin(b), y, r1 * cos(b), r0 * sin(b), y, r0 * cos(b)); } };
  ring(R - 0.46, R, 0.09, W.brass);
  ring(0, R - 0.46, 0.085, k.floor[0], M.plank);
  p.ink(W.iron, M.paint, { line: 0 });
  for (let i = 0; i < 72; i++) { const a = (i / 72) * 2 * PI, l = i % 6 ? 0.16 : 0.32; p.at(0, 0, 0, a, () => p.slab(-0.022, 0.022, R - 0.08 - l, R - 0.08, 0.096)); }
  return p.done();
}

export function workshop(g: Garage, eye: Eye): Workshop {
  const k = KITS[g.id]!, roof = roofOf(k.roof), p = new Press(), w = new Press(), out = extras(), people: Stand[] = [], r = rnd(g.id.length * 31 + g.id.charCodeAt(0));
  const room: Room = { p, shell: w, half: HALF, tone: k.accent, n: 5, r, out, people };
  const h: Hall = { g, k, roof, eye, p, w, yard: new Press(), near: new Press(), far: new Press(), blind: new Press(), apron: new Press(), garden: {}, out, people, notes: [], movers: [], r, room };
  shell(h);
  rafters(h);
  office(h);
  hall(h);
  const place = PLACES[g.id] ?? PLACES.northstar!;
  place.inside(h);
  blindOf(h);
  place.outside(h);
  // The foreground sinks into ink, so the eye goes to the car.
  const sink = [[DEEP - 0.12, 0], [DEEP + 0.5, 0.4], [DEEP + 1.4, 0.92], [DEEP + 2.4, 1], [DEEP + 12, 1]] as const;
  h.apron.ink(...k.floor, { line: 0 });
  for (let i = 1; i < sink.length; i++) { const [a, u] = sink[i - 1]!, [b, v] = sink[i]!; h.apron.quad(-HALF, 0.006, b, HALF, 0.006, b, HALF, 0.006, a, -HALF, 0.006, a, undefined, [v, u]); }
  return { shell: w.done(), things: p.done(), yard: h.yard.done(), near: h.near.done(), far: h.far.done(), apron: h.apron.done(), blind: h.blind.f ? h.blind.done() : null, disc: turning(k), garden: h.garden, out, people, notes: h.notes, roof, kit: k, movers: h.movers.map(({ p: m, ...rest }) => ({ ...rest, shape: m.done() })) };
}

/** Lines that hold an engine on a hook. */
export function hoist(p: Press, x: number, z: number, top: number, y: number, paint: string) {
  p.ink(paint).box(x - 0.34, x + 0.34, top - 0.5, top, z - 0.24, z + 0.24, ""); p.ink(W.iron, M.iron, { line: 1 }).rod(x - 0.1, y + 0.4, z, x - 0.1, top - 0.5, z, 0.03).rod(x + 0.1, y + 0.4, z, x + 0.1, top - 0.5, z, 0.03);
  p.ink(W.mustard).box(x - 0.16, x + 0.16, y + 0.2, y + 0.46, z - 0.1, z + 0.1, ""); p.ink(W.iron, M.iron); cable(p, [[x, y + 0.2, z], [x + 0.13, y + 0.06, z], [x + 0.1, y - 0.1, z], [x - 0.06, y - 0.12, z]], 0.045);
}
