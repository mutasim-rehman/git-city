import * as T from "three";

/**
 * Kite Press — Approved color hierarchy & lighting keys (02-ART-BIBLE.md).
 * Immutable adapter: never mutates lib/city/palette.ts or lib/city/artDirection.ts.
 */
export const INK_SWATCHES = {
  contour: ["#171C30", "#343751", "#525276"] as const,
  masonry: ["#983E35", "#CF6449", "#EE9970", "#FFD3AB"] as const,
  joinery: ["#103F4D", "#14777A", "#44ACAF", "#14658A"] as const,
  green: ["#163D37", "#51792E", "#A9B63A"] as const,
  actors: ["#18427C", "#EDAA29", "#FFCD32", "#BF3034"] as const,
  ground: ["#555361", "#857677", "#CA8D79", "#F4BC96"] as const,
  accents: {
    bougainvillea: "#D43B87",
    awningStripe: "#F6BE3B",
    lanternWarm: "#FFAE42",
    shopGlow: "#FFBF56",
    creamPaper: "#FFF0D6",
  },
} as const;

/**
 * Numbered reference patches for INK-03 sRGB calibration chart (must verify
 * unlit patch centers within <= 3 sRGB codes per channel).
 */
export const INK_REFERENCE_PATCHES = [
  { id: 1, label: "Ink Contour", hex: "#171C30" },
  { id: 2, label: "Shadow Violet", hex: "#343751" },
  { id: 3, label: "Brick Deep", hex: "#983E35" },
  { id: 4, label: "Brick Sun", hex: "#CF6449" },
  { id: 5, label: "Plaster Warm", hex: "#EE9970" },
  { id: 6, label: "Coping Pale", hex: "#FFD3AB" },
  { id: 7, label: "Joinery Dark", hex: "#103F4D" },
  { id: 8, label: "Jharokha Teal", hex: "#14777A" },
  { id: 9, label: "Glint Aqua", hex: "#44ACAF" },
  { id: 10, label: "Water Blue", hex: "#14658A" },
  { id: 11, label: "Leaf Shade", hex: "#163D37" },
  { id: 12, label: "Leaf Olive", hex: "#51792E" },
  { id: 13, label: "Leaf Sun", hex: "#A9B63A" },
  { id: 14, label: "Kurta Cobalt", hex: "#18427C" },
  { id: 15, label: "Bag Ochre", hex: "#EDAA29" },
  { id: 16, label: "Coupe Yellow", hex: "#FFCD32" },
  { id: 17, label: "Tail Signal", hex: "#BF3034" },
  { id: 18, label: "Asphalt Cool", hex: "#555361" },
  { id: 19, label: "Paving Salmon", hex: "#CA8D79" },
  { id: 20, label: "Walk Sun", hex: "#F4BC96" },
] as const;

export interface InkLightingKey {
  readonly name: string;
  readonly hour: number;
  readonly skyHorizon: string;
  readonly skyTop: string;
  readonly direct: string;
  readonly ambient: string;
  readonly shadow: string;
  readonly hazeNear: number;
  readonly hazeFar: number;
}

export const INK_TIME_KEYS: readonly InkLightingKey[] = [
  {
    name: "Midnight",
    hour: 0.0,
    skyHorizon: "#364367",
    skyTop: "#101D40",
    direct: "#829BD0",
    ambient: "#54658E",
    shadow: "#191C36",
    hazeNear: 40,
    hazeFar: 1100,
  },
  {
    name: "Morning",
    hour: 7.5,
    skyHorizon: "#FFD9BA",
    skyTop: "#99CBE0",
    direct: "#FFDCA8",
    ambient: "#B0CBE0",
    shadow: "#494661",
    hazeNear: 65,
    hazeFar: 1900,
  },
  {
    name: "Midday",
    hour: 12.0,
    skyHorizon: "#F8DEC2",
    skyTop: "#69B8DA",
    direct: "#FFF0CE",
    ambient: "#B5CCE3",
    shadow: "#484760",
    hazeNear: 100,
    hazeFar: 2400,
  },
  {
    name: "Golden",
    hour: 16.75,
    skyHorizon: "#FFC19B",
    skyTop: "#F5B7A4",
    direct: "#FFCA89",
    ambient: "#A0AECF",
    shadow: "#493956",
    hazeNear: 55,
    hazeFar: 1900,
  },
  {
    name: "Sunset",
    hour: 17.92,
    skyHorizon: "#FF946C",
    skyTop: "#967CA7",
    direct: "#FFA265",
    ambient: "#9995C3",
    shadow: "#483653",
    hazeNear: 45,
    hazeFar: 1500,
  },
  {
    name: "Blue",
    hour: 18.58,
    skyHorizon: "#AA899F",
    skyTop: "#344D83",
    direct: "#D09E96",
    ambient: "#758ABB",
    shadow: "#292B50",
    hazeNear: 45,
    hazeFar: 1300,
  },
] as const;

