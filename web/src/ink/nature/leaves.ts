/**
 * One sheet of drawn foliage: leaf clumps, blossom, boughs, fronds and grass.
 * It is drawn leaf by leaf when the game starts. Every leaf keeps one flat tilt,
 * so when the sun moves whole leaves turn light or dark, as they do in ink.
 *
 * Red and green hold the tilt, blue the pen line, alpha the cut-out.
 */
const CELL = 256, COLS = 4, ROWS = 4, N = CELL * 2;
export const SHEET = CELL * COLS;
export const SPRITE = { broad: 0, round: 1, flat: 2, bloom: 3, bough: 4, needle: 5, flame: 6, frond: 7, bush: 8, grass: 9, reed: 10, creeper: 11, solid: 12, crop: 13, weed: 14, plate: 15 } as const;
export type Sprite = (typeof SPRITE)[keyof typeof SPRITE];

const { abs, atan2, cos, floor, hypot, max, min, PI, sin, sqrt } = Math;

/** Corner of a sprite on the sheet: left, bottom, and its size. */
export function sheetCell(s: Sprite): [number, number, number] {
  return [(s % COLS) / COLS, floor(s / COLS) / ROWS, 1 / COLS];
}

type Leaf = { x: number; y: number; turn: number; long: number; wide: number; nx: number; ny: number; /** How sharp the tip is, 0 round to 1 pointed. */ tip?: number; bend?: number; pen?: number };

class Page {
  tilt = new Float32Array(N * N * 2);
  pen = new Uint8Array(N * N);
  cut = new Uint8Array(N * N);
  private seed: number;
  constructor(seed: number) { this.seed = seed * 7919 + 17; }
  rnd() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return ((this.seed >>> 8) & 0xffff) / 65536;
  }
  /** One leaf, in sheet units from -1 to 1 with y up. Later leaves lie on top. */
  leaf({ x, y, turn, long, wide, nx, ny, tip = 0.6, bend = 0, pen = 1 }: Leaf) {
    const c = cos(turn), s = sin(turn), R = (long + wide + 0.02) * 0.5 * N, X = (x * 0.5 + 0.5) * N, Y = (y * 0.5 + 0.5) * N;
    const L = long * 0.5 * N, W = wide * 0.5 * N;
    const inside = (px: number, py: number, grow: number) => {
      const u = (px * c + py * s) / (L + grow);
      if (abs(u) >= 1) return false;
      const v = (-px * s + py * c - bend * L * (u * u - 0.35)) / (W + grow);
      return abs(v) < (1 - u * u) * (1 - 0.3 * tip * u) + (1 - tip) * 0.32 * sqrt(1 - u * u);
    };
    const from = max(1, floor(Y - R - 2)), to = min(N - 2, Y + R + 2), long_ = L + 4, wide_ = W * (1.3 + (1 - tip) * 0.32) + abs(bend) * L * 0.65 + 4;
    for (let j = from; j <= to; j++) {
      // Only the part of the row that crosses the leaf.
      const py = j - Y;
      let a = -R - 2, b = R + 2;
      if (abs(c) > 0.02) { const m = (-py * s) / c, d = long_ / abs(c); a = max(a, m - d); b = min(b, m + d); }
      if (abs(s) > 0.02) { const m = (py * c) / s, d = wide_ / abs(s); a = max(a, m - d); b = min(b, m + d); }
      const left = max(1, floor(X + a)), right = min(N - 2, X + b + 1);
      for (let i = left; i <= right; i++) {
        const k = j * N + i, px = i - X;
        if (inside(px, py, 0)) {
          this.tilt[k * 2] = nx; this.tilt[k * 2 + 1] = ny;
          this.cut[k] = 255; this.pen[k] = 0;
        } else if (pen && this.cut[k] && inside(px - 1.1, py + 1.7, 1.5)) this.pen[k] = 255;
      }
    }
  }
  /** Leaves laid over a ball like shingles, from the foot up. */
  lobe(x: number, y: number, r: number, count: number, make: (u: number, v: number, w: number) => Partial<Leaf>, squash = 0.86) {
    const spots: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + this.rnd() * 0.5, d = sqrt((i + 0.5) / count) * (0.94 + 0.12 * this.rnd());
      spots.push([cos(a) * d, sin(a) * d]);
    }
    spots.sort((a, b) => a[1] - b[1]);
    for (const [u, v] of spots) {
      const w = sqrt(max(0, 1 - u * u - v * v)), more = make(u, v, w);
      this.leaf({ x: x + u * r, y: y + v * r * squash, turn: atan2(v - 0.3, u), long: 0.1, wide: 0.06, nx: u, ny: v, ...more });
    }
  }
}

