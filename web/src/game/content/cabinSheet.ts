import * as T from "three";
import type { CarVariant } from "./cars";

/**
 * The instrument maker's sheet: dial faces for six cars, small gauges, a radio, the
 * taxi meter and the badges on the steering wheels, drawn once with a pen.
 * Everything outside a round face is left empty, so a dial can sit on any panel.
 */
const W = 2048, H = 1024, INK = "#14151b", CREAM = "#f4e6c4", TAU = Math.PI * 2;
type C = CanvasRenderingContext2D;
type Box = [x: number, y: number, w: number, h: number];
export type Rect = [number, number, number, number];

export const CARS: CarVariant[] = ["cm1", "cm3", "cm4", "cm5", "cm6", "cm7"];
const cells = {
  gauge: (i: number): Box => [1536 + (i % 2) * 128, Math.floor(i / 2) * 128, 128, 128],
  ribbon: (): Box => [0, 512, 1024, 192],
  meter: (): Box => [1024, 512, 512, 256],
  screen: (): Box => [1536, 512, 512, 256],
  badge: (i: number): Box => [i * 128, 768, 128, 128],
  radio: (i: number): Box => [1024, 768 + i * 128, 512, 128],
  chart: (): Box => [1536, 768, 256, 256],
  rally: (): Box => [1792, 768, 256, 128],
  clock: (): Box => [1792, 896, 128, 128],
};
/** Where a drawing sits. The 2 tells the shader to look on this sheet; `lit` makes it shine after dark. */
const place = ([x, y, w, h]: Box, lit: boolean): Rect => {
  const e = 1.5, up = lit ? 2 : 0;
  return [2 + (x + e) / W, up + 1 - (y + h - e) / H, 2 + (x + w - e) / W, up + 1 - (y + e) / H];
};
export const onSheet = (name: keyof typeof cells, i = 0, lit = true) => place(cells[name](i), lit);
/** The speed dial (0) or the engine dial (1) of a car. */
export const dialOf = (id: CarVariant, kind: 0 | 1) => place([CARS.indexOf(id) * 256, kind * 256, 256, 256], true);

/** The highest number on the speed dial. A little more than the car can do. */
export const TOP: Record<CarVariant, number> = { cm1: 200, cm3: 240, cm4: 180, cm5: 160, cm6: 180, cm7: 200 };
/** Needles start at half past seven and swing round to half past four. */
export const SWEEP = TAU * 0.75;
const START = TAU * 0.375;

type Face = { ground: string; ink: string; hot: string; ring: string; font: string; band?: string };
const FACES: Record<CarVariant, Face> = {
  cm1: { ground: "#15171d", ink: CREAM, hot: "#e2512c", ring: "#c9a45a", font: "italic 700" },
  cm3: { ground: "#0d0f16", ink: "#ffb46a", hot: "#ff3d2a", ring: "#a5232b", font: "800" },
  cm4: { ground: "#f0dcae", ink: INK, hot: "#b3282b", ring: "#1d6f6c", font: "700" },
  cm5: { ground: "#f3e4bf", ink: "#22304f", hot: "#d8472b", ring: "#dc8f2c", font: "800" },
  cm6: { ground: "#1d2620", ink: "#e9dcae", hot: "#e08a2c", ring: "#8c8f58", font: "700" },
  cm7: { ground: "#e9dcbc", ink: "#17434a", hot: "#a8232c", ring: "#1f7f80", font: "italic 700" },
};

const disc = (c: C, x: number, y: number, r: number, fill: string | null, line = 0, edge = INK) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.lineWidth = line; c.strokeStyle = edge; c.stroke(); }
};
const words = (c: C, text: string, x: number, y: number, font: string, fill: string) => {
  c.font = font;
  c.fillStyle = fill;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, x, y);
};
const SANS = '"Arial Narrow",Arial,sans-serif';

