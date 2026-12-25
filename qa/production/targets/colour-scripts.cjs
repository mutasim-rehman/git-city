// Colour keys for the 11 target scenes: mood, light and composition only, not finish quality.
// Run: node colour-scripts.cjs   (writes colour-scripts.png next to this file)
const path = require("node:path");
const sharp = require("E:/git-city/web/node_modules/sharp");

const W = 480, H = 270, INK = "#1b1533";
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const S = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"`;
const rect = (x, y, w, h, f, extra = S) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra}/>`;
const poly = (pts, f, extra = S) => `<polygon points="${pts}" fill="${f}" ${extra}/>`;
const circ = (x, y, r, f, extra = S) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`;
const line = (x1, y1, x2, y2, c = INK, w = 1.4) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

const sky = (id, top, bottom) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
const ridge = (y, amp, f, extra = S) => {
  let pts = `0,${H} 0,${y}`;
  for (let x = 40; x <= W; x += 40) pts += ` ${x},${y - rnd() * amp}`;
  return poly(pts + ` ${W},${H}`, f, extra);
};
function facade(x, y, w, h, wall, win, balcony) {
  let s = rect(x, y, w, h, wall) + rect(x - 2, y - 5, w + 4, 6, "#f0dcb4");
  for (let yy = y + 8; yy < y + h - 34; yy += 26)
    for (let xx = x + 6; xx < x + w - 14; xx += 22) {
      s += `<path d="M${xx} ${yy + 17}v-10a6 6 0 0 1 12 0v10z" fill="${win}" ${S}/>`;
      if (balcony && rnd() > 0.55) s += rect(xx - 4, yy + 4, 20, 16, balcony) + line(xx + 6, yy + 4, xx + 6, yy + 20);
    }
  for (let i = 0; i < w - 6; i += 12) s += poly(`${x + i + 3},${y + h - 26} ${x + i + 15},${y + h - 26} ${x + i + 18},${y + h - 17} ${x + i},${y + h - 17}`, i % 24 ? "#f3e2c0" : "#c8402f");
  return s + rect(x + 6, y + h - 17, w - 12, 17, "#3b2a3f");
}
const clock = (x, base, hgt, body, lit) =>
  rect(x - 13, base - hgt, 26, hgt, body) + rect(x - 17, base - hgt - 24, 34, 26, body) +
  poly(`${x - 17},${base - hgt - 24} ${x},${base - hgt - 50} ${x + 17},${base - hgt - 24}`, "#c8402f") +
  circ(x, base - hgt - 11, 9, lit) + line(x, base - hgt - 11, x, base - hgt - 17) + line(x, base - hgt - 11, x + 4, base - hgt - 11);
const tree = (x, y, r, f, f2) =>
  line(x, y, x, y - r * 1.7, INK, 4) + circ(x - r * 0.6, y - r * 1.7, r * 0.8, f) + circ(x + r * 0.6, y - r * 1.8, r * 0.75, f) + circ(x, y - r * 2.3, r * 0.85, f2);
const car = (x, y, s, f = "#f2b522", tail = "#e23b2e") =>
  `<g transform="translate(${x} ${y}) scale(${s})">` +
  poly("-44,0 -38,-22 -24,-26 -18,-42 18,-42 24,-26 38,-22 44,0", f) + poly("-16,-38 16,-38 21,-27 -21,-27", "#2a3355") +
  rect(-7, -26, 4, 26, INK, "") + rect(3, -26, 4, 26, INK, "") + rect(-34, -16, 18, 6, tail) + rect(16, -16, 18, 6, tail) +
  rect(-42, -1, 16, 9, INK) + rect(26, -1, 16, 9, INK) + `</g>`;
