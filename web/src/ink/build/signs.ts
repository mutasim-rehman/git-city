import * as T from "three";
import { inked } from "../language";
import { BOARD, SHEET, boardAt, type Board } from "./boards";
import type { Sign } from "./facade";

/**
 * Hand-painted shop boards in Urdu and English, and a few film posters and adverts.
 * All of them live on one sheet, so a whole street of signs is a single draw.
 */
const BOARDS: [string, string][] = [
  // fruit and groceries
  ["Ravi Fruit House", "راوی فروٹ ہاؤس"], ["Anarkali Fresh", "انارکلی فریش"], ["Khan Sabzi Mandi", "خان سبزی منڈی"], ["Multan Mangoes", "ملتانی آم"],
  ["Bismillah Store", "بسم اللہ اسٹور"], ["Madina Karyana", "مدینہ کریانہ"], ["Swat Orchard", "سوات کے باغ"], ["Juice Corner", "جوس کارنر"],
  // cloth
  ["Zari Fabrics", "زری فیبرکس"], ["Resham Gali", "ریشم گلی"], ["Lawn House", "لان ہاؤس"], ["Shalimar Tailors", "شالیمار ٹیلرز"],
  ["Ajrak Centre", "اجرک سینٹر"], ["Phulkari", "پھلکاری"], ["Dupatta Rang", "دوپٹہ رنگ"], ["Karachi Cloth", "کراچی کلاتھ"],
  // tea
  ["Chai Khana", "چائے خانہ"], ["Quetta Cafe", "کوئٹہ کیفے"], ["Garden Tea House", "باغ ٹی ہاؤس"], ["Dhaba 47", "ڈھابہ ۴۷"],
  ["Karak Chai", "کڑک چائے"], ["Kashmiri Chai", "کشمیری چائے"], ["Nashta Point", "ناشتہ پوائنٹ"], ["Peshawari Qahwa", "پشاوری قہوہ"],
  // lamps and brass
  ["Noor Lamps", "نور لیمپس"], ["Chiragh", "چراغ"], ["Peetal Works", "پیتل ورکس"], ["Fanoos Gali", "فانوس گلی"],
  ["Roshni Electric", "روشنی الیکٹرک"], ["Taj Brass", "تاج براس"], ["Jhoomar House", "جھومر ہاؤس"], ["Lalten", "لالٹین"],
  // books
  ["Kitab Ghar", "کتاب گھر"], ["Urdu Bazaar Books", "اردو بازار"], ["Qalam Dawat", "قلم دوات"], ["Old Book Shop", "پرانی کتابیں"],
  ["Naqsh Press", "نقش پریس"], ["Comic Adda", "کامک اڈہ"], ["Night Printers", "نائٹ پرنٹرز"], ["Maktaba", "مکتبہ"],
  // spice and sweets
  ["Masala Ghar", "مصالحہ گھر"], ["Mithai Mahal", "مٹھائی محل"], ["Jalebi Junction", "جلیبی جنکشن"], ["Halwa Puri", "حلوہ پوری"],
  ["Dry Fruit", "خشک میوہ"], ["Gulab Sweets", "گلاب سویٹس"], ["Falooda", "فالودہ"], ["Zafran", "زعفران"],
  // pots and tools
  ["Multani Pottery", "ملتانی کوزے"], ["Blue Tile Works", "نیلی ٹائلیں"], ["Iqbal Hardware", "اقبال ہارڈویئر"], ["Kumhar", "کمہار"],
  ["Tokri Wala", "ٹوکری والا"], ["Cycle Works", "سائیکل ورکس"], ["Lohar Gali", "لوہار گلی"], ["Paint House", "پینٹ ہاؤس"],
  // kites, music, photographs
  ["Patang Shop", "پتنگ شاپ"], ["Basant", "بسنت"], ["Radio Centre", "ریڈیو سینٹر"], ["Cassette King", "کیسٹ کنگ"],
  ["Photo Studio", "فوٹو اسٹوڈیو"], ["Khilona", "کھلونا"], ["Nawab Barber", "نواب باربر"], ["Cricket House", "کرکٹ ہاؤس"],
];
// Ground, lettering, second colour.
const INKS: [string, string, string][] = [
  ["#b8342f", "#fbe6bd", "#f2b33d"], ["#1f5f62", "#f7e2b4", "#e9a83a"], ["#e3a02f", "#26201d", "#9c2c2a"], ["#24365a", "#f3c75c", "#e56a3c"],
  ["#f0d8a4", "#8c2a28", "#1f5f62"], ["#5b2340", "#f6d9a2", "#e58a3c"], ["#2f6b4a", "#f8e7bd", "#e8b23f"], ["#c8602f", "#fff0cd", "#24302f"],
  ["#e9cf9a", "#1d4d57", "#b8342f"], ["#1c2126", "#f0b541", "#d5523b"],
];
const URDU = '"Urdu Typesetting","Noto Nastaliq Urdu","Jameel Noori Nastaleeq","Noto Naskh Arabic","Segoe UI",Tahoma,serif';
const W = 512, H = 96, SIDE = SHEET.w, TALL = SHEET.h;

type C = CanvasRenderingContext2D;
let seed = 7;
const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

