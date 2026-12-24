/**
 * Everything that flies on Basant, the kite day of Lahore, as plain numbers: the paper patang,
 * the hoops of the race, the simurgh and the lantern at the end. The paint for the paper is in
 * `kitePaper.ts`, which also knows how each of them moves.
 */
export type V = readonly [number, number, number];

/** Paints of the day. Strong ones, as they lie in the paper shops of Mochi Gate. */
export const DYE = {
  crimson: "#b5262e", amber: "#e39a26", teal: "#17686b", indigo: "#28396f", cream: "#f4e4c1",
  rust: "#c4552b", olive: "#74802c", plum: "#6d2648", ink: "#1a1c1f", bamboo: "#d2a55b", split: "#a87436", marigold: "#ee8a1c", saffron: "#f5b62e",
} as const;
export type Dye = keyof typeof DYE;

/** Squares on the painted sheet, four by four. */
export const CELL = { suraj: 0, chand: 1, halves: 2, chequer: 3, arrows: 4, stripes: 5, eyes: 6, star: 7, sketch: 8, fish: 9, cross: 10, ribbon: 11, gore: 12, plain: 15 } as const;
/** The makes that ordinary kites come in. */
export const MAKES = [CELL.chand, CELL.halves, CELL.chequer, CELL.arrows, CELL.stripes, CELL.eyes, CELL.star, CELL.fish, CELL.cross, CELL.suraj];

/** Half the width of a patang at a height, for a kite one unit from its spine to its wing tip. */
export const patangHalf = (y: number) => (y > 0 ? (1 - y) ** 0.9 : Math.max(0, 1 + y / 1.12));
/** Where a point of the kite lies on its square of the sheet. */
export const PATANG = { left: -1.31, low: -1.56, size: 2.62 };

/** Loose triangles with paint, a place on the sheet, and how the wind takes them. */
export class Sheet {
  at: number[] = [];
  uv: number[] = [];
  dye: string[] = [];
  /** How far a point flutters, where in the wave it is, and how much it glows after dark. */
  wind: number[] = [];
  private flutter: (p: V) => readonly [number, number] = () => [0, 0];
  glow = 0;
  /** Everything drawn inside flutters like this. */
  loose(f: (p: V) => readonly [number, number], draw: () => void) {
    const before = this.flutter;
    this.flutter = f;
    draw();
    this.flutter = before;
  }
  point(p: V, dye: Dye, u = 0.5, v = 0.5, cell: number = CELL.plain) {
    this.at.push(...p);
    this.dye.push(DYE[dye]);
    this.uv.push(((cell % 4) + u) / 4, (Math.floor(cell / 4) + v) / 4);
    this.wind.push(...this.flutter(p), this.glow);
  }
  tri(a: V, b: V, c: V, dye: Dye) {
    for (const p of [a, b, c]) this.point(p, dye);
  }
  quad(a: V, b: V, c: V, d: V, dye: Dye) {
    this.tri(a, b, c, dye);
    this.tri(a, c, d, dye);
  }
  /** A thin stick with three sides. */
  rod(a: V, b: V, r: number, dye: Dye) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, up = Math.abs(d[1]! / l) > 0.8 ? [1, 0, 0] : [0, 1, 0];
    const s = [d[1]! * up[2]! - d[2]! * up[1]!, d[2]! * up[0]! - d[0]! * up[2]!, d[0]! * up[1]! - d[1]! * up[0]!], k = Math.hypot(...s);
    const t = [(d[1]! * s[2]! - d[2]! * s[1]!) / l / k, (d[2]! * s[0]! - d[0]! * s[2]!) / l / k, (d[0]! * s[1]! - d[1]! * s[0]!) / l / k];
    const ring = (o: V, i: number): V => {
      const c = r * Math.cos((i * 2 * Math.PI) / 3), q = r * Math.sin((i * 2 * Math.PI) / 3);
      return [o[0] + (s[0]! / k) * c + t[0]! * q, o[1] + (s[1]! / k) * c + t[1]! * q, o[2] + (s[2]! / k) * c + t[2]! * q];
    };
    for (let i = 0; i < 3; i++) this.quad(ring(a, i), ring(a, i + 1), ring(b, i + 1), ring(b, i), dye);
  }
  /** A marigold: a ruffle of petals with a round middle. */
  bloom([x, y, z]: V, r: number, dye: Dye, deep: Dye) {
    const at = (R: number, t: number, up: number): V => [x + r * R * Math.cos(t * Math.PI), y + r * R * Math.sin(t * Math.PI), z + r * up];
    for (let i = 0; i < 12; i++) this.tri(at(0, 0, 0.35), at(i % 2 ? 0.86 : 1.12, i / 6, 0), at(i % 2 ? 1.12 : 0.86, (i + 1) / 6, 0), i % 4 < 2 ? dye : deep);
    for (let i = 0; i < 5; i++) this.tri(at(0, 0, 0.8), at(0.62, i * 0.4, 0.45), at(0.62, (i + 1) * 0.4, 0.45), dye);
  }
}

