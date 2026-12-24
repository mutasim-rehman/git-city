/** The garages as solids: the house on the street and the big room you choose a car in. */
import * as T from "three";
import { BAY, DRIVE, HOUSE, PLOT, type Garage, type GarageView } from "@/lib/city/garages";
import { Kit } from "./shapeKit";

const { PI, sin, cos, abs, floor } = Math;
const INK = "#3a3a55",
  STEEL = "#b9c3cc",
  DARK = "#4b5468",
  WOOD = "#b98256",
  RUBBER = "#3c4052",
  LAMP = "#fff0b8";
const MIXED = ["#e8806c", "#6fb7d6", "#f4b84a", "#79a37c", "#a88bd0", "#f29bb0"];

function tyres(k: Kit, x: number, y: number, z: number, n: number, s = 1.15) {
  for (let i = 0; i < n; i++) {
    k.ring([x + 0.05 * sin(i * 7), y + (0.17 + i * 0.32) * s, z + 0.05 * cos(i * 5)], [1.15 * s, 1.15 * s, 1.15 * s], RUBBER);
    k.tube([x, y + (0.17 + i * 0.32) * s, z], [0.5 * s, 0.1, 0.5 * s], i === n - 1 ? "#8b95a5" : RUBBER);
  }
}
function drum(k: Kit, x: number, z: number, color: string, y = 0) {
  k.tube([x, y + 0.75, z], [1, 1.5, 1], color);
  for (const h of [0.4, 0.95, 1.46]) k.tube([x, y + h, z], [1.08, 0.08, 1.08], "#fff5e2");
}
function cone(k: Kit, x: number, z: number) {
  k.box([x, 0.05, z], [0.62, 0.1, 0.62], "#f07c4f");
  k.cone([x, 0.5, z], [0.46, 0.86, 0.46], "#f58a55");
  k.tube([x, 0.5, z], [0.27, 0.14, 0.27], "#fff5e2");
}
function chest(k: Kit, x: number, z: number, yaw: number, color: string) {
  k.at(x, 0, z, yaw, () => {
    k.box([0, 0.95, 0], [2, 1.5, 0.9], color);
    k.box([0, 1.76, 0], [2.1, 0.12, 1], "#5b6377");
    for (let i = 0; i < 4; i++) {
      k.box([0, 0.42 + i * 0.36, 0.47], [1.84, 0.29, 0.05], i % 2 ? "#ee8f7c" : "#f29d8b");
      k.box([0, 0.5 + i * 0.36, 0.52], [1.3, 0.05, 0.05], "#fff5e2");
    }
    for (const s of [-0.8, 0.8]) k.tube([s, 0.12, 0], [0.24, 0.24, 0.7], RUBBER);
  });
}
/** Spanners, hammers and screwdrivers hung on a board. */
export function toolboard(k: Kit, width: number, y: number) {
  k.box([0, y, 0], [width, 2, 0.08], "#e9cfa4");
  k.box([0, y + 1.04, 0.02], [width + 0.16, 0.1, 0.14], WOOD);
  k.box([0, y - 1.04, 0.02], [width + 0.16, 0.1, 0.14], WOOD);
  const n = floor(width / 0.42);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * 0.42,
      top = y + 0.55,
      long = 0.5 + 0.45 * abs(sin(i * 1.7));
    if (i % 4 === 3) {
      k.box([x, top + 0.1, 0.1], [0.34, 0.16, 0.12], DARK);
      k.box([x, top - 0.4, 0.1], [0.08, 0.9, 0.08], WOOD);
    } else if (i % 4 === 1) {
      k.box([x, top - 0.02, 0.1], [0.11, 0.42, 0.11], MIXED[i % 6]);
      k.box([x, top - 0.5, 0.1], [0.05, 0.6, 0.05], STEEL);
    } else {
      k.box([x, top - long / 2, 0.1], [0.08, long, 0.05], STEEL);
      k.box([x, top + 0.06, 0.1], [0.2, 0.17, 0.06], STEEL);
      k.box([x, top - long, 0.1], [0.17, 0.15, 0.06], STEEL);
    }
    if (i % 3 === 0) k.box([x, y - 0.68, 0.16], [0.36, 0.26, 0.28], MIXED[(i / 3) % 6]);
  }
}
export function bench(k: Kit, width: number) {
  k.box([0, 1.28, 0], [width, 0.14, 1.2], WOOD);
  k.box([0, 0.36, 0.05], [width - 0.3, 0.1, 1], "#a06f4a");
  for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) k.box([(s * (width - 0.3)) / 2, 0.62, z], [0.16, 1.24, 0.16], "#a06f4a");
  k.box([-width * 0.3, 1.52, 0.1], [0.5, 0.34, 0.34], "#5fa07b");
  k.box([-width * 0.3, 1.72, 0.1], [0.16, 0.1, 0.7], STEEL);
  // Radio, jars, paint tins and a mug.
  k.box([width * 0.32, 1.62, -0.1], [0.9, 0.54, 0.36], "#e8806c");
  k.tube([width * 0.32 - 0.22, 1.62, 0.1], [0.34, 0.06, 0.34], "#fff5e2", [PI / 2, 0, 0]);
  k.box([width * 0.32 + 0.2, 1.7, 0.09], [0.32, 0.14, 0.04], "#ffe7a3");
  k.box([width * 0.32 + 0.4, 2.1, -0.15], [0.03, 0.9, 0.03], STEEL, [0, 0, -0.4]);
  for (let i = 0; i < 4; i++) k.tube([-0.5 + i * 0.36, 1.52, -0.3], [0.28, 0.34, 0.28], MIXED[(i + 2) % 6]);
  k.tube([0.7, 1.45, 0.3], [0.2, 0.22, 0.2], "#fff8ee");
  for (let i = 0; i < 3; i++) k.box([-width * 0.2 + i * width * 0.22, 0.62, 0.1], [width * 0.16, 0.42, 0.7], ["#c98f6d", "#7fb2c8", "#d9b45c"][i]);
}
export function hangingLamp(k: Kit, glow: Kit, x: number, y: number, z: number, drop: number, color: string, s = 1) {
  k.tube([x, y - drop / 2, z], [0.04, drop, 0.04], INK);
  k.cone([x, y - drop - 0.1 * s, z], [1.15 * s, 0.56 * s, 1.15 * s], color);
  k.tube([x, y - drop + 0.2 * s, z], [0.26 * s, 0.24 * s, 0.26 * s], color);
  glow.ball([x, y - drop - 0.38 * s, z], [0.52 * s, 0.34 * s, 0.52 * s], LAMP);
}
export function cat(k: Kit, x: number, y: number, z: number, yaw: number, fur: string) {
  k.at(x, y, z, yaw, () => {
    k.ball([0, 0.24, 0], [0.42, 0.48, 0.62], fur);
    k.ball([0, 0.58, 0.24], [0.36, 0.33, 0.33], fur);
    for (const s of [-1, 1]) {
      k.cone([s * 0.11, 0.77, 0.24], [0.13, 0.18, 0.1], fur);
      k.tube([s * 0.11, 0.1, 0.27], [0.11, 0.2, 0.13], "#fff5e6");
      k.ball([s * 0.075, 0.6, 0.39], [0.05, 0.06, 0.03], INK);
    }
    k.ball([0, 0.53, 0.4], [0.05, 0.04, 0.04], "#e98d8d");
    k.tube([0.22, 0.12, -0.22], [0.1, 0.55, 0.1], fur, [0, 0.6, 1.4]);
  });
}
function vending(k: Kit, glow: Kit, color: string) {
  k.box([0, 1.6, 0], [1.6, 3.2, 1.1], color);
  k.box([0, 3.1, 0.02], [1.64, 0.3, 1.12], "#fff5e2");
  glow.box([-0.16, 1.9, 0.57], [1.1, 1.8, 0.03], "#eaf8ff");
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) k.tube([-0.56 + c * 0.27, 1.26 + r * 0.44, 0.6], [0.16, 0.3, 0.1], MIXED[(r * 3 + c) % 6]);
  k.box([0.6, 1.8, 0.57], [0.24, 0.6, 0.05], INK);
  k.box([-0.1, 0.55, 0.57], [1, 0.34, 0.05], INK);
}
/** Striped cloth over a door or window, sloping out along +z. */
function awning(k: Kit, x: number, y: number, z: number, width: number, a: string, b = "#fff8ec") {
  const n = Math.max(4, Math.round(width / 0.62)),
    w = width / n;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? b : a,
      X = x + (i + 0.5 - n / 2) * w;
    k.box([X, y, z + 0.72], [w, 0.08, 1.62], c, [0.42, 0, 0]);
    k.box([X, y - 0.5, z + 1.45], [w, 0.34, 0.06], c);
  }
}

