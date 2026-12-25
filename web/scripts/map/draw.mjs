/**
 * Step 2 of the illustrated map. Paints what survey.mjs wrote down: flat printed
 * tones, ink on the ridges, pen strokes down the slopes, foam and water lines
 * round every shore, every street, and a tree or a roof wherever the game has one.
 *   node scripts/map/draw.mjs DATA public/world/island.webp
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
const [data, out] = process.argv.slice(2);
const N = 1600, STEP = 4, X0 = -3200, Z0 = -3760, SIDE = 6400, S = 5120, PX = 2560;
const f32 = (f) => { const b = readFileSync(join(data, f)); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const high = f32("high.f32"), wet = f32("wet.f32"), town = f32("town.f32"), fields = readFileSync(join(data, "fields.u8")), plots = readFileSync(join(data, "plots.u8")), read = (n) => JSON.parse(readFileSync(join(data, n), "utf8")), things = read("things.json"), city = read("city.json");
const { abs, sin, cos, min, max, floor, hypot, sqrt, PI, round } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

/* ---- fields worked out once ---- */
const soften = (src, times) => { const a = src.slice(), b = new Float32Array(N); for (let t = 0; t < times; t++) for (const [step, row] of [[1, N], [N, 1]]) for (let k = 0; k < N; k++) { const o = k * row; for (let i = 0; i < N; i++) b[i] = (a[o + max(0, i - 1) * step] + 2 * a[o + i * step] + a[o + min(N - 1, i + 1) * step]) / 4; for (let i = 0; i < N; i++) a[o + i * step] = b[i]; } return a; };
/** Distance to the nearest marked cell, in cells. */
function reach(mark) {
  const BIG = 1e9, d = new Float32Array(N * N), f = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1);
  for (let k = 0; k < N * N; k++) d[k] = mark(k) ? 0 : BIG;
  for (const [step, row] of [[1, N], [N, 1]]) for (let r = 0; r < N; r++) {
    const o = r * row; for (let i = 0; i < N; i++) f[i] = d[o + i * step];
    let k = 0; v[0] = 0; z[0] = -BIG; z[1] = BIG;
    for (let q = 1; q < N; q++) { let s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = BIG; }
    k = 0; for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; d[o + q * step] = (q - v[k]) ** 2 + f[v[k]]; }
  }
  for (let k = 0; k < N * N; k++) d[k] = sqrt(d[k]);
  return d;
}
const near = soften(high, 3), broad = soften(high, 26), toLand = reach((k) => wet[k] >= 0), toSea = reach((k) => wet[k] < 0);
const shore = soften(toSea.map((v, k) => (v - toLand[k]) * STEP), 2);
// Light from the upper left. Large forms and small ones both count.
const SUN = (() => { const v = [-0.56, 0.62, -0.55], l = hypot(...v); return v.map((c) => c / l); })();
const light = new Float32Array(N * N), convex = new Float32Array(N * N), slopeX = new Float32Array(N * N), slopeZ = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const k = j * N + i, l = max(0, i - 1), r = min(N - 1, i + 1), u = max(0, j - 1), d = min(N - 1, j + 1), g = (a, m) => [(a[j * N + r] - a[j * N + l]) / (8 * m), (a[d * N + i] - a[u * N + i]) / (8 * m)];
  const [ax, az] = g(near, 1), [bx, bz] = g(broad, 1), nx = -(ax * 0.62 + bx * 0.62), nz = -(az * 0.62 + bz * 0.62), q = hypot(nx, 1, nz);
  slopeX[k] = ax * 0.6 + bx * 0.4; slopeZ[k] = az * 0.6 + bz * 0.4;
  light[k] = (nx * SUN[0] + SUN[1] + nz * SUN[2]) / q; convex[k] = near[k] - broad[k];
}
const FLAT = SUN[1];
// Soft lumps for brush-like edges.
const LUMP = 512, lump = (() => { const a = new Float32Array(LUMP * LUMP); for (const [cell, amp] of [[64, 0.5], [32, 0.3], [16, 0.2]]) { const n = LUMP / cell, g = Array.from({ length: n * n }, rnd); for (let y = 0; y < LUMP; y++) for (let x = 0; x < LUMP; x++) { const u = x / cell, v = y / cell, i = floor(u), j = floor(v), s = (t) => t * t * (3 - 2 * t), fx = s(u - i), fy = s(v - j), at = (p, q) => g[(q % n) * n + (p % n)]; a[y * LUMP + x] += amp * ((at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy); } } return a; })();

/* ---- printed tones ---- */
const SEA_HEX = "#20728a", INK = hex("#17181d"), PAPER = hex("#f7ecd2"), NIGHT = hex("#2c2a48");
const SEA = ["#4da3a9", "#2f8799", "#20728a", "#17627b"].map(hex), LINES = hex("#0c3c53");
const TONES = [[34, "#cfb35c"], [82, "#b3a247"], [150, "#928c3b"], [235, "#a37a3f"], [345, "#b9694a"], [470, "#965a50"], [600, "#77606c"], [1e9, "#f3ead8"]].map(([h, c]) => [h, hex(c)]);
const CROPS = ["#d9ad45", "#c9963c", "#a9a748", "#8c9640", "#e3c46a", "#b98a3c"].map(hex), FLATS = ["#dcb02c", "#cfa040", "#8f9d3c", "#a06242", "#6c8236", "#7f9039", "#c6a95c"].map(hex), SAND = hex("#efcb92"), STREET = hex("#d9b27e"), WARM = hex("#ffe5ad"), BLUE = hex("#aeb4cd");
const pic = Buffer.alloc(S * S * 3), shaded = new Uint8Array(S * S);
const t0 = performance.now();
for (let y = 0; y < S; y++) {
  const v = clamp((y + 0.5) / S * N - 0.5, 0, N - 1.001), j = floor(v), fy = v - j;
  for (let x = 0; x < S; x++) {
    const u = clamp((x + 0.5) / S * N - 0.5, 0, N - 1.001), i = floor(u), fx = u - i, k = j * N + i, w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
    const at = (a) => a[k] * w0 + a[k + 1] * w1 + a[k + N] * w2 + a[k + N + 1] * w3;
    const wob = lump[(y % LUMP) * LUMP + (x % LUMP)] - 0.5, wob2 = lump[((y >> 1) % LUMP) * LUMP + ((x >> 1) % LUMP)] - 0.5, edge = at(shore) + wob * 2.2, city = at(town);
    let c;
    if (edge < 0) {
      const d = -edge, e = d + wob2 * 16;
      c = e < 15 ? SEA[0] : e < 44 ? SEA[1] : e < 104 ? SEA[2] : SEA[3];
      if (d > 5 && d < 8.4 && wob2 > -0.22) c = PAPER;
      else for (const [r, t, a] of [[23, 1.1, 0.5], [40, 1, 0.38], [62, 0.95, 0.27]]) if (abs(d - r) < t) c = mix(c, LINES, a);
    } else if (city < 0) c = STREET;
    else {
      const h = at(near) + wob2 * 46 + wob * 14, L = at(light) + wob * 0.07 + wob2 * 0.05;
      let b = 0; while (h > TONES[b][0]) b++;
      c = TONES[b][1];
      const snow = b === TONES.length - 1;
      const plot = plots[y * S + x];
      if (plot && edge > 14) {
        // Ploughed land: the plots, banks and lanes of the game.
        const crop = FLATS[(plot - 1) & 7];
        c = plot === 17 ? mix(STREET, c, 0.35) : plot === 16 ? mix(c, INK, 0.5) : plot > 8 ? mix(crop, INK, 0.2) : crop;
      } else if (fields[k] === 1 && edge > 14) {
        // Parcels laid out at a slant, a few to each farm.
        const X = X0 + (x + 0.5) / S * SIDE, Z = Z0 + (y + 0.5) / S * SIDE, a = 0.32, p = (X * cos(a) + Z * sin(a)) / 74, q = (-X * sin(a) + Z * cos(a)) / 47 + 0.37 * floor(p), n = floor(p) * 7349 + floor(q) * 9151, m = abs(sin(n * 0.7131) * 43758.5453) % 1;
        c = CROPS[floor(m * CROPS.length)];
        const lx = (p - floor(p)) * 74, lz = (q - floor(q)) * 47;
        if (lx < 1.7 || lz < 1.7) c = mix(c, INK, 0.5);
        else if (m > 0.35 && ((m > 0.68 ? lz : lx) % 7.4) < 1.5) c = mix(c, INK, 0.16);
      }
      if (edge < 9 && h < 46) c = SAND;
      const dark = L < FLAT * 0.62;
      if (dark) { shaded[y * S + x] = 1; c = snow ? BLUE : mix([c[0] * 0.66, c[1] * 0.63, c[2] * 0.74], NIGHT, L < FLAT * 0.22 ? 0.42 : 0.12); }
      else if (L > FLAT * 1.3) c = mix(c, WARM, snow ? 0.1 : 0.27);
      if (edge < 2.5) c = INK;
    }
    const o = (y * S + x) * 3; pic[o] = c[0]; pic[o + 1] = c[1]; pic[o + 2] = c[2];
  }
}
// Ink runs along a ridge, where light turns to shade on a crest.
for (let y = 3; y < S - 3; y++) for (let x = 3; x < S - 3; x++) {
  const p = y * S + x; if (!shaded[p] || (shaded[p - 1] && shaded[p - S] && shaded[p - 2] && shaded[p - 2 * S])) continue;
  const k = floor(y / S * N) * N + floor(x / S * N), t = convex[k]; if (t < 2.4) continue;
  const r = min(2, floor(t / 5));
  for (let a = -r; a <= 1; a++) for (let b = -r; b <= 1; b++) { const o = ((y + a) * S + x + b) * 3; pic[o] = INK[0]; pic[o + 1] = INK[1]; pic[o + 2] = INK[2]; }
}
console.log("tones", round(performance.now() - t0), "ms");

/* ---- pen work ---- */
const cell = (x, z) => clamp(floor((z - Z0) / STEP), 0, N - 1) * N + clamp(floor((x - X0) / STEP), 0, N - 1), f = (v) => v.toFixed(1);
const open = (x, z, d = 8) => { const k = cell(x, z); return shore[k] > d && town[k] > 14; };
let dark = "", pale = "", strokes = 0;
for (let z = Z0 + 8; z < Z0 + SIDE; z += 15) for (let x = X0 + 8; x < X0 + SIDE; x += 15) {
  const a = x + (rnd() - 0.5) * 15, b = z + (rnd() - 0.5) * 15, k = cell(a, b), sx = slopeX[k], sz = slopeZ[k], s = hypot(sx, sz);
  if (s < 0.3 || !open(a, b, 6)) continue;
  const inShade = light[k] < FLAT * 0.62, chance = inShade ? 0.25 + s * 0.75 : (s - 0.3) * 0.42;
  if (rnd() > chance) continue;
  const l = (9 + 17 * min(1.2, s)) * (0.7 + 0.6 * rnd()), dx = -sx / s, dz = -sz / s, bend = (rnd() - 0.5) * 0.34, ex = a + (dx - dz * bend) * l, ez = b + (dz + dx * bend) * l, w = (inShade ? 1.25 : 0.95) * (0.7 + 0.6 * rnd());
  const line = `M${f(a - dz * w)} ${f(b + dx * w)}L${f(a + dz * w)} ${f(b - dx * w)}L${f(ex)} ${f(ez)}Z`;
  strokes++; if (inShade) dark += line; else pale += line;
}
const COAT = { deodar: ["#3d5838", 1], chir: ["#5d6d33", 1], cypress: ["#37503a", 2], poplar: ["#7d8a3a", 2], shade: ["#6d7831", 0], banyan: ["#5b6a2e", 0], flame: ["#c4482d", 0], gold: ["#dc9b2c", 0], blossom: ["#cb6283", 0], palm: ["#7f8c3a", 3], bougain: ["#b83a6c", 4] };
/** Everything that stands up, kept with its foot so that nearer things cover farther ones. */
const upright = [], taken = new Set(), woods = [];
for (const [kind, list] of Object.entries(things.trees)) if (COAT[kind]) for (const [x, z] of list) {
  if (x < X0 + 20 || x > X0 + SIDE - 20 || z < Z0 + 20 || z > Z0 + SIDE - 20 || !open(x, z, 5)) continue;
  const g = 21, a = floor(x / g), b = floor(z / g); if ([-1, 0, 1].some((p) => [-1, 0, 1].some((q) => (p || q ? (abs(p) + abs(q) < 2 && rnd() < 0.55) : true) && taken.has(a + p + ":" + (b + q))))) continue;
  taken.add(a + ":" + b); woods.push([x, z, kind]);
}
for (const [x, z, , kind] of city.park.trees) woods.push([x, z, kind]);
const shadeOf = (c) => "#" + hex(c).map((v, i) => round(v * [0.6, 0.58, 0.72][i]).toString(16).padStart(2, "0")).join("");
for (const [x, z, kind] of woods) upright.push([z, treeAt(x, z, kind)]);
function treeAt(x, z, kind) {
  let trees = "";
  const [c, shape] = COAT[kind], k = 0.85 + 0.4 * rnd(), s = shadeOf(c), p = (l) => l.map(([a, b], i) => (i ? "L" : "M") + f(x + a * k) + " " + f(z + b * k)).join("") + "Z";
  const body = shape === 1 ? [[0, -22], [4.4, -12.5], [2.8, -12.5], [7.2, -2.6], [1.2, -2.6], [1.2, 1.4], [-1.2, 1.4], [-1.2, -2.6], [-7.2, -2.6], [-2.8, -12.5], [-4.4, -12.5]] : shape === 2 ? [[0, -23], [3.3, -14], [3.4, -5], [1, -1.4], [1, 1.4], [-1, 1.4], [-1, -1.4], [-3.4, -5], [-3.3, -14]] : null;
  trees += `<ellipse cx="${f(x + 5 * k)}" cy="${f(z + 1.6 * k)}" rx="${f(9 * k)}" ry="${f(3.2 * k)}" fill="#17181d" fill-opacity=".34"/>`;
  if (body) trees += `<path d="${p(body)}" fill="${c}" stroke="#17181d" stroke-width="1.7" stroke-linejoin="round"/><path d="${p(body.filter(([a]) => a >= 0))}" fill="${s}"/>`;
  else { const r = (shape === 4 ? 5.2 : 8.4) * k, y = z - (shape === 4 ? 4 : 11) * k; trees += `<path d="M${f(x)} ${f(z + 1.4 * k)}V${f(y)}" stroke="#17181d" stroke-width="2.4"/><path d="M${f(x - r)} ${f(y + r * 0.2)}q${f(-r * 0.12)} ${f(-r * 0.75)} ${f(r * 0.5)} ${f(-r * 0.86)}q${f(r * 0.45)} ${f(-r * 0.62)} ${f(r * 0.98)} ${f(-r * 0.06)}q${f(r * 0.72)} ${f(r * 0.1)} ${f(r * 0.55)} ${f(r * 0.94)}q${f(-r * 0.2)} ${f(r * 0.72)} ${f(-r * 0.98)} ${f(r * 0.6)}q${f(-r * 0.9)} ${f(r * 0.24)} ${f(-r * 1.05)} ${f(-r * 0.62)}Z" fill="${c}" stroke="#17181d" stroke-width="1.7"/><path d="M${f(x + r * 0.92)} ${f(y - r * 0.4)}q${f(r * 0.24)} ${f(r * 0.66)} ${f(-r * 0.28)} ${f(r * 0.98)}q${f(-r * 0.7)} ${f(r * 0.42)} ${f(-r * 1.2)} ${f(r * 0.02)}q${f(r * 1.06)} ${f(-r * 0.12)} ${f(r * 1.48)} ${f(-r)}Z" fill="${s}"/>`; }
  return trees;
}
// Roofs of the villages, the fort and the harbour.
const ROOFS = ["#c9643f", "#e0b070", "#b5503a", "#d98f4a", "#3f7f7c", "#e6cfa0"];
things.houses.sort((a, b) => a[1] - b[1]).forEach(([x, z, w, d, , yaw], i) => { const a = max(w, 4.4) * 1.12, b = max(d, 4.4) * 1.12, t = f((-yaw * 180) / PI); upright.push([z, `<g transform="translate(${f(x)} ${f(z)}) rotate(${t})"><rect x="${f(-a + 3)}" y="${f(-b + 3.6)}" width="${f(a * 2)}" height="${f(b * 2)}" fill="#17181d"/><rect x="${f(-a)}" y="${f(-b)}" width="${f(a * 2)}" height="${f(b * 2)}" fill="${ROOFS[(i * 7 + (i >> 2)) % ROOFS.length]}" stroke="#17181d" stroke-width="1.9"/></g>`]); });
/* ---- the city ---- */
const I = "#17181d", trace = (pts) => "M" + pts.map(([x, z]) => f(x) + " " + f(z)).join("L"), poly = (pts, fill, w = 1.7) => `<path d="${trace(pts)}Z" fill="${fill}"${w ? ` stroke="${I}" stroke-width="${w}" stroke-linejoin="round"` : ""}/>`;
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
let ground = "";
{
  const inks = {}, fills = {};
  for (const r of city.roads) { const [a, b, c] = r.paint, d = trace(r.pts); (inks[a] ??= []).push(d); (fills[b + c] ??= [b, c, []])[2].push(d); }
  const rank = Object.values(fills).sort((a, b) => (a[1] === "#c08d55" ? -1 : b[1] === "#c08d55" ? 1 : a[0] - b[0]));
  for (const [w, d] of Object.entries(inks)) ground += `<path d="${d.join("")}" fill="none" stroke="${I}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="square"/>`;
  for (const [w, c, d] of rank) ground += `<path d="${d.join("")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="square"/>`;
  // The middle line of the wide roads.
  ground += `<path d="${city.roads.filter((r) => r.hw >= 9 && r.kind !== "dirt").map((r) => trace(r.pts)).join("")}" fill="none" stroke="#fff6dc" stroke-width="2.2" stroke-dasharray="15 11"/>`;
  const { QUARTER: q, TANK: t, CHANNEL: c, OVAL: o, MINAR: m } = city.park, L = "#93993c", W = "#2f8799", S0 = "#e9cb98";
  for (const a of [-1, 1]) for (const b of [-1, 1]) ground += poly(rect(...[a * q.in, a * q.out].sort((x, y) => x - y), ...[b * q.near, b * q.far].sort((x, y) => x - y)), L, 2.4);
  const cut = (g, k = 13) => [[-t.w - g + k, -t.d - g], [t.w + g - k, -t.d - g], [t.w + g, -t.d - g + k], [t.w + g, t.d + g - k], [t.w + g - k, t.d + g], [-t.w - g + k, t.d + g], [-t.w - g, t.d + g - k], [-t.w - g, -t.d - g + k]].map(([x, z]) => [x + t.x, z + t.z]);
  ground += poly(cut(7), S0) + poly(cut(2.5), "#cf9f69", 1) + poly(cut(-3), W) + poly(cut(-9), SEA_HEX, 0) + poly(rect(t.x - 3, t.x + 3, t.z, t.z + t.d - 3), S0, 1.2) + poly(rect(t.x - 14, t.x + 14, t.z - 14, t.z + 14), S0);
  ground += poly(rect(c.x - 6, c.x + 6, -296, -80), S0, 1.2) + poly(rect(26, 127, c.z - 6, c.z + 6), S0, 1.2) + poly(rect(c.x - 2.4, c.x + 2.4, -294, -82), W, 0) + poly(rect(28, 125, c.z - 2.4, c.z + 2.4), W, 0) + `<circle cx="${c.x}" cy="${c.z}" r="${c.pool + 3}" fill="${S0}" stroke="${I}" stroke-width="1.6"/><circle cx="${c.x}" cy="${c.z}" r="${c.pool - 1}" fill="${W}"/>`;
  ground += `<ellipse cx="${o.x}" cy="${o.z}" rx="${o.w}" ry="${o.d}" fill="#b9ae49" stroke="#fff6dc" stroke-width="3"/><path d="M${o.x} ${o.z - 11}v22" stroke="#efd9a8" stroke-width="7"/><circle cx="${m.x}" cy="${m.z}" r="${m.r}" fill="${S0}" stroke="${I}" stroke-width="1.7"/><path d="M${m.x} 20V${m.z - m.r}M-30 ${m.z}H-20" stroke="${S0}" stroke-width="9"/>`;
  const { x0, x1, z0, z1 } = city.quay; ground += poly(rect(x0, x1, z0, z1), "#d8b384", 2.4);
}
const dim = (c, k = [0.56, 0.52, 0.62]) => "#" + hex(c).map((v, i) => round(v * k[i]).toString(16).padStart(2, "0")).join("");
let cast = "";
for (const [x, z, w, d, { paint: c, wall, lift }, floors, dice] of city.plots) {
  const a = w / 2 - 0.6, b = d / 2 - 0.6, sx = lift * 0.62, sz = lift * 0.36, foot = z + b, top = z - b - lift;
  cast += trace([[x - a, foot], [x - a + sx, foot + sz], [x + a + sx, foot + sz], [x + a + sx, z - b + sz], [x + a, z - b]]) + "Z";
  let g = poly(rect(x - a, x + a, foot - lift, foot), wall) + poly(rect(x - a, x + a, top, foot - lift), c), lines = "";
  if (lift > 7.5) for (let u = -a + 4.2; u < a - 2; u += 5.4) lines += `M${f(x + u)} ${f(foot - lift + 1.6)}V${f(foot - 1.4)}`;
  if (lift > 13) for (let v = foot - lift + 6.5; v < foot - 3; v += 6.5) lines += `M${f(x - a)} ${f(v)}H${f(x + a)}`;
  if (lines) g += `<path d="${lines}" stroke="${I}" stroke-width="1" stroke-opacity=".6" fill="none"/>`;
  // A few rooms already have their lamps on.
  if (lift > 9) for (let n = dice % 4, i = 0; i < n; i++) g += `<path d="M${f(x - a + 5.4 * (1 + ((dice >> i) % max(1, floor(w / 5.4) - 2))))} ${f(foot - lift + 3 + ((dice * (i + 3)) % max(1, lift - 7)))}h3.4v3h-3.4z" fill="#ffc35c"/>`;
  g += `<path d="${trace(rect(x - a + 2.6, x + a - 2.6, top + 2.6, foot - lift - 2.6))}Z" fill="none" stroke="${I}" stroke-width="1" stroke-opacity=".55"/>`;
  if (floors > 34) { const p = a * 0.52, q = b * 0.5, up = 7 + floors * 0.08, y = z - lift; g += poly(rect(x - p, x + p, y + q - up, y + q), wall) + poly(rect(x - p, x + p, y - q - up, y + q - up), c); if (floors > 58) g += `<path d="M${f(x)} ${f(y - up)}v-22" stroke="${I}" stroke-width="2.4"/>`; }
  else if (dice % 3) { const u = x + a * (dice % 2 ? 0.42 : -0.42), v = z - lift - b * 0.3; g += `<circle cx="${f(u + 1.4)}" cy="${f(v + 1.6)}" r="3.4" fill="${I}"/><circle cx="${f(u)}" cy="${f(v)}" r="3.4" fill="${dice % 5 ? "#3d6f8c" : "#f3e0b6"}" stroke="${I}" stroke-width="1.3"/>`; }
  upright.push([foot, g]);
}
/* The big public buildings, each with its own roof. */
const box = (x, foot, w, d, lift, c, w2 = 1.7) => { cast += trace([[x - w / 2, foot], [x - w / 2 + lift * 0.62, foot + lift * 0.36], [x + w / 2 + lift * 0.62, foot + lift * 0.36], [x + w / 2 + lift * 0.62, foot - d + lift * 0.36], [x + w / 2, foot - d]]) + "Z"; return poly(rect(x - w / 2, x + w / 2, foot - lift, foot), dim(c), w2) + poly(rect(x - w / 2, x + w / 2, foot - d - lift, foot - lift), c, w2); };
const rib = (d, w = 1.2, c = I, o = 0.7) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}"/>`, dome = (x, y, r, c) => `<path d="M${f(x - r)} ${f(y)}q${f(-r * 0.12)} ${f(-r * 0.95)} ${f(r)} ${f(-r * 1.35)}q${f(r * 1.12)} ${f(r * 0.4)} ${f(r)} ${f(r * 1.35)}Z" fill="${c}" stroke="${I}" stroke-width="1.7" stroke-linejoin="round"/><path d="M${f(x + r * 0.2)} ${f(y)}q${f(r * 0.46)} ${f(-r * 0.7)} ${f(-r * 0.2)} ${f(-r * 1.33)}q${f(r * 1.12)} ${f(r * 0.4)} ${f(r)} ${f(r * 1.33)}Z" fill="${dim(c)}"/><path d="M${f(x)} ${f(y - r * 1.35)}v-7" stroke="${I}" stroke-width="1.8"/>`;
const hall = {
  "Theatre": (x, z) => box(x, z + 33, 50, 66, 24, "#b5362a") + rib(rect2(x, z - 24, 42, 58)) + dome(x, z - 18, 15, "#2f7479") + poly(rect(x - 21, x + 21, z + 17, z + 23), "#ffc35c", 1.2) + rib(`M${x - 14} ${z + 24}v8M${x} ${z + 24}v8M${x + 14} ${z + 24}v8`, 3.4, "#ffc35c", 1),
  "Meridian tower": (x, z) => box(x, z + 38, 76, 76, 16, "#e9cb98") + rib(rect2(x, z - 16, 66, 66)) + box(x, z + 12, 38, 34, 78, "#2f7479") + rib([0, 1, 2, 3, 4, 5, 6].map((i) => `M${x - 19} ${z + 2 - i * 11}h38`).join("") + `M${x - 7} ${z + 12}v-77M${x + 7} ${z + 12}v-77`) + box(x, z - 78, 22, 16, 14, "#dba35f") + rib(`M${x} ${z - 104}v-26`, 2.6, I, 1),
  "Market hall": (x, z) => box(x, z + 18, 36, 36, 9, "#3f7f7c") + rib(`M${x - 18} ${z - 27}L${x + 18} ${z + 9}M${x + 18} ${z - 27}L${x - 18} ${z + 9}`, 1.4) + poly(rect(x - 7, x + 7, z - 16, z - 2), "#e9cb98", 1.4),
  "Hanging gardens": (x, z) => [[66, 60], [48, 42], [28, 24]].map(([w, d], i) => box(x, z + 28 - i * 14, w, d, 7, i % 2 ? "#7f8c3a" : "#93993c")).join("") + rib(`M${x - 26} ${z + 18}h52M${x - 18} ${z + 4}h36`, 2.2, "#b83a6c", 1),
  "Quay tower": (x, z) => box(x, z + 25, 52, 48, 9, "#efdcb6") + box(x, z + 8, 27, 24, 50, "#438a90") + rib([0, 1, 2, 3, 4, 5].map((i) => `M${x - 13} ${z + 1 - i * 8}h26`).join("")),
  "Furnace": (x, z) => box(x, z + 22, 44, 24, 11, "#94492f") + rib([0, 1, 2, 3].map((i) => `M${x - 14 + i * 10} ${z - 13}v24`).join("")) + poly([[x - 5, z - 6], [x - 3.4, z - 56], [x + 3.4, z - 56], [x + 5, z - 6]], "#b5503a", 1.5) + `<path d="M${x - 2} ${z - 58}q-9-8 0-14t12-8t16-4t2 9t-15 7t-9 10Z" fill="#f3e5c8" stroke="${I}" stroke-width="1.5"/>`,
  "Station shed": (x, z) => box(x, z + 32, 78, 64, 8, "#3f6f72") + poly(rect(x - 9, x + 9, z - 40, z + 24), "#e9cb98", 1.2) + rib([0, 1, 2, 3, 4, 5, 6].map((i) => `M${x - 39} ${z - 32 + i * 9}h78`).join("")),
  "Shop row": (x, z) => box(x, z + 10, 8, 19, 11, "#dd9152", 1.4),
  cinema: (x, z) => box(x, z + 26, 84, 46, 22, "#b5362a") + rib(rect2(x, z - 19, 76, 38)) + poly(rect(x - 30, x + 30, z + 10, z + 17), "#ffc35c", 1.2) + box(x + 30, z + 27, 13, 9, 50, "#e6a632"),
  construction: (x, z) => box(x, z + 24, 62, 44, 6, "#cbb089") + box(x - 6, z + 14, 34, 26, 24, "#c98d4d") + rib(`M${x - 23} ${z + 6}h34M${x - 23} ${z - 2}h34M${x - 12} ${z + 14}v-24M${x} ${z + 14}v-24`, 1.6, I, 1) + rib(`M${x + 28} ${z + 22}V${z - 74}M${x - 34} ${z - 66}H${x + 48}M${x + 28} ${z - 84}L${x - 30} ${z - 66}M${x + 28} ${z - 84}L${x + 46} ${z - 66}M${x - 22} ${z - 66}v22`, 5.6, I, 1) + rib(`M${x + 28} ${z + 21}V${z - 73}M${x - 33} ${z - 66}H${x + 47}`, 2.6, "#e6a632", 1),
  hospital: (x, z) => box(x, z + 34, 34, 60, 16, "#f3e0b6") + box(x - 8, z + 30, 52, 24, 24, "#efdcb6") + rib(`M${x - 13} ${z - 12}v12M${x - 3} ${z - 12}v12M${x - 13} ${z - 6}h10`, 3.4, "#b5362a", 1),
  markaz: (x, z) => box(x, z + 36, 64, 68, 10, "#dd9152") + poly(rect(x - 19, x + 19, z - 24, z + 14), "#e9cb98") + `<circle cx="${x}" cy="${z - 5}" r="6" fill="#2f8799" stroke="${I}" stroke-width="1.5"/>`,
  night_market: (x, z) => [-36, -12, 12, 36].map((u, i) => [-14, 14].map((v) => box(x + u, z + v + 10, 19, 15, 6, ["#b5362a", "#e6a632", "#2f7479", "#b83a6c"][(i + (v > 0 ? 2 : 0)) % 4], 1.4) + rib(`M${x + u - 4} ${z + v - 11}v15M${x + u + 4} ${z + v - 11}v15`, 2.4, "#f7ecd2", 1)).join("")).join(""),
  civic_precinct: (x, z) => box(x, z + 30, 90, 48, 13, "#efdcb6") + rib([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `M${x - 38 + i * 11} ${z + 19}v10`).join(""), 2.2, I, 1) + dome(x, z + 2, 17, "#2f7479"),
  workshop: (x, z) => box(x, z + 22, 72, 38, 11, "#a9583b") + rib([0, 1, 2, 3].map((i) => `M${x - 36} ${z - 22 + i * 9}h72`).join("")) + poly(rect(x - 26, x - 8, z + 13, z + 22), "#3b2621", 1.2) + poly(rect(x + 8, x + 26, z + 13, z + 22), "#3b2621", 1.2),
  petrol: (x, z) => box(x, z + 14, 50, 24, 14, "#e6a632") + poly(rect(x - 25, x + 25, z - 1, z + 3), "#b5362a", 1.2) + box(x + 34, z + 16, 6, 5, 34, "#f3e0b6"),
  railway: (x, z) => rib(`M${x - 96} ${z + 30}h192`, 9, I, 1) + rib(`M${x - 96} ${z + 30}h192`, 5.4, "#c9a06c", 1) + `<path d="M${x - 96} ${z + 30}h192" stroke="${I}" stroke-width="7" stroke-dasharray="1.8 6"/>` + box(x, z + 20, 78, 28, 13, "#c9603f") + box(x, z + 21, 18, 16, 34, "#e9cb98") + dome(x, z - 28, 9, "#2f7479"),
  diner: (x, z) => box(x, z + 12, 44, 24, 10, "#b5362a") + box(x + 30, z + 14, 7, 5, 36, "#e6a632"),
  farmstead: (x, z) => box(x, z + 14, 44, 28, 14, "#b5503a") + rib(`M${x - 22} ${z - 14}h44`, 2, I, 1) + box(x + 32, z + 16, 16, 16, 34, "#efdcb6") + dome(x + 32, z - 26, 8, "#94492f"),
};
/* Genesis Heights: every home as it stands, with the shapes the game's own map uses. */
const crowns = (list) => list.map(([c, d]) => `<path d="${d}" fill="${c}" stroke-width="2.4" paint-order="stroke"/>`).join("");
for (const h of city.homes ?? []) {
  ground += `<path d="${h.plot}" fill="#a7a44a" stroke="${I}" stroke-width="1.7" stroke-linejoin="round"/><path d="${h.court}" fill="#e9cf9b"/>`;
  if (h.palace) continue;
  cast += h.shade;
  upright.push([h.z, `<g stroke="${I}" stroke-width="1.5" stroke-linejoin="round">${crowns(h.behind)}${h.blocks.map((b) => `<path d="${b.walls}" fill="${h.wall}"/><path d="${b.roof}" fill="${h.paint}"/>`).join("")}${crowns(h.before)}</g>`]);
}
function rect2(x, y, w, d) { return `M${x - w / 2} ${y - d / 2 + 0}h${w}v${d}h${-w}Z`; }
for (const [name, x, z] of [...city.marks, ...city.places]) if (hall[name]) upright.push([z + 20, hall[name](x, z)]);
ground += `<path d="${cast}" fill="${I}" fill-opacity=".42"/>`;
for (const [x, z] of [[360, 1102], [-360, 1102], [216, 1207], [-216, 1207], [-988, 1207], [-772, 1207]]) for (let i = 0; i < 9; i++) { const u = x + ((i % 3) - 1) * 30 + (rnd() - 0.5) * 12, v = z + (floor(i / 3) - 1) * 22 + 6; upright.push([v, treeAt(u, v, ["shade", "gold", "flame", "shade"][floor(rnd() * 4)])]); }
/* ---- places everyone steers by, drawn larger than life ---- */
const mark = (x, z, k, s) => upright.push([z + 6, `<g transform="translate(${x} ${z}) scale(${k})" stroke="${I}" stroke-width="2.4" stroke-linejoin="round">${s}</g>`]);
const lit = (d, c) => `<path d="${d}" fill="${c}"/>`, dusk = (d, c) => `<path d="${d}" fill="${dim(c, [0.66, 0.6, 0.72])}" stroke="none"/>`;
// The clock gate across the avenue.
mark(0, -684, 1.15, lit("M-34 0V-34H34V0H15V-13Q15-24 0-24T-15-13V0Z", "#c9603f") + dusk("M17-33H33V-1H17Z", "#c9603f") + lit("M-38-34H38V-40H-38Z", "#e9cb98") + lit("M-13-40V-74H13V-40Z", "#c9603f") + dusk("M4-41V-73H12V-41Z", "#c9603f") + lit("M-17-74H17V-79H-17Z", "#e9cb98") + lit("M-12-79Q-14-93 0-101Q14-93 12-79Z", "#2f7479") + lit("M-7-58a7 7 0 1 0 14 0a7 7 0 1 0-14 0Z", "#f7ecd2") + `<path d="M0-58V-63M0-58L4-56M0-101V-111" fill="none"/>` + lit("M-34-40V-49L-30-54L-26-49V-40ZM26-40V-49L30-54L34-49V-40Z", "#2f7479"));
// The minar of Crown Park.
mark(city.park.MINAR.x, city.park.MINAR.z + 6, 1.05, lit("M-19 0V-9H19V0Z", "#e9cb98") + lit("M-10-9L-6-64H6L10-9Z", "#f3e0b6") + dusk("M2-10V-63H5.4L9-10Z", "#f3e0b6") + lit("M-10-64H10V-69H-10Z", "#c9603f") + lit("M-6-69V-84H6V-69Z", "#f3e0b6") + lit("M-8-84H8V-88H-8Z", "#c9603f") + lit("M-6-88Q-7-97 0-104Q7-97 6-88Z", "#2f7479") + `<path d="M0-104V-112" fill="none"/>`);
// The light above Saffron Marina.
mark(city.light.x, city.light.z, 1.1, lit("M-22 4Q-20-10 0-12T24 4Z", "#a9744a") + lit("M-9-8L-5.5-58H5.5L9-8Z", "#f7ecd2") + `<path d="M-8-20L-7.2-32H7.2L8-20ZM-6.6-42L-6-52H6L6.6-42Z" fill="#b5362a" stroke="none"/>` + dusk("M2-9V-57H5L8.4-9Z", "#e9cb98") + `<path d="M-9-8L-5.5-58H5.5L9-8Z" fill="none"/>` + lit("M-9-58H9V-62H-9Z", "#2f7479") + lit("M-5-62V-72H5V-62Z", "#ffc35c") + lit("M-7-72L0-81L7-72Z", "#b5362a"));
// The old fort on its hill.
mark(-2006, -976, 1.25, lit("M-46 6V-20H-42V-24H-37V-20H-31V-24H-26V-20H26V-24H31V-20H37V-24H42V-20H46V6Z", "#cf9358") + dusk("M8-19H45V5H8Z", "#cf9358") + lit("M-54 8V-32H-34V8ZM34 8V-32H54V8Z", "#dba35f") + dusk("M46-31H53V7H46ZM-42-31H-35V7H-42Z", "#dba35f") + lit("M-56-32H-32V-38H-56ZM32-32H56V-38H32Z", "#e9cb98") + lit("M-9 7V-5Q-9-14 0-17Q9-14 9-5V7Z", "#3b2621") + `<path d="M-44-38V-60" fill="none"/>` + lit("M-44-60Q-34-64-25-58Q-34-54-44-51Z", "#b5362a"));
// The palace at the top of Founder's Drive.
if (city.palace) {
  const { x, z, sign } = city.palace, k = 3.7;
  upright.push([z + 30, `<g transform="translate(${x} ${z + 26}) scale(${k})" stroke="${I}" stroke-width="${f(2.7 / k)}" stroke-linejoin="round"><path d="M-15 0L-9 5H24L15 0Z" fill="${I}" fill-opacity=".42" stroke="none"/>${sign.map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join("")}</g>`]);
}
// Little waves far from land.
let waves = ""; for (let i = 0, n = 0; i < 5200 && n < 620; i++) { const x = X0 + 40 + rnd() * (SIDE - 80), z = Z0 + 40 + rnd() * (SIDE - 80), k = cell(x, z); if (toLand[k] * STEP < 84 || taken.has("w" + floor(x / 62) + ":" + floor(z / 40))) continue; taken.add("w" + floor(x / 62) + ":" + floor(z / 40)); n++; const a = 10 + 8 * rnd(); waves += `M${f(x)} ${f(z)}q${f(a / 2)} ${f(-a * 0.42)} ${f(a)} 0q${f(a / 2)} ${f(-a * 0.42)} ${f(a)} 0${rnd() > 0.5 ? `q${f(a / 2)} ${f(-a * 0.42)} ${f(a)} 0` : ""}`; }
/* A compass rose, and a dhow on her way to the marina. */
const rose = (x, z, r) => { let s = `<g transform="translate(${x} ${z})"><circle r="${r * 0.72}" fill="none" stroke="#f7ecd2" stroke-width="3"/><circle r="${r * 0.62}" fill="none" stroke="#f7ecd2" stroke-width="1.6"/>`; for (let i = 0; i < 48; i++) { const a = (i * PI) / 24; s += `<path d="M${f(sin(a) * r * 0.62)} ${f(-cos(a) * r * 0.62)}L${f(sin(a) * r * (i % 6 ? 0.67 : 0.72))} ${f(-cos(a) * r * (i % 6 ? 0.67 : 0.72))}" stroke="#f7ecd2" stroke-width="2"/>`; } for (const [n, l, w, c] of [[4, 0.6, 0.12, "#e6a632"], [4, 1, 0.17, "#f7ecd2"]]) for (let i = 0; i < 4; i++) { const g = i * 90 + (l < 1 ? 45 : 0), L = l * r, W = w * r, north = l === 1 && !i; s += `<g transform="rotate(${g})"><path d="M0 ${f(-L)}L${f(W)} ${f(-W)}L0 0Z" fill="${north ? "#7f241c" : "#17181d"}" stroke="#17181d" stroke-width="3" stroke-linejoin="round"/><path d="M0 ${f(-L)}L${f(-W)} ${f(-W)}L0 0Z" fill="${north ? "#cf4b32" : c}" stroke="#17181d" stroke-width="3" stroke-linejoin="round"/></g>`; void n; } return s + "</g>"; };
const dhow = (x, z, k) => `<g transform="translate(${x} ${z}) scale(${k})" stroke="#17181d" stroke-width="2.6" stroke-linejoin="round"><path d="M-64 24q30 9 62 7t64-13" fill="none" stroke="#f7ecd2" stroke-width="3.4"/><path d="M-50 2Q-46 22-26 24H26Q46 20 56-6Q24 8-50 2Z" fill="#8a4630"/><path d="M-50 2Q24 8 56-6L55-1Q24 13-49 7Z" fill="#e6a632"/><path d="M-4 5L4-84" stroke-width="5"/><path d="M-40-24L34-98Q46-44 26-6Q-4 0-40-24Z" fill="#f7ecd2"/><path d="M34-98Q46-44 26-6Q18-4 11-4Q30-48 34-98Z" fill="#cf4b32"/></g>`;
// The sheet was folded in nine, and it shows.
let folds = ""; for (const t of [SIDE / 3, (SIDE * 2) / 3]) folds += `<path d="M${X0 + t} ${Z0}V${Z0 + SIDE}M${X0} ${Z0 + t}H${X0 + SIDE}" stroke="#17181d" stroke-width="9" stroke-opacity=".10"/><path d="M${X0 + t - 5} ${Z0}V${Z0 + SIDE}M${X0} ${Z0 + t - 5}H${X0 + SIDE}" stroke="#fff6df" stroke-width="3.5" stroke-opacity=".22"/>`;
const B = 44, rim = `<path fill-rule="evenodd" fill="#f3e5c8" d="M${X0} ${Z0}h${SIDE}v${SIDE}h${-SIDE}ZM${X0 + B} ${Z0 + B}v${SIDE - 2 * B}h${SIDE - 2 * B}v${-(SIDE - 2 * B)}Z"/><rect x="${X0 + B}" y="${Z0 + B}" width="${SIDE - 2 * B}" height="${SIDE - 2 * B}" fill="none" stroke="#17181d" stroke-width="9"/><rect x="${X0 + 21}" y="${Z0 + 21}" width="${SIDE - 42}" height="${SIDE - 42}" fill="none" stroke="#17181d" stroke-width="3.6"/>`;
let ticks = ""; for (let i = 0; i < 32; i++) if (i % 2) { const a = X0 + B + ((SIDE - 2 * B) * i) / 32, l = (SIDE - 2 * B) / 32, b = Z0 + B + ((SIDE - 2 * B) * i) / 32; ticks += `M${f(a)} ${Z0 + 21}h${f(l)}v${B - 21}h${f(-l)}ZM${f(a)} ${Z0 + SIDE - B}h${f(l)}v${B - 21}h${f(-l)}ZM${X0 + 21} ${f(b)}h${B - 21}v${f(l)}h${21 - B}ZM${X0 + SIDE - B} ${f(b)}h${B - 21}v${f(l)}h${21 - B}Z`; }
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}" viewBox="${X0} ${Z0} ${SIDE} ${SIDE}"><path d="${pale}" fill="#17181d" fill-opacity=".5"/><path d="${dark}" fill="#17181d" fill-opacity=".86"/><path d="${waves}" fill="none" stroke="#bfe0dc" stroke-width="2.6" stroke-linecap="round" stroke-opacity=".62"/>${ground}${upright.sort((a, b) => a[0] - b[0]).map((u) => u[1]).join("")}${rose(-2260, 2250, 235)}${dhow(560, 2330, 1.5)}${dhow(2520, 2360, 1.0)}${folds}${rim}<path d="${ticks}" fill="#17181d"/></svg>`;
console.log("strokes", strokes, "trees", woods.length, "svg", round(svg.length / 1024), "KB");
const base = await sharp(pic, { raw: { width: S, height: S, channels: 3 } }).resize(PX, PX, { kernel: "lanczos3" }).png({ compressionLevel: 1 }).toBuffer();
const over = await sharp(Buffer.from(svg), { unlimited: true, density: 72 }).png({ compressionLevel: 1 }).toBuffer();
const done = await sharp(base).composite([{ input: over }]).png({ compressionLevel: 1 }).toBuffer();
await sharp(done).webp({ quality: 62, effort: 5, smartSubsample: true }).toFile(out);
await sharp(done).resize(1280).sharpen({ sigma: 0.6 }).webp({ quality: 60, effort: 5 }).toFile(out.replace(".webp", "-small.webp"));
if (process.argv[4]) await sharp(done).resize(1280).jpeg({ quality: 88 }).toFile(process.argv[4]);
if (process.argv[5]) await sharp(done).extract({ left: 700, top: 560, width: 1100, height: 760 }).jpeg({ quality: 88 }).toFile(process.argv[5]);
console.log("wrote", out, round(statSync(out).size / 1024), "KB in", round(performance.now() - t0), "ms");
