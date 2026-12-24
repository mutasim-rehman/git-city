import * as T from "three";

/**
 * The colour script. Each hour and each weather is a chapter of the same book.
 * Colours are what you see on screen; light and shade are multiplied onto paint.
 */
type Chapter = {
  hour: number;
  /** Sky from overhead to the horizon, and the drawn clouds. */
  top: string; mid: string; low: string; cloud: string; cloudShade: string;
  /** What sunlight, open shade and shade near the ground do to paint. */
  sun: [number, number, number];
  shade: [number, number, number];
  bounce: [number, number, number];
  /** Light on walls that face away from the sun. It comes from the sunlit walls opposite. */
  glow: [number, number, number];
  /** Distant things turn this colour before they reach the sky. */
  haze: string;
  ink: string;
  /** Height of the sun in degrees. */
  lift: number;
  /** Strength of lamps and lit windows. */
  lamp: number;
};

const HOURS: Chapter[] = [
  // Midnight: ink-blue air, amber windows.
  { hour: 0, top: "#121c33", mid: "#1c2f4b", low: "#2c4562", cloud: "#2a3f5e", cloudShade: "#1a2944", sun: [0.23, 0.31, 0.54], shade: [0.095, 0.135, 0.26], bounce: [0.095, 0.105, 0.19], glow: [0.11, 0.145, 0.26], haze: "#243a59", ink: "#0b0f1a", lift: 52, lamp: 1 },
  { hour: 4.6, top: "#141f38", mid: "#24385a", low: "#4a5876", cloud: "#33476a", cloudShade: "#1e2c48", sun: [0.24, 0.32, 0.55], shade: [0.1, 0.145, 0.27], bounce: [0.1, 0.11, 0.2], glow: [0.12, 0.155, 0.27], haze: "#2b4060", ink: "#0c101b", lift: 48, lamp: 1 },
  // First light: dove blue overhead, rose at the edge.
  { hour: 6, top: "#7693bd", mid: "#cfb0bf", low: "#f9b08c", cloud: "#fbd3bc", cloudShade: "#b98aa2", sun: [1.12, 0.86, 0.7], shade: [0.34, 0.42, 0.56], bounce: [0.36, 0.33, 0.38], glow: [0.52, 0.45, 0.48], haze: "#a59aa4", ink: "#1b1e2b", lift: 21, lamp: 0.55 },
  // Morning: cool paper, long clean shadows.
  { hour: 8, top: "#78b2cf", mid: "#b9d9dc", low: "#fcdfbc", cloud: "#fff2dc", cloudShade: "#dcbca4", sun: [1.14, 1.02, 0.84], shade: [0.33, 0.43, 0.54], bounce: [0.4, 0.36, 0.36], glow: [0.58, 0.54, 0.51], haze: "#a7b3ae", ink: "#1a1d22", lift: 33, lamp: 0 },
  // Noon: turquoise and bone, the hottest page in the book.
  { hour: 12, top: "#4f9fa3", mid: "#9fc9ba", low: "#f1e6c4", cloud: "#fff6df", cloudShade: "#d6c49e", sun: [1.2, 1.12, 0.98], shade: [0.31, 0.42, 0.54], bounce: [0.44, 0.38, 0.35], glow: [0.64, 0.59, 0.53], haze: "#93b7b4", ink: "#181b1f", lift: 62, lamp: 0 },
  { hour: 14.6, top: "#6aadb8", mid: "#bcd8c9", low: "#fbe0b6", cloud: "#fff1d4", cloudShade: "#d9b68e", sun: [1.2, 1.08, 0.9], shade: [0.31, 0.4, 0.52], bounce: [0.44, 0.37, 0.35], glow: [0.65, 0.57, 0.49], haze: "#a5b3a9", ink: "#191b1f", lift: 58, lamp: 0 },
  // The signature page: flat peach sky, terracotta walls, teal shade.
  { hour: 16.4, top: "#f3b596", mid: "#fbc4a8", low: "#fdd3b0", cloud: "#fde0c4", cloudShade: "#e79f83", sun: [1.2, 1.02, 0.84], shade: [0.29, 0.35, 0.46], bounce: [0.42, 0.33, 0.34], glow: [0.68, 0.54, 0.45], haze: "#a98f9c", ink: "#1a1c1f", lift: 53, lamp: 0 },
  { hour: 17.5, top: "#ee9f78", mid: "#f8b388", low: "#fcd092", cloud: "#fdd9a6", cloudShade: "#d97f64", sun: [1.24, 0.94, 0.68], shade: [0.29, 0.32, 0.46], bounce: [0.42, 0.29, 0.31], glow: [0.66, 0.47, 0.40], haze: "#a27f8d", ink: "#1b1a20", lift: 38, lamp: 0.15 },
  // Sundown: crimson band over an indigo street.
  { hour: 18.4, top: "#6a5270", mid: "#c25e52", low: "#f39a50", cloud: "#f0895a", cloudShade: "#8a4a5e", sun: [1.1, 0.66, 0.5], shade: [0.24, 0.27, 0.43], bounce: [0.3, 0.22, 0.28], glow: [0.46, 0.31, 0.36], haze: "#75566d", ink: "#17151f", lift: 18, lamp: 0.75 },
  // Blue hour.
  { hour: 19.4, top: "#22365f", mid: "#3e5880", low: "#b0767c", cloud: "#5a6a92", cloudShade: "#2b3b62", sun: [0.36, 0.43, 0.68], shade: [0.16, 0.21, 0.38], bounce: [0.15, 0.16, 0.27], glow: [0.20, 0.24, 0.40], haze: "#445a80", ink: "#0f1322", lift: 38, lamp: 1 },
  { hour: 21, top: "#131e37", mid: "#1f3352", low: "#33506d", cloud: "#2f4666", cloudShade: "#1b2b48", sun: [0.25, 0.33, 0.56], shade: [0.1, 0.145, 0.28], bounce: [0.1, 0.11, 0.2], glow: [0.12, 0.155, 0.28], haze: "#283f60", ink: "#0b0f1a", lift: 48, lamp: 1 },
  { hour: 24, top: "#121c33", mid: "#1c2f4b", low: "#2c4562", cloud: "#2a3f5e", cloudShade: "#1a2944", sun: [0.23, 0.31, 0.54], shade: [0.095, 0.135, 0.26], bounce: [0.095, 0.105, 0.19], glow: [0.11, 0.145, 0.26], haze: "#243a59", ink: "#0b0f1a", lift: 52, lamp: 1 },
];