const walker = (x, y, s, kameez = "#245e99") =>
  `<g transform="translate(${x} ${y}) scale(${s})">` +
  line(-5, 0, -4, -18, "#efe3c8", 7) + line(6, -1, 4, -18, "#efe3c8", 7) +
  poly("-13,-14 -9,-48 9,-48 13,-14", kameez) + circ(0, -57, 9, "#b87450") + `<path d="M-9 -58a9 10 0 0 1 18 0c-5-3-13-3-18 0z" fill="${INK}"/>` +
  line(-7, -46, 9, -26, "#6b3f23", 3) + rect(6, -30, 11, 11, "#e0a12c") + `</g>`;
const rickshaw = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})">` + poly("-20,0 -20,-20 -10,-34 14,-34 20,-12 20,0", "#2f8f4e") +
  rect(-12, -30, 20, 14, "#f0dcb4") + circ(-12, 2, 6, INK) + circ(13, 2, 6, INK) + `</g>`;
const bunting = (y, sag) => {
  let s = `<path d="M0 ${y}Q${W / 2} ${y + sag} ${W} ${y}" fill="none" stroke="${INK}" stroke-width="1.2"/>`;
  const c = ["#c8402f", "#e9a52c", "#1f7a78", "#7a3b7d"];
  for (let i = 1, x = 14; x < W; x += 26, i++) {
    const t = x / W, yy = y + 2 * sag * t * (1 - t);
    s += poly(`${x - 8},${yy} ${x + 8},${yy} ${x},${yy + 15}`, c[i % 4]);
  }
  return s;
};
const kite = (x, y, r, f) => poly(`${x},${y - r} ${x + r * 0.8},${y} ${x},${y + r} ${x - r * 0.8},${y}`, f) + line(x, y + r, x - r, y + r * 3, INK, 0.8);
const road = (hz, f = "#4a4370") => poly(`${W / 2 - 14},${hz} ${W / 2 + 14},${hz} ${W * 0.86},${H} ${W * 0.14},${H}`, f) + line(W / 2, hz + 8, W / 2, H, "#f3e2c0", 3).replace("/>", ' stroke-dasharray="10 12"/>');
const lamps = (hz) => [0, 1, 2].map((i) => {
  const k = 1 - i * 0.3, x = 70 + i * 55, y = hz + 90 * k;
  return [x, W - x].map((xx) => line(xx, y, xx, y - 62 * k, INK, 3) + circ(xx, y - 62 * k, 6 * k, "#ffd46a") + circ(xx, y - 62 * k, 18 * k, "#ffc45c", 'opacity="0.25"')).join("");
}).join("");
const street = (wall1, wall2, win, teal, hz = 150) =>
  facade(-6, 24, 92, 196, wall1, win, teal) + facade(86, 68, 64, 118, wall2, win, teal) + facade(150, 104, 40, 62, wall1, win) +
  facade(394, 20, 92, 200, wall2, win, teal) + facade(330, 66, 64, 120, wall1, win, teal) + facade(290, 102, 40, 64, wall2, win);
const ground = (y, f) => rect(0, y, W, H - y, f, "");