const jitter = (p: Page, k: number) => (p.rnd() - 0.5) * 2 * k;

/** A clump of leaves: lobes stacked from the back to the front, dark leaves showing between them. */
function clump(p: Page, lobes: [number, number, number][], o: { long: number; wide: number; tip?: number; per?: number; droop?: number; round?: number }) {
  const { long, wide, tip = 0.55, per = 300, droop = 0.3, round = 0.34 } = o;
  // The heart of the clump lies in its own shade.
  for (const [x, y, r] of lobes)
    p.lobe(x, y - r * 0.16, r * 0.98, floor(per * r * r * 1.5) + 8, (u, v) => ({ turn: atan2(v - droop, u) + jitter(p, 0.5), long: long * 1.15, wide: wide * 1.1, tip, nx: u * 0.35, ny: -0.86, pen: 0 }));
  for (const [x, y, r] of [...lobes].sort((a, b) => b[1] - a[1]))
    p.lobe(x, y, r, floor(per * r * r * 1.9) + 10, (u, v, w) => {
      const big = 0.82 + 0.36 * p.rnd(), nx = u * (1 - round) + x * round + jitter(p, 0.2), ny = v * (1 - round) + (y + 0.05) * round + 0.14 + jitter(p, 0.22), l = max(1, hypot(nx, ny) * 1.02);
      return { turn: atan2(v - droop, u + jitter(p, 0.1)) + jitter(p, 0.45), long: long * big * (0.86 + 0.14 * w), wide: wide * big, tip, nx: nx / l, ny: ny / l, pen: p.rnd() < 0.62 ? 1 : 0 };
    });
}

/** Lobes round a middle, never in a ring. */
const heap = (p: Page, n: number, reach: number, flat: number, r: number, lift = 0): [number, number, number][] => [
  [0, lift, r * 1.12],
  ...Array.from({ length: n }, (_, i): [number, number, number] => {
    const a = (i / n) * PI * 2 + 0.5 + jitter(p, 0.25), d = reach * (0.86 + 0.24 * p.rnd());
    return [cos(a) * d, lift + sin(a) * d * flat, r * (0.8 + 0.36 * p.rnd())];
  }),
];

