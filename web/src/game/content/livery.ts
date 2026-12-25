import * as T from "three";

/**
 * The paint shop. Lorry and rickshaw art, slogans, route boards and number plates,
 * all on one sheet so every vehicle can share a material. The motifs are the ones
 * Pakistani truck painters use: roses, peacocks, eyes, lakes under orange hills.
 */
const W = 2048, H = 1024;
const RED = "#b3282b", TEAL = "#0e6f6c", GOLD = "#f0a528", BLUE = "#24397c", GREEN = "#1f6e48", PINK = "#c23c68", CREAM = "#f9e8c0", INK = "#15161d", SKY = "#4fa3b0", ORANGE = "#dc6a2a";
type C = CanvasRenderingContext2D;
type Box = [x: number, y: number, w: number, h: number];

const TILES = 8, BOARDS = 8, PLATES = 4;
const cellOf = {
  medallion: [0, 0, 512, 512] as Box, peacock: [512, 0, 512, 512] as Box, lake: [1024, 0, 1024, 512] as Box,
  tile: (i: number): Box => [(((i % TILES) + TILES) % TILES) * 256, 512, 256, 256],
  border: (i: number): Box => [(i % 2) * 1024, 768 + (Math.floor(i / 2) % 2) * 64, 1024, 64],
  board: (i: number): Box => [(i % 4) * 512, 896 + (Math.floor(i / 4) % 2) * 64, 512, 64],
  plate: (i: number): Box => [3 * 512 + (((i % PLATES) + PLATES) % PLATES) * 128, 960, 128, 64],
};
/** Where a picture sits on the sheet, as [left, bottom, right, top]. */
export function art(name: "medallion" | "peacock" | "lake"): [number, number, number, number];
export function art(name: "tile" | "border" | "board" | "plate", i: number): [number, number, number, number];
export function art(name: keyof typeof cellOf, i = 0): [number, number, number, number] {
  const c = cellOf[name], [x, y, w, h] = typeof c === "function" ? c(i) : c, e = 1.5;
  return [(x + e) / W, 1 - (y + h - e) / H, (x + w - e) / W, 1 - (y + e) / H];
}