export const INK_WEATHER_OVERLAYS = {
  rain: {
    skyHorizon: "#8395AC",
    skyTop: "#354766",
    direct: "#B9C6CD",
    ambient: "#839ABB",
    shadow: "#30334E",
    hazeNear: 30,
    hazeFar: 850,
  },
  fog: {
    skyHorizon: "#D6CCBE",
    skyTop: "#A1AFC0",
    direct: "#FFE2C6",
    ambient: "#B1BCCB",
    shadow: "#565776",
    hazeNear: 14,
    hazeFar: 415,
  },
  snow: {
    skyHorizon: "#C8D5E2",
    skyTop: "#6B83A0",
    direct: "#EEF4FA",
    ambient: "#A6B9CE",
    shadow: "#3A435C",
    hazeNear: 36,
    hazeFar: 980,
  },
} as const;

export interface InkWeatherState {
  cloud: number;
  rain: number;
  mist: number;
  snow: number;
}

export interface InkResolvedLighting {
  skyHorizon: T.Color;
  skyTop: T.Color;
  key: T.Color;
  fill: T.Color;
  shade: T.Color;
  haze: T.Color;
  inkPigment: T.Color;
  hazeNear: number;
  hazeFar: number;
  nightWeight: number;
  sunDirWorld: T.Vector3;
  sunIntensity: number;
}

const _cA = new T.Color();
const _cB = new T.Color();
const _cOv = new T.Color();