/** The garage as it stands on the street. Across is x, the road is towards +z. */
export function garageHouse(g: Garage) {
  const [wall, lower, trim, roof, accent, floorA, floorB] = g.colors,
    { w, back, front, h } = HOUSE,
    glow = new Kit(),
    k = new Kit(glow);
  const seed = g.id.length * 7 + g.x;
  const deep = front - back,
    mid = (front + back) / 2,
    door = 4.7;
  // Floor, forecourt and a kerb line.
  k.box([0, -0.41, 0.3], [PLOT.w * 2, 1, PLOT.d * 2 + 0.6], floorB);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 6; j++) if ((i + j) % 2) k.box([-w + 0.96 + i * 1.92, 0.095, back + 0.95 + j * 1.86], [1.92, 0.03, 1.86], floorA);
  k.box([BAY.x, 0.1, front + 2.8], [0.16, 0.03, 4.4], trim);
  for (const s of [-1, 1]) k.box([BAY.x + s * 2.95, 0.1, front + 2.8], [0.16, 0.03, 4.4], accent);
  // Shell.
  k.box([0, h / 2, back], [w * 2, h, 0.36], wall);
  k.box([0, 0.75, back - 0.05], [w * 2 + 0.06, 1.5, 0.36], lower);
  for (const s of [-1, 1]) {
    k.box([s * w, h / 2, mid], [0.36, h, deep], wall);
    k.box([s * w, 0.75, mid], [0.46, 1.5, deep + 0.05], lower);
    for (let i = 0; i < 2; i++) {
      const z = mid - 2.6 + i * 5.2;
      k.box([s * w, 3.4, z], [0.5, 2.1, 2.5], trim);
      glow.box([s * w, 3.4, z], [0.56, 1.76, 2.16], "#bfe3ee");
      k.box([s * w, 3.4, z], [0.6, 0.1, 2.2], trim);
      k.box([s * w, 3.4, z], [0.6, 1.8, 0.1], trim);
    }
  }
  for (const [a, b] of [[-w, -9.2], [-3.4, -2.85], [3.25, 3.9], [9, w]]) {
    k.box([(a + b) / 2, h / 2, front], [b - a, h, 0.5], wall);
    k.box([(a + b) / 2, 0.75, front], [b - a + 0.08, 1.5, 0.6], lower);
  }
  k.box([0, (door + h) / 2, front], [w * 2, h - door, 0.44], wall);
  k.box([0, h, front + 0.06], [w * 2 + 0.5, 0.32, 0.8], trim);
  k.box([0, door, front + 0.08], [w * 2, 0.18, 0.62], trim);
  // Rolled shutters above both doors.
  for (const [x, wide] of [[BAY.x, BAY.w], [6.45, 5.1]]) {
    k.tube([x, door - 0.3, front - 0.35], [0.62, wide, 0.62], accent, [0, 0, PI / 2]);
    k.box([x, door - 0.62, front - 0.32], [wide, 0.3, 0.12], "#f6f1e6");
    for (const s of [-1, 1]) k.box([x + (s * wide) / 2, door / 2, front], [0.14, door, 0.62], trim);
  }
  // Office front: a window with a flower box, and a door under the awning.
  k.box([-6.3, 0.75, front], [5.8, 1.5, 0.42], lower);
  k.box([-6.3, 4.2, front], [5.8, 1, 0.42], wall);
  k.box([-7.4, 2.6, front], [3.2, 2.3, 0.5], trim);
  glow.box([-7.4, 2.6, front + 0.02], [2.86, 1.98, 0.5], "#cfeaf0");
  for (const x of [-8.35, -7.4, -6.45]) k.box([x, 2.6, front + 0.05], [0.1, 2, 0.52], trim);
  k.box([-7.4, 2.85, front + 0.05], [2.9, 0.1, 0.52], trim);
  k.box([-4.6, 2, front + 0.04], [1.9, 3.8, 0.46], trim);
  k.box([-4.6, 1.9, front + 0.1], [1.5, 3.5, 0.46], accent);
  glow.box([-4.6, 2.7, front + 0.14], [1, 1.2, 0.46], "#cfeaf0");
  k.ball([-4.05, 1.8, front + 0.4], [0.16, 0.16, 0.16], "#fff5e2");
  k.box([-7.4, 1.52, front + 0.5], [3, 0.36, 0.5], WOOD);
  for (let i = 0; i < 9; i++) {
    k.leaf([-8.7 + i * 0.33, 1.78, front + 0.5], [0.46, 0.4, 0.46], i % 2 ? "#6fb14a" : "#8cc152", [0, i, 0]);
    k.ball([-8.7 + i * 0.33, 2 + 0.06 * (i % 3), front + 0.62], [0.2, 0.18, 0.2], ["#f291ad", "#ffd36b", "#fff3ee"][i % 3]);
  }
  awning(k, -6.2, door - 0.15, front + 0.2, 5.9, accent);

  // Inside: a bench, tools, shelves, lamps. Seen through the open doors.
  k.at(-6.2, 0.09, back + 1, 0, () => bench(k, 4.6));
  k.at(-6.2, 0, back + 0.26, 0, () => toolboard(k, 4.8, 3.3));
  k.at(1, 0, back + 0.3, 0, () => {
    for (let r = 0; r < 3; r++) {
      k.box([0, 2 + r * 1.3, 0.35], [5.6, 0.1, 0.8], WOOD);
      for (let i = 0; i < 9; i++) {
        const s = abs(sin(i * 3.1 + r * 5 + seed));
        if (s < 0.2) continue;
        if ((i + r) % 3 === 0) k.ring([-2.4 + i * 0.6, 2.42 + r * 1.3, 0.4], [0.72, 0.72, 0.72], RUBBER, [PI / 2, 0, 0]);
        else k.box([-2.4 + i * 0.6, 2.05 + r * 1.3 + (0.3 + 0.5 * s) / 2, 0.35], [0.46, 0.3 + 0.5 * s, 0.5], MIXED[(i + r * 2) % 6]);
      }
    }
  });
  chest(k, 3.4, back + 1, 0, "#e8806c");
  tyres(k, -3.5, 0.09, back + 2.6, 4);
  drum(k, 8.7, back + 1, "#6fb7d6", 0.09);
  drum(k, 8.7, back + 2.2, "#f4b84a", 0.09);
  for (const x of [BAY.x, 6.45, -6.2]) hangingLamp(k, glow, x, h, mid + 0.6, 0.9, accent, 1.2);
  // Rafters.
  for (let i = 0; i < 5; i++) k.box([0, h - 0.25, back + 1 + i * 2.4], [w * 2, 0.22, 0.24], "#8f6b52");

  roofOn(k, glow, g, w, back, front, h, roof, wall, trim);

  // Forecourt clutter.
  tyres(k, -9.4, 0.09, 5.3, 3);
  tyres(k, -8.1, 0.09, 5.9, 2, 1);
  k.plant([-3.1, 0.09, front + 1], 1.5, "#cf8058", "#5a9e55", "#f291ad");
  k.plant([6.9, 0.09, front + 0.9], 1.2, "#6f9fb0", "#6fb14a", "#ffd36b");
  k.at(-6.4, 0.09, front + 1.4, 0, () => {
    k.box([0, 0.62, 0], [2.6, 0.12, 0.7], WOOD);
    k.box([0, 1.12, -0.36], [2.6, 0.5, 0.1], WOOD, [-0.16, 0, 0]);
    for (const s of [-1, 1]) k.box([s * 1.1, 0.3, 0], [0.12, 0.6, 0.6], DARK);
    cat(k, 0.7, 0.68, 0.02, 0.4, seed % 2 ? "#f0a55c" : "#6b7086");
  });
  cone(k, 3.6, 7.4);
  cone(k, -2.9, 7.8);
  // A pump on its own little island, close to the wall so it never stands behind the car.
  k.at(9, 0.09, 4.5, 0, () => {
    k.box([0, 0.12, 0], [1.7, 0.24, 1.2], "#f1e8d8");
    k.box([0, 1.3, 0], [0.95, 2.1, 0.66], accent);
    k.box([0, 2.46, 0], [1.05, 0.3, 0.76], trim);
    glow.ball([0, 2.96, 0], [0.72, 0.72, 0.72], "#fff6d8");
    k.box([0, 1.72, 0.35], [0.66, 0.5, 0.04], "#fff8ec");
    k.tube([0.56, 1.1, 0.1], [0.09, 1.5, 0.09], INK, [0, 0, 0.16]);
  });
  if (g.y !== undefined && g.road !== undefined) {
    // The drive down to the road, edged with pale stones.
    const drop = g.road - 0.02 - g.y - 0.07,
      tilt = -Math.atan2(drop, DRIVE.l),
      at = (across: number, along: number, lift: number): [number, number, number] => [BAY.x + across, 0.07 + drop * along + lift, PLOT.d + DRIVE.l * along];
    k.box(at(0, 0.5, -0.2), [DRIVE.w * 2, 0.4, DRIVE.l + 0.5], "#c9b594", [tilt, 0, 0]);
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) k.box(at(s * (DRIVE.w + 0.1), (i + 0.5) / 9, 0.03), [0.42, 0.36, DRIVE.l / 9 - 0.12], i % 3 ? "#ded2bd" : "#cbbfae", [tilt, 0.05 * s * ((i % 3) - 1), 0]);
  }
  // Bulbs on a wire along the eaves.
  for (let i = 0; i < 17; i++) glow.ball([-w + 0.4 + i * 1.18, h - 0.36 - 0.22 * abs(sin((i * PI) / 4)), front + 0.62], [0.2, 0.24, 0.2], i % 2 ? LAMP : "#ffd9c7");
  return { body: k.geometry(), glow: glow.geometry() };
}