const TAU = Math.PI * 2;
function shape(c: C, fill: string | null, line = 0, draw: () => void) {
  c.beginPath();
  draw();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
}
const disc = (c: C, x: number, y: number, r: number, fill: string, line = 0) => shape(c, fill, line, () => c.arc(x, y, r, 0, TAU));
function petals(c: C, x: number, y: number, r: number, n: number, fill: string, tip: string, line = 4, turn = 0) {
  for (let i = 0; i < n; i++) {
    c.save();
    c.translate(x, y);
    c.rotate(turn + (i / n) * TAU);
    shape(c, fill, line, () => { c.moveTo(0, 0); c.bezierCurveTo(-r * 0.34, -r * 0.45, -r * 0.24, -r * 0.95, 0, -r); c.bezierCurveTo(r * 0.24, -r * 0.95, r * 0.34, -r * 0.45, 0, 0); });
    shape(c, tip, 0, () => { c.moveTo(0, -r * 0.3); c.quadraticCurveTo(-r * 0.12, -r * 0.62, 0, -r * 0.84); c.quadraticCurveTo(r * 0.12, -r * 0.62, 0, -r * 0.3); });
    c.restore();
  }
}
const ring = (c: C, x: number, y: number, r: number, n: number, size: number, fill: string, line = 3) => { for (let i = 0; i < n; i++) disc(c, x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r, size, fill, line); };
function rose(c: C, x: number, y: number, r: number, fill = RED, light = PINK) {
  for (const [dx, dy, a] of [[-1.25, 0.55, -0.7], [1.25, 0.5, 0.7], [0, 1.35, 0]] as const) {
    c.save();
    c.translate(x + dx * r, y + dy * r);
    c.rotate(a * 1.6 + (dx ? 0 : 0));
    shape(c, GREEN, 4, () => { c.moveTo(0, -r * 0.55); c.quadraticCurveTo(r * 0.45, 0, 0, r * 0.6); c.quadraticCurveTo(-r * 0.45, 0, 0, -r * 0.55); });
    shape(c, null, 3, () => { c.moveTo(0, -r * 0.4); c.lineTo(0, r * 0.45); });
    c.restore();
  }
  disc(c, x, y, r, fill, 5);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + 0.3;
    shape(c, i % 2 ? light : fill, 4, () => { c.arc(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.5, a - 1.9, a + 1.2); });
  }
  disc(c, x, y, r * 0.36, light, 4);
  shape(c, null, 4, () => { c.arc(x, y, r * 0.18, 0.4, 5.2); });
}
function peacock(c: C, x: number, y: number, s: number) {
  // The fan first: three rows of feathers with eyes.
  for (const [rows, reach, fill] of [[15, 1.72, TEAL], [12, 1.32, GREEN], [9, 0.95, BLUE]] as const)
    for (let i = 0; i < rows; i++) {
      const a = -Math.PI * 1.06 + (i / (rows - 1)) * Math.PI * 1.12, px = x + Math.cos(a) * reach * s, py = y + Math.sin(a) * reach * s;
      shape(c, null, 5, () => { c.moveTo(x, y); c.lineTo(px, py); });
      c.save();
      c.translate(px, py);
      c.rotate(a + Math.PI / 2);
      shape(c, fill, 4, () => c.ellipse(0, 0, s * 0.17, s * 0.25, 0, 0, TAU));
      shape(c, GOLD, 0, () => c.ellipse(0, -s * 0.02, s * 0.1, s * 0.14, 0, 0, TAU));
      disc(c, 0, -s * 0.05, s * 0.055, RED);
      c.restore();
    }
  shape(c, BLUE, 6, () => { c.moveTo(x - s * 0.4, y + s * 0.72); c.bezierCurveTo(x - s * 0.62, y - s * 0.05, x - s * 0.02, y + s * 0.05, x - s * 0.1, y - s * 0.55); c.bezierCurveTo(x - s * 0.1, y - s * 0.86, x + s * 0.24, y - s * 0.84, x + s * 0.2, y - s * 0.52); c.bezierCurveTo(x + s * 0.14, y - s * 0.02, x + s * 0.62, y + s * 0.1, x + s * 0.3, y + s * 0.72); c.closePath(); });
  shape(c, GOLD, 4, () => { c.moveTo(x + s * 0.2, y - s * 0.6); c.lineTo(x + s * 0.42, y - s * 0.52); c.lineTo(x + s * 0.19, y - s * 0.46); c.closePath(); });
  disc(c, x + s * 0.09, y - s * 0.6, s * 0.045, CREAM, 3);
  for (const k of [-1, 0, 1]) { shape(c, null, 4, () => { c.moveTo(x + s * 0.05, y - s * 0.8); c.lineTo(x + s * (0.05 + k * 0.12), y - s * 1.0); }); disc(c, x + s * (0.05 + k * 0.12), y - s * 1.02, s * 0.045, GOLD, 3); }
  for (let i = 0; i < 4; i++) shape(c, null, 4, () => c.arc(x - s * 0.04, y + s * (0.2 + i * 0.12), s * 0.22, 0.4, Math.PI - 0.4));
}
function lake(c: C, w: number, h: number) {
  const bands = ["#f3b45e", "#ee9a55", "#e07f50"];
  bands.forEach((b, i) => { c.fillStyle = b; c.fillRect(0, h * 0.14 * i, w, h * 0.16); });
  disc(c, w * 0.72, h * 0.24, h * 0.12, CREAM, 5);
  const hill = (fill: string, y: number, pts: number[]) => shape(c, fill, 5, () => { c.moveTo(-10, y); pts.forEach((p, i) => c.lineTo((i / (pts.length - 1)) * (w + 20) - 10, p * h)); c.lineTo(w + 10, y); c.closePath(); });
  hill("#7a4a78", h * 0.62, [0.42, 0.2, 0.36, 0.14, 0.4, 0.24, 0.45]);
  hill(BLUE, h * 0.62, [0.5, 0.4, 0.3, 0.46, 0.34, 0.5, 0.3, 0.42]);
  // Snow on the tallest peak.
  shape(c, CREAM, 4, () => { c.moveTo(w * 0.5, h * 0.14); c.lineTo(w * 0.535, h * 0.205); c.lineTo(w * 0.512, h * 0.19); c.lineTo(w * 0.495, h * 0.225); c.lineTo(w * 0.468, h * 0.205); c.closePath(); });
  c.fillStyle = TEAL;
  c.fillRect(0, h * 0.58, w, h * 0.42);
  for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? SKY : CREAM; const y = h * (0.61 + (i / 26) * 0.34); c.fillRect(((i * 211) % w), y, 40 + (i % 5) * 26, 4 + (i % 2) * 2); }
  hill(GREEN, h * 1.05, [0.76, 0.84, 0.93, 0.99, 1.02, 0.97, 0.86, 0.8]);
  // A hut, two cypresses and a pair of swans: every lorry has them somewhere.
  shape(c, CREAM, 5, () => c.rect(w * 0.08, h * 0.6, w * 0.1, h * 0.17));
  shape(c, RED, 5, () => { c.moveTo(w * 0.06, h * 0.61); c.lineTo(w * 0.13, h * 0.47); c.lineTo(w * 0.2, h * 0.61); c.closePath(); });
  shape(c, INK, 0, () => c.rect(w * 0.115, h * 0.67, w * 0.028, h * 0.1));
  for (const x of [0.235, 0.27, 0.9, 0.94]) shape(c, "#174f3a", 5, () => { c.moveTo(w * x, h * (x > 0.5 ? 0.4 : 0.42)); c.bezierCurveTo(w * (x + 0.028), h * 0.6, w * (x + 0.02), h * 0.76, w * x, h * 0.8); c.bezierCurveTo(w * (x - 0.02), h * 0.76, w * (x - 0.028), h * 0.6, w * x, h * 0.42); });
  for (const [x, k] of [[0.5, 1], [0.6, -1]] as const) {
    c.save();
    c.translate(w * x, h * 0.76);
    c.scale(k, 1);
    shape(c, "#fff6df", 5, () => { c.moveTo(-46, 0); c.quadraticCurveTo(-30, 26, 12, 22); c.quadraticCurveTo(38, 14, 30, -4); c.bezierCurveTo(50, -18, 34, -58, 22, -56); c.bezierCurveTo(10, -54, 16, -42, 26, -40); c.bezierCurveTo(26, -20, 6, -14, -6, -14); c.quadraticCurveTo(-30, -20, -46, 0); });
    shape(c, ORANGE, 3, () => { c.moveTo(14, -50); c.lineTo(2, -44); c.lineTo(16, -42); c.closePath(); });
    c.restore();
  }
}
function tile(c: C, i: number) {
  const ground = [RED, BLUE, TEAL, GOLD, GREEN, PINK, ORANGE, CREAM][i]!;
  c.fillStyle = ground;
  c.fillRect(0, 0, 256, 256);
  // A cut corner in every tile gives a wall of them a lattice.
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]] as const) { disc(c, x, y, 62, i === 7 ? TEAL : CREAM, 5); petals(c, x, y, 50, 8, i % 2 ? RED : TEAL, GOLD, 3); }
  if (i === 0) rose(c, 128, 118, 44, PINK, CREAM);
  else if (i === 1) {
    // The watching eye keeps envy off the road.
    shape(c, CREAM, 6, () => { c.moveTo(30, 128); c.quadraticCurveTo(128, 34, 226, 128); c.quadraticCurveTo(128, 222, 30, 128); });
    disc(c, 128, 128, 42, SKY, 5); disc(c, 128, 128, 21, INK); disc(c, 141, 115, 8, "#fff");
    for (let k = -3; k <= 3; k++) shape(c, null, 6, () => { c.moveTo(128 + k * 25, 84 + Math.abs(k) * 7); c.lineTo(128 + k * 32, 58 + Math.abs(k) * 9); });
  } else if (i === 2) { petals(c, 128, 128, 88, 8, GOLD, RED, 5); petals(c, 128, 128, 52, 8, CREAM, PINK, 4, 0.39); disc(c, 128, 128, 16, RED, 4); }
  else if (i === 3) {
    shape(c, GREEN, 6, () => { c.arc(120, 128, 70, 0.6, TAU - 0.6); c.arc(146, 128, 54, TAU - 0.86, 0.86, true); c.closePath(); });
    shape(c, CREAM, 5, () => { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k / 10) * TAU, r = k % 2 ? 13 : 32; c.lineTo(170 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.closePath(); });
  } else if (i === 4) { shape(c, RED, 6, () => { c.moveTo(128, 206); c.bezierCurveTo(28, 132, 52, 52, 128, 96); c.bezierCurveTo(204, 52, 228, 132, 128, 206); }); petals(c, 128, 132, 34, 6, CREAM, GOLD, 4); }
  else if (i === 5) {
    for (const [y, k] of [[96, 1], [162, -1]] as const) { c.save(); c.translate(128, y); c.scale(k, 1); shape(c, k > 0 ? GOLD : SKY, 5, () => { c.moveTo(-64, 0); c.quadraticCurveTo(0, -48, 46, 0); c.lineTo(78, -24); c.lineTo(78, 24); c.lineTo(46, 0); c.quadraticCurveTo(0, 48, -64, 0); }); disc(c, -36, -6, 6, INK); for (const s of [-10, 8, 26]) shape(c, null, 4, () => c.arc(s, 0, 16, -1.1, 1.1)); c.restore(); }
  } else if (i === 6) { shape(c, TEAL, 6, () => { c.moveTo(128, 34); c.lineTo(206, 128); c.lineTo(128, 222); c.lineTo(50, 128); c.closePath(); }); shape(c, CREAM, 5, () => { c.moveTo(128, 70); c.lineTo(176, 128); c.lineTo(128, 186); c.lineTo(80, 128); c.closePath(); }); petals(c, 128, 128, 36, 8, RED, GOLD, 3); }
  else rose(c, 128, 116, 46);
  c.strokeStyle = INK;
  c.lineWidth = 10;
  c.strokeRect(0, 0, 256, 256);
  c.strokeStyle = GOLD;
  c.lineWidth = 5;
  c.strokeRect(10, 10, 236, 236);
}
function border(c: C, i: number) {
  const [ground, a, b] = ([[RED, GOLD, CREAM], [BLUE, CREAM, PINK], [GREEN, GOLD, RED], [INK, GOLD, SKY]] as const)[i]!;
  c.fillStyle = ground;
  c.fillRect(0, 0, 1024, 64);
  for (let x = 0; x < 1024; x += 64) {
    if (i === 0) { shape(c, a, 4, () => { c.moveTo(x, 64); c.bezierCurveTo(x, 14, x + 64, 14, x + 64, 64); c.closePath(); }); disc(c, x + 32, 46, 9, ground, 3); disc(c, x + 64, 18, 7, b, 3); disc(c, x, 18, 7, b, 3); }
    else if (i === 1) { petals(c, x + 32, 32, 28, 8, a, b, 3); disc(c, x + 32, 32, 7, GOLD, 2); }
    else if (i === 2) { shape(c, a, 4, () => { c.moveTo(x, 32); c.lineTo(x + 32, 6); c.lineTo(x + 64, 32); c.lineTo(x + 32, 58); c.closePath(); }); shape(c, b, 3, () => { c.moveTo(x + 16, 32); c.lineTo(x + 32, 19); c.lineTo(x + 48, 32); c.lineTo(x + 32, 45); c.closePath(); }); }
    else { shape(c, (x / 64) % 2 ? a : RED, 4, () => { c.moveTo(x, 0); c.lineTo(x + 64, 0); c.lineTo(x + 32, 46); c.closePath(); }); disc(c, x + 32, 54, 6, b, 2); }
  }
  c.fillStyle = INK;
  c.fillRect(0, 0, 1024, 4);
  c.fillRect(0, 60, 1024, 4);
}
const URDU = '"Urdu Typesetting","Noto Nastaliq Urdu","Jameel Noori Nastaleeq","Noto Naskh Arabic","Segoe UI",Tahoma,serif';
const WORDS: [string, string, string, string][] = [
  ["ماں کی دعا، جنت کی ہوا", "", RED, CREAM], ["پپو یار تنگ نہ کر", "", BLUE, GOLD], ["پھر ملیں گے", "PHIR MILENGE", GREEN, CREAM], ["ہارن دیں راستہ لیں", "", GOLD, INK],
  ["دیکھ مگر پیار سے", "", PINK, CREAM], ["لاہور", "MERIDIAN 01", INK, GOLD], ["ٹیکسی", "TAXI", GOLD, INK],
];
function board(c: C, i: number) {
  const [ur, en, ground, letter] = WORDS[i]!;
  c.fillStyle = ground;
  c.fillRect(0, 0, 512, 64);
  c.textBaseline = "middle";
  c.textAlign = "center";
  const word = (s: string, font: string, x: number, y: number, most: number) => {
    c.font = font;
    const k = Math.min(1, most / c.measureText(s).width);
    c.save(); c.translate(x, y); c.scale(k, 1); c.fillStyle = letter; c.fillText(s, 0, 0); c.restore();
  };
  word(ur, `700 50px ${URDU}`, en ? 388 : 256, 28, en ? 210 : 430);
  if (en) word(en, '900 36px "Arial Narrow",Arial,sans-serif', 146, 34, 250);
  else for (const x of [34, 478]) petals(c, x, 32, 22, 8, letter, ground, 2);
  c.strokeStyle = letter;
  c.lineWidth = 3;
  c.strokeRect(5, 5, 502, 54);
}
function plate(c: C, i: number) {
  const [text, ground, ink] = ([["LEB 4821", "#f2f0e6", INK], ["ICT 207", "#f2f0e6", "#1c4a34"], ["KHI 9915", "#e8b52e", INK], ["GIT 001", "#1c4a34", "#f2f0e6"]] as const)[i]!;
  c.fillStyle = ground;
  c.fillRect(0, 0, 128, 64);
  c.strokeStyle = ink;
  c.lineWidth = 5;
  c.strokeRect(4, 4, 120, 56);
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = '900 34px "Arial Narrow",Arial,sans-serif';
  const k = Math.min(1, 106 / c.measureText(text).width);
  c.save(); c.translate(64, 35); c.scale(k, 1); c.fillText(text, 0, 0); c.restore();
}