/** Little hand-cut pictures that say what a shop sells. */
function emblem(c: C, kind: number, x: number, y: number, r: number, ink: string, tone: string) {
  c.save();
  c.translate(x, y);
  c.scale(r / 30, r / 30);
  c.fillStyle = tone;
  c.strokeStyle = ink;
  c.lineWidth = 4;
  c.lineJoin = "round";
  c.beginPath();
  const poly = (...p: number[]) => { for (let i = 0; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!); c.closePath(); };
  if (kind === 0) { c.ellipse(-3, 4, 20, 24, 0.5, 0, 7); c.moveTo(8, -18); c.quadraticCurveTo(22, -32, 26, -14); c.quadraticCurveTo(14, -10, 8, -18); }
  else if (kind === 1) poly(-24, -20, -8, -26, 0, -18, 8, -26, 24, -20, 28, -2, 17, 2, 17, 28, -17, 28, -17, 2, -28, -2);
  else if (kind === 2) { poly(-20, -8, 16, -8, 11, 24, -15, 24); c.moveTo(16, -2); c.quadraticCurveTo(34, 2, 12, 16); }
  else if (kind === 3) { poly(-7, -26, 7, -26, 18, -8, 14, 18, 0, 28, -14, 18, -18, -8); c.moveTo(-18, -8); c.lineTo(18, -8); }
  else if (kind === 4) { poly(0, -16, -28, -24, -28, 18, 0, 26); c.moveTo(0, -16); poly(0, -16, 28, -24, 28, 18, 0, 26); }
  else if (kind === 5) { poly(-28, 6, 28, 6, 18, 26, -18, 26); c.moveTo(-22, 6); c.quadraticCurveTo(0, -46, 22, 6); }
  else if (kind === 6) { c.moveTo(-8, -26); c.lineTo(8, -26); c.quadraticCurveTo(6, -14, 20, -2); c.quadraticCurveTo(26, 20, 8, 28); c.lineTo(-8, 28); c.quadraticCurveTo(-26, 20, -20, -2); c.quadraticCurveTo(-6, -14, -8, -26); }
  else { poly(0, -30, 24, -4, 0, 28, -24, -4); c.moveTo(0, -30); c.lineTo(0, 28); c.moveTo(-24, -4); c.lineTo(24, -4); }
  c.fill();
  c.stroke();
  c.restore();
}

/** One shop board. `kind` picks the little picture, `style` how the words are laid out. */
function board(c: C, x: number, y: number, [en, ur]: [string, string], [ground, letter, second]: [string, string, string], kind: number, style: number, left: boolean, i: number) {
  c.save();
  c.beginPath();
  c.rect(x, y, W, H);
  c.clip();
  c.translate(x, y);
  c.fillStyle = ground;
  c.fillRect(0, 0, W, H);
  if (style === 1) { c.fillStyle = second; c.beginPath(); c.moveTo(0, 0); c.lineTo(180, 0); c.lineTo(130, H); c.lineTo(0, H); c.fill(); }
  if (style === 3) { c.fillStyle = second; c.fillRect(0, H - 16, W, 16); c.fillRect(0, 0, W, 7); }
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const word = (s: string, font: string, px: number, py: number, max: number, fill: string, shade: string | null) => {
    c.font = font;
    const wide = c.measureText(s).width, k = Math.min(1, max / wide);
    c.save();
    c.translate(px, py);
    c.scale(k, 1);
    if (shade) { c.fillStyle = shade; c.fillText(s, 3.5 / k, 4); }
    c.fillStyle = fill;
    c.fillText(s, 0, 0);
    c.restore();
  };
  c.textAlign = "center";
  const heavy = ["900 44px Georgia,serif", "italic 900 46px Georgia,serif", '800 45px "Arial Narrow",Arial,sans-serif', "900 42px Verdana,sans-serif"][(i * 5) % 4]!;
  const mark = left ? 44 : W - 44;
  // Urdu reads from the right, so it leads. English sits beside it or below.
  if (style === 0) {
    word(ur, `700 62px ${URDU}`, left ? 305 : 210, 34, 370, letter, "#0008");
    word(en, '800 21px "Arial Narrow",Arial,sans-serif', left ? 305 : 210, 80, 360, second, null);
  } else if (style === 1) {
    word(en, heavy.replace(/\d+px/, "36px"), 78, 50, 118, ground, null);
    word(ur, `700 64px ${URDU}`, 330, 44, 330, letter, "#0008");
  } else {
    word(en, heavy, left ? 210 : 390 - 60, 50, 250, letter, "#0009");
    word(ur, `700 46px ${URDU}`, left ? 415 : 100, 44, 170, second, null);
  }
  if (style !== 1 && style !== 2 && style !== 3) emblem(c, kind, mark, 48, 27, letter, second);
  if (style === 0) { c.strokeStyle = second; c.lineWidth = 3; c.strokeRect(6, 6, W - 12, H - 12); }
  // Years of sun and dust.
  c.globalAlpha = 0.10;
  c.fillStyle = "#2a1c14";
  for (let k = 0; k < 14; k++) c.fillRect(rand() * W, 0, 1 + rand() * 3, 20 + rand() * 76);
  c.globalAlpha = 1;
  c.restore();
}

