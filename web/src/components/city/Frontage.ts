import type { CityId } from "../../lib/types";
import type { Shape } from "./blocks";

// All dimensions in local shop coordinates. The pavement is +Z.
// The worker writes these parts to its existing shape and colour batches.
type Place = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tint: string,
  kind?: Shape,
  pitch?: number,
  roll?: number,
) => void;

export const markets = {
  islamabad: ["MARGALLA", "SAIDPUR", "KOHSAAR", "DAMAN"],
  lahore: ["GULBERG", "ANARKALI", "RAVI", "HEERA"],
  karachi: ["CLIFTON", "SADDAR", "KORANGI", "KEAMARI"],
};
export function shopPaint(city: CityId, venue: number, brand: string) {
  if (venue !== 1 || city === "lahore") return brand;
  return city === "karachi" ? "#176366" : "#375150";
}
export const trades = [
  "FLOWERS",
  "MITHAI",
  "KULFI",
  "CHAI",
  "MEHFIL",
  "HOTEL",
  "KARAHI",
  "CINEMA",
  "NAAN",
  "KITAAB",
  "DHABA",
  "TANDOOR",
  "FRUIT",
  "RECORDS",
  "QAHWA",
  "STUDIO",
  "FISH",
  "HOTEL",
  "BIRYANI",
  "BAZAAR",
  "ARCADE",
  "OPTICS",
  "MUSIC",
  "KEBABS",
  "MOTORS",
  "SUPPLY",
  "COFFEE",
  "RADIO",
];

export function streetHouse(
  city: CityId,
  seed: number,
  levels: number,
  night: boolean,
  put: Place,
) {
  const old = city === "lahore",
    port = city === "karachi";
  const wall = old
    ? ["#aa5436", "#c47b52", "#99412f"]
    : port
      ? ["#ceb47d", "#dfa771", "#c69769"]
      : ["#d5c39e", "#b8bdae", "#e8d9c7"];
  const stone = old ? "#f2c99b" : port ? "#ffdfac" : "#f1eee0";
  const paint = old ? "#255851" : port ? "#167278" : "#415e65",
    wood = old ? "#663625" : "#425457";
  const top = 6.5 + levels * 4.4;
  put(0, (top + 6.5) / 2, -3, 19, top - 6.5, 6, wall[seed % 3]);
  // A masonry plinth, coloured tile band and shadow gap cap the shop sign.
  put(0, 6.63, -2.43, 19.5, 0.28, 8.3, wood);
  put(0, 6.85, 0.14, 19, 0.22, 0.35, paint);
  const bays = old ? 5 : port ? 4 : 3;
  const pitch = 17.7 / bays;
  for (let l = 0; l < levels; l++) {
    const y = 8.72 + 4.4 * l;
    put(0, y - 1.89, -2.85, 19.22, 0.23, 6.61, stone);
    for (const side of [-1, 1]) {
      // End bays face traffic approaching the intersection.
      put(side * 9.53, y, -3, 0.21, 3.05, 3.5, wood);
      for (const col of [-1, 1]) {
        put(
          side * 9.68,
          y,
          -3 + col * 0.82,
          0.12,
          2.72,
          1.44,
          night && l % 2 === 0 ? "#edab6e" : "#284251",
          night && l % 2 === 0 ? "bulb" : "stone",
        );
        put(side * 9.79, y, -3 + col * 1.99, 0.27, 2.96, 0.66, paint);
        for (let n = -3; n <= 3; n++)
          put(
            side * 9.98,
            y + n * 0.36,
            -3 + col * 1.99,
            0.15,
            0.095,
            0.62,
            wood,
          );
      }
      put(side * 9.91, y - 1.56, -3, 1.05, 0.23, 4.92, stone);
      put(side * 9.96, y + 1.59, -3, 1.28, 0.18, 5, stone);

      if ((seed + l) % 2 === 0) {
        put(side * 10, y - 1.2, -3, 0.62, 0.57, 3.32, wood);
        for (let n = -3; n <= 3; n++) {
          put(
            side * 10.14,
            y - 0.89,
            -3 + n * 0.44,
            0.81,
            0.48 + 0.23 * Math.cos(n * 5),
            0.78,
            n % 2 ? "#37735a" : "#749038",
            "ball",
          );
          put(
            side * 10.5,
            y - 0.86,
            -3 + n * 0.44,
            0.36,
            0.37,
            0.38,
            n % 2 ? "#dc4875" : "#ff8d99",
            "ball",
          );
        }
      }
    }
    for (let j = 0; j < bays; j++) {
      const u = pitch * (j - (bays - 1) / 2);
      const lit = night && (l * 7 + j * 3 + seed) % 5 < 3;
      const w = pitch * (old ? 0.67 : 0.77),
        project = old && (j + seed) % 3 === 1;
      const z = project ? 1.1 : 0.19;
      if (project) put(u, y, 0.45, w + 0.36, 3.37, 1.14, wood);
      put(u, y, z, w + 0.21, 3.14, 0.21, wood);
      put(
        u,
        y,
        z + 0.12,
        w,
        2.92,
        0.08,
        lit ? (j % 2 ? "#febb76" : "#e2985b") : "#233e49",
        lit ? "bulb" : "stone",
      );
      put(u, y, z + 0.21, 0.1, 2.94, 0.13, paint);
      for (const s of [-1, 1])
        put(u + s * (w / 2 + 0.11), y, z + 0.18, 0.23, 3.23, 0.67, stone);
      put(u, y - 1.56, z + 0.19, w + 0.71, 0.23, 0.92, stone);
      put(u, y + 1.58, z + 0.28, w + 0.72, 0.21, 1.24, stone);
      if (old) {
        put(u, y + 0.83, z + 0.33, w + 0.09, 1.37, 0.36, stone, "arch");
        put(u, y - 1.04, z + 0.46, w + 0.13, 0.86, 0.16, paint, "screen");
        if (project)
          for (const s of [-1, 1])
            put(
              u + s * 0.91,
              y - 1.88,
              0.72,
              0.23,
              0.24,
              1.65,
              wood,
              "stone",
              -0.49,
            );
      } else if (port) {
        for (let k = 0; k < 5; k++)
          put(
            u,
            y + 1.28 - k * 0.18,
            z + 0.3,
            w,
            0.083,
            0.43,
            paint,
            "stone",
            0.28,
          );
        put(u, y - 1.65, 1.06, pitch + 0.01, 0.23, 2.25, stone);
        put(u, y - 1, 2.11, pitch, 1.1, 0.18, paint, "screen");
        put(u + pitch * 0.46, y, 1.9, 0.26, 4.2, 0.44, stone);
      } else {
        for (const side of [-1, 1])
          put(u + side * w * 0.3, y, z + 0.23, 0.083, 2.97, 0.13, wood);
        const end = (j + seed) % 2 ? 1 : -1;
        for (let k = 0; k < 5; k++)
          put(
            u + end * (w * 0.5 - 0.19 - k * 0.26),
            y,
            0.84,
            0.13,
            3.22,
            1.01,
            "#96643e",
          );
        put(u, y + 1.77, 0.88, pitch, 0.21, 2.49, stone);
      }
    }
  }
  // Roof terrace and offset stair head. Tank sits on its own slab.
  put(0, top, -2.58, 19.87, 0.34, 7.94, stone);
  put(0, top + 0.68, 0.25, 19, 1.03, 0.25, old ? wall[seed % 3] : stone);
  put(0, top + 1.25, 0.25, 19.3, 0.14, 0.42, paint);
  const end = seed % 2 ? 1 : -1;
  put(end * 5.5, top + 1.64, -3, 4.81, 3.1, 4.15, wall[seed % 3]);
  put(end * 5.5, top + 3.27, -3, 5.4, 0.23, 4.86, stone);
  put(-end * 5, top + 0.48, -3, 3.54, 0.77, 3.53, wood);
  put(-end * 5, top + 2, -3, 2.62, 2.39, 2.62, "#394550", "pole");
  for (const h of [1.14, 2.7, 3.19])
    put(-end * 5, top + h, -3, 2.73, 0.12, 2.73, paint, "pole");
  if (old)
    for (let n = -5; n <= 5; n++) {
      put(n * 1.78, top + 1.58, 0.24, 0.44, 0.63, 0.42, stone);
      put(n * 1.78, top + 1.98, 0.24, 0.52, 0.29, 0.56, stone, "canopy");
    }
}

