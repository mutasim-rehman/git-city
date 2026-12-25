import { districtAt } from "@/lib/city/districts";
import { nearestPass } from "@/lib/city/relief";
import { shores } from "@/lib/city/sound";
import { nearestDestination } from "@/lib/city/landUse";

/**
 * The printed frames of photo mode. One function draws a frame for the screen and
 * for the saved file, so both always look the same.
 */
export const FRAMES = [
  { id: "none", name: "No frame" },
  { id: "page", name: "Page" },
  { id: "film", name: "Cinema" },
  { id: "post", name: "Postcard" },
  { id: "cover", name: "Cover" },
] as const;
export type FrameId = (typeof FRAMES)[number]["id"];
export type Rect = { x: number; y: number; w: number; h: number };
export type Words = {
  place: string;
  urdu: string;
  /** Hour and weather in words. */
  moment: string;
  /** What the player wrote, or null while the line fills itself in. */
  own: string | null;
  number: number;
  city: string;
  hour: number;
};
type C = CanvasRenderingContext2D;

const INK = "#17181d", CREAM = "#f3e5c8", CARD = "#fcf4e2", SOFT = "#685443", RED = "#b5362a", OCHRE = "#e6a632", TEAL = "#1f646c", NIGHT = "#24395f";
const URDU_FONT = '"Urdu Typesetting","Noto Nastaliq Urdu","Jameel Noori Nastaleeq","Noto Naskh Arabic","Segoe UI",Tahoma,serif';

const URDU: Record<string, string> = {
  "Crown Park": "کراؤن پارک", Meridian: "میریڈین", "Prospect Row": "پراسپیکٹ رو", Westbank: "ویسٹ بینک", "Exchange Point": "ایکسچینج پوائنٹ",
  "Prism Quay": "پرزم گھاٹ", "Red Hook Works": "ریڈ ہک ورکس", "Genesis Heights": "جینیسس ہائٹس",
  "Kohsar Cinema": "کوہسار سنیما", "Construction Zone": "زیرِ تعمیر", "General Hospital": "جنرل ہسپتال", "Jinnah Markaz": "جناح مرکز",
  "Anarkali Bazaar": "انارکلی بازار", "Night Food Market": "نائٹ فوڈ مارکیٹ", "Civic Precinct": "سوک سینٹر", "Al-Noor Workshop": "النور ورکشاپ",
  "Cricket Club": "کرکٹ کلب", "Margalla Petrol": "مارگلہ پیٹرول", "Chinar Village": "چنار گاؤں", "Mountain Railway": "پہاڑی ریلوے",
  "Big Cedar Diner": "بگ سیڈر ڈائنر", "Pine Crest Farm": "پائن کریسٹ فارم",
  "Coastal Corniche": "ساحلی سڑک", "Chinar Foothills": "چنار کی وادی", "Margalla Ringway": "مارگلہ روڈ", "Calder Pass": "کالڈر پاس",
  "Western Foothills": "مغربی پہاڑیاں", "The open road": "کھلی سڑک",
};
/** The nearest place with a name, or else the district, or else the country around it. */
export function placeAt(at: { x: number; z: number } | null) {
  if (!at) return "Git City";
  const near = nearestDestination(at.x, at.z);
  if (near && near.distance < Math.max(45, near.dest.radius * 1.1)) return near.dest.shortName;
  const inside = districtAt(at.x, at.z);
  if (inside) return inside;
  if (nearestPass(at.x, at.z).distance < 40) return "Calder Pass";
  // Just outside a district you still look at it, on the slopes of the hill for one.
  for (let i = 0; i < 8; i++) {
    const next = districtAt(at.x + 150 * Math.sin(i * 0.7854), at.z + 150 * Math.cos(i * 0.7854));
    if (next) return next;
  }
  // A quay or a bridge still belongs to the shore it leaves from.
  const [shore] = shores.map((s) => ({ name: s.name, away: Math.hypot(Math.max(0, Math.abs(at.x - s.x) - s.n * s.w), Math.max(0, Math.abs(at.z - s.z) - s.m * s.d)) })).sort((a, b) => a.away - b.away);
  if (shore && shore.away < 330) return shore.name;
  return near && near.distance < 700 && near.dest.sectorId < 0 ? near.dest.district : "The open road";
}
export const urduFor = (place: string) => URDU[place] ?? "گٹ سٹی";
export function clockText(hour: number) {
  const m = Math.floor(hour * 60 + 0.01) % 1440, h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")}`;
}
export function momentAt(hour: number, sky: number) {
  const part = hour < 4 || hour >= 21 ? "at night" : hour < 12 ? "in the morning" : hour < 17 ? "in the afternoon" : "in the evening";
  return `${clockText(hour)} ${part}. ${["Clear sky", "Cloudy", "Fog", "Rain", "Snow"][sky] ?? "Clear sky"}.`;
}
export const lineOf = (w: Words) => w.own ?? `${w.place}, ${w.moment}`;