let sheet: T.CanvasTexture | null = null;
export function coachSheet(): T.Texture {
  if (sheet) return sheet;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.lineJoin = c.lineCap = "round";
  const into = ([x, y, w, h]: Box, draw: () => void) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(); c.restore(); };
  into(cellOf.medallion, () => {
    c.fillStyle = TEAL;
    c.fillRect(0, 0, 512, 512);
    for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512]] as const) { disc(c, x, y, 128, RED, 7); petals(c, x, y, 112, 12, GOLD, CREAM, 4); disc(c, x, y, 30, BLUE, 4); }
    disc(c, 256, 256, 206, GOLD, 8);
    ring(c, 256, 256, 188, 28, 13, CREAM);
    disc(c, 256, 256, 168, RED, 7);
    petals(c, 256, 256, 158, 16, BLUE, SKY, 5);
    petals(c, 256, 256, 108, 12, CREAM, PINK, 5, 0.26);
    disc(c, 256, 256, 46, GOLD, 6);
    petals(c, 256, 256, 38, 8, RED, CREAM, 3);
  });
  into(cellOf.peacock, () => {
    c.fillStyle = ORANGE;
    c.fillRect(0, 0, 512, 512);
    shape(c, GOLD, 8, () => { c.moveTo(20, 512); c.lineTo(20, 230); c.bezierCurveTo(24, 70, 190, 60, 256, 14); c.bezierCurveTo(322, 60, 488, 70, 492, 230); c.lineTo(492, 512); });
    peacock(c, 256, 312, 122);
    rose(c, 74, 452, 34); rose(c, 438, 452, 34);
  });
  into(cellOf.lake, () => { lake(c, 1024, 512); c.strokeStyle = INK; c.lineWidth = 18; c.strokeRect(0, 0, 1024, 512); c.strokeStyle = GOLD; c.lineWidth = 9; c.strokeRect(16, 16, 992, 480); });
  for (let i = 0; i < TILES; i++) into(cellOf.tile(i), () => tile(c, i));
  for (let i = 0; i < 4; i++) into(cellOf.border(i), () => border(c, i));
  for (let i = 0; i < BOARDS - 1; i++) into(cellOf.board(i), () => board(c, i));
  for (let i = 0; i < PLATES; i++) into(cellOf.plate(i), () => plate(c, i));
  sheet = new T.CanvasTexture(canvas);
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.anisotropy = 4;
  return sheet;
}
