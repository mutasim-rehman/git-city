import * as T from "three";

/**
 * The inks of the book. Everything drawn in the world is mixed from these, so a
 * street, a hillside and a car read as pages printed on the same press.
 */
export const INK = {
  black: "#1a1c1f",
  sky: "#fbc4a8",
  brick: ["#b4553a", "#a34a33", "#c4694a", "#93412f", "#bd6040"],
  stone: ["#d9b48c", "#cba37a", "#e3c49f", "#c0946c"],
  lime: ["#f1e2cb", "#e8d3b4", "#f5ead6"],
  ochre: ["#dc9a3a", "#c98330", "#e6b04f"],
  teal: ["#2a7f7a", "#1f6a6b", "#3b9388", "#17555c"],
  indigo: ["#2f4470", "#24365c", "#3d5a86"],
  crimson: ["#b5303a", "#9c2733", "#cf4a45"],
  olive: ["#7f8432", "#5e6b2c", "#a39a3c", "#40521f"],
  leaf: ["#2c4a2b", "#3f6430", "#6f7f2f", "#a89a35"],
  wood: ["#6b3f28", "#553022", "#83502f"],
  road: ["#8b7f86", "#7f7276", "#968a8e"],
  sea: ["#035f7c", "#0a7896", "#1e4b5a"],
  skin: ["#8a5638", "#a06a45", "#74452d", "#b57d55"],
} as const;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toScreen = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** Lightness, colourfulness and hue in degrees, spaced the way the eye sees them. */
export function toLCh(r: number, g: number, b: number): [number, number, number] {
  const R = toLinear(r), G = toLinear(g), B = toLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B),
    m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B),
    s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    c = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(a, c), ((Math.atan2(c, a) * 180) / Math.PI + 360) % 360];
}
export function fromLCh(L: number, C: number, h: number): [number, number, number] {
  const a = C * Math.cos((h * Math.PI) / 180), c = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * c) ** 3,
    m = (L - 0.1055613458 * a - 0.0638541728 * c) ** 3,
    s = (L - 0.0894841775 * a - 1.291485548 * c) ** 3;
  return [
    toScreen(clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)),
    toScreen(clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)),
    toScreen(clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)),
  ];
}

// Where each hue lands: [hue in, hue out, colourfulness, how much darker].
// Sweet greens go to olive, mint to teal, sky blue to ink blue, candy pink to crimson.
const PULL: [number, number, number, number][] = [
  [0, 18, 1.12, 0.05],
  [20, 28, 1.12, 0.04],
  [45, 45, 1.1, 0.04],
  [70, 70, 1.12, 0.03],
  [95, 86, 1.1, 0.04],
  [115, 106, 0.9, 0.1],
  [140, 118, 0.72, 0.17],
  [160, 150, 0.68, 0.17],
  [180, 190, 0.85, 0.13],
  [205, 205, 0.9, 0.12],
  [235, 228, 0.86, 0.13],
  [262, 258, 0.84, 0.12],
  [290, 278, 0.72, 0.13],
  [320, 338, 0.85, 0.11],
  [345, 372, 1.05, 0.08],
  [360, 378, 1.12, 0.05],
];
/** Repaint one screen colour with the inks above. Colours already in the book barely move. */
export function repaint(r: number, g: number, b: number): [number, number, number] {
  const [L, C, h] = toLCh(r, g, b);
  let i = 1;
  while (i < PULL.length - 1 && PULL[i]![0] < h) i++;
  const A = PULL[i - 1]!, B = PULL[i]!, t = clamp((h - A[0]) / (B[0] - A[0]));
  const hue = A[1] + (B[1] - A[1]) * t, rich = A[2] + (B[2] - A[2]) * t, deep = A[3] + (B[3] - A[3]) * t;
  // Pale tints are what made the old world look like a nursery: weigh them down.
  const tint = step(0.025, 0.075, C), pale = step(0.7, 0.92, L), faint = 1 - step(0.09, 0.17, C);
  let l = L - tint * (deep * (0.35 + 0.65 * step(0.35, 0.75, L)) + 0.09 * pale * faint);
  let c = C * (1 + (rich - 1) * tint) * (1 + 0.42 * tint * pale * faint);
  let H = hue;
  // Whites turn to lime wash and paper; blacks to ink.
  if (tint < 1) {
    const k = 1 - tint, warm = step(0.62, 0.9, L);
    l = l - k * 0.03 * warm;
    const a = c * Math.cos((H * Math.PI) / 180) + k * 0.004 * warm, q = c * Math.sin((H * Math.PI) / 180) + k * 0.022 * warm;
    c = Math.hypot(a, q);
    H = (Math.atan2(q, a) * 180) / Math.PI;
  }
  l = l < 0.24 ? 0.2 + (l / 0.24) * 0.04 : l;
  return fromLCh(l, Math.min(c, 0.2), H);
}

let table: T.Data3DTexture | null = null;
/** The repainting as a colour cube the shaders can look up. */
export function paintTable() {
  if (table) return table;
  const n = 32, data = new Uint8Array(n * n * n * 4);
  for (let b = 0; b < n; b++)
    for (let g = 0; g < n; g++)
      for (let r = 0; r < n; r++) {
        const c = repaint(r / (n - 1), g / (n - 1), b / (n - 1));
        data.set([c[0] * 255 + 0.5, c[1] * 255 + 0.5, c[2] * 255 + 0.5, 255], (b * n * n + g * n + r) * 4);
      }
  table = new T.Data3DTexture(data, n, n, n);
  table.colorSpace = T.SRGBColorSpace;
  table.minFilter = table.magFilter = T.LinearFilter;
  table.wrapS = table.wrapT = table.wrapR = T.ClampToEdgeWrapping;
  table.unpackAlignment = 1;
  table.needsUpdate = true;
  return table;
}

const SUN = [1.2, 1.02, 0.84];
const asSeen = new Map<string, string>();
/** Paint that looks like `color` in the late sun of the signature page. */
export function seen(color: string) {
  let made = asSeen.get(color);
  if (made) return made;
  const v = parseInt(color.slice(1), 16);
  made = "#" + [16, 8, 0].map((s, i) => Math.round(255 * clamp(toScreen(toLinear(((v >> s) & 255) / 255) / SUN[i]!))).toString(16).padStart(2, "0")).join("");
  asSeen.set(color, made);
  return made;
}