function dial(c: C, id: CarVariant, kind: 0 | 1) {
  const f = FACES[id], top = kind ? 8 : TOP[id], step = kind ? 1 : id === "cm3" ? 40 : 20, many = top / step, angle = (v: number) => START + (v / top) * SWEEP;
  disc(c, 128, 128, 126, f.ring);
  disc(c, 128, 128, 114, f.ground, 5);
  // The part of the scale where you should lift your foot.
  c.beginPath();
  c.arc(128, 128, 99, angle(top * (kind ? 0.78 : 0.85)), angle(top));
  c.lineWidth = 13;
  c.strokeStyle = f.hot;
  c.stroke();
  for (let i = 0; i <= many * 2; i++) {
    const a = angle((i / 2) * step), big = i % 2 === 0, r = big ? 91 : 97;
    c.beginPath();
    c.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    c.lineTo(128 + Math.cos(a) * 107, 128 + Math.sin(a) * 107);
    c.lineWidth = big ? 6 : 3;
    c.strokeStyle = f.ink;
    c.stroke();
    const every = kind ? 2 : 4;
    if (i % every === 0) {
      // Every figure keeps the same distance to its stroke, wide or narrow: the shape of the word decides how far in it stands.
      const text = String((i / 2) * step), font = `${f.font} ${kind ? 34 : 28}px ${SANS}`;
      c.font = font;
      const w = Math.abs(Math.cos(a)) * c.measureText(text).width * 0.5, h = Math.abs(Math.sin(a)) * (kind ? 12.5 : 10.5), far = 80 - (Math.hypot(w, h) + w + h) * 0.5;
      words(c, text, 128 + Math.cos(a) * far, 129 + Math.sin(a) * far, font, f.ink);
    }
  }
  // The unit stands where no figure comes near it: at the foot of the dial, or under the top figure where the foot is taken.
  // The narrow letters of the first car also fit between 0 and 8, where the film looks at them.
  words(c, kind ? "x1000" : "km/h", 128, kind && id === "cm1" ? 176 : id === "cm5" && !kind ? 84 : 208, `${f.font} 18px ${SANS}`, f.ink);
  if (id === "cm5" && !kind) { disc(c, 128, 212, 12, f.hot); disc(c, 128, 212, 5, f.ground); }
  if (id === "cm1") disc(c, 128, 128, 34, null, 2, f.ring);
}
function gauge(c: C, i: number) {
  const [text, left, right] = ([["FUEL", "E", "F"], ["TEMP", "C", "H"], ["OIL", "0", "9"], ["AMP", "-", "+"]] as const)[i]!;
  disc(c, 64, 64, 62, "#c9a45a");
  disc(c, 64, 64, 54, "#17191f", 4);
  for (let k = 0; k <= 6; k++) {
    const a = TAU * (0.56 + (k / 6) * 0.38);
    c.beginPath();
    c.moveTo(64 + Math.cos(a) * 36, 70 + Math.sin(a) * 36);
    c.lineTo(64 + Math.cos(a) * 46, 70 + Math.sin(a) * 46);
    c.lineWidth = 4;
    c.strokeStyle = k > 4 ? "#e2512c" : CREAM;
    c.stroke();
  }
  const a = TAU * (0.6 + 0.22 * ((i * 0.37 + 0.3) % 1));
  c.beginPath();
  c.moveTo(64, 72);
  c.lineTo(64 + Math.cos(a) * 40, 72 + Math.sin(a) * 40);
  c.lineWidth = 5;
  c.strokeStyle = "#ee6a2c";
  c.stroke();
  disc(c, 64, 72, 7, CREAM);
  words(c, text, 64, 95, `700 20px ${SANS}`, CREAM);
  words(c, left, 27, 82, `700 18px ${SANS}`, CREAM);
  words(c, right, 101, 82, `700 18px ${SANS}`, CREAM);
}
const panel = (c: C, w: number, h: number, fill: string, edge: string) => {
  c.fillStyle = INK;
  c.fillRect(0, 0, w, h);
  c.fillStyle = edge;
  c.fillRect(6, 6, w - 12, h - 12);
  c.fillStyle = INK;
  c.fillRect(14, 14, w - 28, h - 28);
  c.fillStyle = fill;
  c.fillRect(19, 19, w - 38, h - 38);
};
/** The number on the ribbon runs from the left edge to the right edge of this part of the drawing. */
export const RIBBON = [0.08, 0.92] as const;
function ribbon(c: C) {
  panel(c, 1024, 192, "#e9dcbc", "#c9ccc8");
  const top = TOP.cm7, at = (v: number) => 1024 * (RIBBON[0] + (v / top) * (RIBBON[1] - RIBBON[0]));
  c.fillStyle = "#a8232c";
  c.fillRect(at(170), 118, at(top) - at(170), 18);
  for (let v = 0; v <= top; v += 10) {
    c.fillStyle = "#17434a";
    c.fillRect(at(v) - (v % 20 ? 2 : 4), v % 20 ? 116 : 104, v % 20 ? 4 : 8, v % 20 ? 20 : 32);
    if (v % 20 === 0) words(c, String(v), at(v), 68, `italic 700 46px ${SANS}`, "#17434a");
  }
  c.fillStyle = "#17434a";
  c.fillRect(at(0), 136, at(top) - at(0), 6);
}
function meter(c: C) {
  panel(c, 512, 256, "#20100d", "#e0a02c");
  words(c, "کرایہ", 104, 52, `700 44px "Urdu Typesetting","Noto Naskh Arabic","Segoe UI",Tahoma,serif`, "#ffcf66");
  words(c, "FARE  Rs", 356, 54, `800 38px ${SANS}`, "#ffcf66");
  // Seven little bars for each number.
  const BARS: Record<string, string> = { 0: "abcdef", 2: "abged", 4: "fgbc", 8: "abcdefg", 5: "afgcd" };
  "0245".split("").forEach((n, i) => {
    const x = 60 + i * 106, y = 92, w = 66, h = 124, t = 14, on = BARS[n]!;
    const bar = (k: string, bx: number, by: number, bw: number, bh: number) => { c.fillStyle = on.includes(k) ? "#ff5a2a" : "#3a1712"; c.fillRect(x + bx, y + by, bw, bh); };
    bar("a", t, 0, w - 2 * t, t); bar("g", t, h / 2 - t / 2, w - 2 * t, t); bar("d", t, h - t, w - 2 * t, t);
    bar("f", 0, t, t, h / 2 - t * 1.4); bar("b", w - t, t, t, h / 2 - t * 1.4);
    bar("e", 0, h / 2 + t * 0.4, t, h / 2 - t * 1.4); bar("c", w - t, h / 2 + t * 0.4, t, h / 2 - t * 1.4);
  });
}
function screen(c: C) {
  panel(c, 512, 256, "#0c0e15", "#8f1f28");
  // A bar of light that climbs from amber to red, and a plan of the circuit.
  for (let i = 0; i < 22; i++) {
    c.fillStyle = i > 17 ? "#ff3d2a" : i > 12 ? "#ff8a3a" : "#ffb46a";
    const h = 20 + i * 2.6;
    c.fillRect(36 + i * 20, 96 - h, 13, h);
  }
  c.beginPath();
  c.moveTo(60, 214); c.lineTo(60, 160); c.quadraticCurveTo(64, 124, 108, 130); c.lineTo(168, 148); c.quadraticCurveTo(206, 158, 196, 190); c.quadraticCurveTo(186, 220, 140, 212); c.quadraticCurveTo(108, 200, 104, 222); c.quadraticCurveTo(72, 236, 60, 214);
  c.lineWidth = 7; c.strokeStyle = "#ffb46a"; c.stroke();
  disc(c, 168, 148, 9, "#ff3d2a");
  words(c, "OIL 5.2", 366, 150, `800 40px ${SANS}`, "#ffb46a");
  words(c, "WATER 88", 366, 200, `800 40px ${SANS}`, "#ffb46a");
}
function badge(c: C, i: number) {
  const [a, b, d] = ([["#7c2320", "#e0a83c", CREAM], ["#14151b", "#b3282b", "#e8e2d2"], ["#e0a02c", INK, "#f6e3b0"], ["#1f6f6d", "#e9b63e", "#d8472b"], ["#4a5230", "#d9c48a", "#e08a2c"], ["#17606a", "#d8dcd6", "#a8232c"]] as const)[i]!;
  disc(c, 64, 64, 62, b);
  disc(c, 64, 64, 52, a, 4);
  c.save();
  c.translate(64, 64);
  c.fillStyle = d;
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  if (i === 0) for (let k = 0; k < 10; k++) { const r = k % 2 ? 16 : 42, t = (k / 10) * TAU - TAU / 4; c.lineTo(Math.cos(t) * r, Math.sin(t) * r); }
  else if (i === 1) { c.moveTo(0, -42); c.lineTo(32, 34); c.lineTo(0, 14); c.lineTo(-32, 34); }
  else if (i === 2) { for (let x = -2; x < 2; x++) for (let y = -1; y < 1; y++) if ((x + y) & 1) c.rect(x * 18, y * 18, 18, 18); }
  else if (i === 3) for (let k = 0; k <= 48; k++) { const t = (k / 48) * TAU, r = 25 + 16 * Math.cos(t * 6); c.lineTo(Math.cos(t) * r, Math.sin(t) * r); }
  else if (i === 4) { c.moveTo(-42, 28); c.lineTo(-12, -30); c.lineTo(6, 2); c.lineTo(18, -14); c.lineTo(42, 28); }
  else { c.moveTo(-36, 24); c.lineTo(-40, -20); c.lineTo(-16, 0); c.lineTo(0, -34); c.lineTo(16, 0); c.lineTo(40, -20); c.lineTo(36, 24); }
  c.closePath();
  c.fill();
  c.stroke();
  if (i === 3) disc(c, 0, 0, 12, b, 4);
  c.restore();
}
function radio(c: C, i: number) {
  panel(c, 512, 128, i ? "#f0dcae" : "#1a1c22", i ? "#c9ccc8" : "#c9a45a");
  const ink = i ? "#17434a" : "#ffcf7a";
  for (let k = 0; k < 25; k++) { c.fillStyle = ink; c.fillRect(40 + k * 18, 30, 3, k % 4 ? 14 : 26); }
  ["88", "92", "96", "100", "104", "108"].forEach((t, k) => words(c, t, 46 + k * 84, 78, `700 28px ${SANS}`, ink));
  c.fillStyle = "#e2512c";
  c.fillRect(214, 24, 8, 80);
}
function chart(c: C) {
  // A folded road map: green valley, blue river, red road.
  c.fillStyle = "#e8d3a2"; c.fillRect(0, 0, 256, 256);
  c.fillStyle = "#93a05a"; c.beginPath(); c.moveTo(0, 60); c.bezierCurveTo(80, 20, 90, 130, 170, 90); c.lineTo(256, 130); c.lineTo(256, 0); c.lineTo(0, 0); c.fill();
  const line = (color: string, w: number, pts: number[]) => { c.beginPath(); c.moveTo(pts[0]!, pts[1]!); for (let k = 2; k < pts.length; k += 4) c.quadraticCurveTo(pts[k]!, pts[k + 1]!, pts[k + 2]!, pts[k + 3]!); c.lineWidth = w; c.strokeStyle = color; c.stroke(); };
  line("#2b6c86", 14, [0, 170, 70, 120, 120, 170, 190, 230, 256, 180]);
  line("#b3282b", 8, [30, 256, 60, 150, 130, 140, 200, 120, 210, 0]);
  c.fillStyle = "rgba(20,21,27,.22)"; c.fillRect(0, 0, 84, 256); c.fillRect(170, 0, 86, 256);
  c.lineWidth = 8; c.strokeStyle = INK; c.strokeRect(0, 0, 256, 256);
  c.lineWidth = 4; for (const x of [84, 170]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); }
}
function rally(c: C) {
  panel(c, 256, 128, "#f3e4bf", "#b3282b");
  words(c, "PASS RALLY", 128, 40, `800 30px ${SANS}`, "#b3282b");
  words(c, "07", 128, 84, `900 56px ${SANS}`, INK);
}
function clock(c: C) {
  disc(c, 64, 64, 62, "#c9ccc8");
  disc(c, 64, 64, 53, "#e9dcbc", 4);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; disc(c, 64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42, k % 3 ? 3 : 6, "#17434a"); }
  c.strokeStyle = INK;
  for (const [a, r, w] of [[0.2, 34, 6], [2.6, 24, 8]] as const) { c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); c.lineWidth = w; c.stroke(); }
}

let sheet: T.CanvasTexture | null = null;
export function cabinSheet(): T.Texture {
  if (sheet) return sheet;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.lineJoin = c.lineCap = "round";
  const into = ([x, y, w, h]: Box, draw: () => void) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(); c.restore(); };
  CARS.forEach((id, i) => { for (const kind of [0, 1] as const) into([i * 256, kind * 256, 256, 256], () => dial(c, id, kind)); });
  for (let i = 0; i < 4; i++) into(cells.gauge(i), () => gauge(c, i));
  for (let i = 0; i < 6; i++) into(cells.badge(i), () => badge(c, i));
  for (let i = 0; i < 2; i++) into(cells.radio(i), () => radio(c, i));
  into(cells.ribbon(), () => ribbon(c));
  into(cells.meter(), () => meter(c));
  into(cells.screen(), () => screen(c));
  into(cells.chart(), () => chart(c));
  into(cells.rally(), () => rally(c));
  into(cells.clock(), () => clock(c));
  sheet = new T.CanvasTexture(canvas);
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.anisotropy = 4;
  return sheet;
}