const POSTERS: { ur: string; en: string; ground: string; paint: (c: C, w: number, h: number) => void; letter: string }[] = [
  { ur: "مون سون ہائی وے", en: "MONSOON HIGHWAY", ground: "#e08a3c", letter: "#fbe9c4", paint: (c, w, h) => {
    c.fillStyle = "#f7d28a"; c.beginPath(); c.arc(w * 0.72, h * 0.34, 44, 0, 7); c.fill();
    hills(c, w, h, "#a94a3c", 0.52, 30); hills(c, w, h, "#54303f", 0.66, 22);
    c.fillStyle = "#241c22"; c.beginPath(); c.moveTo(w * 0.44, h); c.lineTo(w * 0.62, h * 0.62); c.lineTo(w * 0.65, h * 0.62); c.lineTo(w * 0.92, h); c.fill();
    car(c, w * 0.62, h * 0.80, 1.15, "#c8322f");
  } },
  { ur: "آخری کمٹ", en: "THE LAST COMMIT", ground: "#1f4f55", letter: "#f6cf6a", paint: (c, w, h) => {
    c.fillStyle = "#e9b34a"; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(w * 0.74, h * 0.5); c.arc(w * 0.74, h * 0.5, 240, i * 0.7, i * 0.7 + 0.32); c.fill(); }
    figure(c, w * 0.74, h * 0.98, 1.7, "#b8342f", "#1b1c22");
  } },
  { ur: "لالٹین چائے", en: "LALTEN TEA", ground: "#b8342f", letter: "#fdeac2", paint: (c, w, h) => { emblem(c, 2, w * 0.76, h * 0.54, 84, "#2a1714", "#f1c15c"); steam(c, w * 0.75, h * 0.24); } },
  { ur: "شاہین ٹائر", en: "SHAHEEN TYRES", ground: "#f0cf8c", letter: "#8c2a28", paint: (c, w, h) => { ring(c, w * 0.76, h * 0.52, 88, "#26282d"); ring(c, w * 0.76, h * 0.52, 50, "#cfd0c4"); ring(c, w * 0.76, h * 0.52, 18, "#b8342f"); } },
  { ur: "راوی سوڈا", en: "RAVI SODA", ground: "#24365a", letter: "#fbe6bd", paint: (c, w, h) => {
    c.fillStyle = "#5fb1a4"; c.beginPath(); const x = w * 0.78; c.moveTo(x - 12, 20); c.lineTo(x + 12, 20); c.lineTo(x + 14, 84); c.quadraticCurveTo(x + 42, 116, x + 38, h - 16); c.lineTo(x - 38, h - 16); c.quadraticCurveTo(x - 42, 116, x - 14, 84); c.fill();
    c.fillStyle = "#e56a3c"; c.fillRect(x - 38, h * 0.58, 76, 46);
  } },
  { ur: "صدر کی رات", en: "NIGHT TRAIN TO SADDAR", ground: "#2a2748", letter: "#f3c75c", paint: (c, w, h) => {
    c.fillStyle = "#f3e2b0"; c.beginPath(); c.arc(w * 0.80, h * 0.28, 34, 0, 7); c.fill(); hills(c, w, h, "#4a3a66", 0.62, 26);
    c.fillStyle = "#c8492f"; c.fillRect(w * 0.52, h * 0.66, w * 0.5, 44); c.fillStyle = "#f3c75c"; for (let i = 0; i < 6; i++) c.fillRect(w * 0.55 + i * 38, h * 0.70, 24, 17);
  } },
  { ur: "ریڈیو گٹ سٹی", en: "RADIO GIT CITY 92", ground: "#e3a02f", letter: "#241c1c", paint: (c, w, h) => {
    c.fillStyle = "#7a2f2a"; c.fillRect(w * 0.58, h * 0.30, 186, 116); ring(c, w * 0.67, h * 0.54, 38, "#2a1b1a"); c.fillStyle = "#f3dca2"; c.fillRect(w * 0.77, h * 0.38, 76, 30); for (let i = 0; i < 4; i++) ring(c, w * 0.79 + i * 18, h * 0.66, 7, "#f3dca2");
  } },
  { ur: "کوہ نور پتنگ", en: "KOHINOOR KITES", ground: "#2f8583", letter: "#fdeac2", paint: (c, w, h) => { emblem(c, 7, w * 0.70, h * 0.44, 70, "#1b2a2c", "#e9ae3c"); emblem(c, 7, w * 0.90, h * 0.66, 44, "#1b2a2c", "#c8322f"); } },
];
function ring(c: C, x: number, y: number, r: number, f: string) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function hills(c: C, w: number, h: number, f: string, at: number, up: number) { c.fillStyle = f; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 12; i++) c.lineTo((i / 12) * w, h * at - up * Math.abs(Math.sin(i * 1.9 + at * 9)) - (i % 2) * 9); c.lineTo(w, h); c.fill(); }
function steam(c: C, x: number, y: number) { c.strokeStyle = "#fdeac2"; c.lineWidth = 7; c.lineCap = "round"; for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(x + i * 24, y + 30); c.bezierCurveTo(x + i * 24 - 18, y + 10, x + i * 24 + 18, y, x + i * 24, y - 24); c.stroke(); } }
function car(c: C, x: number, y: number, k: number, f: string) {
  c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = f; c.strokeStyle = "#1b1418"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-74, 12); c.lineTo(-70, -8); c.lineTo(-30, -14); c.lineTo(-10, -34); c.lineTo(36, -34); c.lineTo(54, -14); c.lineTo(76, -8); c.lineTo(76, 12); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#1f2a33"; c.beginPath(); c.moveTo(-20, -14); c.lineTo(-5, -29); c.lineTo(33, -29); c.lineTo(45, -14); c.fill(); ring(c, -42, 14, 15, "#1b1418"); ring(c, 46, 14, 15, "#1b1418"); ring(c, -42, 14, 6, "#e8d2a0"); ring(c, 46, 14, 6, "#e8d2a0"); c.restore();
}
function figure(c: C, x: number, y: number, k: number, cloth: string, ink: string) {
  c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = cloth; c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-22, -58); c.quadraticCurveTo(0, -76, 22, -58); c.lineTo(28, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#c58a5c"; c.beginPath(); c.ellipse(0, -84, 13, 17, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = ink; c.beginPath(); c.arc(0, -90, 16, Math.PI * 0.92, Math.PI * 2.1); c.fill(); c.fillStyle = "#6d4328"; c.fillRect(-30, -34, 24, 26); c.strokeRect(-30, -34, 24, 26); c.beginPath(); c.moveTo(-26, -34); c.lineTo(18, -64); c.stroke(); c.restore();
}
function poster(c: C, i: number) {
  const o = POSTERS[i]!, x = (i % 4) * W, y = 1536 + Math.floor(i / 4) * 256, h = 256;
  c.save();
  c.beginPath(); c.rect(x, y, W, h); c.clip();
  c.translate(x, y);
  c.fillStyle = o.ground; c.fillRect(0, 0, W, h);
  o.paint(c, W, h);
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "#0007"; c.font = `700 74px ${URDU}`; const k = Math.min(1, 250 / c.measureText(o.ur).width);
  c.save(); c.translate(142, 92); c.scale(k, 1); c.fillText(o.ur, 4, 5); c.fillStyle = o.letter; c.fillText(o.ur, 0, 0); c.restore();
  c.fillStyle = o.letter; c.font = '900 26px "Arial Narrow",Arial,sans-serif'; c.fillText(o.en, 142, 176, 250);
  c.strokeStyle = o.letter; c.lineWidth = 5; c.strokeRect(10, 10, W - 20, h - 20);
  c.globalAlpha = 0.12; c.fillStyle = "#20140e"; for (let j = 0; j < 20; j++) c.fillRect(rand() * W, 0, 1 + rand() * 4, 60 + rand() * 190); c.globalAlpha = 1;
  c.restore();
}