const PAINT: Partial<Record<Sprite, (p: Page) => void>> = {
  [SPRITE.broad]: (p) => clump(p, heap(p, 7, 0.58, 0.8, 0.285), { long: 0.098, wide: 0.054 }),
  [SPRITE.round]: (p) => clump(p, heap(p, 6, 0.56, 0.86, 0.31), { long: 0.112, wide: 0.072, tip: 0.25, per: 230 }),
  // A shelf: wide, with a level foot.
  [SPRITE.flat]: (p) => clump(p, [[-0.68, -0.08, 0.2], [-0.4, 0.1, 0.25], [-0.04, 0.19, 0.28], [0.34, 0.11, 0.26], [0.67, -0.07, 0.21], [0.16, -0.16, 0.23], [-0.24, -0.16, 0.23]], { long: 0.096, wide: 0.054, droop: 0.45 }),
  [SPRITE.bloom]: (p) => {
    // Blossom sits in flat plates over a few dark leaves.
    const plates: [number, number, number][] = [[-0.5, 0.05, 0.3], [-0.12, 0.3, 0.33], [0.36, 0.2, 0.31], [0.6, -0.12, 0.24], [0.1, -0.12, 0.32], [-0.34, -0.3, 0.26], [0.34, -0.38, 0.22]];
    for (const [x, y, r] of plates) p.lobe(x, y - r * 0.4, r * 1.02, 34, (u, v) => ({ turn: atan2(v - 0.5, u) + jitter(p, 0.5), long: 0.12, wide: 0.04, nx: u * 0.3, ny: -0.9, pen: 0 }), 0.7);
    for (const [x, y, r] of plates)
      p.lobe(x, y, r, 74, (u, v) => ({ turn: p.rnd() * PI, long: 0.048 + 0.018 * p.rnd(), wide: 0.042, tip: 0, nx: u * 0.7 + jitter(p, 0.28), ny: v * 0.62 + 0.26 + jitter(p, 0.26), pen: p.rnd() < 0.4 ? 1 : 0 }), 0.6);
  },
  [SPRITE.bough]: (p) => {
    // One tier of a cedar: boughs fan out from the stem and hang at the tips.
    const arms = 15;
    const order = Array.from({ length: arms }, (_, i) => i).sort((a, b) => abs(b - 7) - abs(a - 7));
    for (const pass of [0, 1])
      for (const i of order) {
        const f = (i / (arms - 1)) * 2 - 1 + jitter(p, 0.03), end = f * 0.93, fall = 0.36 + 0.5 * (1 - abs(f)) + jitter(p, 0.09);
        for (let k = 0; k < 17; k++) {
          const t = (k + 0.5) / 17, x = end * t, y = 0.44 - fall * t * t - 0.16 * t - (pass ? 0 : 0.06), size = (0.7 + 0.55 * sin(t * PI * 0.8 + 0.3)) * (pass ? 1 : 1.18);
          for (const side of [-1, 1]) {
            const a = atan2(-fall * 1.5 * t - 0.16, end) + side * (0.75 + jitter(p, 0.28)) - 0.35 * t;
            p.leaf({ x: x + jitter(p, 0.012), y: y + jitter(p, 0.012), turn: a, long: 0.105 * size, wide: 0.019 + 0.008 * size, tip: 0.9, nx: pass ? f * 0.62 + jitter(p, 0.26) : 0, ny: pass ? 0.62 - 1.0 * t * t + jitter(p, 0.3) : -0.88, pen: pass && p.rnd() < 0.3 ? 1 : 0 });
          }
        }
      }
  },
  [SPRITE.plate]: (p) => {
    // An old cedar holds its needles in level plates: brushes standing along the arms, a torn fringe below, sky between them.
    const tufts = Array.from({ length: 11 }, (_, i) => { const x = -0.73 + i * 0.146 + jitter(p, 0.04), edge = abs(x); return { x, y: 0.07 - 0.42 * edge * edge + jitter(p, 0.1), r: (0.25 - 0.16 * edge) * (0.82 + 0.36 * p.rnd()), hang: (0.42 - 0.3 * edge) * (0.55 + 0.7 * p.rnd()) }; });
    // The arms, dark against the sky.
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let i = 0; i < 10; i++) { const t = (i + 0.5) / 10; p.leaf({ x: s * (0.05 + 0.7 * t), y: -0.02 + k * 0.1 - 0.24 * t * t + 0.05 * sin(t * 9 + k), turn: s * -0.3 * t, long: 0.17, wide: 0.022 * (1.5 - t), tip: 0, nx: 0, ny: -0.88, pen: 0 }); }
    for (const { x, y, hang } of tufts) for (let i = 0; i < 26; i++) { const u = jitter(p, 0.1), t = p.rnd(); p.leaf({ x: x + u, y: y - 0.04 - hang * t, turn: -PI / 2 + u * 2.4 + jitter(p, 0.25), long: 0.13 * (1.15 - 0.5 * t), wide: 0.024, tip: 0.95, nx: u * 2, ny: -0.86, pen: 0 }); }
    for (const { x, y, r } of [...tufts].sort((a, b) => b.y - a.y))
      for (let i = 0; i < 54; i++) {
        const a = PI * (((i * 0.61803) % 1) * 1.3 - 0.15), d = r * (0.18 + 0.8 * sqrt((i + 0.5) / 54)), u = cos(a), v = sin(a);
        p.leaf({ x: x + u * d * 1.1, y: y + v * d * 1.15, turn: a + jitter(p, 0.35), long: 0.115 * (0.8 + 0.4 * p.rnd()), wide: 0.027, tip: 0.95, nx: u * 0.62 + jitter(p, 0.2), ny: 0.12 + v * 0.66 + jitter(p, 0.22), pen: p.rnd() < 0.34 ? 1 : 0 });
      }
  },
  [SPRITE.needle]: (p) => {
    // Chir pine: round brushes of long needles.
    const tufts: [number, number, number][] = [[0.02, 0.34, 0.4], [-0.5, 0.12, 0.36], [0.5, 0.1, 0.37], [-0.22, -0.2, 0.38], [0.28, -0.26, 0.36], [0, 0.02, 0.38]];
    for (const [x, y, r] of tufts) for (let i = 0; i < 22; i++) { const a = i * 2.39996, d = 0.42 * r; p.leaf({ x: x + cos(a) * d, y: y + sin(a) * d - 0.04, turn: a + jitter(p, 0.2), long: r * 0.56, wide: 0.021, tip: 1, nx: 0, ny: -0.88, pen: 0 }); }
    for (const [x, y, r] of tufts)
      for (let i = 0; i < 38; i++) {
        const a = -PI / 2 + ((i * 0.61803) % 1) * PI * 2, d = r * (0.4 + 0.24 * p.rnd());
        p.leaf({ x: x + cos(a) * d, y: y + sin(a) * d * 0.9, turn: a + jitter(p, 0.2), long: r * (0.44 + 0.3 * p.rnd()), wide: 0.0185, tip: 0.9, nx: cos(a) * 0.7 + jitter(p, 0.16), ny: sin(a) * 0.72 + 0.14 + jitter(p, 0.16), pen: p.rnd() < 0.25 ? 1 : 0 });
      }
  },
  [SPRITE.flame]: (p) => {
    // Cypress: a tall flame of upright sprays.
    const wide = (t: number) => 0.4 * Math.pow(sin(PI * min(1, t * 0.86 + 0.14)), 0.72);
    for (const pass of [0, 1])
      for (let i = 0; i < 300; i++) {
        const t = pass ? 1 - (i + 0.5) / 300 : p.rnd(), u = jitter(p, 1), w = wide(1 - t), y = 0.88 - t * 1.78, x = u * w;
        p.leaf({ x, y, turn: PI / 2 - u * 0.5 + jitter(p, 0.16), long: 0.12 + 0.04 * p.rnd(), wide: 0.027, tip: 0.9, bend: -u * 0.2, nx: pass ? u * 0.86 + jitter(p, 0.2) : 0, ny: pass ? 0.16 + jitter(p, 0.34) : -0.88, pen: pass && p.rnd() < 0.4 ? 1 : 0 });
      }
  },
  [SPRITE.frond]: (p) => {
    // A date palm frond, stem to the left, leaflets swept towards the tip.
    for (const pass of [1])
      for (let i = 0; i < 21; i++) {
        const t = i / 20, x = -0.92 + 1.62 * t, size = 0.36 * Math.pow(sin(PI * min(1, 0.16 + t * 0.78)), 0.6);
        for (const side of [-1, 1]) {
          const a = side * (1.02 - 0.55 * t) + jitter(p, 0.07);
          p.leaf({ x: x + cos(a) * size * 0.95, y: sin(a) * size * 0.95, turn: a, long: size, wide: 0.024, tip: 0.95, bend: side * 0.08, nx: 0.1 * side + jitter(p, 0.2), ny: pass ? (side > 0 ? 0.3 : -0.2) + jitter(p, 0.25) : -0.9, pen: pass && p.rnd() < 0.4 ? 1 : 0 });
        }
      }
    for (let i = 0; i < 30; i++) p.leaf({ x: -0.95 + i * 0.057, y: 0, turn: 0, long: 0.05, wide: 0.034 * (1.2 - i / 34), tip: 0, nx: 0, ny: 0.75, pen: i % 3 ? 0 : 1 });
  },
  [SPRITE.bush]: (p) => clump(p, [[-0.6, -0.5, 0.34], [-0.26, -0.2, 0.38], [0.18, -0.1, 0.42], [0.56, -0.42, 0.36], [0, -0.56, 0.4], [-0.32, -0.62, 0.3], [0.34, -0.66, 0.3]], { long: 0.1, wide: 0.056, per: 260, droop: 0.2 }),
  [SPRITE.grass]: (p) => blades(p, 60, 0.024, 0.55, 0),
  [SPRITE.reed]: (p) => {
    blades(p, 34, 0.026, 0.3, 0);
    for (let i = 0; i < 9; i++) {
      const x = -0.5 + i * 0.125 + jitter(p, 0.05), top = 0.62 + jitter(p, 0.22);
      for (let k = 0; k < 14; k++) p.leaf({ x: x * (0.4 + 0.6 * ((k / 14) * (top + 0.95)) / 1.6), y: -0.95 + (k / 14) * (top + 0.95), turn: PI / 2, long: 0.075, wide: 0.011, tip: 0, nx: 0, ny: 0.1, pen: 0 });
      for (let k = 0; k < 9; k++) p.leaf({ x: x + jitter(p, 0.02), y: top + k * 0.026, turn: PI / 2 + jitter(p, 0.5), long: 0.05, wide: 0.02, nx: jitter(p, 0.5), ny: 0.4, pen: k % 3 ? 0 : 1 });
    }
  },
  [SPRITE.creeper]: (p) => {
    // Bougainvillea: papery bracts tumbling down in ropes.
    const ropes: [number, number, number][] = [];
    for (let i = 0; i < 8; i++) { const x = -0.68 + i * 0.195 + jitter(p, 0.05), top = 0.7 - 0.95 * x * x + jitter(p, 0.08), fall = 0.45 + 0.75 * p.rnd(); for (let k = 0; k < 5; k++) ropes.push([x * (1 - 0.05 * k) + jitter(p, 0.05), top - (k / 4) * fall, 0.18 - k * 0.022]); }
    for (const [x, y, r] of ropes) p.lobe(x, y - 0.05, r, 13, (u, v) => ({ turn: atan2(v - 0.6, u) + jitter(p, 0.5), long: 0.11, wide: 0.045, nx: u * 0.3, ny: -0.88, pen: 0 }));
    for (const [x, y, r] of ropes.sort((a, b) => b[1] - a[1]))
      p.lobe(x, y, r, 26, (u, v) => ({ turn: p.rnd() * PI * 2, long: 0.06, wide: 0.044, tip: 0.8, nx: u * 0.72 + jitter(p, 0.34), ny: v * 0.6 + 0.2 + jitter(p, 0.34), pen: p.rnd() < 0.5 ? 1 : 0 }));
  },
  [SPRITE.crop]: (p) => {
    blades(p, 26, 0.02, 0.2, 0.05);
    // Ears of wheat, heavy at the top.
    for (let i = 0; i < 15; i++) {
      const x = -0.8 + i * 0.115 + jitter(p, 0.03), top = 0.42 + jitter(p, 0.16), lean = jitter(p, 0.16);
      for (let k = 0; k < 16; k++) p.leaf({ x: x + lean * 0.3 * (k / 16) ** 2, y: -0.95 + (k / 16) * (top + 0.95), turn: PI / 2, long: 0.07, wide: 0.009, tip: 0, nx: 0, ny: 0, pen: 0 });
      for (let k = 0; k < 8; k++) for (const s of [-1, 1]) p.leaf({ x: x + lean * (0.3 + k * 0.05) + s * 0.016, y: top + k * 0.045, turn: PI / 2 - s * 0.4, long: 0.05, wide: 0.02, nx: s * 0.4, ny: 0.4 + jitter(p, 0.3), pen: s > 0 ? 1 : 0 });
    }
  },
  [SPRITE.weed]: (p) => {
    blades(p, 22, 0.03, 0.75, 0);
    for (let i = 0; i < 12; i++) {
      const a = 0.4 + 2.3 * p.rnd(), d = 0.55 + 0.6 * p.rnd(), x = cos(a) * d * 0.8, y = -0.9 + sin(a) * d * 1.15;
      for (let k = 0; k < 5; k++) p.leaf({ x: x + 0.045 * cos(k * 1.257), y: y + 0.045 * sin(k * 1.257), turn: k * 1.257, long: 0.048, wide: 0.033, tip: 0.2, nx: 0.4 * cos(k * 1.257), ny: 0.5, pen: 1 });
    }
  },
};