// Keep the pavement free beneath the canopy. Vary the supporting joinery
// with the construction, including when the upper floors are off screen.
export function storefrontShade(
  city: CityId,
  put: Place,
  side: number,
  paint: string,
) {
  const timber = "#633622";
  if (city === "lahore") {
    for (let j = 0; j < 3; j++) {
      const x = side * (3.02 + j * 2.39);
      put(x, 3.83, 3.58, 2.39, 1.05, 0.17, timber, "arch");
      put(x, 4.39, 3.58, 2.39, 0.11, 0.23, "#e7ad54");
      put(x, 3.39, 3.58, 0.055, 0.73, 0.055, timber, "pole");
      put(x, 2.98, 3.58, 0.31, 0.48, 0.31, "#ffbd6b", "bulb");
      for (const h of [2.74, 3.21])
        put(x, h, 3.58, 0.37, 0.08, 0.37, timber, "pole");
    }
  } else if (city === "karachi") {
    for (let j = 0; j < 6; j++)
      put(
        side * 5.31,
        3.58 + j * 0.14,
        3.64 - j * 0.37,
        7.56,
        0.13,
        0.36,
        j % 2 ? paint : "#eee2b8",
        "stone",
        0.21,
      );
    for (const x of [2, 5.3, 8.6])
      put(x * side, 3.94, 2.55, 0.11, 0.105, 2.51, "#39474b", "stone", 0.35);
  } else {
    for (let j = 0; j < 12; j++)
      put(side * (2.05 + j * 0.59), 4.22, 2.43, 0.13, 0.21, 2.56, timber);
    put(side * 5.3, 4.21, 3.71, 7.31, 0.27, 0.17, "#e4d7bc");
  }
}