/** The paper of one patang. `steps` across and down decide how smoothly it bends. */
export function patang(across: number, down: number, frame: boolean) {
  const s = new Sheet();
  const put = (x: number, y: number) => s.point([x, y, 0], "cream", (x - PATANG.left) / PATANG.size, (y - PATANG.low) / PATANG.size, 0);
  const levels: number[] = [];
  for (let i = 0; i <= down; i++) levels.push(1 - i / down);
  for (let i = 1; i <= down; i++) levels.push((-1.12 * i) / down);
  for (let j = 0; j + 1 < levels.length; j++) {
    const top = levels[j]!, low = levels[j + 1]!, a = patangHalf(top), b = patangHalf(low);
    for (let i = 0; i < across; i++) {
      const u = -1 + (2 * i) / across, v = -1 + (2 * (i + 1)) / across;
      if (b > 0.001) { put(u * b, low); put(v * b, low); put(v * a, top); }
      if (a > 0.001) { put(u * b, low); put(v * a, top); put(u * a, top); }
    }
  }
  // The little pleated fan that keeps a patang steady.
  for (let i = 0; i < 4; i++) { const u = -1 + i / 2, v = u + 0.5; put(0, -0.96); put(u * 0.34, -1.5 + 0.05 * Math.abs(u)); put(v * 0.34, -1.5 + 0.05 * Math.abs(v)); }
  if (frame) {
    // Two spars of split bamboo stand proud of the paper on the side you see, tied where they cross.
    const bow = (x: number): V => [x, 0.34 * (1 - x * x) - 0.04, 0.035];
    for (let i = 0; i < 10; i++) s.rod(bow(-0.98 + i * 0.196), bow(-0.98 + (i + 1) * 0.196), 0.018, i % 3 ? "bamboo" : "split");
    for (let i = 0; i < 6; i++) s.rod([0, 0.99 - i * 0.35, 0.05], [0, 0.99 - (i + 1) * 0.35, 0.05], 0.022, i % 2 ? "bamboo" : "split");
    s.bloom([0, 0.3, 0.07], 0.06, "crimson", "crimson");
    // Tufts of cut paper at both wing tips.
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) s.tri([k * 0.97, 0, 0.01], [k * (1.05 + i * 0.05), -0.2 - 0.05 * (i % 2) + i * 0.05, 0.02], [k * (1.1 + i * 0.05), -0.13 + i * 0.05, 0.02], i % 2 ? "amber" : "crimson");
  }
  return s;
}

/** Where the three small kites hang that hold up a gate, from its middle, and their size. */
export const BEARERS: readonly (readonly [number, number, number, number])[] = [[-13.5, 24, 2, 3.5], [0, 29.5, 0, 4.4], [13.5, 24, 2, 3.5]];
const PAIRS: readonly (readonly [Dye, Dye, Dye])[] = [
  ["crimson", "cream", "teal"], ["indigo", "amber", "cream"], ["teal", "cream", "rust"], ["plum", "saffron", "cream"],
  ["rust", "indigo", "cream"], ["olive", "cream", "crimson"], ["crimson", "amber", "indigo"], ["teal", "saffron", "plum"],
];
const round = (r: number, a: number, z = 0): V => [r * Math.sin(a), r * Math.cos(a), z];

/**
 * A gate of the race: two hoops of split bamboo, laced together, bound with cloth, hung with
 * marigolds. The opening is `inside` wide and nothing ever hangs into it.
 */