/** Words on a line, squeezed if they do not fit. Returns how wide they came out. */
function say(c: C, words: string, font: string, x: number, y: number, max: number, fill: string, o: { shade?: string; drop?: number; rim?: string; wide?: number } = {}) {
  c.save();
  c.font = font;
  if (o.wide) c.letterSpacing = o.wide + "px";
  const w = c.measureText(words).width, k = Math.min(1, max / w), d = o.drop ?? 5;
  c.translate(x, y);
  c.scale(k, 1);
  if (o.shade) { c.fillStyle = o.shade; c.fillText(words, d / k, d); }
  if (o.rim) { c.strokeStyle = o.rim; c.lineWidth = 7; c.lineJoin = "round"; c.strokeText(words, 0, 0); }
  c.fillStyle = fill;
  c.fillText(words, 0, 0);
  c.restore();
  return w * k;
}
/** Years of sun, rain and exhaust. */
function weather(c: C, w: number, h: number, much = 1) {
  c.globalAlpha = 0.09 * much;
  c.fillStyle = "#2a1c14";
  for (let k = 0; k < w / 30; k++) c.fillRect(rand() * w, 0, 1 + rand() * 4, h * (0.2 + rand() * 0.8));
  c.globalAlpha = 0.10 * much;
  c.fillStyle = "#fff3d8";
  for (let k = 0; k < w / 60; k++) c.fillRect(rand() * w, rand() * h, 6 + rand() * 40, 1 + rand() * 2);
  c.globalAlpha = 1;
}
const SERIF = "Fraunces,Georgia,serif", NARROW = '"Arial Narrow",Arial,sans-serif';
/** A petal ornament for the ends of a painted board, as on the trucks. */
function petals(c: C, x: number, y: number, r: number, a: string, b: string, core: string) {
  for (const [n, long, fat, fill, turn] of [[8, 1, 0.26, a, 0], [8, 0.68, 0.2, b, Math.PI / 8]] as const)
    for (let i = 0; i < n; i++) {
      c.save(); c.translate(x, y); c.rotate(turn + (i / n) * 6.2832); c.fillStyle = fill; c.beginPath(); c.moveTo(0, 0);
      c.quadraticCurveTo(r * long * 0.5, -r * fat * 2, r * long, 0); c.quadraticCurveTo(r * long * 0.5, r * fat * 2, 0, 0); c.fill(); c.restore();
    }
  ring(c, x, y, r * 0.2, core);
}
/** The boards of the special places. Each kind of place has its own hand. */
const HANDS: Record<Board["style"], (c: C, b: Board, w: number, h: number) => void> = {
  title: (c, { en, ur, ink: [ground, letter, second] }, w, h) => {
    c.strokeStyle = second; c.lineWidth = 7; c.strokeRect(12, 12, w - 24, h - 24);
    c.strokeStyle = letter; c.lineWidth = 2; c.strokeRect(20, 20, w - 40, h - 40);
    c.textAlign = "left"; say(c, en, `900 58px ${SERIF}`, 44, h / 2 + 4, w * 0.56, letter, { shade: "#0006" });
    c.textAlign = "right"; say(c, ur, `700 78px ${URDU}`, w - 46, h / 2 - 8, w * 0.33, second === ground ? letter : second, { shade: "#0006" });
  },
  arch: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    // The words sit between two painted flowers, with a scalloped edge above and below.
    c.fillStyle = second;
    for (let i = 0; i < 34; i++) for (const y of [0, h]) { c.beginPath(); c.arc((i + 0.5) * (w / 34), y, w / 74, 0, 7); c.fill(); }
    c.fillRect(0, 0, w, 6); c.fillRect(0, h - 6, w, 6);
    petals(c, 62, h / 2, 46, second, letter, letter); petals(c, w - 62, h / 2, 46, second, letter, letter);
    c.textAlign = "left"; const end = 126 + say(c, en, `900 56px ${SERIF}`, 126, h / 2 + 4, w * 0.45, letter, { shade: "#0007" });
    c.textAlign = "right"; say(c, ur, `700 74px ${URDU}`, w - 122, h / 2 - 8, Math.min(w * 0.32, w - 122 - end - 34), second, { shade: "#0007" });
  },
  stone: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    // Cut into the stone: a pale lower edge, a dark letter.
    c.textAlign = "left"; say(c, en, `700 60px ${SERIF}`, 60, h / 2 + 7, w * 0.52, "#fff4d8", { wide: 7 }); say(c, en, `700 60px ${SERIF}`, 58, h / 2 + 4, w * 0.52, letter, { wide: 7 });
    c.textAlign = "right"; say(c, ur, `700 80px ${URDU}`, w - 58, h / 2 - 5, w * 0.35, "#fff4d8"); say(c, ur, `700 80px ${URDU}`, w - 60, h / 2 - 8, w * 0.35, letter);
    c.fillStyle = second; c.fillRect(0, 6, w, 4); c.fillRect(0, h - 10, w, 4);
  },
  rail: (c, { en, ur, more, ink: [, letter] }, w, h) => {
    c.strokeStyle = letter; c.lineWidth = 8; c.strokeRect(9, 9, w - 18, h - 18);
    c.textAlign = "center"; say(c, ur, `700 86px ${URDU}`, w * 0.74, h * 0.42, w * 0.4, letter);
    say(c, en, `900 62px ${NARROW}`, w * 0.31, h * 0.42, w * 0.5, letter, { wide: 3 });
    c.fillRect(40, h * 0.72, w - 80, 3); say(c, (more?.[0] ?? "") + " above the sea", `700 21px ${NARROW}`, w / 2, h * 0.84, w * 0.8, letter);
  },
  shop: () => {},
  verse: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    // The line of verse every lorry carries on its tail.
    c.strokeStyle = second; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
    petals(c, 46, h / 2, 30, second, letter, letter); petals(c, w - 46, h / 2, 30, second, letter, letter);
    c.textAlign = "center"; say(c, ur, `700 54px ${URDU}`, w / 2, h * 0.38, w - 190, letter, { shade: "#0007", drop: 3 });
    say(c, en.toUpperCase(), `800 17px ${NARROW}`, w / 2, h * 0.84, w - 200, second, { wide: 5 });
  },
  blade: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    c.strokeStyle = second; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
    c.textAlign = "center"; say(c, ur, `700 50px ${URDU}`, w / 2, 44, w - 30, second, { shade: "#0007", drop: 3 });
    [...en].forEach((l, i) => say(c, l, `900 62px ${SERIF}`, w / 2, 112 + i * 58, w - 34, letter, { shade: "#0008", drop: 4 }));
  },
  totem: (c, { en, ur, more = [], ink: [, letter, second] }, w, h) => {
    c.fillStyle = letter; c.fillRect(12, 118, w - 24, 8);
    c.textAlign = "center"; say(c, ur, `700 66px ${URDU}`, w / 2, 46, w - 30, letter); say(c, en, `800 21px ${NARROW}`, w / 2, 98, w - 30, letter, { wide: 2 });
    more.forEach((t, i) => {
      const y = 146 + i * 98; c.fillStyle = second; c.fillRect(16, y, w - 32, 84);
      say(c, t, `900 46px ${NARROW}`, w / 2, y + 52, w - 50, "#ffd56a"); say(c, ["PETROL", "DIESEL", "GAS"][i] ?? "", `800 15px ${NARROW}`, w / 2, y + 16, w - 50, letter, { wide: 3 });
    });
  },
  times: (c, { en, ur, more = [], ink: [, letter, second] }, w) => {
    c.textAlign = "left"; say(c, en, `900 30px ${NARROW}`, 26, 34, 260, second, { wide: 4 }); c.textAlign = "right"; say(c, ur, `700 40px ${URDU}`, w - 26, 28, 170, second);
    c.fillStyle = second; c.fillRect(22, 60, w - 44, 4);
    more.forEach((t, i) => { const [to, at] = t.split("  "), y = 88 + i * 41; c.textAlign = "left"; say(c, to!, `700 27px ${NARROW}`, 26, y, 320, letter); c.textAlign = "right"; say(c, at!, `700 27px ${NARROW}`, w - 26, y, 120, letter); c.globalAlpha = 0.3; c.fillStyle = letter; c.fillRect(22, y + 18, w - 44, 1.5); c.globalAlpha = 1; });
  },
  film: (c, { en, ur, ink: [ground, letter, second] }, w, h) => {
    if (en.startsWith("MON")) {
      c.fillStyle = "#f7d28a"; c.beginPath(); c.arc(w * 0.66, h * 0.30, 84, 0, 7); c.fill();
      c.fillStyle = "#c9573a"; for (let i = 0; i < 7; i++) c.fillRect(0, h * (0.36 + i * 0.022), w, 3);
      hills(c, w, h, "#a94a3c", 0.46, 44); hills(c, w, h, "#54303f", 0.56, 30);
      face(c, w * 0.34, h * 0.36, 1.18, "#d8935e", "#9a4b32", second, false); face(c, w * 0.70, h * 0.42, 0.98, "#e0a06c", "#a5533a", "#c2417a", true);
      c.fillStyle = "#241c22"; c.beginPath(); c.moveTo(w * 0.28, h * 0.80); c.lineTo(w * 0.52, h * 0.58); c.lineTo(w * 0.56, h * 0.58); c.lineTo(w * 0.96, h * 0.80); c.fill();
      car(c, w * 0.60, h * 0.72, 1.15, "#e3a02f");
    } else {
      c.fillStyle = "#e9b34a"; for (let i = 0; i < 11; i++) { c.beginPath(); c.moveTo(w / 2, h * 0.4); c.arc(w / 2, h * 0.4, h, i * 0.571, i * 0.571 + 0.26); c.fill(); }
      c.fillStyle = "#14282c"; for (let i = 0; i < 9; i++) c.fillRect(i * 42 - 6, h * (0.52 + 0.08 * Math.sin(i * 2.3)), 38, h);
      c.fillStyle = "#f6cf6a"; for (let i = 0; i < 46; i++) c.fillRect(8 + ((i * 53) % (w - 20)), h * 0.60 + ((i * 37) % 80), 8, 9);
      face(c, w * 0.5, h * 0.36, 1.5, "#d8935e", "#7d3a2a", second, false);
    }
    c.fillStyle = second; c.fillRect(0, h * 0.80, w, h * 0.2); c.fillStyle = letter; c.fillRect(0, h * 0.795, w, 5);
    c.textAlign = "center"; say(c, ur, `700 60px ${URDU}`, w / 2, h * 0.868, w - 40, letter, { shade: "#0008", drop: 3 }); say(c, en, `900 22px ${NARROW}`, w / 2, h * 0.957, w - 40, letter, { wide: 3 });
    c.strokeStyle = ground; c.lineWidth = 0;
  },
  menu: (c, { en, ur, more = [], ink: [, letter, second] }, w, h) => {
    c.strokeStyle = "#7b4a30"; c.lineWidth = 14; c.strokeRect(4, 4, w - 8, h - 8);
    c.textAlign = "left"; say(c, en, `italic 900 34px ${SERIF}`, 28, 44, 120, second); c.textAlign = "right"; say(c, ur, `700 42px ${URDU}`, w - 28, 38, 90, second);
    more.forEach((t, i) => { const [a, b] = t.split("  "), y = 92 + i * 40; c.textAlign = "left"; say(c, a!, `italic 600 27px ${SERIF}`, 28, y, 130, letter); c.textAlign = "right"; say(c, b!, `italic 600 27px ${SERIF}`, w - 28, y, 80, letter); });
  },
  // Engraved metal: a double rule, four screws, the name of the house and its owner.
  plate: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    c.strokeStyle = second; c.lineWidth = 5; c.strokeRect(9, 9, w - 18, h - 18); c.lineWidth = 2; c.strokeRect(19, 19, w - 38, h - 38);
    for (const x of [34, w - 34]) for (const y of [34, h - 34]) { c.fillStyle = second; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
    c.textAlign = "center";
    say(c, en, `700 60px ${SERIF}`, w / 2, 53, w - 140, letter, { shade: "#0006", drop: 3, wide: 7 });
    say(c, ur, `700 28px ${NARROW}`, w / 2, 98, w - 200, second, { wide: 3 });
  },
  way: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    c.strokeStyle = letter; c.lineWidth = 5; c.strokeRect(9, 9, w - 18, h - 18);
    c.textAlign = "center";
    say(c, en, `900 48px ${NARROW}`, w / 2, 52, w - 56, letter, { wide: 3 });
    say(c, ur, `italic 600 26px ${SERIF}`, w / 2, 97, w - 80, second);
  },
  notice: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    c.save(); c.beginPath(); c.rect(0, h - 44, w, 44); c.clip(); c.fillStyle = letter; for (let i = -2; i < 12; i++) { c.beginPath(); c.moveTo(i * 44, h); c.lineTo(i * 44 + 22, h); c.lineTo(i * 44 + 66, h - 44); c.lineTo(i * 44 + 44, h - 44); c.fill(); } c.restore();
    c.strokeStyle = letter; c.lineWidth = 7; c.strokeRect(8, 8, w - 16, h - 16);
    // A hard hat over two plain words.
    c.fillStyle = second; c.beginPath(); c.arc(w / 2, 86, 46, Math.PI, 0); c.fill(); c.fillRect(w / 2 - 62, 84, 124, 14); c.strokeStyle = letter; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, 86, 46, Math.PI, 0); c.stroke(); c.strokeRect(w / 2 - 62, 84, 124, 14); c.fillStyle = letter; c.fillRect(w / 2 - 5, 40, 10, 44);
    c.textAlign = "center"; say(c, ur, `700 40px ${URDU}`, w / 2, 132, w - 40, letter); say(c, en, `900 34px ${NARROW}`, w / 2, 184, w - 40, letter);
  },

  /* ---- the eight garages ---- */
  star: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    // Railway enamel: a pale line round the edge and the star of the house in the middle.
    c.strokeStyle = letter; c.lineWidth = 5; c.beginPath(); c.roundRect(12, 12, w - 24, h - 24, 22); c.stroke();
    c.textAlign = "left"; const end = 44 + say(c, en, `900 64px ${SERIF}`, 44, h / 2 + 4, w * 0.53, letter, { shade: "#0006", wide: 2 });
    c.textAlign = "right"; const from = w - 46 - say(c, ur, `700 74px ${URDU}`, w - 46, h / 2 - 8, w * 0.27, second, { shade: "#0006" });
    const x = (end + from) / 2; spark(c, x, h / 2, Math.min(40, (from - end) / 2 - 8), 8, 0.42, second); spark(c, x, h / 2, Math.min(17, (from - end) / 5), 8, 0.5, letter);
  },
  deco: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    c.fillStyle = letter; for (const [y, t] of [[8, 5], [17, 2], [h - 13, 5], [h - 19, 2]] as const) c.fillRect(0, y, w, t);
    // Rays at both ends, as on the front of a cinema from 1938.
    for (const e of [0, 1]) for (let i = 0; i < 7; i++) { const a = -0.62 + i * 0.207, x = e ? w : 0, f = e ? -1 : 1; c.fillStyle = i % 2 ? second : letter; c.globalAlpha = 0.95; c.beginPath(); c.moveTo(x, h / 2 + a * 12); c.lineTo(x + f * 74, h / 2 + (a - 0.05) * 78); c.lineTo(x + f * 74, h / 2 + (a + 0.05) * 78); c.fill(); }
    c.globalAlpha = 1; c.textAlign = "left"; say(c, en, `800 58px "Century Gothic","Futura","Trebuchet MS",sans-serif`, 104, h / 2 + 4, w * 0.54, letter, { shade: "#0008", wide: 9 });
    c.textAlign = "right"; say(c, ur, `700 68px ${URDU}`, w - 104, h / 2 - 7, w * 0.24, second, { shade: "#0008" });
  },
  taxi: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    // Two rows of black and yellow squares, the mark of every cab in the city.
    for (const y of [0, h - 20]) for (let i = 0; i < w / 10; i++) for (const j of [0, 1]) { c.fillStyle = (i + j) % 2 ? "#1d1a1c" : second; c.fillRect(i * 10, y + j * 10, 10, 10); }
    for (const x of [54, w - 54]) { ring(c, x, h / 2, 33, second); ring(c, x, h / 2, 26, "#231a1c"); emblem(c, 6, x, h / 2 + 2, 19, "#231a1c", letter); }
    c.textAlign = "left"; const end = 104 + say(c, en, `italic 900 56px ${SERIF}`, 104, h / 2 + 3, w * 0.49, letter, { shade: "#0008" });
    c.textAlign = "right"; say(c, ur, `700 64px ${URDU}`, w - 104, h / 2 - 6, w - 104 - end - 30, second, { shade: "#0008" });
  },
  tiles: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    // Cut tile: a band of diamonds above and below, letters laid in blue.
    for (const y of [11, h - 11]) { c.fillStyle = letter; c.fillRect(0, y - 11, w, 22); for (let i = 0; i < 52; i++) { const x = (i + 0.5) * (w / 52); c.fillStyle = i % 2 ? second : "#e6a83c"; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 8, y); c.lineTo(x, y + 8); c.lineTo(x - 8, y); c.fill(); } }
    petals(c, 58, h / 2, 34, letter, second, "#e6a83c"); petals(c, w - 58, h / 2, 34, letter, second, "#e6a83c");
    c.textAlign = "right"; const from = w - 112 - say(c, ur, `700 76px ${URDU}`, w - 112, h / 2 - 8, w * 0.32, letter);
    c.textAlign = "left"; say(c, en, `700 50px ${SERIF}`, 112, h / 2 + 3, from - 146, letter, { wide: 6 });
  },
  neon: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    const lit = (words: string, font: string, x: number, y: number, max: number, paint: string) => { c.save(); c.shadowColor = paint; c.shadowBlur = 22; say(c, words, font, x, y, max, paint); c.shadowBlur = 7; say(c, words, font, x, y, max, paint); c.restore(); say(c, words, font, x - 1, y - 1, max, "#fff2f6aa"); };
    c.save(); c.shadowColor = second; c.shadowBlur = 18; c.strokeStyle = second; c.lineWidth = 6; c.beginPath(); c.moveTo(16, h - 18); c.lineTo(46, 18); c.lineTo(w - 16, 18); c.lineTo(w - 46, h - 18); c.closePath(); c.stroke(); c.restore();
    c.textAlign = "left"; lit(en, `italic 900 60px "Arial Black",${NARROW}`, 78, h / 2 + 4, w * 0.55, letter);
    c.textAlign = "right"; lit(ur, `700 66px ${URDU}`, w - 80, h / 2 - 6, w * 0.27, second);
  },
  stencil: (c, { en, ur, ink: [ground, letter, second] }, w, h) => {
    for (const x of [0, w - 104]) { c.save(); c.beginPath(); c.rect(x, 0, 104, h); c.clip(); c.fillStyle = second; c.fillRect(x, 0, 104, h); c.fillStyle = ground; for (let i = -4; i < 6; i++) { c.beginPath(); c.moveTo(x + i * 44, h); c.lineTo(x + i * 44 + 22, h); c.lineTo(x + i * 44 + 22 + h, 0); c.lineTo(x + i * 44 + h, 0); c.fill(); } c.restore(); }
    c.textAlign = "left"; const wide = say(c, en, `900 88px "Arial Black",Impact,${NARROW}`, 138, h / 2 + 6, w * 0.45, letter, { wide: 6 });
    // The bridges that hold a stencil together.
    c.fillStyle = ground; for (let x = 138 + 20; x < 138 + wide; x += 52) c.fillRect(x, 0, 5, h);
    c.textAlign = "right"; say(c, ur, `700 84px ${URDU}`, w - 138, h / 2 - 9, w - 138 - (138 + wide) - 40, second);
  },
  carved: (c, { en, ur, ink: [, letter, second] }, w, h) => {
    // One long cedar plank with its grain, a line of peaks burnt into it.
    c.globalAlpha = 0.28; c.strokeStyle = "#2a160d"; c.lineWidth = 2; for (let i = 0; i < 13; i++) { const y = 6 + i * 10; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 64) c.lineTo(x, y + 4 * Math.sin(x * 0.011 + i * 1.7)); c.stroke(); } c.globalAlpha = 1;
    c.fillStyle = second; c.beginPath(); c.moveTo(26, h - 26); [[62, 34], [80, 62], [100, 26], [128, 74], [142, 58], [166, h - 26]].forEach(([x, y]) => c.lineTo(x!, y!)); c.fill(); c.fillStyle = letter; c.beginPath(); c.moveTo(88, 47); c.lineTo(100, 26); c.lineTo(113, 49); c.lineTo(104, 44); c.lineTo(98, 52); c.fill();
    c.textAlign = "left"; const end = 194 + say(c, en, `900 58px ${SERIF}`, 194, h / 2 + 4, w * 0.46, letter, { shade: "#1d0f08" });
    c.textAlign = "right"; say(c, ur, `700 72px ${URDU}`, w - 48, h / 2 - 8, w - 48 - end - 36, "#f0b85a", { shade: "#1d0f08" });
    c.strokeStyle = "#2a160d"; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
  },
  glaze: (c, { en, ur, ink: [ground, letter, second] }, w, h) => {
    // White glazed tiles with a wave painted across the lower row.
    for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i * 7 + j * 5) % 11 === 0 ? "#e6dcc2" : ground; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
    c.globalAlpha = 0.35; c.fillStyle = "#8c9a9a"; for (let i = 0; i <= 32; i++) c.fillRect(i * 32 - 1, 0, 2, h); for (let j = 0; j <= 4; j++) c.fillRect(0, j * 32 - 1, w, 2); c.globalAlpha = 1;
    c.strokeStyle = letter; c.lineWidth = 7; c.lineJoin = "round"; c.beginPath(); for (let i = 0; i <= 128; i++) c.lineTo(i * 8, h - 15 - 7 * Math.abs(Math.sin(i * 0.39))); c.stroke(); c.fillStyle = letter; c.fillRect(0, 0, w, 7);
    c.textAlign = "left"; const end = 40 + say(c, en, `900 56px ${SERIF}`, 40, h / 2 - 4, w * 0.57, letter, { wide: 1 });
    c.textAlign = "right"; say(c, ur, `700 68px ${URDU}`, w - 40, h / 2 - 14, w - 40 - end - 34, second);
  },
};
/** A star with n points, dipping to k between them. */
function spark(c: C, x: number, y: number, r: number, n: number, k: number, fill: string) { if (r < 4) return; c.fillStyle = fill; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI, q = i % 2 ? r * k : r * (i % 4 ? 0.7 : 1); c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.fill(); }
/** A film star, the way hoarding painters do it: one half lit, the other in colour. */
function face(c: C, x: number, y: number, k: number, lit: string, dark: string, cloth: string, veil: boolean) {
  const poly = (fill: string, ...p: number[]) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!); c.fill(); };
  c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = "round";
  c.fillStyle = "#1c1418"; c.beginPath(); c.ellipse(0, -14, veil ? 70 : 62, veil ? 82 : 66, 0, 0, 7); c.fill();
  poly(cloth, -104, 176, -92, 96, -34, 70, 34, 70, 92, 96, 104, 176);
  poly(dark, -20, 40, 22, 40, 26, 92, 0, 108, -24, 92);
  c.fillStyle = lit; c.beginPath(); c.moveTo(-48, -30); c.quadraticCurveTo(-54, 22, -26, 56); c.quadraticCurveTo(0, 78, 26, 56); c.quadraticCurveTo(54, 22, 48, -30); c.quadraticCurveTo(0, -76, -48, -30); c.fill();
  c.fillStyle = dark; c.beginPath(); c.moveTo(4, -52); c.quadraticCurveTo(44, -48, 48, -30); c.quadraticCurveTo(54, 22, 26, 56); c.quadraticCurveTo(14, 68, 4, 69); c.lineTo(10, 40); c.lineTo(18, 24); c.lineTo(6, 14); c.lineTo(14, -14); c.fill();
  poly("#1c1418", -40, -24, -26, -32, -8, -25, -10, -20, -26, -26); poly("#1c1418", 40, -24, 26, -32, 10, -25, 12, -20, 26, -26);
  for (const e of [-1, 1]) { poly("#fbe9d0", e * 38, -10, e * 25, -17, e * 11, -9, e * 24, -4); c.fillStyle = "#1c1418"; c.beginPath(); c.arc(e * 24, -10, 6, 0, 7); c.fill(); }
  poly(veil ? "#a92b3a" : "#7a2c24", -15, 42, 0, 37, 15, 42, 0, 51);
  if (veil) { c.fillStyle = cloth; c.beginPath(); c.moveTo(-50, -20); c.quadraticCurveTo(-52, -78, 0, -92); c.quadraticCurveTo(62, -84, 60, -10); c.quadraticCurveTo(74, 60, 96, 130); c.lineTo(52, 96); c.quadraticCurveTo(66, 10, 46, -34); c.quadraticCurveTo(0, -84, -50, -20); c.fill(); ring(c, 0, -46, 6, "#f3c14c"); }
  else { poly("#1c1418", -30, 31, 0, 26, 30, 31, 40, 24, 32, 38, 0, 34, -32, 38, -40, 24); c.fillStyle = "#1c1418"; c.beginPath(); c.moveTo(-52, -22); c.quadraticCurveTo(-60, -84, 6, -88); c.quadraticCurveTo(66, -82, 52, -20); c.quadraticCurveTo(40, -52, 6, -50); c.quadraticCurveTo(-34, -56, -52, -22); c.fill(); }
  c.restore();
}
function own(c: C, b: Board, i: number) {
  const [x, y, w, h] = b.at;
  if (b.style === "shop") return board(c, x, y, [b.en, b.ur], b.ink, i % 8, i % 4, i % 2 === 0, i);
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.translate(x, y);
  c.textBaseline = "middle";
  c.fillStyle = b.ink[0]; c.fillRect(0, 0, w, h);
  HANDS[b.style](c, b, w, h);
  weather(c, w, h, b.style === "film" ? 0.5 : 1);
  c.restore();
}

