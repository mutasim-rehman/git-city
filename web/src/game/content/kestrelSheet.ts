import * as T from "three";

/**
 * What the truck painter and the instrument maker drew for the helicopter, on one
 * sheet: a kestrel for the doors, a chakor and a pair of eyes for the fuel tank,
 * flowers for the belly, five dial faces and the pilot's map.
 */
const W = 2048, H = 1024, INK = "#15161d", RED = "#b3282b", TEAL = "#0e6f6c", GOLD = "#f0a528", CREAM = "#f9e8c0", BLUE = "#24397c", PINK = "#c23c68", GREEN = "#1f6e48", ORANGE = "#dc6a2a", SKY = "#4fa3b0";
const TAU = Math.PI * 2, SANS = '"Arial Narrow",Arial,sans-serif';
type C = CanvasRenderingContext2D;
type Box = [x: number, y: number, w: number, h: number];
export type Rect = [number, number, number, number];

const cells = {
  kestrel: [0, 0, 1024, 256], chakor: [1024, 0, 256, 256], eyes: [1280, 0, 512, 256], fin: [1792, 0, 256, 512],
  flowers: [0, 256, 1024, 128], strap: [1024, 256, 768, 64],
  speed: [0, 384, 256, 256], height: [256, 384, 256, 256], rotor: [512, 384, 256, 256], climb: [768, 384, 256, 256], heading: [1024, 384, 256, 256],
  map: [0, 640, 384, 384], quilt: [384, 640, 384, 384], ball: [768, 640, 512, 128],
} satisfies Record<string, Box>;
/** Where a drawing sits. The 2 tells the shader to look on this sheet; `lit` makes it shine after dark. */
export function onKestrel(name: keyof typeof cells, lit = false): Rect {
  const [x, y, w, h] = cells[name], e = 1.5, up = lit ? 2 : 0;
  return [2 + (x + e) / W, up + 1 - (y + h - e) / H, 2 + (x + w - e) / W, up + 1 - (y + e) / H];
}
/** Part of a drawing, for a surface that curves. */
export function slice([u0, v0, u1, v1]: Rect, a: number, b: number, c = 0, d = 1): Rect {
  return [u0 + (u1 - u0) * a, v0 + (v1 - v0) * c, u0 + (u1 - u0) * b, v0 + (v1 - v0) * d];
}

/** Dials start at half past seven and swing round to half past four. */
export const SWEEP = TAU * 0.75;
/** What the last number on a dial stands for. */
export const FULL = { speed: 250, rotor: 120, climb: 30 } as const;
const START = TAU * 0.375;

function shape(c: C, fill: string | null, line: number, draw: () => void, edge = INK) {
  c.beginPath();
  draw();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.strokeStyle = edge; c.lineWidth = line; c.stroke(); }
}
const disc = (c: C, x: number, y: number, r: number, fill: string | null, line = 0, edge = INK) => shape(c, fill, line, () => c.arc(x, y, r, 0, TAU), edge);
function petals(c: C, x: number, y: number, r: number, n: number, fill: string, tip: string, line = 4, turn = 0) {
  for (let i = 0; i < n; i++) {
    c.save();
    c.translate(x, y);
    c.rotate(turn + (i / n) * TAU);
    shape(c, fill, line, () => { c.moveTo(0, 0); c.bezierCurveTo(-r * 0.36, -r * 0.45, -r * 0.26, -r * 0.95, 0, -r); c.bezierCurveTo(r * 0.26, -r * 0.95, r * 0.36, -r * 0.45, 0, 0); });
    shape(c, tip, 0, () => c.ellipse(0, -r * 0.58, r * 0.07, r * 0.22, 0, 0, TAU));
    c.restore();
  }
  disc(c, x, y, r * 0.24, GOLD, line);
}
const leaf = (c: C, x: number, y: number, turn: number, long: number, fill = GREEN) => { c.save(); c.translate(x, y); c.rotate(turn); shape(c, fill, 4, () => { c.moveTo(0, 0); c.quadraticCurveTo(long * 0.32, -long * 0.5, 0, -long); c.quadraticCurveTo(-long * 0.32, -long * 0.5, 0, 0); }); c.restore(); };
const words = (c: C, text: string, x: number, y: number, size: number, fill: string, weight = 800) => { c.font = `${weight} ${size}px ${SANS}`; c.fillStyle = fill; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, x, y); };