export function hoop(n: number, inside: number) {
  const s = new Sheet(), [one, two, three] = PAIRS[n % PAIRS.length]!, wraps = [8, 6, 12, 10][n % 4]!, kind = Math.floor(n / 2) % 4;
  const lean = (p: V) => [0.05 + 0.02 * Math.abs(p[1]) * 0.2, p[0] * 0.2] as const;
  s.loose(lean, () => {
    const ring = (R: number, r: number, dye: (i: number) => Dye, n: number) => {
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
        const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, p = (k * Math.PI) / 2, q = p + Math.PI / 2;
        const at = (t: number, w: number) => round(R + r * Math.cos(w), t, r * Math.sin(w));
        s.quad(at(a, p), at(b, p), at(b, q), at(a, q), dye(i));
      }
    };
    ring(inside + 0.4, 0.2, (i) => (i % 6 ? "bamboo" : "split"), 40);
    ring(inside + 2, 0.24, (i) => (i % 6 === 3 ? "split" : "bamboo"), 40);
    const share = (2 * Math.PI) / wraps, cloth = share * (n % 3 === 1 ? 0.44 : 0.58);
    for (let w = 0; w < wraps; w++) {
      const mid = w * share, main = w % 2 ? two : one, other = w % 2 ? one : three, bits = wraps > 9 ? 4 : 6;
      // Cloth wound on a slant, so its stripes run round the hoop like the paint on a barber's pole.
      for (let i = 0; i < bits; i++) for (let k = 0; k < 6; k++) {
        const wind = (j: number, k: number) => mid + cloth * ((j + (k > 3 ? 6 - k : k) * 0.22) / bits - 0.56);
        const at = (j: number, k: number) => round(inside + 1.2 + 1.18 * Math.cos((k * Math.PI) / 3), wind(j, k), 0.72 * Math.sin((k * Math.PI) / 3));
        s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), i % 3 === 1 ? other : main);
      }
      // Lacing across the bare bamboo.
      const from = mid + cloth * 0.55, to = mid + share - cloth * 0.55;
      for (let i = 0; i < 3; i++) {
        const a = from + ((to - from) * i) / 3, b = from + ((to - from) * (i + 1)) / 3;
        s.rod(round(inside + (i % 2 ? 2 : 0.4), a, 0.15), round(inside + (i % 2 ? 0.4 : 2), b, 0.15), 0.1, "crimson");
      }
      // Marigolds in a slack string outside the hoop, from binding to binding.
      const p = round(inside + 2.5, mid, 0.3), q = round(inside + 2.5, mid + share, 0.3), out = mid + share / 2, beads = wraps > 9 ? 5 : 8;
      for (let i = 0; i < beads; i++) {
        const t = i / beads, slack = 4 * t * (1 - t) * (0.5 + 0.9 * Math.max(0, -Math.cos(out)));
        const bow = 4 * t * (1 - t) * inside * (1 - Math.cos(share / 2)) * 1.08;
        s.bloom([p[0] + (q[0] - p[0]) * t + Math.sin(out) * bow, p[1] + (q[1] - p[1]) * t + Math.cos(out) * bow - slack * 0.7, 0.35], 0.66, i % 4 === 2 ? "saffron" : "marigold", i % 4 === 2 ? "marigold" : "rust");
      }
    }
    // Something of its own for each gate: paper wheels, tassels, mirrors or small flags.
    for (let w = 0; w < wraps; w += wraps > 9 ? 3 : 2) {
      const a = w * ((2 * Math.PI) / wraps), c = round(inside + 1.3, a, 0.95), petal = (R: number, t: number, z: number): V => [c[0] + R * Math.cos(t), c[1] + R * Math.sin(t), c[2] + z];
      if (kind === 0) for (let i = 0; i < 8; i++) {
        const t = (i * Math.PI) / 4;
        s.tri(petal(0, 0, 0.1), petal(2.1, t, 0.1), petal(1.75, t + 0.72, 0.5), i % 2 ? three : "amber");
      } else if (kind === 1) for (let i = 0; i < 6; i++) {
        const t = (i * Math.PI) / 3;
        s.tri(petal(0, 0, 0.3), petal(1.5, t, 0), petal(1.5, t + Math.PI / 3, 0), i % 2 ? "cream" : "saffron");
        s.quad(petal(1.5, t, 0), petal(1.85, t, 0), petal(1.85, t + Math.PI / 3, 0), petal(1.5, t + Math.PI / 3, 0), "ink");
      } else if (kind === 2) for (let i = 0; i < 4; i++) {
        const t = (i * Math.PI) / 2 + Math.PI / 4;
        s.tri(petal(1.9, t, 0), petal(1.9, t + Math.PI / 2, 0), petal(0, 0, 0.5), i % 2 ? two : "crimson");
      } else for (let i = 0; i < 10; i++) {
        const t = (i * Math.PI) / 5;
        s.tri(petal(0.55, t, 0.15), petal(2, t + 0.3, 0.1), petal(0.55, t + 0.6, 0.15), i % 2 ? "marigold" : "crimson");
        s.tri(petal(0, 0, 0.3), petal(0.62, t, 0.2), petal(0.62, t + 0.63, 0.2), "saffron");
      }
    }
  });
  // Long ribbons blow back and outward. The low ones are the longest.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 2 * Math.PI, from = round(inside + 2.1, a), long = 8 + 5 * Math.max(0, -Math.cos(a)) + (i % 3), out = Math.sin(a);
    const p = (t: number): V => [from[0] + out * long * 0.62 * t, from[1] + (Math.cos(a) > 0 ? 0.25 : -0.72) * long * t - 1.5 * t * t, from[2] + long * 0.55 * t];
    s.loose((q) => [Math.min(1.5, 0.12 * Math.hypot(q[0] - from[0], q[1] - from[1], q[2] - from[2])), i * 1.7 - Math.hypot(q[1] - from[1], q[2] - from[2]) * 0.42], () => {
      for (let j = 0; j < 9; j++) {
        const t = j / 9, u = (j + 1) / 9, w = 0.62 * (1 - 0.35 * t), x = 0.62 * (1 - 0.35 * u), b = p(t), c = p(u), cx = Math.abs(Math.cos(a)), sy = Math.abs(out);
        const dye = j % 3 === 2 ? "cream" : i % 2 ? one : two;
        if (j === 8) s.tri([b[0] - w * cx, b[1] - w * sy, b[2]], [b[0] + w * cx, b[1] + w * sy, b[2]], c, dye);
        else s.quad([b[0] - w * cx, b[1] - w * sy, b[2]], [b[0] + w * cx, b[1] + w * sy, b[2]], [c[0] + x * cx, c[1] + x * sy, c[2]], [c[0] - x * cx, c[1] - x * sy, c[2]], dye);
      }
    });
  }
  return s;
}