function roofOn(k: Kit, glow: Kit, g: Garage, w: number, back: number, front: number, h: number, roof: string, wall: string, trim: string) {
  const over = 0.7,
    a = back - over,
    b = front + over;
  if (g.roof === "gable" || g.roof === "steep") {
    const rise = g.roof === "steep" ? 5.6 : 3.7,
      half = w + over,
      slope = Math.atan2(rise, half),
      long = Math.hypot(rise, half);
    k.slab([[-w, h], [w, h], [0, h + rise - 0.3]], back, front, wall);
    for (const s of [-1, 1]) {
      k.box([(s * half) / 2, h + rise / 2 + 0.12, (a + b) / 2], [long + 0.2, 0.3, b - a], roof, [0, 0, -s * slope]);
      k.box([(s * half) / 2, h + rise / 2 + 0.1, b], [long + 0.3, 0.46, 0.16], trim, [0, 0, -s * slope]);
      // Tile lines.
      for (let i = 1; i < 6; i++) k.box([s * half * (i / 6), h + rise * (1 - i / 6) + 0.3, (a + b) / 2], [0.12, 0.09, b - a], trim, [0, 0, -s * slope]);
    }
    k.box([0, h + rise + 0.22, (a + b) / 2], [0.6, 0.24, b - a + 0.1], trim);
    k.tube([0, h + rise * 0.62, front + 0.05], [1.7, 0.16, 1.7], trim, [PI / 2, 0, 0]);
    glow.tube([0, h + rise * 0.62, front + 0.1], [1.36, 0.16, 1.36], "#cfeaf0", [PI / 2, 0, 0]);
    k.box([0, h + rise * 0.62, front + 0.22], [1.4, 0.1, 0.06], trim);
    k.box([0, h + rise * 0.62, front + 0.22], [0.1, 1.4, 0.06], trim);
    if (g.roof === "steep") {
      k.box([5.4, h + 4.4, back + 3], [1.3, 4.6, 1.3], "#b9785f");
      k.box([5.4, h + 6.7, back + 3], [1.6, 0.3, 1.6], trim);
    }
  } else if (g.roof === "barrel") {
    const line: [number, number][] = [];
    for (let i = 0; i <= 18; i++) line.push([-(w + over) * cos((i / 18) * PI), h + 3.3 * sin((i / 18) * PI)]);
    k.slab(line.map(([x, y]) => [x * 0.95, y - 0.2]), back, front, wall);
    line.slice(1).forEach(([x, y], i) => {
      const [px, py] = line[i];
      k.box([(x + px) / 2, (y + py) / 2 + 0.1, (a + b) / 2], [Math.hypot(x - px, y - py) + 0.1, 0.26, b - a], i % 3 === 1 ? trim : roof, [0, 0, Math.atan2(y - py, x - px)]);
    });
  } else if (g.roof === "sawtooth") {
    const n = 3,
      t = (w * 2) / n;
    for (let i = 0; i < n; i++) {
      const x0 = -w + i * t,
        x1 = x0 + t;
      k.slab([[x0, h], [x1, h], [x1, h + 2.8]], back, front, wall);
      k.box([(x0 + x1) / 2, h + 1.55, (a + b) / 2], [Math.hypot(t, 2.8) + 0.2, 0.26, b - a], roof, [0, 0, Math.atan2(2.8, t)]);
      glow.box([x1 + 0.03, h + 1.35, (a + b) / 2], [0.12, 1.9, b - a - 1.8], "#d8eef2");
      for (let j = 0; j < 5; j++) k.box([x1 + 0.08, h + 1.35, a + 1.2 + (j * (b - a - 2.4)) / 4], [0.14, 2.1, 0.14], trim);
      k.box([x1 - 0.1, h + 2.95, (a + b) / 2], [0.5, 0.2, b - a], trim);
    }
  } else {
    k.box([0, h + 0.2, (a + b) / 2], [w * 2 + 0.6, 0.4, b - a - 0.4], roof);
    for (const z of [back, front]) k.box([0, h + 0.75, z], [w * 2 + 0.6, 0.8, 0.3], wall);
    for (const s of [-1, 1]) k.box([s * w, h + 0.75, (back + front) / 2], [0.3, 0.8, front - back], wall);
    k.box([0, h + 1.2, front], [w * 2 + 0.8, 0.16, 0.5], trim);
    k.box([-5, h + 1.3, back + 3], [2.6, 1.8, 2], "#d7dee6");
    k.tube([5.6, h + 2.6, back + 3], [2.7, 2.6, 2.7], "#c98f6d");
    k.cone([5.6, h + 4.4, back + 3], [3, 1.2, 3], roof);
    for (const s of [-1, 1]) for (const z of [-1, 1]) k.box([5.6 + s * 0.9, h + 0.8, back + 3 + z * 0.9], [0.16, 1.4, 0.16], DARK);
  }
}

