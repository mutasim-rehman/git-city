/**
 * Illustrated art direction for Git City.
 * Exact time-of-day / weather palettes supplied for the painterly overhaul.
 */

export const LOOK = {
  morning: {
    sky: "#BCDDE0",
    sun: "#F6DCA3",
    leaf: "#91B86C",
    shade: "#497D69",
    earth: "#C18C61",
  },
  afternoon: {
    sky: "#75B9DA",
    sun: "#F3CF83",
    leaf: "#83AD52",
    shade: "#347D65",
    earth: "#BF7051",
  },
  sunset: {
    sky: "#F4B477",
    coral: "#D77C75",
    violet: "#89658F",
    ridge: "#465D83",
    dusk: "#273C58",
  },
  night: {
    navy: "#14243D",
    slate: "#263E59",
    teal: "#346A78",
    lamp: "#E9AD65",
    cream: "#E8D5A5",
  },
  rain: {
    storm: "#344C5C",
    mist: "#587F85",
    haze: "#86A9A7",
    warm: "#CF9764",
    paper: "#E9D4AD",
  },
} as const;

export type ClimateLook = {
  hour: number;
  day: number;
  high: number;
  cloud: number;
  rain: number;
  mist: number;
  snow: number;
  night: boolean;
};

export type Atmosphere = {
  background: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  sun: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fill: string;
  fillIntensity: number;
  ambient: string;
  ambientIntensity: number;
  window: string;
  lamp: string;
};

function mixHex(a: string, b: string, t: number) {
  const parse = (hex: string) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  const A = parse(a),
    B = parse(b),
    k = Math.max(0, Math.min(1, t));
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * k));
  return (
    "#" +
    c.map((v) => v.toString(16).padStart(2, "0")).join("")
  );
}

type Key = {
  hour: number;
  zenith: string;
  sky: string;
  horizon: string;
  sun: string;
  cloudLit: string;
  cloudHalf: string;
  cloudShade: string;
  hemiSky: string;
  hemiGround: string;
  fill: string;
  sunIntensity: number;
  hemiIntensity: number;
  fillIntensity: number;
  ambientIntensity: number;
};

// The colour script. Light is warm and shade is cool at every hour, so form
// reads through hue and the picture never needs harsh contrast.
const KEYS: Key[] = [
  { hour: 0, zenith: "#101C5C", sky: "#25428F", horizon: "#4386AC", sun: "#B9CDFA", cloudLit: "#6484C4", cloudHalf: "#4660A8", cloudShade: "#2E4286", hemiSky: "#6482C8", hemiGround: "#3A3C6C", fill: "#5667AE", sunIntensity: 1.25, hemiIntensity: 1.15, fillIntensity: 0.5, ambientIntensity: 0.55 },
  { hour: 4.9, zenith: "#13205A", sky: "#2F4A92", horizon: "#7C8FC2", sun: "#B9CDFA", cloudLit: "#A9B8EA", cloudHalf: "#6276B8", cloudShade: "#2F4182", hemiSky: "#6482C8", hemiGround: "#3A3C6C", fill: "#5667AE", sunIntensity: 1.2, hemiIntensity: 1.15, fillIntensity: 0.5, ambientIntensity: 0.55 },
  { hour: 6.1, zenith: "#6E90DC", sky: "#DDB4DA", horizon: "#FFD2B4", sun: "#FFC6A0", cloudLit: "#FFE3D2", cloudHalf: "#F4B6C6", cloudShade: "#A09CDA", hemiSky: "#B3B6E8", hemiGround: "#A0848E", fill: "#A3A2DC", sunIntensity: 2.5, hemiIntensity: 1.15, fillIntensity: 0.45, ambientIntensity: 0.45 },
  { hour: 8, zenith: "#4A8FE2", sky: "#8CCBF4", horizon: "#FBEBDB", sun: "#FFE8C6", cloudLit: "#FFF9F0", cloudHalf: "#D9E3F8", cloudShade: "#9DBBE8", hemiSky: "#B4D4F2", hemiGround: "#A89C8A", fill: "#AAC0EC", sunIntensity: 3.7, hemiIntensity: 1.15, fillIntensity: 0.4, ambientIntensity: 0.38 },
  { hour: 12, zenith: "#2C74D8", sky: "#66B4F0", horizon: "#D3EEF6", sun: "#FFF6E2", cloudLit: "#FFFFFF", cloudHalf: "#D3E8FA", cloudShade: "#86B2E2", hemiSky: "#AED4F4", hemiGround: "#AC9E86", fill: "#A0C0EC", sunIntensity: 4.2, hemiIntensity: 1.2, fillIntensity: 0.36, ambientIntensity: 0.36 },
  { hour: 15.4, zenith: "#357CD8", sky: "#7ABEF0", horizon: "#F0EEDD", sun: "#FFECC6", cloudLit: "#FFFDF4", cloudHalf: "#DCE4F6", cloudShade: "#93B2E4", hemiSky: "#B0CEF0", hemiGround: "#B09C82", fill: "#A2B8EA", sunIntensity: 4.2, hemiIntensity: 1.25, fillIntensity: 0.42, ambientIntensity: 0.4 },
  { hour: 17.4, zenith: "#6B88DA", sky: "#CDB6E6", horizon: "#FFDAB4", sun: "#FFC48A", cloudLit: "#FFEFDA", cloudHalf: "#F9C4BE", cloudShade: "#A79ADC", hemiSky: "#C0B8E4", hemiGround: "#BC8C78", fill: "#B4A2DC", sunIntensity: 4.3, hemiIntensity: 1.4, fillIntensity: 0.52, ambientIntensity: 0.48 },
  { hour: 18.3, zenith: "#4F5BB2", sky: "#C48CC8", horizon: "#FFAC90", sun: "#FFA88C", cloudLit: "#FFC9AC", cloudHalf: "#E88FAE", cloudShade: "#7E74C2", hemiSky: "#A09CDC", hemiGround: "#8C6484", fill: "#9484CC", sunIntensity: 2.1, hemiIntensity: 1.35, fillIntensity: 0.5, ambientIntensity: 0.5 },
  { hour: 19.5, zenith: "#1F2F78", sky: "#5560AE", horizon: "#CB90BC", sun: "#B9CDFA", cloudLit: "#C7A8DC", cloudHalf: "#7E7CC2", cloudShade: "#3C4890", hemiSky: "#7088D0", hemiGround: "#46427A", fill: "#6070B8", sunIntensity: 1.25, hemiIntensity: 1.2, fillIntensity: 0.5, ambientIntensity: 0.55 },
  { hour: 21, zenith: "#101C5C", sky: "#25428F", horizon: "#4386AC", sun: "#B9CDFA", cloudLit: "#6484C4", cloudHalf: "#4660A8", cloudShade: "#2E4286", hemiSky: "#6482C8", hemiGround: "#3A3C6C", fill: "#5667AE", sunIntensity: 1.25, hemiIntensity: 1.15, fillIntensity: 0.5, ambientIntensity: 0.55 },
  { hour: 24, zenith: "#101C5C", sky: "#25428F", horizon: "#4386AC", sun: "#B9CDFA", cloudLit: "#6484C4", cloudHalf: "#4660A8", cloudShade: "#2E4286", hemiSky: "#6482C8", hemiGround: "#3A3C6C", fill: "#5667AE", sunIntensity: 1.25, hemiIntensity: 1.15, fillIntensity: 0.5, ambientIntensity: 0.55 },
];