/** Sizes with the page one unit wide: its height, then the picture inside it. */
const SHAPE: Record<Exclude<FrameId, "none">, { h: number; x: number; y: number; w: number; ph: number }> = {
  page: { h: 0.712, x: 0.045, y: 0.045, w: 0.91, ph: 0.6 },
  film: { h: 0.472, x: 0.018, y: 0.02, w: 0.964, ph: 0.964 / 2.39 },
  post: { h: 0.68, x: 0.034, y: 0.034, w: 0.932, ph: 0.506 },
  cover: { h: 1.5, x: 0.026, y: 0.026, w: 0.948, ph: 1.448 },
};
/** Fit a frame into an area. Without a frame the picture is the whole screen. */
export function fit(frame: FrameId, area: Rect, screen: Rect): { page: Rect; picture: Rect } {
  if (frame === "none") return { page: screen, picture: screen };
  const s = SHAPE[frame], w = Math.max(40, Math.min(area.w, area.h / s.h));
  const page = { x: Math.round(area.x + (area.w - w) / 2), y: Math.round(area.y + (area.h - w * s.h) / 2), w: Math.round(w), h: Math.round(w * s.h) };
  return { page, picture: { x: page.x + Math.round(w * s.x), y: page.y + Math.round(w * s.y), w: Math.round(w * s.w), h: Math.round(w * s.ph) } };
}

let paperTile: HTMLCanvasElement | null = null;
function grain() {
  if (paperTile) return paperTile;
  const c = (paperTile = document.createElement("canvas"));
  c.width = c.height = 256;
  const x = c.getContext("2d")!, d = x.createImageData(256, 256);
  let seed = 4711;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = 92; d.data[i + 1] = 64; d.data[i + 2] = 34;
    d.data[i + 3] = rand() > 0.62 ? rand() * 20 : 0;
  }
  x.putImageData(d, 0, 0);
  return c;
}
const fonts = () => {
  const s = getComputedStyle(document.body), get = (n: string) => s.getPropertyValue(n).trim() || "serif";
  return { serif: get("--serif"), text: get("--text"), caps: get("--caps") };
};
export async function loadFonts() {
  const f = fonts();
  await Promise.all([`900 40px ${f.serif}`, `500 20px ${f.text}`, `700 20px ${f.text}`, `900 20px ${f.text}`, `italic 500 20px ${f.text}`, `800 20px ${f.caps}`].map((x) => document.fonts.load(x).catch(() => [])));
}
function wrap(c: C, text: string, width: number, most: number) {
  const out: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (line && c.measureText(next).width > width) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  if (out.length > most) { out.length = most; out[most - 1] += "…"; }
  return out;
}
/** A longer line gets smaller letters rather than running off the paper. */
function shrink(c: C, text: string, font: (size: number) => string, size: number, width: number) {
  c.font = font(size);
  const wide = c.measureText(text).width;
  if (wide > width) { size *= width / wide; c.font = font(size); }
  return size;
}
/** A paper card with a ruled frame and a solid shadow, like the cards of the game. */
function card(c: C, x: number, y: number, w: number, h: number, u: number, fill: string) {
  c.fillStyle = INK;
  c.fillRect(x + 5 * u, y + 6 * u, w, h);
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
  c.strokeStyle = INK;
  c.lineWidth = 3 * u;
  c.strokeRect(x, y, w, h);
}
const TAU = Math.PI * 2;

