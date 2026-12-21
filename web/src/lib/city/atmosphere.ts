import { Color, MathUtils, Vector3 } from "three";

type Front = { cloud: number; rain: number; mist: number; snow: number };
const { smoothstep, lerp, clamp } = MathUtils;

/**
 * NORTHSTAR — Project Canvas Atmospheric & Painterly Color Script
 *
 * Tuned for a hand-painted Japanese animated film aesthetic (Kazuo Oga / Studio Ghibli)
 * with Arcane architectural chiaroscuro:
 *  - Warm creamy-gold sunlight paired with cool, chromatic cerulean/slate/indigo shadows
 *  - Natural muted olive, sage, moss, and ochre landscape tones (never neon)
 *  - Distinct Morning, Afternoon, Sunset, Night, and Rain lighting scripts
 */

function weightPeak(hour: number, center: number, halfWidth: number) {
  let d = Math.abs(hour - center);
  if (d > 12) d = 24 - d;
  return smoothstep(1 - d / halfWidth, 0, 1);
}

export function atmosphere(hour: number, { cloud, rain, mist, snow }: Front) {
  const h = ((hour % 24) + 24) % 24;
  const angle = ((h - 12) * Math.PI) / 12;
  const altitude = Math.cos(angle);
  // Keep golden-hour sunset & early morning luminous and warm before twilight settles
  const day = smoothstep(altitude, -0.18, 0.22);
  const high = smoothstep(altitude, 0.12, 0.84);

  const wMorning = weightPeak(h, 8.4, 3.6) * day;
  const wAfternoon = weightPeak(h, 14.0, 4.0) * day;
  const wSunset = Math.max(weightPeak(h, 17.6, 2.4), weightPeak(h, 5.8, 1.9) * 0.76);
  const wNight = 1 - day;
  const rainMood = clamp(rain * 0.88 + cloud * 0.28 + mist * 0.42, 0, 1);

  const sun = new Vector3(
    Math.sin(angle),
    0.26 + 0.68 * Math.max(0, altitude),
    -0.48,
  ).normalize();
  const moon = new Vector3(
    -Math.sin(angle),
    0.34 + 0.35 * Math.max(0, -altitude),
    -0.74,
  ).normalize();
  const key = moon.clone().lerp(sun, smoothstep(day, 0.05, 0.48)).normalize();
  const twilight = clamp(wSunset * (1 - cloud * 0.62), 0, 1);

  const mixMood = (
    morningHex: string,
    afternoonHex: string,
    sunsetHex: string,
    nightHex: string,
    rainHex: string,
    rainWeight = rainMood,
  ) => {
    const c = new Color(afternoonHex);
    c.lerp(new Color(morningHex), clamp(wMorning / Math.max(0.01, wMorning + wAfternoon), 0, 1));
    c.lerp(new Color(sunsetHex), clamp(wSunset * 0.94, 0, 1));
    c.lerp(new Color(nightHex), clamp(wNight, 0, 1));
    c.lerp(new Color(rainHex), clamp(rainWeight, 0, 0.92));
    return c;
  };

  // Painted 3-stop sky dome palette (Ghibli cerulean zenith -> soft aqua/lavender mid -> warm cream/apricot horizon)
  const skyZenith = mixMood("#417fa6", "#2a6f9e", "#353c6e", "#0e1b2e", "#334858", rainMood * 0.85);
  const skyMid = mixMood("#84b8c9", "#69a9c7", "#ba6e7a", "#1b324c", "#577380", rainMood * 0.88);
  const horizon = mixMood("#e8dfc6", "#e6d8bc", "#f2a36b", "#2a4c61", "#8ba1a3", rainMood * 0.86);
  if (mist > 0.05 || snow > 0.05) {
    horizon.lerp(new Color("#c5d4d4"), Math.max(mist * 0.55, snow * 0.5));
  }

  // Warm sunlight / cool-silver moonlight key
  const keyColor = mixMood("#ffead0", "#ffe2b3", "#ff9b5e", "#87b0cf", "#dfd1b8", rainMood * 0.62);

  // Cool sky hemisphere fill + warm earth bounce (Arcane / Ghibli warm-cool plane contrast)
  const skylight = mixMood("#9ec6d1", "#7db5cf", "#e39586", "#2a4f66", "#7a989c", rainMood * 0.8);
  const bounce = mixMood("#b8916c", "#b5835c", "#9e6678", "#192b42", "#3b4c57", rainMood * 0.78);

  // Cool chromatic shadow fill (cerulean-slate / muted teal / luminous sunset mauve — never muddy dark)
  const shadowTint = mixMood("#3f6873", "#385f70", "#5d568a", "#1d3857", "#344c59", rainMood * 0.82);

  // Soft sunlit rim / edge accent
  const rimColor = mixMood("#fae8be", "#f7dd9e", "#f7a868", "#d9a566", "#dfd0b2", rainMood * 0.55);

  // Multi-band atmospheric perspective (near valley mist -> distant mountain veil)
  const hazeMid = mixMood("#9ac2c9", "#83b2c7", "#c9797d", "#203b54", "#5c7a85", rainMood * 0.86);
  const hazeFar = mixMood("#dfd9c5", "#c8d9de", "#eb9f6e", "#2a4c61", "#889fa1", rainMood * 0.88);

  // Layered painted cumulus clouds
  const cloudBright = mixMood("#faf3e3", "#fff5e0", "#f7b37c", "#3b5673", "#bcc7c7", rainMood * 0.78);
  const cloudShadow = mixMood("#7ba0b3", "#678fa8", "#7c5b87", "#192a42", "#3b4e5c", rainMood * 0.86);

  const direct = lerp(0.88, 3.45, day) * (1 - 0.65 * cloud);
  const diffuse = lerp(1.02, 1.20 + 0.16 * twilight + 0.28 * cloud, day);

  return {
    sun,
    moon,
    key,
    skyZenith,
    skyMid,
    horizon,
    keyColor,
    skylight,
    bounce,
    shadowTint,
    rimColor,
    hazeMid,
    hazeFar,
    cloudBright,
    cloudShadow,
    day,
    high,
    sunsetFactor: twilight,
    rainMood,
    night: altitude < -0.045,
    direct,
    diffuse,
    reflection: lerp(0.22, 0.52 - 0.14 * cloud, day),
    exposure: lerp(1.12, 0.98 + 0.04 * twilight, day),
    visibility: Math.max(
      420,
      2600 - 840 * cloud - 680 * rain - 1450 * mist - 860 * snow,
    ),
  };
}
