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

  // Sky dome 3-stop illustrated gradient
  const skyZenith = mixMood("#6ea8c9", "#3f89bd", "#465D83", "#14243D", "#344C5C", rainMood * 0.85);
  const skyMid = mixMood("#9ecbd6", "#75B9DA", "#89658F", "#263E59", "#587F85", rainMood * 0.88);
  const horizon = mixMood("#BCDDE0", "#c9e2ec", "#F4B477", "#346A78", "#86A9A7", rainMood * 0.86);
  if (mist > 0.05 || snow > 0.05) {
    horizon.lerp(new Color("#b8ced0"), Math.max(mist * 0.55, snow * 0.5));
  }

  // Key sunlight / moonlight color
  const keyColor = mixMood("#F6DCA3", "#F3CF83", "#F4B477", "#8cb5cf", "#E9D4AD", rainMood * 0.65);

  // Artistic hemisphere fill (warm sky bounce + rich chromatic ground bounce)
  const skylight = mixMood("#BCDDE0", "#75B9DA", "#D77C75", "#346A78", "#86A9A7", rainMood * 0.82);
  const bounce = mixMood("#C18C61", "#BF7051", "#89658F", "#263E59", "#344C5C", rainMood * 0.8);

  // Colored shadows (Firewatch / Arcane chromatic shadow tint — NEVER black or flat grey!)
  const shadowTint = mixMood("#497D69", "#347D65", "#465D83", "#1e3a56", "#344C5C", rainMood * 0.82);

  // Silhouette rim light tint
  const rimColor = mixMood("#F6DCA3", "#F3CF83", "#F4B477", "#E9AD65", "#E9D4AD", rainMood * 0.6);

  // Layered Firewatch atmospheric perspective bands (mid-ground tint -> distant silhouette haze)
  const hazeMid = mixMood("#9cc4cb", "#89b7ce", "#D77C75", "#263E59", "#587F85", rainMood * 0.88);
  const hazeFar = mixMood("#BCDDE0", "#a6cee0", "#F4B477", "#346A78", "#86A9A7", rainMood * 0.9);

  // Ghibli billowing cloud sunlit crest & painted underbelly colors
  const cloudBright = mixMood("#fcf4df", "#fff6e1", "#F4B477", "#426380", "#b8cccb", rainMood * 0.78);
  const cloudShadow = mixMood("#7ba8b5", "#5a8eb2", "#89658F", "#1b2e4a", "#344C5C", rainMood * 0.88);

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