/** Only on the next gate: a cream rope round the opening and the small hoop that marks its heart. */
export function heart(inside: number, bull: number) {
  const s = new Sheet();
  s.glow = 0.9;
  s.loose((p) => [0.05 + 0.004 * Math.abs(p[1]), p[0] * 0.2], () => {
    for (const [R, r, n, a, b] of [[inside, 0.34, 56, "cream", "crimson"], [bull, 0.2, 30, "cream", "marigold"]] as const)
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
        const at = (j: number, k: number) => round(R + r * Math.cos((k * 2 * Math.PI) / 3), ((j + k * 0.3) / n) * 2 * Math.PI, 0.9 + r * Math.sin((k * 2 * Math.PI) / 3));
        s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), i % (R === inside ? 7 : 5) ? a : b);
      }
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; s.rod(round(bull, a, 0.9), round(inside, a, 0.9), 0.07, "split"); }
    for (let i = 0; i < 10; i++) s.bloom(round(bull, (i / 10) * 2 * Math.PI, 1), i % 5 ? 0.4 : 0.62, i % 2 ? "saffron" : "marigold", "marigold");
  });
  return s;
}

/**
 * The simurgh, the old wise bird of the stories, as a kite maker would build it: flat, with its head
 * turned to the side and its wings in three layers of paper feathers. It flies towards -z and its
 * painted side looks up, to whoever follows it. The wing tips are about one unit from the middle.
 */