/** Weather repaints the page: a colour for the air and what it does to light. */
const WEATHER = {
  rain: { top: "#2c415c", mid: "#3b597c", low: "#6283a4", cloud: "#4e6c91", cloudShade: "#2b4260", sun: [0.54, 0.61, 0.79], shade: [0.23, 0.31, 0.49], bounce: [0.21, 0.24, 0.35], glow: [0.40, 0.42, 0.55], haze: "#476689", ink: "#171c26", lamp: 0.8 },
  cloud: { top: "#b7ad97", mid: "#cbbd9f", low: "#e2cda6", cloud: "#d8c8a6", cloudShade: "#a3967f", sun: [0.88, 0.84, 0.76], shade: [0.44, 0.46, 0.48], bounce: [0.38, 0.35, 0.34], glow: [0.60, 0.57, 0.53], haze: "#a39c8e", ink: "#1b1c1e", lamp: 0.2 },
  mist: { top: "#86a3ab", mid: "#b7c8c3", low: "#f0e2c4", cloud: "#e9dfc8", cloudShade: "#9db0b0", sun: [1.0, 0.94, 0.82], shade: [0.38, 0.47, 0.56], bounce: [0.42, 0.41, 0.41], glow: [0.62, 0.61, 0.59], haze: "#b0c1be", ink: "#1b2328", lamp: 0.5 },
  snow: { top: "#a9b0bf", mid: "#c3c6cd", low: "#e3dcd6", cloud: "#d5d3d4", cloudShade: "#8f98ab", sun: [0.98, 0.98, 1.0], shade: [0.42, 0.5, 0.66], bounce: [0.44, 0.47, 0.56], glow: [0.62, 0.65, 0.74], haze: "#aeb5c2", ink: "#1d222d", lamp: 0.35 },
} as const;
type Weather = keyof typeof WEATHER;
/** The same air after dark. It stays ink-blue: fog and snow hold the light of the town, rain swallows it. */
const DARK: Record<Weather, Record<"top" | "mid" | "low" | "cloud" | "cloudShade" | "haze", string>> = {
  rain: { top: "#0f1829", mid: "#182a44", low: "#2a4262", cloud: "#22364f", cloudShade: "#111c30", haze: "#22374f" },
  cloud: { top: "#151c2f", mid: "#222e47", low: "#3b4864", cloud: "#2f3c58", cloudShade: "#182138", haze: "#2c3a54" },
  mist: { top: "#1c2a42", mid: "#33465f", low: "#5c6a7e", cloud: "#44566e", cloudShade: "#263750", haze: "#475b72" },
  snow: { top: "#1f2b45", mid: "#3a4b6a", low: "#687590", cloud: "#4e5f7e", cloudShade: "#2b3a57", haze: "#566684" },
};

export type Air = { hour: number; cloud: number; rain: number; mist: number; snow: number };

export type Page = {
  top: T.Color; mid: T.Color; low: T.Color; cloud: T.Color; cloudShade: T.Color;
  sun: T.Color; shade: T.Color; bounce: T.Color; glow: T.Color; haze: T.Color; ink: T.Color;
  lamp: number; night: number; toSun: T.Vector3;
  /** 1 at the moment the sun hands over to the moon, 0 the rest of the day. */
  still: number;
  /** Air inside the old forest: away from the sun, and towards it. */
  wood: T.Color; glade: T.Color;
};
export const blankPage = (): Page => ({
  top: new T.Color(), mid: new T.Color(), low: new T.Color(), cloud: new T.Color(), cloudShade: new T.Color(),
  sun: new T.Color(), shade: new T.Color(), bounce: new T.Color(), glow: new T.Color(), haze: new T.Color(), ink: new T.Color(),
  lamp: 0, night: 0, toSun: new T.Vector3(0, 1, 0), still: 0, wood: new T.Color(), glade: new T.Color(),
});