/** Colours and light for any hour, blended so the day never jumps. */
export function colourScript(hour: number): Key {
  const h = ((hour % 24) + 24) % 24;
  const i = Math.max(1, KEYS.findIndex((k) => k.hour > h));
  const a = KEYS[i - 1],
    b = KEYS[i];
  const f = (h - a.hour) / (b.hour - a.hour),
    t = f * f * (3 - 2 * f);
  const out = { hour: h } as Record<string, string | number>;
  for (const key of Object.keys(a) as (keyof Key)[]) {
    if (key === "hour") continue;
    const from = a[key],
      to = b[key];
    out[key] =
      typeof from === "number"
        ? from + ((to as number) - from) * t
        : mixHex(from, to as string, t);
  }
  return out as Key;
}

/** Brightness applied by the finish pass before its tone curve. */
export const EXPOSURE = 1.36;

const tone = (x: number[]) => {
  const light = 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2],
    whole = (1 + light / 9) / (1 + light);
  return x.map((v) => v * whole * 0.45 + ((v * (1 + v / 9)) / (1 + v)) * 0.55);
};

/**
 * Turn a colour as it should look on screen into the light that produces it.
 * The palette above is written in screen colours; this undoes the tone curve.
 */
export function screenColour<C extends { r: number; g: number; b: number }>(c: C): C {
  const want = [c.r, c.g, c.b].map((v) => Math.min(0.985, Math.max(0.0005, v)));
  let x = want.slice();
  for (let i = 0; i < 24; i++) {
    const seen = tone(x);
    x = x.map((v, k) => v * Math.min(3, want[k] / seen[k]));
  }
  c.r = x[0] / EXPOSURE;
  c.g = x[1] / EXPOSURE;
  c.b = x[2] / EXPOSURE;
  return c;
}

/** Storm greys for the sky, dimmed towards night. */
export function stormSky(day: number) {
  return {
    zenith: mixHex("#18224A", "#7C93AE", day),
    sky: mixHex("#283764", "#A3B7C8", day),
    horizon: mixHex("#40557F", "#CBD8DE", day),
  };
}

/** Resolve fog and lights from the colour script and the weather. */
export function atmosphere(c: ClimateLook): Atmosphere {
  const k = colourScript(c.hour);
  const wet = Math.min(1, Math.max(c.rain, c.mist * 0.85, c.cloud * 0.45));
  const storm = stormSky(c.day);
  const night = c.day < 0.22;
  const hemiSky = mixHex(k.hemiSky, storm.horizon, wet * 0.55);
  return {
    background: mixHex(k.sky, storm.sky, wet * 0.7),
    // Far hills fade towards the violet of the cloud shade, so they stand clear of a pale horizon.
    fog: mixHex(mixHex(k.horizon, k.cloudShade, 0.38), storm.horizon, Math.min(1, wet * 1.1)),
    fogNear: 118 - 78 * c.mist - 24 * c.rain,
    fogFar: Math.max(
      640,
      3100 - 980 * c.cloud - 280 * c.rain - 860 * c.mist - 320 * c.snow,
    ),
    sun: mixHex(k.sun, storm.horizon, wet * 0.4),
    sunIntensity: k.sunIntensity * (1 - (night ? 0.35 : 0.62) * c.cloud),
    hemiSky,
    hemiGround: mixHex(k.hemiGround, storm.zenith, wet * 0.35),
    hemiIntensity: k.hemiIntensity + 0.25 * c.cloud,
    fill: k.fill,
    fillIntensity: k.fillIntensity,
    ambient: mixHex(hemiSky, k.sun, 0.2),
    ambientIntensity: k.ambientIntensity,
    window: night ? LOOK.night.lamp : LOOK.afternoon.sun,
    lamp: LOOK.night.lamp,
  };
}