export function simurgh() {
  const s = new Sheet();
  type P = readonly [number, number];
  /** One feather: colours from quill to tip, an edge of ink, and a dark shaft. */
  const feather = ([x, z]: P, turn: number, long: number, wide: number, dyes: readonly [Dye, Dye, Dye], y: number, steps = 5, eye = false) => {
    const dx = Math.sin(turn), dz = Math.cos(turn), line = Math.min(0.0075, wide * 0.2);
    const half = (t: number) => wide * (0.34 + 0.66 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.28) ** 2)) * (eye && t < 0.7 ? 0.42 : 1);
    const at = (t: number, w: number, up = 0): V => [x + dx * long * t + dz * w, y + up, z + dz * long * t - dx * w];
    for (let i = 0; i < steps; i++) {
      const t = (i / steps) ** 0.8, u = ((i + 1) / steps) ** 0.8, a = half(t), b = half(u), dye = dyes[t < 0.45 ? 0 : t < 0.78 ? 1 : 2]!;
      const A = Math.max(0, a - line), B = i === steps - 1 ? 0 : Math.max(0, b - line), U = i === steps - 1 ? u - line / long : u;
      s.quad(at(t, -A), at(t, A), at(U, B), at(U, -B), dye);
      for (const k of [-1, 1]) s.quad(at(t, k * A), at(t, k * a), at(u, k * b), at(U, k * B), "ink");
    }
    for (const up of [-0.0022, 0.0022]) s.tri(at(0, -line * 0.6, up), at(0, line * 0.6, up), at(0.86, 0, up), "ink");
    if (eye) for (const up of [-0.003, 0.003]) for (const [r, dye, k] of [[0.76, "indigo", 1], [0.46, "saffron", 1.6], [0.2, "ink", 2.2]] as const)
      for (let i = 0; i < 8; i++) {
        const p = (j: number) => at(0.8 + ((r * wide) / long) * Math.sin((j * Math.PI) / 4), r * wide * Math.cos((j * Math.PI) / 4), up * k);
        s.tri(at(0.8, 0, up * k), p(i), p(i + 1), dye);
      }
  };
  const start: P = [0.05, -0.15], bend: P = [0.33, -0.5], tip: P = [0.68, -0.33];
  for (const k of [-1, 1]) {
    const arm = (u: number): P => { const v = 1 - u; return [k * (v * v * start[0] + 2 * u * v * bend[0] + u * u * tip[0]), v * v * start[1] + 2 * u * v * bend[1] + u * u * tip[1]]; };
    const row = (n: number, from: number, long: (u: number) => number, wide: number, dyes: (i: number) => readonly [Dye, Dye, Dye], y: number, steps: number) => {
      for (let i = 0; i < n; i++) { const u = from + ((1 - from) * i) / (n - 1); feather(arm(u), k * (0.05 + 1.32 * u ** 1.7), long(u), wide * (1 - 0.2 * u), dyes(i), y - i * 0.0004, steps); }
    };
    row(14, 0.04, (u) => 0.36 + 0.12 * Math.sin(u * 3), 0.043, (i) => ["teal", i % 2 ? "indigo" : "teal", i % 2 ? "crimson" : "amber"], 0, 5);
    row(11, 0.02, (u) => 0.25 - 0.03 * u, 0.04, (i) => ["rust", "crimson", i % 2 ? "cream" : "saffron"], -0.03, 4);
    row(9, 0.0, (u) => 0.145 - 0.03 * u, 0.036, (i) => ["amber", "saffron", i % 2 ? "teal" : "indigo"], -0.052, 4);
    // The leading edge: a bound spar with a cream band.
    for (let i = 0; i < 9; i++) {
      const a = arm(i / 9), b = arm((i + 1) / 9), w = 0.034 * (1 - i / 14), v = 0.034 * (1 - (i + 1) / 14);
      s.quad([a[0], -0.07, a[1] - w], [b[0], -0.07, b[1] - v], [b[0], -0.07, b[1] - v * 0.6], [a[0], -0.07, a[1] - w * 0.6], "ink");
      s.quad([a[0], -0.07, a[1] - w * 0.6], [b[0], -0.07, b[1] - v * 0.6], [b[0], -0.07, b[1] + v], [a[0], -0.07, a[1] + w], i % 3 === 1 ? "cream" : "crimson");
      s.quad([a[0], -0.07, a[1] + w], [b[0], -0.07, b[1] + v], [b[0], -0.07, b[1] + v * 1.35], [a[0], -0.07, a[1] + w * 1.35], "ink");
    }
  }
  // Tail: seven long plumes with an eye near the end, as on a peacock.
  for (const [i, turn] of [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42].entries()) {
    const long = [0.86, 1.12, 1.34, 1.5, 1.34, 1.12, 0.86][i]!;
    feather([turn * 0.14, 0.2], turn, long, 0.074, [i % 2 ? "crimson" : "teal", i % 2 ? "amber" : "teal", i % 2 ? "teal" : "crimson"], 0.006 - 0.003 * Math.abs(i - 3), 9, true);
  }
  for (const t of [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]) feather([t * 0.1, 0.14], t, 0.34, 0.04, ["amber", "amber", "crimson"], -0.03, 4);
  // Body and neck: one long shape from the tail to the crown, with rows of scales.
  const spine: readonly (readonly [number, number, number])[] = [[0, 0.3, 0.012], [0, 0.2, 0.05], [0, 0.06, 0.078], [0, -0.08, 0.082], [0, -0.2, 0.062], [-0.012, -0.32, 0.04], [-0.02, -0.42, 0.033], [-0.005, -0.5, 0.036]];
  for (let i = 0; i + 1 < spine.length; i++) {
    const [x, z, w] = spine[i]!, [X, Z, W] = spine[i + 1]!, y = -0.075;
    for (const k of [-1, 1]) {
      s.quad([x, y - 0.012, z], [x + k * w, y, z], [X + k * W, y, Z], [X, y - 0.012, Z], i % 2 ? "saffron" : "amber");
      s.quad([x + k * w, y, z], [x + k * (w + 0.008), y, z], [X + k * (W + 0.008), y, Z], [X + k * W, y, Z], "ink");
      if (i < 6) for (const m of [0.3, 0.75]) s.tri([x + k * w * (m - 0.24), y - 0.016, z - 0.012], [x + k * w * (m + 0.24), y - 0.013, z - 0.012], [x + k * w * m, y - 0.016, z + 0.05], i % 2 ? "crimson" : "rust");
    }
  }
  // Head in profile, looking to the right: crest, hooked beak, a long eye.
  for (const [i, t] of [-2.7, -2.3, -1.95, -1.6, -1.25].entries()) feather([-0.012, -0.545], t, 0.2 + 0.06 * (i % 2) + 0.04 * (2 - Math.abs(i - 2)), 0.031, ["crimson", "crimson", i % 2 ? "saffron" : "teal"], -0.07, 4);
  // Drawn a third larger than life, as painters of old books did.
  const near = (p: V): V => [p[0] * 1.35, p[1] - 0.045, -0.53 + (p[2] + 0.53) * 1.35];
  const disc = (x: number, z: number, rx: number, rz: number, y: number, dye: Dye, n = 10) => { for (let i = 0; i < n; i++) { const p = (j: number): V => [x + rx * Math.cos((j / n) * 2 * Math.PI), y, z + rz * Math.sin((j / n) * 2 * Math.PI)]; s.tri(near([x, y, z]), near(p(i)), near(p(i + 1)), dye); } };
  disc(0.006, -0.545, 0.066, 0.057, -0.038, "ink");
  disc(0.006, -0.545, 0.058, 0.049, -0.043, "saffron");
  for (const [g, y, dye] of [[0.007, -0.04, "ink"], [0, -0.045, "crimson"]] as const) {
    s.tri(near([0.05, y, -0.58 - g]), near([0.05, y, -0.52 + g]), near([0.135 + g, y, -0.545]), dye);
    s.tri(near([0.1, y, -0.565 - g]), near([0.142 + g, y, -0.55]), near([0.128 + g * 0.6, y, -0.495 + g]), dye);
  }
  disc(0.02, -0.552, 0.024, 0.014, -0.047, "cream", 8);
  disc(0.024, -0.552, 0.01, 0.012, -0.051, "ink", 6);
  // It was drawn face down. You see it from behind and above, so turn the paint up.
  for (let i = 1; i < s.at.length; i += 3) s.at[i] = -s.at[i]!;
  return s;
}