const scenes = [
  ["01 Downtown street", ["#f6c6a0", "#f09a86"], (g) => ground(160, "#c77a5a") + ridge(120, 40, "#8a5a86") + clock(240, 160, 74, "#b5553b", "#ffe7a8") + street("#b5553b", "#d98a5c", "#2a3355", "#1f7a78") + road(160) + car(236, 250, 0.9) + rickshaw(300, 208, 0.9) + walker(96, 232, 1, "#c8402f") + walker(122, 224, 0.85, "#f0dcb4") + walker(404, 236, 1.05, "#2a6f68"), ["#f09a86", "#b5553b", "#1f7a78", "#f2b522"]],
  ["02 Cinematic skyline", ["#5b4a8a", "#f7a66a"], () => circ(360, 150, 30, "#ffe08a", "") + ridge(150, 60, "#7b5a8c") + ridge(175, 35, "#5a4a7a") + Array.from({ length: 24 }, (_, i) => { const x = i * 21 - 8, h = 20 + rnd() * (i > 8 && i < 16 ? 70 : 34); return rect(x, 215 - h, 19, h, i % 3 ? "#3f3263" : "#c87058"); }).join("") + clock(150, 215, 60, "#b5553b", "#ffe7a8") + ground(212, "#2e2754") + Array.from({ length: 14 }, (_, i) => tree(14 + i * 35, 245 + rnd() * 18, 12, "#2f6b52", "#47875c")).join("") + kite(90, 60, 11, "#e23b2e") + kite(300, 42, 8, "#1f7a78"), ["#5b4a8a", "#f7a66a", "#3f3263", "#ffe08a"]],
  ["03 Residential lane", ["#a9dbe8", "#f3e2c0"], () => ridge(130, 55, "#5d8a6a") + ground(170, "#d9a476") + facade(-4, 82, 110, 140, "#f0dcb4", "#1f7a78", "#c8402f") + facade(106, 118, 70, 72, "#e9b27c", "#2a3355") + facade(318, 110, 76, 80, "#d98a5c", "#2a3355") + facade(394, 76, 92, 146, "#e8d3ab", "#1f7a78", "#1f7a78") + road(176, "#a87662") + [[30, 90], [70, 96], [420, 80], [455, 88]].map(([x, y]) => circ(x, y, 14, "#d63a7a") + circ(x + 12, y + 6, 10, "#e8609a")).join("") + tree(205, 196, 22, "#3f7d4a", "#5a9a55") + walker(268, 232, 0.9, "#7a3b7d") + walker(292, 225, 0.6, "#e9a52c") + line(110, 130, 320, 122) + [130, 160, 190].map((x, i) => rect(x, 129, 14, 20, ["#c8402f", "#245e99", "#f3e2c0"][i])).join(""), ["#f0dcb4", "#d63a7a", "#3f7d4a", "#1f7a78"]],
  ["04 Countryside road", ["#8fd0e6", "#ffe0b0"], () => ridge(118, 30, "#b9d7d6") + ridge(150, 42, "#6f9a5a") + ground(165, "#e2b54e") + Array.from({ length: 60 }, () => { const x = rnd() * W, y = 180 + rnd() * 88; return line(x, y, x + 2, y - 8, "#8a6a1f", 1.2); }).join("") + road(165, "#6a6288") + tree(70, 232, 28, "#3f7d4a", "#5a9a55") + tree(120, 196, 16, "#3f7d4a", "#5a9a55") + facade(356, 134, 66, 64, "#d98a5c", "#2a3355") + tree(440, 224, 24, "#3f7d4a", "#5a9a55") + car(244, 248, 0.8), ["#8fd0e6", "#e2b54e", "#6f9a5a", "#d98a5c"]],
  ["05 Mountain outskirts", ["#f6c6a0", "#fbe3c2"], () => ridge(100, 70, "#c9d4e4") + ridge(135, 60, "#8b6aa0") + ridge(180, 45, "#b5553b") + poly("300,270 330,120 480,84 480,270", "#c8613a") + [130, 158, 186, 214].map((y) => line(318, y + 10, 480, y - 20, "#7a2f2a", 3)).join("") + poly("150,270 200,200 250,176 300,150 318,150 268,186 300,214 380,270", "#4a4370") + `<path d="M0 232Q90 190 180 230T330 270H0z" fill="#1f8a9b" ${S}/>` + car(262, 250, 0.7) + [40, 70, 102].map((x) => tree(x, 190, 11, "#3f7d4a", "#5a9a55")).join(""), ["#b5553b", "#8b6aa0", "#1f8a9b", "#f6c6a0"]],
  ["06 Rainy night", ["#161a42", "#3a3a72"], () => ground(160, "#241f46") + clock(240, 160, 74, "#5a3a5e", "#ffd46a") + street("#4d2f4f", "#3a3560", "#ffc45c", "#1d5c6a") + road(160, "#1d1a3c") + lamps(150) + [[150, "#ffc45c"], [186, "#e23b2e"], [296, "#1fb6a8"], [330, "#ffc45c"]].map(([x, c]) => [0, 1, 2, 3].map((i) => line(x - 7 + rnd() * 6, 188 + i * 19, x + 9, 188 + i * 19, c, 4)).join("")).join("") + car(236, 250, 0.9) + walker(100, 232, 0.95, "#2a3355") + `<path d="M76 168q24-24 48 0z" fill="#c8402f" ${S}/>` + Array.from({ length: 90 }, () => { const x = rnd() * 520, y = rnd() * H; return line(x, y, x - 7, y + 17, "#bcd4ff", 0.8); }).join(""), ["#161a42", "#3a3a72", "#ffc45c", "#e23b2e"]],
  ["07 Golden hour drive", ["#f27a6a", "#ffd27a"], () => circ(240, 138, 40, "#fff0b0", "") + ridge(142, 36, "#9a4f7a") + ground(155, "#d96a4a") + facade(-4, 60, 84, 150, "#8e3b4a", "#ffc45c", "#1f7a78") + facade(80, 102, 56, 76, "#a84a4a", "#ffc45c") + facade(402, 52, 84, 158, "#8e3b4a", "#ffc45c", "#1f7a78") + facade(346, 100, 56, 78, "#a84a4a", "#ffc45c") + road(150, "#5b3f6e") + tree(160, 176, 13, "#3f6b45", "#5a8a45") + tree(318, 176, 13, "#3f6b45", "#5a8a45") + car(238, 250, 1.1) + kite(150, 46, 9, "#1f7a78"), ["#f27a6a", "#ffd27a", "#8e3b4a", "#f2b522"]],
  ["08 Vehicle showroom", ["#231d3e", "#3d3458"], () => [60, 160, 320, 420].map((x) => rect(x - 34, 30, 68, 112, "#2f5a7a") + line(x, 30, x, 142) + line(x - 34, 86, x + 34, 86)).join("") + ground(170, "#4a3f5c") + poly("150,0 330,0 410,235 70,235", "#ffd46a", 'opacity="0.14"') + `<ellipse cx="240" cy="222" rx="170" ry="30" fill="#e9a52c" ${S}/><ellipse cx="240" cy="216" rx="150" ry="24" fill="#6a5a78" ${S}/>` + car(240, 214, 2.2, "#c8402f", "#ffd46a") + walker(420, 236, 1.1, "#1f7a78"), ["#231d3e", "#c8402f", "#e9a52c", "#2f5a7a"]],
  ["09 Festival district", ["#2b2f6b", "#e0708a"], () => ground(168, "#8a4a5a") + facade(-4, 66, 100, 150, "#7a3048", "#ffc45c", "#1f7a78") + facade(384, 62, 100, 154, "#8e3b32", "#ffc45c", "#1f7a78") + facade(96, 116, 70, 70, "#a8503c", "#ffc45c") + facade(314, 116, 70, 70, "#7a3048", "#ffc45c") + clock(240, 184, 56, "#b5553b", "#ffe7a8") + road(184, "#5a3a62") + bunting(34, 44) + bunting(74, 34) + [130, 190, 290, 352].map((x) => circ(x, 112, 8, "#ffd46a") + circ(x, 112, 20, "#ffc45c", 'opacity="0.25"')).join("") + Array.from({ length: 13 }, (_, i) => walker(110 + i * 22 + rnd() * 8, 214 + rnd() * 46, 0.6 + rnd() * 0.3, ["#c8402f", "#e9a52c", "#1f7a78", "#f0dcb4", "#245e99"][i % 5])).join("") + kite(60, 24, 10, "#e9a52c") + kite(420, 30, 12, "#1f7a78"), ["#2b2f6b", "#e0708a", "#ffd46a", "#1f7a78"]],
  ["10 Rooftop view", ["#7a5a9a", "#ffb37a"], () => ridge(128, 44, "#8a5a86") + Array.from({ length: 18 }, (_, i) => facade(i * 28 - 6, 128 + rnd() * 34, 28, 100, ["#b5553b", "#d98a5c", "#8e3b4a"][i % 3], "#ffc45c")).join("") + clock(324, 160, 46, "#b5553b", "#ffe7a8") + rect(0, 214, W, 56, "#c97a58") + rect(0, 208, W, 8, "#f0dcb4") + rect(36, 186, 44, 28, "#1f7a78") + rect(40, 178, 36, 8, "#f0dcb4") + walker(190, 250, 1.3) + line(196, 190, 300, 54, INK, 0.9) + kite(304, 48, 14, "#e23b2e") + kite(120, 64, 9, "#e9a52c"), ["#7a5a9a", "#ffb37a", "#b5553b", "#e23b2e"]],
  ["11 Whole world from above", ["#7fc4d8", "#1f7a9a"], () => [[250, 140, 112, 62, "#e2b54e"], [92, 90, 66, 40, "#8fb85a"], [88, 205, 72, 40, "#e2b54e"], [406, 76, 56, 36, "#8fb85a"], [404, 208, 64, 42, "#e2b54e"], [250, 40, 60, 24, "#8fb85a"]].map(([x, y, rx, ry, c]) => { let s = `<ellipse cx="${x}" cy="${y + 8}" rx="${rx}" ry="${ry}" fill="#7a3f3a" ${S}/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${S}/>`; for (let i = 0; i < rx * 0.8; i++) { const bx = x + (rnd() - 0.5) * rx * 1.3, by = y + (rnd() - 0.5) * ry * 1.1; s += rect(bx, by, 6, 5, ["#c8402f", "#f0dcb4", "#d98a5c", "#1f7a78"][i % 4], `stroke="${INK}" stroke-width=".7"`); } return s; }).join("") + [[150, 112, 165, 124], [150, 184, 170, 164], [340, 100, 362, 88], [346, 174, 362, 190]].map(([a, b, c, d]) => line(a, b, c, d, "#f0dcb4", 5)).join("") + poly("30,60 62,14 94,60", "#b5553b") + poly("428,190 456,142 480,190", "#b5553b") + clock(250, 138, 22, "#b5553b", "#ffe7a8"), ["#1f7a9a", "#e2b54e", "#8fb85a", "#c8402f"]],
];