function stamp(c: C, x: number, y: number, u: number, w: Words) {
  const W = 104, H = 126, dark = w.hour < 5.5 || w.hour > 19.2;
  c.save();
  c.translate(x, y);
  c.rotate(0.045);
  c.scale(u, u);
  // Small round teeth along every side.
  const paper = (d: number) => {
    c.fillRect(d + 3, d + 3, W - 6, H - 6);
    c.beginPath();
    for (let i = 0; i < 13; i++) for (const yy of [3, H - 3]) { c.moveTo(d + 4 + i * 8 + 2.7, d + yy); c.arc(d + 4 + i * 8, d + yy, 2.7, 0, TAU); }
    for (let i = 0; i < 16; i++) for (const xx of [3, W - 3]) { c.moveTo(d + xx + 2.7, d + 3 + i * 8); c.arc(d + xx, d + 3 + i * 8, 2.7, 0, TAU); }
    c.fill();
  };
  c.fillStyle = "#17181d88";
  paper(3);
  c.fillStyle = CARD;
  paper(0);
  c.beginPath();
  c.rect(10, 10, W - 20, H - 20);
  c.fillStyle = dark ? NIGHT : OCHRE;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = CARD;
  c.beginPath(); c.arc(74, 34, 11, 0, TAU); c.fill();
  if (dark) { c.fillStyle = NIGHT; c.beginPath(); c.arc(69, 31, 10, 0, TAU); c.fill(); }
  // Hills, then a dome between two minarets.
  c.fillStyle = TEAL;
  c.beginPath(); c.moveTo(0, 84); c.lineTo(28, 58); c.lineTo(46, 72); c.lineTo(76, 52); c.lineTo(104, 78); c.lineTo(104, 126); c.lineTo(0, 126); c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  const shape = (fill: string, draw: () => void) => { c.beginPath(); draw(); c.fillStyle = fill; c.fill(); c.stroke(); };
  shape(RED, () => { c.moveTo(33, 86); c.bezierCurveTo(26, 68, 44, 64, 52, 52); c.bezierCurveTo(60, 64, 78, 68, 71, 86); c.closePath(); });
  shape(RED, () => c.rect(25, 86, 54, 34));
  for (const mx of [16, 81]) {
    shape(CREAM, () => c.rect(mx, 60, 7, 60));
    shape(CREAM, () => { c.moveTo(mx - 2, 60); c.lineTo(mx + 3.5, 48); c.lineTo(mx + 9, 60); c.closePath(); });
  }
  for (const ax of [36, 52, 68]) shape(INK, () => { c.moveTo(ax - 4, 120); c.lineTo(ax - 4, 101); c.quadraticCurveTo(ax - 4, 95, ax, 92); c.quadraticCurveTo(ax + 4, 95, ax + 4, 101); c.lineTo(ax + 4, 120); });
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.strokeRect(10, 10, W - 20, H - 20);
  c.fillStyle = dark ? CREAM : INK;
  c.font = `900 17px ${fonts().serif}`;
  c.textAlign = "left";
  c.fillText("Rs 20", 15, 28);
  c.restore();
}
function postmark(c: C, x: number, y: number, u: number) {
  const f = fonts(), day = new Date();
  c.save();
  c.translate(x, y);
  c.rotate(-0.16);
  c.scale(u, u);
  c.strokeStyle = c.fillStyle = INK;
  // A thin wash of paper, so the mark reads on any picture.
  c.save();
  c.globalAlpha = 0.62;
  c.fillStyle = CARD;
  c.beginPath(); c.arc(0, 0, 47, 0, TAU); c.fill();
  c.restore();
  c.lineWidth = 2.4;
  c.beginPath(); c.arc(0, 0, 47, 0, TAU); c.stroke();
  c.lineWidth = 1.4;
  c.beginPath(); c.arc(0, 0, 31, 0, TAU); c.stroke();
  c.lineWidth = 2.6;
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    for (let t = 0; t <= 112; t += 4) c.lineTo(Math.sqrt(47 * 47 - (i * 13) ** 2) + 2 + t, i * 13 + Math.sin(t * 0.16) * 3.4);
    c.stroke();
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `800 12px ${f.caps}`;
  const ring = "GIT CITY POST";
  [...ring].forEach((ch, i) => { c.save(); c.rotate((i - (ring.length - 1) / 2) * 0.27); c.fillText(ch, 0, -39); c.restore(); });
  c.font = `900 14px ${f.text}`;
  c.fillText(day.toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase(), 0, -8);
  c.fillText(String(day.getFullYear()), 0, 9);
  c.restore();
}

