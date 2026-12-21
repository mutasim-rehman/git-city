import { Color, MathUtils, Vector3 } from "three";

type Front = { cloud: number; rain: number; mist: number; snow: number };
const { smoothstep, lerp } = MathUtils;

// All colors below are converted to linear light before interpolation. The
// dome, water, shadow camera and lit meshes share the same light directions.
// The low-altitude floor keeps long shadows within a single street shadow map.
export function atmosphere(hour: number, { cloud, rain, mist, snow }: Front) {
  const angle = (hour - 12) * Math.PI / 12;
  const altitude = Math.cos(angle);
  const day = smoothstep(altitude, -.18, .36);
  const high = smoothstep(altitude, .09, .87);
  const sun = new Vector3(Math.sin(angle), .31 + .66 * Math.max(0, altitude), -.49).normalize();
  const moon = new Vector3(-Math.sin(angle), .29 + .37 * Math.max(0, -altitude), -.78).normalize();
  const key = moon.clone().lerp(sun, smoothstep(day, .04, .51)).normalize();
  const twilight = (1 - high) * (1 - cloud);
  const horizon = new Color("#f4c999")
    .lerp(new Color("#c2dbec"), high)
    .lerp(new Color("#99aabb"), cloud)
    .lerp(new Color("#bdc9d1"), Math.max(mist, snow))
    .lerp(new Color("#303e59"), 1 - day);
  const keyColor = new Color("#ffae67")
    .lerp(new Color("#fff3dd"), high)
    .lerp(new Color("#eaf4ff"), cloud)
    .lerp(new Color("#a2c3eb"), 1 - day);
  const skylight = new Color("#99c3ea")
    .lerp(new Color("#d1deec"), cloud)
    .lerp(new Color("#91acd1"), 1 - day);
  const bounce = new Color("#988473")
    .lerp(new Color("#c7946f"), twilight)
    .lerp(new Color("#716570"), 1 - day);

  return {
    sun, moon, key, horizon, keyColor, skylight, bounce, day, high,
    night: altitude < -.045,
    direct: lerp(.78, 4.85, day) * (1 - .91 * cloud),
    diffuse: lerp(.83, 1.04 + .48 * cloud, day),
    // A fixed prefiltered probe provides sky fill and glossy reflections.
    // Attenuate its sunlit horizon as the sun sets and the clouds thicken.
    reflection: lerp(.21, .83 - .2 * cloud, day),
    exposure: lerp(1.21, 1 + .055 * twilight, day),
    visibility: Math.max(420, 3200 - 1160 * cloud - 770 * rain - 1770 * mist - 1040 * snow),
  };
}