/** Room size: half width, back wall and height. The camera sits at -z, cars face it. */
export const ROOM = { w: 17, back: 9.5, front: -20, h: 8.6 };
export const SLOTS = [-8.2, 0, 8.2];

/** The big room you walk into from the menu. Walls only face inwards, so the camera can stand outside them. */
export function garageRoom(g: Garage) {
  const [wall, lower, trim, roof, accent, floorA, floorB] = g.colors,
    { w, back, front, h } = ROOM,
    glow = new Kit(),
    k = new Kit(glow),
    sheet = new T.PlaneGeometry();
  const panel = (at: [number, number, number], size: [number, number], color: string, turn: [number, number, number]) => k.add(sheet, at, [size[0], size[1], 1], color, turn);
  const deep = back - front,
    mid = (back + front) / 2;
  const cols = 17,
    rows = 15,
    tw = (w * 2) / cols,
    td = deep / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) panel([-w + (i + 0.5) * tw, 0, front + (j + 0.5) * td], [tw, td], (i + j) % 2 ? floorA : floorB, [-PI / 2, 0, 0]);
  // Painted bays.
  for (const x of [-12.3, -4.1, 4.1, 12.3]) k.box([x, 0.012, 0], [0.18, 0.02, 12.4], trim);
  for (const x of SLOTS) for (let i = 0; i < 6; i++) k.box([x - 2.6 + i * 1.04, 0.012, -6.6], [0.52, 0.02, 0.34], accent, [0, 0.5, 0]);
  // Back wall with one long window.
  const wx = 9.4,
    y0 = 2.7,
    y1 = 6.9;
  panel([0, y0 / 2, back], [w * 2, y0], wall, [0, PI, 0]);
  panel([0, (y1 + h + 4) / 2, back], [w * 2, h + 4 - y1], wall, [0, PI, 0]);
  for (const s of [-1, 1]) panel([s * (wx + w) * 0.5, (y0 + y1) / 2, back], [w - wx, y1 - y0], wall, [0, PI, 0]);
  k.box([0, 0.9, back - 0.06], [w * 2, 1.8, 0.14], lower);
  k.box([0, 1.84, back - 0.12], [w * 2, 0.14, 0.26], trim);
  for (const y of [y0, y1]) k.box([0, y, back - 0.05], [wx * 2 + 0.5, 0.3, 0.5], trim);
  k.box([0, y0 - 0.1, back - 0.4], [wx * 2 + 0.7, 0.12, 0.8], trim);
  for (let i = 0; i <= 6; i++) k.box([-wx + (i * wx) / 3, (y0 + y1) / 2, back - 0.04], [i % 6 ? 0.16 : 0.3, y1 - y0, 0.4], trim);
  k.box([0, y1 - 1.1, back - 0.04], [wx * 2, 0.14, 0.34], trim);
  for (let i = 0; i < 5; i++) k.plant([-7.4 + i * 3.7 + (i % 2) * 0.5, y0 - 0.02, back - 0.45], 0.8, ["#cf8058", "#6f9fb0", "#e0b089"][i % 3], "#6fb14a", i % 2 ? "#f291ad" : undefined);
  // Side walls.
  for (const s of [-1, 1]) {
    panel([s * w, (h + 4) / 2, mid], [deep, h + 4], wall, [0, -s * (PI / 2), 0]);
    k.box([s * (w - 0.07), 0.9, mid], [0.14, 1.8, deep], lower);
    k.box([s * (w - 0.13), 1.84, mid], [0.26, 0.14, deep], trim);
    for (const z of [-13, -5.5, 2, 9.2]) k.box([s * (w - 0.2), h / 2, z], [0.5, h, 0.5], trim);
  }
  // Left: workbench under the tools, chests and a hoist. Set out facing into the room.
  k.at(-w + 0.2, 0, 1.9, PI / 2, () => {
    k.at(0.6, 0, 0.8, 0, () => bench(k, 6.4));
    k.at(0.6, 0, 0.12, 0, () => toolboard(k, 6.4, 3.4));
    chest(k, 5.4, 0.8, 0, "#e8806c");
    chest(k, -4.2, 0.8, 0, "#6fb7d6");
    cat(k, -4.2, 1.82, 0.7, 0.5, "#f0a55c");
  });
  k.at(-13.2, 0, 7.3, 0.6, () => {
    for (const s of [-0.7, 0.7]) k.box([s, 0.2, 0.5], [0.16, 0.18, 2.2], accent);
    k.box([0, 1.9, -0.4], [0.26, 3.6, 0.26], accent);
    k.box([0, 3.7, 0.7], [0.22, 0.22, 2.6], accent, [-0.25, 0, 0]);
    k.tube([0, 3, 1.8], [0.05, 1.9, 0.05], INK);
    k.box([0, 1.7, 1.8], [1, 0.7, 0.9], "#8b95a5");
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.tube([s * 0.42, 2.1, 1.5 + i * 0.3], [0.18, 0.42, 0.18], "#e8806c", [0, 0, -s * 0.5]);
  });
  tyres(k, -10.6, 0, 8.3, 5);
  tyres(k, -9.2, 0, 8.5, 3);
  drum(k, 10.7, 8.4, "#6fb7d6");
  drum(k, 11.9, 8.2, "#f4b84a");
  drum(k, 11.3, 7.2, "#e8806c");
  // Right: tyre rack, drinks machine, a sofa and a rug.
  k.at(w - 0.3, 0, 4.4, -PI / 2, () => {
    for (let r = 0; r < 3; r++) {
      k.box([0, 0.5 + r * 1.35, 0.6], [5.6, 0.1, 0.9], WOOD);
      for (let i = 0; i < 7; i++) k.ring([-2.4 + i * 0.8, 1.05 + r * 1.35, 0.6], [1.1, 1.1, 1.1], RUBBER, [PI / 2, 0.5 * PI + 0.2, 0]);
    }
    for (const s of [-1, 1]) k.box([s * 2.9, 2.1, 0.6], [0.14, 4.2, 0.9], WOOD);
  });
  k.at(w - 0.9, 0, -0.4, -PI / 2, () => vending(k, glow, accent));
  k.at(w - 1.3, 0, -4.6, -PI / 2, () => {
    k.box([0, 0.55, 0], [4.2, 0.6, 1.6], lower);
    k.box([0, 1.25, -0.7], [4.2, 1.3, 0.45], lower);
    for (const s of [-1, 1]) {
      k.box([s * 2.1, 0.85, 0], [0.5, 1, 1.7], lower);
      k.box([s * 0.95, 0.92, 0.1], [1.8, 0.26, 1.35], wall);
    }
    k.box([-1.2, 1.3, -0.3], [0.8, 0.7, 0.28], accent, [-0.3, 0.2, 0.2]);
    k.box([0, 0.03, 2], [5.2, 0.05, 2.6], accent);
    k.box([0, 0.06, 2], [4.6, 0.05, 2], trim);
    k.box([0, 0.6, 2], [1.9, 0.12, 1], WOOD);
    for (const s of [-1, 1]) k.box([s * 0.8, 0.3, 2], [0.12, 0.6, 0.8], "#a06f4a");
    k.tube([0.3, 0.76, 2], [0.24, 0.22, 0.24], "#fff8ee");
    k.box([-0.4, 0.7, 2.05], [0.7, 0.06, 0.5], "#6fb7d6", [0, 0.3, 0]);
  });
  k.plant([w - 1.4, 0, -8.2], 2.7, "#cf8058", "#5a9e55");
  k.plant([-w + 1.5, 0, -7.6], 2.5, "#6f9fb0", "#6fb14a", "#ffd36b");
  // Pictures on the wall.
  for (const [s, z, a, b] of [[-1, -9.8, "#6fb7d6", "#ffd36b"], [-1, -3.8, "#f29bb0", "#fff3dc"], [1, -11, "#f4b84a", "#e8806c"], [1, 1.6, "#a88bd0", "#cfeaf0"]] as const)
    k.at(s * (w - 0.12), 4.6, z, -s * (PI / 2), () => {
      k.box([0, 0, 0], [2.2, 2.9, 0.1], INK);
      k.box([0, 0, 0.05], [2, 2.7, 0.06], a);
      k.tube([0.2, 0.4, 0.08], [1.3, 0.05, 1.3], b, [PI / 2, 0, 0]);
      k.box([0, -0.62, 0.1], [1.5, 0.3, 0.05], INK);
      k.box([0.05, -0.38, 0.1], [0.8, 0.26, 0.05], INK);
      for (const t of [-0.45, 0.45]) k.tube([t, -0.78, 0.12], [0.32, 0.05, 0.32], trim, [PI / 2, 0, 0]);
    });
  // Roof over the room: boards, trusses and lamps.
  const top = h + 1.6;
  for (const s of [-1, 1]) {
    const rise = 3.2,
      slope = Math.atan2(rise, w);
    k.box([(s * w) / 2, top + rise / 2 - 0.2, mid], [Math.hypot(w, rise), 0.2, deep], g.view === "neon" ? "#8372b8" : "#d8b28a", [0, 0, -s * slope]);
    for (let i = 0; i < 4; i++) k.box([(s * w) / 2, top - 0.5 + rise / 2, -13 + i * 7.2], [Math.hypot(w, rise), 0.3, 0.36], "#9c7152", [0, 0, -s * slope]);
  }
  for (let i = 0; i < 4; i++) {
    const z = -13 + i * 7.2;
    k.box([0, h - 0.1, z], [w * 2, 0.36, 0.4], "#9c7152");
    for (const x of [-10, -5, 0, 5, 10]) k.box([x, h + 1.1, z], [0.22, 2.4, 0.24], "#8a6248", [0, 0, x ? -Math.sign(x) * 0.5 : 0]);
  }
  for (const x of SLOTS) hangingLamp(k, glow, x, h - 0.2, 1.4, 1.3, accent, 1.7);
  for (const x of [-12.3, -4.1, 4.1, 12.3]) hangingLamp(k, glow, x, h - 0.2, -5.8, 0.9, roof, 1.2);
  // Bunting.
  for (let i = 0; i < 26; i++) {
    const t = i / 25,
      y = h - 0.5 - 4 * 0.9 * t * (1 - t);
    k.cone([-w + 1 + t * (w * 2 - 2), y - 0.3, 6.6], [0.62, 0.66, 0.04], MIXED[i % 6], [0, 0, PI]);
  }
  sheet.dispose();
  return { body: k.geometry(), glow: glow.geometry() };
}