function blades(p: Page, n: number, wide: number, spread: number, lift: number) {
  for (const pass of [0, 1])
    for (let i = 0; i < n; i++) {
      const u = ((i * 0.61803) % 1) * 2 - 1, lean = u * spread + jitter(p, 0.1), tall = (1.35 - 0.5 * abs(u)) * (0.72 + 0.36 * p.rnd()) + lift, foot = u * 0.34;
      for (let k = 0; k < 12; k++) {
        const t = (k + 0.5) / 12, x = foot + lean * tall * t * t, y = -0.97 + tall * t * (1 - 0.18 * abs(lean) * t), dx = 2 * lean * t, l = tall / 12;
        p.leaf({ x, y, turn: atan2(1, dx), long: l * 0.95, wide: wide * (1.05 - t * 0.9), tip: 0.1, nx: pass ? lean * 0.6 + jitter(p, 0.1) : 0, ny: pass ? -0.35 + 1.15 * t : -0.8, pen: pass && (i & 1) ? 1 : 0 });
      }
    }
}

export type Copy = { data: Uint8Array; width: number; height: number };
/** Draws the sheet and its smaller copies. The copies keep the same amount of leaf, so far trees never go thin. */
export function drawLeaves(): Copy[] {
  const W = CELL * COLS, H = CELL * ROWS, base = new Uint8Array(W * H * 4);
  for (let s = 0; s < COLS * ROWS; s++) {
    const paint = PAINT[s as Sprite], X = (s % COLS) * CELL, Y = floor(s / COLS) * CELL;
    if (!paint) {
      // Solid paper for wood and anything else without a cut-out.
      for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) base.set([128, 128, 0, 255], ((Y + j) * W + X + i) * 4);
      continue;
    }
    const p = new Page(s + 1);
    paint(p);
    for (let j = 0; j < CELL; j++)
      for (let i = 0; i < CELL; i++) {
        let a = 0, x = 0, y = 0, pen = 0;
        for (const k of [(j * 2) * N + i * 2, (j * 2) * N + i * 2 + 1, (j * 2 + 1) * N + i * 2, (j * 2 + 1) * N + i * 2 + 1])
          if (p.cut[k]) { a++; x += p.tilt[k * 2]!; y += p.tilt[k * 2 + 1]!; pen += p.pen[k]!; }
        const n = a || 1;
        base.set([128 + (x / n) * 127, 128 + (y / n) * 127, pen / n, (a / 4) * 255], ((Y + j) * W + X + i) * 4);
      }
  }
  const mips: Copy[] = [{ data: base, width: W, height: H }];
  const share = (d: Uint8Array, w: number, cell: number, s: number, gain: number) => {
    let n = 0;
    for (let j = 0; j < cell; j++) for (let i = 0; i < cell; i++) if (d[((floor(s / COLS) * cell + j) * w + (s % COLS) * cell + i) * 4 + 3]! * gain > 127) n++;
    return n / (cell * cell);
  };
  const whole = Array.from({ length: COLS * ROWS }, (_, s) => share(base, W, CELL, s, 1));
  for (let level = 1; level < 6; level++) {
    const from = mips[level - 1]!, w = from.width / 2, h = from.height / 2, data = new Uint8Array(w * h * 4), cell = CELL >> level;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let a = 0, r = 0, g = 0, b = 0;
        for (const k of [(j * 2 * from.width + i * 2) * 4, (j * 2 * from.width + i * 2 + 1) * 4, ((j * 2 + 1) * from.width + i * 2) * 4, ((j * 2 + 1) * from.width + i * 2 + 1) * 4]) {
          const v = from.data[k + 3]! + 0.01;
          a += v; r += from.data[k]! * v; g += from.data[k + 1]! * v; b += from.data[k + 2]! * v;
        }
        data.set([r / a, g / a, b / a, a / 4], (j * w + i) * 4);
      }
    // Turn the cut-out up or down until it covers as much as the full drawing.
    for (let s = 0; s < COLS * ROWS; s++) {
      if (!PAINT[s as Sprite]) continue;
      let lo = 1, hi = 3;
      for (let t = 0; t < 9; t++) { const m = (lo + hi) / 2; if (share(data, w, cell, s, m) < whole[s]!) lo = m; else hi = m; }
      const gain = (lo + hi) / 2;
      for (let j = 0; j < cell; j++) for (let i = 0; i < cell; i++) { const k = ((floor(s / COLS) * cell + j) * w + (s % COLS) * cell + i) * 4 + 3; data[k] = min(255, data[k]! * gain); }
    }
    mips.push({ data, width: w, height: h });
  }
  return mips;
}