let sheet: T.CanvasTexture | null = null;
export function signSheet() {
  if (sheet) return sheet;
  const canvas = document.createElement("canvas");
  canvas.width = SIDE;
  canvas.height = TALL;
  const c = canvas.getContext("2d")!;
  seed = 7;
  for (let i = 0; i < 64; i++) board(c, (i % 4) * W, Math.floor(i / 4) * H, BOARDS[i]!, INKS[(i * 7 + Math.floor(i / 8)) % INKS.length]!, Math.floor(i / 8), i % 4, i % 2 === 0, i);
  for (let i = 0; i < 8; i++) poster(c, i);
  Object.values(BOARD).forEach((b, i) => own(c, b, i));
  sheet = new T.CanvasTexture(canvas);
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.anisotropy = 4;
  return sheet;
}
/** Where a board or poster sits on the sheet: u, v of the lower left corner, then width and height. */
export function cellOf(cell: number): [number, number, number, number] {
  const named = boardAt(cell);
  if (named) { const [x, y, w, h] = named.at; return [x / SIDE, 1 - (y + h) / TALL, w / SIDE, h / TALL]; }
  if (cell < 64) return [((cell % 4) * W) / SIDE, 1 - ((Math.floor(cell / 4) + 1) * H) / TALL, W / SIDE, H / TALL];
  const i = (cell - 64) % 8;
  return [((i % 4) * W) / SIDE, 1 - (1536 + (Math.floor(i / 4) + 1) * 256) / TALL, W / SIDE, 256 / TALL];
}