/** The name board, drawn like shop lettering. */
export function garageSign(g: Garage) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 192;
  const x = c.getContext("2d")!,
    font = getComputedStyle(document.body).getPropertyValue("--font-geist-sans") || "Arial";
  x.fillStyle = "#38365a";
  x.beginPath();
  x.roundRect(4, 4, 1016, 184, 40);
  x.fill();
  x.fillStyle = g.colors[4];
  x.beginPath();
  x.roundRect(16, 14, 992, 158, 32);
  x.fill();
  x.strokeStyle = "#fffaf0";
  x.lineWidth = 7;
  x.beginPath();
  x.roundRect(32, 30, 960, 126, 24);
  x.stroke();
  x.textAlign = "center";
  x.textBaseline = "middle";
  let size = 96;
  do x.font = `900 ${size}px ${font}, sans-serif`;
  while (x.measureText(g.name).width > 800 && (size -= 4) > 40);
  x.lineJoin = "round";
  x.lineWidth = 16;
  x.strokeStyle = "#38365a";
  x.strokeText(g.name, 512, 98);
  x.fillStyle = "#fffaf0";
  x.fillText(g.name, 512, 98);
  for (const s of [80, 944]) star(x, s, 93, 27, "#fffaf0", "#38365a");
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function star(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string, line: string) {
  x.beginPath();
  for (let i = 0; i < 10; i++) x.lineTo(cx + (i % 2 ? r * 0.46 : r) * sin((i * PI) / 5), cy - (i % 2 ? r * 0.46 : r) * cos((i * PI) / 5));
  x.closePath();
  x.lineWidth = 8;
  x.lineJoin = "round";
  x.strokeStyle = line;
  x.stroke();
  x.fillStyle = fill;
  x.fill();
}