/** A kestrel at full stretch, flying to the left, with roses in its wake. */
function kestrel(c: C) {
  c.fillStyle = RED;
  c.fillRect(0, 0, 1024, 256);
  // Rays behind the bird, the way painters make a panel shine.
  for (let i = -9; i <= 9; i++) shape(c, i % 2 ? "#c43a2f" : "#a02229", 0, () => { const a = i * 0.17; c.moveTo(470, 128); c.lineTo(470 + Math.cos(a) * 900 * (i < 0 ? 1 : 1), 128 + Math.sin(a) * 900); c.lineTo(470 + Math.cos(a + 0.17) * 900, 128 + Math.sin(a + 0.17) * 900); });
  // A cream sun behind it, so the brown bird stands out from the red door.
  const sun = (a: number, b: number) => () => c.ellipse(455, 128, a, b, 0, 0, TAU);
  shape(c, GOLD, 6, sun(338, 123)); shape(c, CREAM, 5, sun(320, 108));
  c.save(); c.beginPath(); sun(318, 106)(); c.clip();
  for (let i = 0; i < 24; i += 2) shape(c, "#f3cf86", 0, () => { c.moveTo(455, 128); c.lineTo(455 + Math.cos((i / 24) * TAU) * 700, 128 + Math.sin((i / 24) * TAU) * 400); c.lineTo(455 + Math.cos(((i + 1) / 24) * TAU) * 700, 128 + Math.sin(((i + 1) / 24) * TAU) * 400); c.closePath(); });
  c.restore();
  for (const [x, y, r, f, t] of [[850, 126, 62, PINK, CREAM], [735, 188, 38, GOLD, RED], [745, 62, 34, CREAM, PINK], [950, 62, 36, GOLD, RED], [955, 194, 40, CREAM, PINK], [84, 200, 34, GOLD, RED], [96, 58, 30, CREAM, PINK]] as const) {
    for (const k of [-1, 1]) leaf(c, x, y, k * 1.9 + 0.4, r * 1.55);
    petals(c, x, y, r, 8, f, t, 4, x);
  }
  const wing = (dir: number, far: boolean) => {
    // Three rows of feathers: covers, then the long ones, dark at the tip.
    const root = [430, 122] as const;
    for (let i = 0; i < 9; i++) {
      const a = dir * (0.62 + i * 0.115), long = 250 - i * 14, x = root[0] + 40 + i * 16, y = root[1] + dir * 8;
      c.save(); c.translate(x, y); c.rotate(dir > 0 ? a * 0.55 : a * 0.55);
      shape(c, far ? "#8a4a2c" : i % 2 ? "#c9763a" : "#b9612f", 4, () => { c.moveTo(0, dir * -12); c.lineTo(long * 0.86, dir * 6); c.quadraticCurveTo(long, dir * 18, long * 0.84, dir * 24); c.lineTo(0, dir * 20); c.closePath(); });
      shape(c, INK, 0, () => { c.moveTo(long * 0.7, dir * 5); c.lineTo(long * 0.86, dir * 6); c.quadraticCurveTo(long, dir * 18, long * 0.84, dir * 24); c.lineTo(long * 0.66, dir * 22); c.closePath(); });
      c.restore();
    }
    shape(c, far ? "#a5582f" : "#dd8f45", 5, () => { c.moveTo(400, 122); c.quadraticCurveTo(470, 122 + dir * 100, 610, 122 + dir * 92); c.quadraticCurveTo(560, 122 + dir * 40, 560, 122); c.closePath(); });
    for (let i = 0; i < 9; i++) disc(c, 450 + (i % 5) * 26, 122 + dir * (24 + Math.floor(i / 5) * 24 + (i % 2) * 8), 5, INK);
  };
  wing(-1, true);
  // Tail: grey blue with a black band.
  for (let i = -3; i <= 3; i++) shape(c, i % 2 ? SKY : "#7fb4b8", 4, () => { c.moveTo(560, 128 + i * 4); c.lineTo(700, 128 + i * 15 - 8); c.lineTo(712, 128 + i * 15); c.lineTo(700, 128 + i * 15 + 8); c.closePath(); });
  shape(c, INK, 0, () => { c.moveTo(672, 86); c.lineTo(690, 80); c.lineTo(690, 178); c.lineTo(672, 172); c.closePath(); });
  wing(1, false);
  shape(c, "#f3d9a4", 6, () => { c.moveTo(290, 128); c.bezierCurveTo(330, 84, 450, 88, 580, 128); c.bezierCurveTo(450, 172, 330, 172, 290, 128); });
  for (let i = 0; i < 12; i++) shape(c, INK, 0, () => c.ellipse(370 + (i % 6) * 32, 118 + Math.floor(i / 6) * 24, 7, 4, 0.2, 0, TAU));
  // Head: blue grey cap, dark moustache, a bright eye and a hooked beak.
  shape(c, "#6fa3ab", 6, () => c.ellipse(290, 118, 46, 36, -0.1, 0, TAU));
  shape(c, CREAM, 0, () => c.ellipse(280, 134, 26, 16, 0, 0, TAU));
  shape(c, INK, 0, () => { c.moveTo(270, 118); c.lineTo(284, 118); c.lineTo(280, 146); c.closePath(); });
  shape(c, GOLD, 5, () => { c.moveTo(254, 108); c.quadraticCurveTo(222, 112, 226, 142); c.quadraticCurveTo(240, 132, 256, 130); c.closePath(); });
  disc(c, 276, 110, 10, GOLD, 4); disc(c, 275, 110, 5, INK);
}
/** The chakor, bird of the moonlit hills, inside a ring of petals. */
function chakor(c: C) {
  disc(c, 128, 128, 126, TEAL, 6);
  petals(c, 128, 128, 120, 18, GOLD, RED, 3);
  disc(c, 128, 128, 88, CREAM, 6);
  c.save(); c.translate(128, 132);
  for (const x of [-10, 12]) { shape(c, null, 7, () => { c.moveTo(x, 40); c.lineTo(x + 2, 66); c.moveTo(x - 10, 68); c.lineTo(x + 14, 68); }, RED); }
  shape(c, "#8d8f9e", 5, () => { c.moveTo(-58, 22); c.bezierCurveTo(-40, -28, 18, -20, 26, -34); c.lineTo(48, -22); c.bezierCurveTo(56, 20, 16, 50, -14, 48); c.bezierCurveTo(-34, 46, -46, 36, -58, 22); });
  for (let i = 0; i < 5; i++) shape(c, i % 2 ? RED : INK, 0, () => { c.moveTo(-24 + i * 11, 8); c.lineTo(-18 + i * 11, 8); c.lineTo(-26 + i * 11, 40); c.lineTo(-32 + i * 11, 38); c.closePath(); });
  disc(c, 32, -38, 21, "#8d8f9e", 5);
  shape(c, INK, 0, () => { c.moveTo(12, -46); c.lineTo(50, -44); c.lineTo(50, -38); c.lineTo(24, -34); c.quadraticCurveTo(28, -14, 46, -8); c.lineTo(40, -2); c.quadraticCurveTo(14, -14, 12, -46); });
  shape(c, RED, 4, () => { c.moveTo(50, -46); c.lineTo(70, -36); c.lineTo(50, -30); c.closePath(); });
  disc(c, 38, -42, 6, CREAM, 3); disc(c, 38, -42, 2.5, INK);
  c.restore();
}
/** Two eyes that watch whoever flies behind. */
function eyes(c: C) {
  c.fillStyle = GOLD; c.fillRect(0, 0, 512, 256);
  c.fillStyle = RED; c.fillRect(0, 0, 512, 34); c.fillRect(0, 222, 512, 34);
  for (let i = 0; i < 16; i++) { disc(c, 16 + i * 32, 17, 9, CREAM, 3); disc(c, 16 + i * 32, 239, 9, CREAM, 3); }
  c.fillStyle = INK; c.fillRect(0, 32, 512, 5); c.fillRect(0, 219, 512, 5);
  for (const x of [118, 394]) {
    const k = x < 256 ? 1 : -1;
    shape(c, CREAM, 8, () => { c.moveTo(x - 98, 136); c.quadraticCurveTo(x, 40, x + 98, 136 + k * 4); c.quadraticCurveTo(x, 204, x - 98, 136); });
    disc(c, x, 126, 40, TEAL, 6); disc(c, x, 126, 21, INK); disc(c, x + 13, 113, 9, "#ffffff");
    for (let i = -3; i <= 3; i++) shape(c, null, 7, () => { c.moveTo(x + i * 24, 86 + Math.abs(i) * 8); c.lineTo(x + i * 31, 58 + Math.abs(i) * 10); });
  }
  petals(c, 256, 130, 40, 8, PINK, CREAM, 4);
}
/** The fin: a cypress and a new moon over three hills. */
function fin(c: C) {
  c.fillStyle = TEAL; c.fillRect(0, 0, 256, 512);
  disc(c, 128, 118, 62, CREAM, 6); disc(c, 152, 104, 50, TEAL);
  shape(c, CREAM, 4, () => { for (let k = 0; k < 10; k++) { const a = -TAU / 4 + (k / 10) * TAU, r = k % 2 ? 9 : 23; c.lineTo(162 + Math.cos(a) * r, 108 + Math.sin(a) * r); } c.closePath(); });
  shape(c, ORANGE, 6, () => { c.moveTo(-10, 400); c.lineTo(70, 268); c.lineTo(120, 330); c.lineTo(190, 240); c.lineTo(270, 380); c.lineTo(270, 520); c.lineTo(-10, 520); c.closePath(); });
  shape(c, CREAM, 4, () => { c.moveTo(190, 240); c.lineTo(214, 282); c.lineTo(196, 274); c.lineTo(184, 290); c.lineTo(166, 272); c.closePath(); });
  shape(c, GREEN, 6, () => { c.moveTo(128, 236); c.bezierCurveTo(180, 330, 170, 420, 128, 452); c.bezierCurveTo(86, 420, 76, 330, 128, 236); });
  c.fillStyle = RED; c.fillRect(0, 440, 256, 72);
  for (let i = 0; i < 4; i++) petals(c, 32 + i * 64, 476, 28, 8, i % 2 ? GOLD : CREAM, RED, 3);
}
function flowers(c: C) {
  c.fillStyle = TEAL; c.fillRect(0, 0, 1024, 128);
  c.fillStyle = GOLD; c.fillRect(0, 0, 1024, 12); c.fillRect(0, 116, 1024, 12);
  for (let i = 0; i < 8; i++) {
    const x = 64 + i * 128;
    shape(c, null, 6, () => { c.moveTo(x - 64, 92); c.quadraticCurveTo(x, 24, x + 64, 92); }, GREEN);
    for (const k of [-1, 1]) leaf(c, x + k * 40, 78, k * 2.2, 38);
    petals(c, x, 62, 44, 8, [PINK, CREAM, RED, GOLD][i % 4]!, [CREAM, RED, GOLD, RED][i % 4]!, 4, i);
    petals(c, x + 64, 96, 18, 6, CREAM, PINK, 3);
  }
  c.fillStyle = INK; c.fillRect(0, 12, 1024, 4); c.fillRect(0, 112, 1024, 4);
}
/** Crimson and cream teeth between two lines of mustard. */
function strap(c: C) {
  c.fillStyle = CREAM; c.fillRect(0, 0, 768, 64);
  for (let i = 0; i < 16; i++) { shape(c, i % 2 ? RED : TEAL, 4, () => { c.moveTo(i * 48, 54); c.lineTo(i * 48 + 24, 12); c.lineTo(i * 48 + 48, 54); c.closePath(); }); disc(c, i * 48, 20, 6, GOLD, 3); }
  c.fillStyle = GOLD; c.fillRect(0, 0, 768, 9); c.fillRect(0, 55, 768, 9);
  c.fillStyle = INK; c.fillRect(0, 9, 768, 3); c.fillRect(0, 52, 768, 3);
}