let paint: T.MeshLambertMaterial | null = null;
export function signPaint() {
  if (paint) return paint;
  const m = inked(new T.MeshLambertMaterial({ map: signSheet() }), { true: true, line: 1, stroke: 0 });
  m.onBeforeCompile = (shader) => {
    // Lettering is authored as it should look in the late sun. After dark the boards are lit from above.
    shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
diffuseColor.rgb/=vec3(1.2,1.02,.84);inkBase=vec3(.4);inkWarm=inkOn*mix(1.7,1.15,inkAir.x);`);
  };
  m.customProgramCacheKey = () => "ink-signs";
  return (paint = m);
}
/** All the boards of one tile as a single mesh. Each is cut like its frame, so the bend of the city never hides its middle. */
export function signMesh(signs: Sign[]) {
  if (!signs.length) return null;
  const cut = signs.map((s) => s.cut ?? Math.max(1, Math.ceil(s.w / 16))), n = cut.reduce((a, b) => a + b, 0);
  const pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), index: number[] = [];
  let k = 0;
  signs.forEach((s, i) => {
    const [u, v, w, h] = cellOf(s.cell), sin = Math.sin(s.yaw), cos = Math.cos(s.yaw), m = cut[i]!, e = 0.006;
    for (let j = 0; j < m; j++) {
      const a = j / m, b = (j + 1) / m;
      [[a, 0], [b, 0], [b, 1], [a, 1]].forEach(([p, q], t) => {
        const o = k * 4 + t, x = (p! - 0.5) * s.w;
        pos.set([s.x + cos * x, s.y + (q! - 0.5) * s.h, s.z - sin * x], o * 3);
        nor.set([sin, 0, cos], o * 3);
        uv.set([u + w * (e + p! * (1 - 2 * e)), v + h * (0.03 + q! * 0.94)], o * 2);
      });
      index.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
      k++;
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.BufferAttribute(nor, 3));
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, signPaint());
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  return mesh;
}
