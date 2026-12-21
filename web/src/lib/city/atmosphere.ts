import { Color, MathUtils, Vector3 } from "three";

type Front = { cloud: number; rain: number; mist: number; snow: number };
const { smoothstep, lerp, clamp } = MathUtils;

/**
 * NORTHSTAR — Project Canvas Atmospheric & Artistic Lighting Palettes
 *
 * Calibrated directly to the five artistic mood swatches:
 *  - Morning (peaceful & fresh):   #BCDDE0  #F6DCA3  #91B86C  #497D69  #C18C61
 *  - Afternoon (warm & vibrant):   #75B9DA  #F3CF83  #83AD52  #347D65  #BF7051
 *  - Sunset (cinematic Firewatch): #F4B477  #D77C75  #89658F  #465D83  #273C58
 *  - Night (mysterious & alive):   #14243D  #263E59  #346A78  #E9AD65  #E8D5A5
 *  - Rain (atmospheric):           #344C5C  #587F85  #86A9A7  #CF9764  #E9D4AD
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
  const day = smoothstep(altitude, -0.16, 0.34);
  const high = smoothstep(altitude, 0.12, 0.84);

  // Smooth mood weights across the 24-hour cycle
  const wMorning = weightPeak(h, 8.0, 3.6) * day;
  const wAfternoon = weightPeak(h, 13.5, 4.0) * day;
  const wSunset = Math.max(weightPeak(h, 17.6, 2.5), weightPeak(h, 5.7, 1.8) * 0.72);
  const wNight = 1 - day;
  const rainMood = clamp(rain * 0.88 + cloud * 0.28 + mist * 0.42, 0, 1);

  const sun = new Vector3(
    Math.sin(angle),
    0.29 + 0.66 * Math.max(0, altitude),
    -0.49,
  ).normalize();
  const moon = new Vector3(
    -Math.sin(angle),
    0.32 + 0.36 * Math.max(0, -altitude),
    -0.76,
  ).normalize();
  const key = moon.clone().lerp(sun, smoothstep(day, 0.05, 0.5)).normalize();
  const twilight = clamp(wSunset * (1 - cloud * 0.65), 0, 1);

  // Helper to blend colors across Morning -> Afternoon -> Sunset -> Night -> Rain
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
    c.lerp(new Color(sunsetHex), clamp(wSunset * 0.92, 0, 1));
    c.lerp(new Color(nightHex), clamp(wNight, 0, 1));
    c.lerp(new Color(rainHex), clamp(rainWeight, 0, 0.92));
    return c;
  };

  // Sky dome 3-stop illustrated gradient (matching Image 6 teal-peach daylight, Image 3 coral-violet sunset, Image 1 indigo night!)
  const skyZenith = mixMood("#2aa3b8", "#1d8fb5", "#3d467a", "#112238", "#2d4557", rainMood * 0.85);
  const skyMid = mixMood("#72cbd1", "#58bed4", "#c96f85", "#1f3a54", "#4f7782", rainMood * 0.88);
  const horizon = mixMood("#f2e5be", "#f5d9a4", "#f8a866", "#2c5b6e", "#7ea4a6", rainMood * 0.86);
  if (mist > 0.05 || snow > 0.05) {
    horizon.lerp(new Color("#b8d4d4"), Math.max(mist * 0.55, snow * 0.5));
  }

  // Key sunlight / moonlight color
  const keyColor = mixMood("#ffebc2", "#ffe0a3", "#ff9e5c", "#7eb2d1", "#e6d2ad", rainMood * 0.62);

  // Artistic hemisphere fill (luminous teal/sky fill + warm ground bounce)
  const skylight = mixMood("#9cd9de", "#6bc5de", "#e0847d", "#2c5f73", "#7fa8a8", rainMood * 0.8);
  const bounce = mixMood("#d49b6a", "#c97c57", "#8a5a8c", "#1d3552", "#344f5e", rainMood * 0.78);

  // Colored shadows (vibrant teal-spruce / violet-indigo shadows — NEVER muddy grey!)
  const shadowTint = mixMood("#2f7368", "#296970", "#4b4b8a", "#1b3a59", "#2e4b5c", rainMood * 0.82);

  // Silhouette rim light tint
  const rimColor = mixMood("#fff0c4", "#ffe39c", "#ffb26b", "#f0b465", "#ecd6ad", rainMood * 0.55);

  // Layered Firewatch / Pathless atmospheric perspective bands
  const hazeMid = mixMood("#78c5c8", "#65b5c9", "#d97b7e", "#20405c", "#4d7882", rainMood * 0.86);
  const hazeFar = mixMood("#e8dfbe", "#b5dce0", "#f6a96c", "#2d5d70", "#7ea4a6", rainMood * 0.88);

  // Bold Ghibli billowing cloud crests (crisp sunlit peach-cream -> lavender-blue underbellies, Image 6!)
  const cloudBright = mixMood("#fff7e0", "#fff4d9", "#ffb87a", "#3d5e7d", "#b5c9c9", rainMood * 0.78);
  const cloudShadow = mixMood("#69a6b5", "#5192b5", "#8a6296", "#182c47", "#314959", rainMood * 0.86);

  // Keep night readable through luminous colored ambient + warm streetlights/windows
  const direct = lerp(0.95, 3.85, day) * (1 - 0.68 * cloud);
  const diffuse = lerp(1.02, 1.18 + 0.34 * cloud, day);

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
    // Simplified environment reflection intensity for stylized materials
    reflection: lerp(0.28, 0.68 - 0.16 * cloud, day),
    exposure: lerp(1.16, 1.03 + 0.05 * twilight, day),
    visibility: Math.max(
      460,
      3050 - 980 * cloud - 760 * rain - 1650 * mist - 950 * snow,
    ),
  };
}
