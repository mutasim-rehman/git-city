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

function band(hour: number) {
  if (hour >= 5.4 && hour < 10.2) return "morning" as const;
  if (hour >= 10.2 && hour < 16.1) return "afternoon" as const;
  if (hour >= 16.1 && hour < 19.4) return "sunset" as const;
  return "night" as const;
}

/** Resolve sky, fog, and lights from the exact look palettes. */
export function atmosphere(c: ClimateLook): Atmosphere {
  const wet = Math.max(c.rain, c.mist * 0.85, c.cloud * 0.45);
  const phase = band(c.hour);
  let fog: string;
  let sun: string;
  let hemiSky: string;
  let hemiGround: string;
  let fill: string;
  let background: string;

  if (phase === "morning") {
    fog = mixHex(LOOK.morning.sky, LOOK.morning.sun, 0.28);
    sun = LOOK.morning.sun;
    hemiSky = LOOK.morning.sky;
    hemiGround = LOOK.morning.shade;
    fill = LOOK.morning.leaf;
    background = LOOK.morning.sky;
  } else if (phase === "afternoon") {
    fog = mixHex(LOOK.afternoon.sky, LOOK.afternoon.sun, 0.18);
    sun = LOOK.afternoon.sun;
    hemiSky = LOOK.afternoon.sky;
    hemiGround = LOOK.afternoon.shade;
    fill = LOOK.afternoon.leaf;
    background = LOOK.afternoon.sky;
  } else if (phase === "sunset") {
    fog = mixHex(LOOK.sunset.sky, LOOK.sunset.coral, 0.35);
    sun = LOOK.sunset.sky;
    hemiSky = LOOK.sunset.coral;
    hemiGround = LOOK.sunset.dusk;
    fill = LOOK.sunset.violet;
    background = LOOK.sunset.ridge;
  } else {
    fog = mixHex(LOOK.night.navy, LOOK.night.teal, 0.38);
    sun = LOOK.night.cream;
    hemiSky = LOOK.night.teal;
    hemiGround = LOOK.night.navy;
    fill = LOOK.night.slate;
    background = LOOK.night.navy;
  }

  if (wet > 0.18) {
    fog = mixHex(fog, LOOK.rain.haze, Math.min(1, wet));
    sun = mixHex(sun, LOOK.rain.warm, wet * 0.45);
    hemiSky = mixHex(hemiSky, LOOK.rain.mist, wet * 0.7);
    hemiGround = mixHex(hemiGround, LOOK.rain.storm, wet * 0.55);
    background = mixHex(background, LOOK.rain.storm, wet * 0.65);
    fill = mixHex(fill, LOOK.rain.mist, wet * 0.5);
  }

  const night = phase === "night" || c.day < 0.22;
  return {
    background,
    fog,
    fogNear: 118 - 78 * c.mist - 24 * c.rain,
    fogFar: Math.max(
      640,
      3100 - 980 * c.cloud - 280 * c.rain - 860 * c.mist - 320 * c.snow,
    ),
    sun,
    sunIntensity: night
      ? 1.05 * (1 - 0.35 * c.cloud)
      : (1.15 + c.day * 3.35) * (1 - 0.62 * c.cloud),
    hemiSky,
    hemiGround,
    hemiIntensity: night ? 0.78 + 0.12 * c.cloud : 0.62 + c.day * 0.38,
    fill,
    fillIntensity: night ? 0.42 : 0.28 + 0.18 * (1 - c.high),
    ambient: night ? LOOK.night.slate : mixHex(hemiSky, sun, 0.35),
    ambientIntensity: night ? 0.46 : 0.22 + 0.12 * c.day,
    window: night ? LOOK.night.lamp : LOOK.afternoon.sun,
    lamp: LOOK.night.lamp,
  };
}