/** Draw the frame over a picture that is already there. The picture area stays open. */
export function paintFrame(c: C, frame: FrameId, page: Rect, picture: Rect, words: Words) {
  if (frame === "none") return;
  const f = fonts(), u = page.w / 1000, p = picture, right = p.x + p.w, bottom = p.y + p.h, line = lineOf(words);
  c.save();
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.lineJoin = "round";
  const sheet = (fill: string, rough: boolean) => {
    c.beginPath();
    c.rect(page.x, page.y, page.w, page.h);
    c.rect(p.x, p.y, p.w, p.h);
    c.fillStyle = fill;
    c.fill("evenodd");
    if (!rough) return;
    const tile = c.createPattern(grain(), "repeat")!;
    tile.setTransform(new DOMMatrix().translate(page.x, page.y).scale(Math.max(0.5, u)));
    c.fillStyle = tile;
    c.fill("evenodd");
  };
  if (frame === "page") {
    sheet(CREAM, true);
    c.strokeStyle = INK;
    c.lineWidth = 3.6 * u;
    c.strokeRect(p.x, p.y, p.w, p.h);
    c.lineWidth = 1.1 * u;
    c.strokeRect(p.x - 8 * u, p.y - 8 * u, p.w + 16 * u, p.h + 16 * u);
    c.font = `italic 500 ${20 * u}px ${f.text}`;
    const lines = wrap(c, line, 400 * u, 4), w = Math.max(0, ...lines.map((l) => c.measureText(l).width));
    if (lines.length) {
      card(c, p.x - 13 * u, p.y - 13 * u, w + 28 * u, (lines.length * 24 + 17) * u, u, CARD);
      c.fillStyle = INK;
      lines.forEach((l, i) => c.fillText(l, p.x + u, p.y + (12 + i * 24) * u));
    }
    c.fillStyle = INK;
    c.font = `800 ${17 * u}px ${f.caps}`;
    c.fillText("Git City", p.x, bottom + 40 * u);
    c.textAlign = "right";
    c.font = `900 ${22 * u}px ${f.serif}`;
    c.fillText(String(words.number), right, bottom + 41 * u);
  } else if (frame === "film") {
    sheet("#101115", false);
    c.fillStyle = CREAM;
    shrink(c, line, (s) => `italic 500 ${s}px ${f.text}`, 20 * u, p.w - 190 * u);
    c.fillText(line, p.x + 2 * u, bottom + 32 * u);
    c.textAlign = "right";
    c.font = `800 ${17 * u}px ${f.caps}`;
    c.fillStyle = OCHRE;
    c.fillText("Git City  " + String(words.number).padStart(3, "0"), right - 2 * u, bottom + 32 * u);
  } else if (frame === "post") {
    sheet("#fbf7ec", true);
    c.strokeStyle = INK;
    c.lineWidth = 2.4 * u;
    c.strokeRect(p.x, p.y, p.w, p.h);
    c.fillStyle = INK;
    shrink(c, words.place, (s) => `900 ${s}px ${f.serif}`, 53 * u, 520 * u);
    c.fillText(words.place, p.x + 2 * u, bottom + 62 * u);
    const small = words.own ?? words.moment;
    c.fillStyle = SOFT;
    shrink(c, small, (s) => `500 ${s}px ${f.text}`, 21 * u, 560 * u);
    c.fillText(small, p.x + 4 * u, bottom + 94 * u);
    c.direction = "rtl";
    c.textAlign = "right";
    c.fillStyle = RED;
    shrink(c, words.urdu, (s) => `700 ${s}px ${URDU_FONT}`, 58 * u, 340 * u);
    c.fillText(words.urdu, right - 2 * u, bottom + 74 * u);
    c.direction = "ltr";
    postmark(c, right - 182 * u, p.y + 70 * u, u);
    stamp(c, right - 118 * u, p.y + 11 * u, u, words);
  } else {
    sheet(CREAM, true);
    c.strokeStyle = INK;
    c.lineWidth = 5 * u;
    c.strokeRect(p.x, p.y, p.w, p.h);
    // A band along the top, then the name of the paper across the sky.
    const band = 50 * u, day = new Date();
    c.fillStyle = INK;
    c.fillRect(p.x, p.y, p.w, band);
    c.fillStyle = CREAM;
    c.font = `800 ${25 * u}px ${f.caps}`;
    c.fillText(words.city, p.x + 20 * u, p.y + 34 * u);
    c.textAlign = "right";
    c.fillText(day.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), right - 20 * u, p.y + 34 * u);
    c.textAlign = "left";
    const size = shrink(c, "GIT CITY", (s) => `900 ${s}px ${f.serif}`, 300 * u, p.w - 64 * u), base = p.y + band + 22 * u + size * 0.74;
    const tx = p.x + (p.w - c.measureText("GIT CITY").width) / 2;
    c.strokeStyle = INK;
    c.lineWidth = 22 * u;
    c.strokeText("GIT CITY", tx + 7 * u, base + 9 * u);
    c.strokeText("GIT CITY", tx, base);
    c.fillStyle = RED;
    c.fillText("GIT CITY", tx + 5 * u, base + 7 * u);
    c.fillStyle = OCHRE;
    c.fillText("GIT CITY", tx, base);
    // Issue and price.
    const bx = p.x + 26 * u, by = base + 40 * u;
    card(c, bx, by, 124 * u, 140 * u, u * 1.4, CARD);
    c.textAlign = "center";
    c.fillStyle = INK;
    c.font = `800 ${23 * u}px ${f.caps}`;
    c.fillText("Issue", bx + 62 * u, by + 32 * u);
    shrink(c, String(words.number), (s) => `900 ${s}px ${f.serif}`, 56 * u, 100 * u);
    c.fillText(String(words.number), bx + 62 * u, by + 84 * u);
    c.fillStyle = RED;
    c.fillRect(bx + 2 * u, by + 99 * u, 120 * u, 39 * u);
    c.fillStyle = CARD;
    c.font = `900 ${25 * u}px ${f.text}`;
    c.fillText("Rs 150", bx + 62 * u, by + 127 * u);
    c.textAlign = "left";
    // The story of this issue, on a slip that is not quite straight.
    c.font = `900 ${66 * u}px ${f.serif}`;
    const lines = wrap(c, words.own ?? words.place, 590 * u, 3), w = Math.max(200 * u, ...lines.map((l) => c.measureText(l).width)), h = (lines.length * 70 + 40) * u;
    if (lines.length) {
      c.save();
      c.translate(p.x + 34 * u, bottom - 78 * u - h);
      c.rotate(-0.022);
      card(c, 0, 0, w + 48 * u, h, u * 1.6, RED);
      c.fillStyle = "#fff3dc";
      lines.forEach((l, i) => c.fillText(l, 23 * u, (72 + i * 70) * u));
      c.font = `700 ${25 * u}px ${f.text}`;
      const mw = c.measureText(words.moment).width;
      card(c, 26 * u, h - 8 * u, mw + 30 * u, 42 * u, u * 1.2, CARD);
      c.fillStyle = INK;
      c.fillText(words.moment, 41 * u, h + 21 * u);
      c.restore();
    }
    // Bars for the shop.
    const kx = right - 158 * u, ky = bottom - 112 * u;
    c.fillStyle = "#fffdf6";
    c.fillRect(kx, ky, 134 * u, 88 * u);
    c.strokeStyle = INK;
    c.lineWidth = 3 * u;
    c.strokeRect(kx, ky, 134 * u, 88 * u);
    c.fillStyle = INK;
    let at = 12, n = words.number * 7919 + 13;
    while (at < 118) {
      n = (n * 16807) % 2147483647;
      const thick = 1.6 + (n % 4) * 1.3;
      c.fillRect(kx + at * u, ky + 10 * u, thick * u, 52 * u);
      at += thick + 2 + ((n >> 4) % 3) * 1.4;
    }
    c.font = `700 ${17 * u}px ${f.text}`;
    c.textAlign = "center";
    c.fillText("7 4120 " + String(words.number).padStart(5, "0"), kx + 67 * u, ky + 80 * u);
  }
  c.strokeStyle = INK;
  c.lineWidth = 1;
  c.strokeRect(page.x + 0.5, page.y + 0.5, page.w - 1, page.h - 1);
  c.restore();
}