const PAINT = ["top", "mid", "low", "cloud", "cloudShade", "haze", "ink"] as const;
const LIGHT = ["sun", "shade", "bounce", "glow"] as const;
const swatch = new T.Color(), blot = new T.Color();
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How dark the hour is on its own: 0 by day, 1 at night. */
export const nightAt = (hour: number) => {
  const h = ((hour % 24) + 24) % 24;
  return h < 12 ? 1 - smooth(4.8, 6.3, h) : smooth(18.1, 19.5, h);
};

/** When the sun comes back, and when the moon takes over. */
const DAWN = 5.4, DUSK = 18.9;
/** Twilight. The light is flat for a few minutes, so nobody sees the shadows change sides. */
const twilight = (h: number) => smooth(0, 0.85, 1 - Math.min(Math.abs(h - DAWN), Math.abs(h - DUSK)) / 0.45);

/**
 * Direction towards the sun, or towards the moon at night. In the late
 * afternoon it stands south-west and fairly high. So avenues and cross streets
 * both get light on the road, one warm wall and one cool wall.
 */
export function sunAt(hour: number, out = new T.Vector3()) {
  const h = ((hour % 24) + 24) % 24,
    dark = h < DAWN || h > DUSK;
  // By night the moon hangs over the south-west.
  const turn = dark ? 0.6 : ((h - 12) / 6.2) * 1.06;
  // The sun sinks to the roofs before it goes, and the moon is up when it takes over.
  const lift = dark ? Math.max(36, blend(h).lift) : h > 18.4 ? 18 - (h - 18.4) * 16 : h < 6 ? 21 - (6 - h) * 18 : blend(h).lift;
  const e = (lift * Math.PI) / 180;
  return out.set(-Math.sin(turn) * Math.cos(e), Math.sin(e), Math.cos(turn) * Math.cos(e)).normalize();
}
function blend(h: number) {
  const i = Math.max(1, HOURS.findIndex((c) => c.hour > h)),
    a = HOURS[i - 1]!, b = HOURS[i]!, t = smooth(0, 1, (h - a.hour) / (b.hour - a.hour));
  return { a, b, t, lift: a.lift + (b.lift - a.lift) * t };
}

/** Fill `page` with the colours for this hour and weather. */
export function readPage(air: Air, page: Page) {
  const h = ((air.hour % 24) + 24) % 24, { a, b, t } = blend(h);
  const night = nightAt(h);
  for (const k of PAINT) page[k].set(a[k]).lerp(swatch.set(b[k]), t);
  for (const k of LIGHT) page[k].setRGB(a[k][0], a[k][1], a[k][2]).lerp(swatch.setRGB(b[k][0], b[k][1], b[k][2]), t);
  page.lamp = a.lamp + (b.lamp - a.lamp) * t;
  // Weather covers the page in proportion. After dark the moon and the lamps stay the light, a little flatter.
  const cover = (kind: Weather, amount: number) => {
    if (amount <= 0.003) return;
    const w = WEATHER[kind], dark = DARK[kind];
    for (const k of PAINT) page[k].lerp(swatch.set(w[k]).lerp(blot.set(k === "ink" ? w.ink : dark[k]), night), amount);
    for (const k of LIGHT) page[k].lerp(swatch.setRGB(w[k][0], w[k][1], w[k][2]).multiplyScalar(1 - 0.52 * night).lerp(blot.copy(page[k]), 0.7 * night), amount);
    page.lamp = Math.max(page.lamp, w.lamp * amount);
  };
  cover("cloud", Math.min(1, air.cloud) * 0.85 * (1 - Math.max(air.rain, air.mist, air.snow)));
  cover("mist", air.mist);
  cover("snow", air.snow);
  cover("rain", air.rain);
  page.night = night;
  page.still = twilight(h);
  if (page.still > 0) {
    swatch.copy(page.shade).lerp(page.sun, 0.42);
    for (const k of LIGHT) page[k].lerp(swatch, k === "bounce" ? page.still * 0.4 : page.still);
  }
  // Under the trees the air borrows green from the leaves. Towards a clear sun it turns to honey.
  const { haze, low } = page, grey = haze.r * 0.3 + haze.g * 0.58 + haze.b * 0.12, dull = Math.max(night, air.rain, air.mist, air.snow, air.cloud * 0.55);
  page.wood.setRGB(grey * 0.58, grey * 1.06, grey * 0.9).lerp(haze, 0.16);
  page.glade.setRGB(low.r * (1.04 - 0.14 * dull), low.g * (0.92 + 0.06 * dull), low.b * (0.56 + 0.36 * dull));
  sunAt(h, page.toSun);
  return page;
}