const FACE = "#16181f", PALE = "#f4e6c4";
function dialFace(c: C) { disc(c, 128, 128, 126, "#c9a45a"); disc(c, 128, 128, 115, FACE, 5); }
const tick = (c: C, a: number, r0: number, w: number, color = PALE) => { shape(c, null, w, () => { c.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); c.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); }, color); };
const label = (c: C, text: string, a: number, r = 68, size = 32, fill = PALE) => words(c, text, 128 + Math.cos(a) * r, 128 + Math.sin(a) * r, size, fill);
function sweepDial(c: C, name: string, top: number, step: number, every: number, hot: [number, number], good?: [number, number]) {
  dialFace(c);
  const at = (v: number) => START + (v / top) * SWEEP;
  if (good) shape(c, null, 12, () => c.arc(128, 128, 100, at(good[0]), at(good[1])), "#7f9a3c");
  shape(c, null, 12, () => c.arc(128, 128, 100, at(hot[0]), at(hot[1])), "#e2512c");
  for (let v = 0; v <= top; v += step) { const big = (v / step) % every === 0; tick(c, at(v), big ? 86 : 96, big ? 6 : 3); if (big) label(c, String(v), at(v), 66, 25); }
  words(c, name, 128, 207, 19, PALE, 700);
}
function height(c: C) {
  dialFace(c);
  for (let i = 0; i < 50; i++) { const big = i % 5 === 0; tick(c, (i / 50) * TAU - TAU / 4, big ? 88 : 98, big ? 6 : 2.5); }
  for (let i = 0; i < 10; i++) label(c, String(i), (i / 10) * TAU - TAU / 4, 70, 36);
  words(c, "HEIGHT", 128, 104, 17, PALE, 700); words(c, "x10 m", 128, 156, 17, PALE, 700);
}
function climb(c: C) {
  dialFace(c);
  // Nought is on the left. Up is up.
  const at = (v: number) => Math.PI + (v / FULL.climb) * Math.PI * 0.86;
  for (let v = -30; v <= 30; v += 5) { const big = v % 10 === 0; tick(c, at(v), big ? 86 : 96, big ? 6 : 3); if (big) label(c, String(Math.abs(v)), at(v), 66, 25); }
  words(c, "CLIMB", 126, 105, 16, PALE, 700); words(c, "m/s", 126, 153, 17, PALE, 700);
}
/** The card of the compass. It turns; the little helicopter in front of it stays. */
function heading(c: C) {
  disc(c, 128, 128, 127, FACE);
  for (let i = 0; i < 72; i++) { const big = i % 6 === 0, a = (i / 72) * TAU - TAU / 4; shape(c, null, big ? 6 : 2.5, () => { c.moveTo(128 + Math.cos(a) * (big ? 100 : 109), 128 + Math.sin(a) * (big ? 100 : 109)); c.lineTo(128 + Math.cos(a) * 122, 128 + Math.sin(a) * 122); }, PALE); }
  ["N", "3", "6", "E", "12", "15", "S", "21", "24", "W", "30", "33"].forEach((t, i) => {
    c.save(); c.translate(128, 128); c.rotate((i / 12) * TAU);
    words(c, t, 0, -80, i % 3 ? 26 : 42, i === 0 ? "#ff6a3a" : PALE);
    c.restore();
  });
}
/** The band round the floating compass. */
function ball(c: C) {
  c.fillStyle = FACE; c.fillRect(0, 0, 512, 128);
  ["N", "33", "30", "W", "24", "21", "S", "15", "12", "E", "6", "3"].forEach((t, i) => { const x = ((i / 12) * 512 + 256) % 512; words(c, t, x === 0 ? 18 : x, 52, i % 3 ? 34 : 50, i === 0 ? "#ff6a3a" : PALE); });
  for (let i = 0; i < 48; i++) { c.fillStyle = PALE; c.fillRect(i * 10.667, i % 4 ? 104 : 90, 3, 38); }
}
function map(c: C) {
  // A folded sheet: ridges in contour lines, a glacier, a river, a red route with a ring at its end.
  c.fillStyle = "#ead7a8"; c.fillRect(0, 0, 384, 384);
  for (const [x, y, n, s] of [[270, 96, 7, 17], [96, 236, 6, 16], [320, 290, 5, 15]] as const)
    for (let k: number = n; k > 0; k--) shape(c, k === 1 ? "#f8f1dc" : k % 2 ? "#cf9a5c" : "#ddb274", 3, () => { for (let i = 0; i <= 26; i++) { const a = (i / 26) * TAU, r = k * s * (1 + 0.24 * Math.sin(a * 3 + x) + 0.12 * Math.sin(a * 5 + y)); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.86); } }, "#7a4a2c");
  shape(c, null, 15, () => { c.moveTo(-10, 60); c.bezierCurveTo(120, 60, 130, 180, 214, 208); c.bezierCurveTo(270, 230, 190, 330, 250, 400); }, "#2b6c86");
  shape(c, null, 8, () => { c.moveTo(40, 370); c.bezierCurveTo(130, 330, 170, 250, 160, 170); c.bezierCurveTo(156, 110, 210, 90, 262, 98); }, RED);
  disc(c, 270, 96, 17, null, 7, RED);
  for (const [x, y] of [[40, 40], [60, 52], [36, 66], [330, 200], [350, 214]] as const) shape(c, "#5e6b2c", 3, () => { c.moveTo(x, y - 16); c.lineTo(x + 10, y + 8); c.lineTo(x - 10, y + 8); c.closePath(); });
  c.fillStyle = "rgba(60,30,20,.16)"; c.fillRect(0, 0, 128, 384); c.fillRect(256, 0, 128, 384);
  for (const x of [128, 256]) shape(c, null, 4, () => { c.moveTo(x, 0); c.lineTo(x, 384); });
  shape(c, null, 10, () => c.rect(0, 0, 384, 384));
}
/** A quilted wall behind the seats, sewn from scraps. */
function quilt(c: C) {
  const dyes = [RED, TEAL, GOLD, BLUE, CREAM, PINK];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const X = x * 96, Y = y * 96, a = dyes[(x * 2 + y * 5) % 6]!, b = dyes[(x * 2 + y * 5 + 2 + (x & 1)) % 6]!;
    c.fillStyle = a; c.fillRect(X, Y, 96, 96);
    shape(c, b, 4, () => { c.moveTo(X + 48, Y + 6); c.lineTo(X + 90, Y + 48); c.lineTo(X + 48, Y + 90); c.lineTo(X + 6, Y + 48); c.closePath(); });
    if ((x + y) % 2) petals(c, X + 48, Y + 48, 28, 8, a === CREAM ? RED : CREAM, a, 3); else disc(c, X + 48, Y + 48, 15, a, 4);
    shape(c, null, 4, () => c.rect(X, Y, 96, 96));
  }
}

let sheet: T.CanvasTexture | null = null;
export function kestrelSheet(): T.Texture {
  if (sheet) return sheet;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.lineJoin = c.lineCap = "round";
  const into = (name: keyof typeof cells, draw: (c: C) => void) => { const [x, y, w, h] = cells[name]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(c); c.restore(); };
  into("kestrel", kestrel); into("chakor", chakor); into("eyes", eyes); into("fin", fin); into("flowers", flowers); into("strap", strap);
  into("speed", (c) => sweepDial(c, "km/h", FULL.speed, 25, 2, [225, 250]));
  into("rotor", (c) => sweepDial(c, "ROTOR %", FULL.rotor, 10, 2, [110, 120], [88, 108]));
  into("height", height); into("climb", climb); into("heading", heading); into("ball", ball); into("map", map); into("quilt", quilt);
  sheet = new T.CanvasTexture(canvas);
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.anisotropy = 4;
  return sheet;
}