/** Half the width of the paper lantern at a height. */
const SHAPE: readonly P2[] = [[3.4, 0], [4.6, 2.2], [7.6, 6.5], [10.8, 12], [13, 18.5], [13.6, 25], [12.5, 31], [9.4, 36], [5, 39.4], [1.2, 41]];
type P2 = readonly [number, number];
/** A tall paper lantern that floats on a rope. Its foot is at 0 and its crown at 41. */
export function lantern() {
  const s = new Sheet(), gores = 14;
  s.loose((p) => [0.22, p[1] * 0.12 + p[0] * 0.08], () => {
    for (let i = 0; i < gores; i++) for (let j = 0; j + 1 < SHAPE.length; j++) {
      const at = (i: number, j: number) => { const [r, y] = SHAPE[j]!, a = (i / gores) * 2 * Math.PI; return [r * Math.sin(a), y, r * Math.cos(a)] as const; };
      const put = (g: number, j: number) => { s.glow = 1.02 - (0.35 * SHAPE[j]![1]) / 41; s.point(at(i + g, j), "cream", 0.03 + 0.94 * g, 0.02 + (0.96 * SHAPE[j]![1]) / 41, i % 2 ? CELL.gore : CELL.gore + 2); };
      put(0, j); put(1, j); put(1, j + 1);
      put(0, j); put(1, j + 1); put(0, j + 1);
    }
    s.glow = 0.5;
    const c = (r: number, i: number, y: number, n: number): V => [r * Math.sin((i / n) * 2 * Math.PI), y, r * Math.cos((i / n) * 2 * Math.PI)];
    // A collar of bamboo, and the bowl with the flame under it.
    for (let i = 0; i < 14; i++) { s.quad(c(3.9, i, -0.6, 14), c(3.9, i + 1, -0.6, 14), c(3.9, i + 1, 0.5, 14), c(3.9, i, 0.5, 14), i % 2 ? "bamboo" : "split"); s.tri(c(3.8, i, -0.6, 14), c(3.8, i + 1, -0.6, 14), c(3.8, i + 0.5, -3.4, 14), i % 2 ? "crimson" : "saffron"); }
    for (let i = 0; i < 4; i++) s.rod(c(3.6, i, -0.4, 4), c(0.9, i, -6, 4), 0.09, "ink");
    s.glow = 1.3;
    for (let i = 0; i < 6; i++) { s.tri(c(1.2, i, -5.6, 6), c(1.2, i + 1, -5.6, 6), [0, -2.4, 0], "saffron"); s.tri(c(1.2, i, -5.6, 6), c(1.2, i + 1, -5.6, 6), [0, -7, 0], "rust"); }
    s.glow = 0.7;
    // Marigolds in swags round the widest part.
    for (let w = 0; w < 7; w++) for (let i = 0; i < 6; i++) { const t = i / 6; s.bloom(c(14.1 - 0.5 * 4 * t * (1 - t), w + t, 22.5 - 4.5 * 4 * t * (1 - t), 7), 0.75, i % 3 ? "marigold" : "saffron", "rust"); }
  });
  s.glow = 0.35;
  for (let i = 0; i < 7; i++) {
    const a = ((i + 0.5) / 7) * 2 * Math.PI, x = 4 * Math.sin(a), z = 4 * Math.cos(a), long = 15 + 4 * (i % 3);
    s.loose((p) => [0.09 * Math.max(0, -p[1]), p[1] * 0.35 + i], () => {
      for (let j = 0; j < 8; j++) { const y = -0.8 - (long * j) / 8, Y = y - long / 8, w = 0.7 * (1 - j / 16), W = 0.7 * (1 - (j + 1) / 16), f = 1 + j * 0.07, g = 1 + (j + 1) * 0.07; s.quad([x * f - w, y, z * f], [x * f + w, y, z * f], [x * g + W, Y, z * g], [x * g - W, Y, z * g], j % 3 === 2 ? "cream" : (["crimson", "teal", "amber"] as const)[i % 3]!); }
    });
  }
  return s;
}
/** A petal, and a scrap of cut paper. */
export function petal() {
  const s = new Sheet();
  s.glow = 0.3;
  s.quad([-0.35, 0, 0], [0, -0.55, 0.12], [0.35, 0, 0], [0, 0.55, 0.12], "cream");
  return s;
}