const SKY: Record<GarageView, [string, string, string]> = {
  park: ["#4d97e0", "#9fd4f5", "#e9f7f4"],
  skyline: ["#5a9fe6", "#aad8f6", "#fbeede"],
  market: ["#7d7fd6", "#f3a9b8", "#ffd9a0"],
  garden: ["#63b1ea", "#b7e2f4", "#fdeef0"],
  neon: ["#2b2f7a", "#7b57b8", "#f08bc0"],
  docks: ["#6d9fdc", "#f2c3ae", "#ffe3b0"],
  falls: ["#3f8fdc", "#93d0f3", "#e6f8f3"],
  sea: ["#3b92de", "#93d3f6", "#f2fbf4"],
};
/** What you see out of the window, painted once. */
export function garageVista(view: GarageView) {
  const W = 1536,
    H = 640,
    c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!,
    [a, b, d] = SKY[view];
  let seed = view.length * 97 + view.charCodeAt(0);
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = x.createLinearGradient(0, 0, 0, H * 0.8);
  sky.addColorStop(0, a);
  sky.addColorStop(0.55, b);
  sky.addColorStop(1, d);
  x.fillStyle = sky;
  x.fillRect(0, 0, W, H);
  if (view === "neon") for (let i = 0; i < 130; i++) {
    x.fillStyle = `rgba(255,250,240,${0.3 + 0.7 * r()})`;
    x.fillRect(r() * W, r() * H * 0.5, 2 + 2 * r(), 2 + 2 * r());
  }
  const [lit, shade] = view === "neon" ? ["#c79be0", "#7a5cb4"] : view === "market" || view === "docks" ? ["#fff1df", "#d7a3bf"] : ["#ffffff", "#a9cbee"];
  // Tall heaps of cloud: shade first, then the lit tops a little higher.
  for (let i = 0; i < 6; i++) {
    const cx = (i + 0.2 + 0.6 * r()) * (W / 6),
      cy = H * (0.5 + 0.12 * r()),
      s = 70 + 90 * r();
    const puffs = Array.from({ length: 26 }, () => {
      const t = r() * 2 - 1,
        up = r() * (1 - t * t);
      return [cx + t * s * 1.7, cy - up * s * 1.7, s * (0.2 + 0.3 * (1 - abs(t)) * (0.5 + r() * 0.7))];
    });
    for (const [color, dx, dy, k] of [[shade, 0, 0, 1], [lit, 7, -11, 0.9]] as const) {
      x.fillStyle = color;
      x.beginPath();
      for (const [px, py, q] of puffs) {
        x.moveTo(px + dx + q * k, py + dy);
        x.arc(px + dx, py + dy, q * k, 0, PI * 2);
      }
      x.fill();
    }
  }
  const range = (y: number, height: number, color: string, f: number) => {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(0, H);
    const o = r() * 9;
    for (let i = 0; i <= W; i += 8) x.lineTo(i, y - height * (0.5 + 0.32 * sin(i * f + o) + 0.2 * sin(i * f * 2.7 + o * 2) + 0.06 * sin(i * f * 9)));
    x.lineTo(W, H);
    x.fill();
  };
  const trees = (y: number, size: number, colors: string[]) => {
    for (let i = 0; i < 90; i++) {
      const px = r() * W,
        q = size * (0.6 + 0.7 * r());
      x.fillStyle = colors[floor(r() * colors.length)];
      x.beginPath();
      for (let j = 0; j < 5; j++) x.arc(px + (j - 2) * q * 0.5, y - q * (0.5 + 0.5 * sin(j * 0.8)), q * 0.55, 0, PI * 2);
      x.fill();
    }
  };
  const towers = (y: number, colors: string[], light: string, max: number) => {
    for (let px = -20; px < W; ) {
      const bw = 34 + 60 * r(),
        bh = max * (0.35 + 0.65 * r());
      x.fillStyle = colors[floor(r() * colors.length)];
      x.fillRect(px, y - bh, bw, H);
      x.fillStyle = light;
      for (let wy = y - bh + 14; wy < H; wy += 20) for (let wx = px + 8; wx < px + bw - 10; wx += 15) if (r() > 0.35) x.fillRect(wx, wy, 7, 10);
      px += bw + 6 * r();
    }
  };
  if (view === "skyline") {
    range(H * 0.74, 150, "#9cc4e4", 0.006);
    towers(H * 0.8, ["#b7cbe6", "#a5bfe0", "#c9d6ec"], "#eaf5ff", 330);
    towers(H * 0.95, ["#8aa9d6", "#e9d6cf", "#7f9fce", "#d9e2f2"], "#fff6da", 260);
    trees(H, 46, ["#6fb14a", "#8cc152", "#5a9e55"]);
  } else if (view === "neon") {
    towers(H * 0.8, ["#4a3f94", "#5b4aa6", "#3e3883"], "#ffb3dd", 330);
    towers(H * 0.98, ["#352f73", "#443a8c", "#2f2b69"], "#8ff0ea", 280);
  } else if (view === "market") {
    range(H * 0.72, 120, "#c49ac8", 0.007);
    towers(H * 0.92, ["#d98f7d", "#c97a8c", "#e6ab84"], "#ffe49a", 230);
    for (let i = 0; i < 26; i++) {
      x.fillStyle = i % 3 ? "#ff8b5e" : "#ffd36b";
      x.beginPath();
      x.ellipse(i * 62 + 20, H * 0.68 + 34 * sin(i * 0.9), 15, 19, 0, 0, PI * 2);
      x.fill();
    }
  } else {
    range(H * 0.7, 210, view === "docks" ? "#c3a9c9" : "#93bfe0", 0.0052);
    range(H * 0.78, 170, view === "docks" ? "#a99cc0" : "#86bdb9", 0.0075);
    if (view !== "sea" && view !== "docks") range(H * 0.86, 120, "#86c06a", 0.009);
    if (view === "falls")
      for (let i = 0; i < 9; i++) {
        const px = W * 0.42 + i * 30 * (0.7 + 0.5 * r()),
          top = H * (0.44 + 0.05 * r());
        const g = x.createLinearGradient(0, top, 0, H * 0.92);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(1, "rgba(233,250,255,.55)");
        x.fillStyle = g;
        x.fillRect(px, top, 9 + 14 * r(), H * 0.5);
      }
    if (view === "sea" || view === "docks") {
      const g = x.createLinearGradient(0, H * 0.74, 0, H);
      g.addColorStop(0, view === "sea" ? "#5fc3dd" : "#9fb4d6");
      g.addColorStop(1, view === "sea" ? "#2f9fc6" : "#6f8fc0");
      x.fillStyle = g;
      x.fillRect(0, H * 0.74, W, H);
      x.fillStyle = "rgba(255,255,255,.65)";
      for (let i = 0; i < 90; i++) x.fillRect(r() * W, H * (0.75 + 0.25 * r()), 20 + 60 * r(), 3);
      for (let i = 0; i < 4; i++) {
        const px = W * (0.12 + i * 0.24 + 0.05 * r()),
          py = H * (0.79 + 0.05 * r()),
          s = 0.7 + r() * 0.7;
        x.fillStyle = MIXED[i];
        x.beginPath();
        x.moveTo(px - 40 * s, py);
        x.lineTo(px + 44 * s, py);
        x.lineTo(px + 28 * s, py + 17 * s);
        x.lineTo(px - 30 * s, py + 17 * s);
        x.fill();
        x.fillStyle = "#fffaf0";
        x.beginPath();
        x.moveTo(px, py - 88 * s);
        x.lineTo(px, py - 5);
        x.lineTo(px + 42 * s, py - 8 * s);
        x.fill();
      }
    } else trees(H * 0.98, 62, view === "garden" ? ["#f4a9bd", "#f7c0ce", "#8cc152", "#6fb14a"] : ["#6fb14a", "#8cc152", "#5a9e55", "#f2a9bb"]);
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