function luma(c: T.Color): number {
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

function lerpHexLinear(out: T.Color, hexA: string, hexB: string, t: number): T.Color {
  _cA.set(hexA);
  _cB.set(hexB);
  return out.copy(_cA).lerp(_cB, t);
}

/**
 * Blend weather overlay in linear light while preserving night luminance
 * so midnight rain/fog does not brighten into daytime gray (02-ART-BIBLE.md).
 */
function blendOverlayPreserveNight(
  target: T.Color,
  overlayHex: string,
  weight: number,
  nightWeight: number,
) {
  if (weight <= 0.001) return;
  _cOv.set(overlayHex);
  const baseL = Math.max(0.004, luma(target));
  const ovL = Math.max(0.004, luma(_cOv));
  const nightScale = T.MathUtils.lerp(1.0, Math.min(1.0, (baseL * 1.15) / ovL), nightWeight);
  _cOv.multiplyScalar(nightScale);
  target.lerp(_cOv, T.MathUtils.clamp(weight, 0, 1));
}

export function createResolvedLighting(): InkResolvedLighting {
  return {
    skyHorizon: new T.Color(),
    skyTop: new T.Color(),
    key: new T.Color(),
    fill: new T.Color(),
    shade: new T.Color(),
    haze: new T.Color(),
    inkPigment: new T.Color(INK_SWATCHES.contour[0]),
    hazeNear: 55,
    hazeFar: 1900,
    nightWeight: 0,
    sunDirWorld: new T.Vector3(0.55, 0.52, -0.65).normalize(),
    sunIntensity: 1.0,
  };
}

/**
 * Resolve Kite Press lighting for any hour [0, 24) and weather front,
 * interpolating smoothly across midnight into a reusable mutable output object.
 */
export function sampleInkLighting(
  rawHour: number,
  weather: InkWeatherState,
  out: InkResolvedLighting = createResolvedLighting(),
): InkResolvedLighting {
  const hour = ((rawHour % 24) + 24) % 24;
  const keys = INK_TIME_KEYS;

  // Locate bracketing stops with wrap-around across midnight (18.58 -> 24.00/0.00)
  let idxA = keys.length - 1;
  let idxB = 0;
  let span = 24 - keys[idxA].hour;
  let delta = hour >= keys[idxA].hour ? hour - keys[idxA].hour : hour + 24 - keys[idxA].hour;

  for (let i = 0; i < keys.length - 1; i++) {
    if (hour >= keys[i].hour && hour <= keys[i + 1].hour) {
      idxA = i;
      idxB = i + 1;
      span = keys[idxB].hour - keys[idxA].hour;
      delta = hour - keys[idxA].hour;
      break;
    }
  }
  const t = span > 0 ? T.MathUtils.clamp(delta / span, 0, 1) : 0;
  const a = keys[idxA];
  const b = keys[idxB];

  lerpHexLinear(out.skyHorizon, a.skyHorizon, b.skyHorizon, t);
  lerpHexLinear(out.skyTop, a.skyTop, b.skyTop, t);
  lerpHexLinear(out.key, a.direct, b.direct, t);
  lerpHexLinear(out.fill, a.ambient, b.ambient, t);
  lerpHexLinear(out.shade, a.shadow, b.shadow, t);
  out.hazeNear = T.MathUtils.lerp(a.hazeNear, b.hazeNear, t);
  out.hazeFar = T.MathUtils.lerp(a.hazeFar, b.hazeFar, t);

  // Night weight from sun elevation matching Climate.tsx
  const sunCos = Math.cos(((hour - 12) * Math.PI) / 12);
  const day = T.MathUtils.smoothstep(sunCos, -0.18, 0.36);
  const high = T.MathUtils.smoothstep(sunCos, 0.14, 0.85);
  out.nightWeight = 1 - day;

  // Cloud uses half fog hue shift and no puddles
  const cloudShift = weather.cloud * (1 - Math.max(weather.rain, weather.mist)) * 0.5;
  if (cloudShift > 0.005) {
    blendOverlayPreserveNight(out.skyHorizon, INK_WEATHER_OVERLAYS.fog.skyHorizon, cloudShift, out.nightWeight);
    blendOverlayPreserveNight(out.skyTop, INK_WEATHER_OVERLAYS.fog.skyTop, cloudShift, out.nightWeight);
    blendOverlayPreserveNight(out.key, INK_WEATHER_OVERLAYS.fog.direct, cloudShift * 0.65, out.nightWeight);
    blendOverlayPreserveNight(out.fill, INK_WEATHER_OVERLAYS.fog.ambient, cloudShift * 0.75, out.nightWeight);
    blendOverlayPreserveNight(out.shade, INK_WEATHER_OVERLAYS.fog.shadow, cloudShift * 0.65, out.nightWeight);
  }

  if (weather.rain > 0.005) {
    const r = weather.rain;
    blendOverlayPreserveNight(out.skyHorizon, INK_WEATHER_OVERLAYS.rain.skyHorizon, r * 0.88, out.nightWeight);
    blendOverlayPreserveNight(out.skyTop, INK_WEATHER_OVERLAYS.rain.skyTop, r * 0.88, out.nightWeight);
    blendOverlayPreserveNight(out.key, INK_WEATHER_OVERLAYS.rain.direct, r * 0.85, out.nightWeight);
    blendOverlayPreserveNight(out.fill, INK_WEATHER_OVERLAYS.rain.ambient, r * 0.85, out.nightWeight);
    blendOverlayPreserveNight(out.shade, INK_WEATHER_OVERLAYS.rain.shadow, r * 0.85, out.nightWeight);
    out.hazeNear = T.MathUtils.lerp(out.hazeNear, INK_WEATHER_OVERLAYS.rain.hazeNear, r);
    out.hazeFar = T.MathUtils.lerp(out.hazeFar, INK_WEATHER_OVERLAYS.rain.hazeFar, r);
  }

  if (weather.mist > 0.005) {
    const m = weather.mist;
    blendOverlayPreserveNight(out.skyHorizon, INK_WEATHER_OVERLAYS.fog.skyHorizon, m * 0.92, out.nightWeight);
    blendOverlayPreserveNight(out.skyTop, INK_WEATHER_OVERLAYS.fog.skyTop, m * 0.92, out.nightWeight);
    blendOverlayPreserveNight(out.key, INK_WEATHER_OVERLAYS.fog.direct, m * 0.75, out.nightWeight);
    blendOverlayPreserveNight(out.fill, INK_WEATHER_OVERLAYS.fog.ambient, m * 0.85, out.nightWeight);
    blendOverlayPreserveNight(out.shade, INK_WEATHER_OVERLAYS.fog.shadow, m * 0.85, out.nightWeight);
    out.hazeNear = T.MathUtils.lerp(out.hazeNear, INK_WEATHER_OVERLAYS.fog.hazeNear, m);
    out.hazeFar = T.MathUtils.lerp(out.hazeFar, INK_WEATHER_OVERLAYS.fog.hazeFar, m);
  }

  if (weather.snow > 0.005) {
    const s = weather.snow;
    blendOverlayPreserveNight(out.skyHorizon, INK_WEATHER_OVERLAYS.snow.skyHorizon, s * 0.82, out.nightWeight);
    blendOverlayPreserveNight(out.skyTop, INK_WEATHER_OVERLAYS.snow.skyTop, s * 0.82, out.nightWeight);
    blendOverlayPreserveNight(out.key, INK_WEATHER_OVERLAYS.snow.direct, s * 0.78, out.nightWeight);
    blendOverlayPreserveNight(out.fill, INK_WEATHER_OVERLAYS.snow.ambient, s * 0.82, out.nightWeight);
    blendOverlayPreserveNight(out.shade, INK_WEATHER_OVERLAYS.snow.shadow, s * 0.78, out.nightWeight);
    out.hazeNear = T.MathUtils.lerp(out.hazeNear, INK_WEATHER_OVERLAYS.snow.hazeNear, s);
    out.hazeFar = T.MathUtils.lerp(out.hazeFar, INK_WEATHER_OVERLAYS.snow.hazeFar, s);
  }

  // Horizon-matched distant haze
  out.haze.copy(out.skyHorizon);

  // Ink pigment deepens slightly at midnight while remaining deep indigo (#171C30)
  out.inkPigment.set(INK_SWATCHES.contour[0]);
  if (out.nightWeight > 0.5) {
    out.inkPigment.multiplyScalar(T.MathUtils.lerp(1.0, 0.72, (out.nightWeight - 0.5) * 2));
  }

  // Sun vector matches AvenueSun / Climate.tsx geometry so shadows align with control
  out.sunDirWorld
    .set(
      570 * Math.sin(((hour - 12) * Math.PI) / 12),
      245 + 445 * high,
      -280,
    )
    .normalize();
  out.sunIntensity = T.MathUtils.lerp(1.0, 0.35, out.nightWeight) * (1 - 0.45 * weather.cloud);
  return out;
}

/** Convert weather index (0..4 matching Climate.tsx) to normalized weights. */
export function weatherStateFromIndex(skyIndex: number): InkWeatherState {
  switch (skyIndex) {
    case 1:
      return { cloud: 0.58, rain: 0, mist: 0, snow: 0 };
    case 2:
      return { cloud: 0.83, rain: 0, mist: 1, snow: 0 };
    case 3:
      return { cloud: 1, rain: 1, mist: 0, snow: 0 };
    case 4:
      return { cloud: 0.94, rain: 0, mist: 0, snow: 1 };
    case 0:
    default:
      return { cloud: 0, rain: 0, mist: 0, snow: 0 };
  }
}

export function weatherStateFromClimate(front: {
  cloud: number;
  rain: number;
  mist: number;
  snow: number;
}): InkWeatherState {
  return {
    cloud: front.cloud,
    rain: front.rain,
    mist: front.mist,
    snow: front.snow,
  };
}

function hexOf(c: T.Color): string {
  return `#${c.getHexString()}`;
}

/**
 * Preview-only atmosphere derived from the six time keys. Never mutates
 * lib/city/artDirection.ts. Altitude haze is applied by the caller.
 */
export function inkSliceLook(hour: number, weather: InkWeatherState) {
  const lit = sampleInkLighting(hour, weather);
  const night = lit.nightWeight;
  return {
    background: hexOf(lit.skyHorizon),
    fog: hexOf(lit.haze),
    fogNear: lit.hazeNear,
    fogFar: lit.hazeFar,
    sun: hexOf(lit.key),
    sunIntensity:
      T.MathUtils.lerp(1.15 + (1 - night) * 3.15, 1.08, night) *
      (1 - 0.42 * weather.cloud),
    hemiSky: hexOf(lit.fill),
    hemiGround: hexOf(lit.shade),
    hemiIntensity: T.MathUtils.lerp(0.7, 0.78, night) + 0.08 * weather.cloud,
    fill: hexOf(lit.fill),
    fillIntensity: T.MathUtils.lerp(0.3, 0.4, night),
    ambient: hexOf(lit.fill),
    ambientIntensity: T.MathUtils.lerp(0.24, 0.44, night),
    window: "#FFBF56",
    lamp: "#FFAE42",
    nightWeight: night,
    skyHorizon: hexOf(lit.skyHorizon),
    skyTop: hexOf(lit.skyTop),
    sunDirWorld: lit.sunDirWorld.clone(),
  };
}

/** Stable per-address 0..1 phase so powered windows do not flicker with hour. */
export function stableAddressPhase(x: number, z: number): number {
  const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return n - Math.floor(n);
}