(async () => {
  const layers = [], cols = 3, gap = 10, label = 34;
  for (let i = 0; i < scenes.length; i++) {
    const [name, [top, bottom], draw, swatches] = scenes[i];
    seed = 11 + i * 97;
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${sky("s", top, bottom)}` +
      `<pattern id="d" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3" cy="3" r="1.1" fill="${INK}"/></pattern></defs>` +
      `<rect width="${W}" height="${H}" fill="url(#s)"/>${draw()}` +
      `<rect y="${H * 0.72}" width="${W}" height="${H * 0.28}" fill="url(#d)" opacity="0.13"/><rect width="${W}" height="${H}" fill="none" stroke="${INK}" stroke-width="5"/></svg>`;
    const caption =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${label}"><rect width="100%" height="100%" fill="#f3e2c0"/><text x="8" y="23" font-family="Georgia" font-size="17" font-weight="bold" fill="${INK}">${name}</text>` +
      swatches.map((c, k) => `<rect x="${W - 140 + k * 33}" y="7" width="28" height="20" fill="${c}" ${S}/>`).join("") + `</svg>`;
    const left = gap + (i % cols) * (W + gap), topY = gap + Math.floor(i / cols) * (H + label + gap);
    layers.push({ input: Buffer.from(svg), left, top: topY }, { input: Buffer.from(caption), left, top: topY + H });
  }
  const rows = Math.ceil(scenes.length / cols);
  const out = path.join(__dirname, "colour-scripts.png");
  await sharp({ create: { width: gap + cols * (W + gap), height: gap + rows * (H + label + gap), channels: 3, background: "#2a2233" } })
    .composite(layers).png().toFile(out);
  console.log(out);
})();
