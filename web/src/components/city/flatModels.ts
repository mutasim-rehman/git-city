/** Rooms for people's projects. The kind of room, its colours and what lies about all come from the project itself. */
import * as T from "three";
import type { Project } from "@/lib/district/district";
import { hash } from "@/lib/district/architecture";
import { Kit } from "./shapeKit";
import { bench, cat, hangingLamp, star, toolboard } from "./garageModels";

const { PI, sin, cos, abs, min, max, floor } = Math;
type V3 = [number, number, number];
/** Inside of a room: half width, height and depth. The open side faces +z. */
export const CELL = { w: 4, h: 4.6, d: 6.2 };

const INK = "#3a3a55",
  WOOD = "#b98256",
  DARKWOOD = "#96694a",
  CREAM = "#fff5e2",
  STEEL = "#aab4c2",
  GREEN = "#6fb14a";
const MIXED = ["#e8806c", "#6fb7d6", "#f4b84a", "#79a37c", "#a88bd0", "#f29bb0"];
const LANGUAGE: Record<string, string> = {
  JavaScript: "#f2c84b", TypeScript: "#5b93d6", Python: "#5a8fc0", HTML: "#ee8561", CSS: "#8f7fd0", SCSS: "#e08bb0", "Jupyter Notebook": "#f0944d",
  Java: "#d98b5a", Dart: "#58b9c9", "C++": "#ec86ad", C: "#8c98ac", "C#": "#7cb870", PHP: "#8f92cf", Kotlin: "#a98be0", Swift: "#f28b5f", Go: "#66c0d8",
  Shell: "#8ccf7a", Ruby: "#d96a6a", Rust: "#cf9270", Vue: "#6dc398", Blade: "#ec7a72", R: "#6c9fdb", MATLAB: "#e6945c",
};
export const toneOf = (p: Project) => LANGUAGE[p.language ?? ""] ?? MIXED[hash(p.name) % 6];

export type Theme = "game" | "robot" | "data" | "web" | "phone" | "server" | "study" | "studio" | "shop" | "tea" | "garden" | "art";
export const THEME_NAMES: Record<Theme, string> = {
  game: "Games room", robot: "Robot workshop", data: "Star lab", web: "Design studio", phone: "Phone lounge", server: "Machine room", study: "Library",
  studio: "Sound studio", shop: "Little shop", tea: "Tea room", garden: "Plant room", art: "Painting loft",
};
/** Read the project's own words to choose a room for it. */
export function themeOf(p: Project): Theme {
  const words = " " + [p.name, ...(p.topics ?? []), p.description ?? ""].join(" ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/[^a-z0-9+#]+/g, " ") + " ";
  const has = (re: RegExp) => re.test(words);
  if (has(/ (game|games|chess|unity|tic|snake|puzzle|tetris|ludo|pong|minecraft|quiz|sudoku|arcade)/)) return "game";
  if (has(/ (robot|robotic|arduino|esp32|esp8266|iot|sensor|embedded|drone|raspberry|hardware|fpga|verilog|soc|ros|circuit)/)) return "robot";
  if (has(/ (ml|ai|data|learning|model|classif|predict|analytics|neural|vision|detect|llm|gpt|nlp|dataset|kaggle|sentiment|regression|segmentation|deep)/) || p.language === "Jupyter Notebook" || p.language === "R") return "data";
  if (has(/ (shop|store|ecommerce|commerce|cart|payment|inventory|restaurant|food|booking|hotel|pos|expense|bank|invoice)/)) return "shop";
  if (has(/ (music|audio|song|spotify|player|video|youtube|image|photo|camera|media|stream|podcast)/)) return "studio";
  if (has(/ (android|ios|mobile|flutter|native|app)/) || ["Dart", "Kotlin", "Swift"].includes(p.language ?? "")) return "phone";
  if (has(/ (api|server|backend|docker|devops|kubernetes|cli|bot|scraper|database|sql|microservice|terraform|proxy|automation|django|fastapi|laravel)/) || ["Go", "Shell", "HCL", "Rust"].includes(p.language ?? "")) return "server";
  if (has(/ (learn|tutorial|course|practice|algorithm|algorithms|leetcode|assignment|notes|book|exercise|study|homework|lab|university|beginers|beginner|dsa|100)/)) return "study";
  if (has(/ (portfolio|website|web|site|landing|clone|react|css|html|frontend|ui|design|dashboard|template|theme)/) || ["HTML", "CSS", "SCSS", "Vue"].includes(p.language ?? "")) return "web";
  return (["tea", "garden", "art", "study"] as const)[hash(p.name) % 4];
}

/** When a flat already has that kind of room, take the closest one it does not have. */
const NEXT: Record<Theme, Theme[]> = {
  game: ["phone", "art", "studio"], robot: ["server", "data", "garden"], data: ["study", "robot", "server", "garden"], web: ["art", "phone", "tea"],
  phone: ["web", "game", "tea"], server: ["robot", "study", "data"], study: ["tea", "data", "garden"], studio: ["art", "game", "tea"],
  shop: ["tea", "web", "garden"], tea: ["garden", "study", "art"], garden: ["tea", "art", "study"], art: ["studio", "garden", "web"],
};
export function themesFor(projects: Project[]): Theme[] {
  const used = new Map<Theme, number>();
  return projects.map((p) => {
    const own = themeOf(p),
      order = [own, ...NEXT[own], ...(Object.keys(NEXT) as Theme[])],
      least = min(...order.map((t) => used.get(t) ?? 0)),
      pick = order.find((t) => (used.get(t) ?? 0) === least)!;
    used.set(pick, (used.get(pick) ?? 0) + 1);
    return pick;
  });
}

const mix = (a: string, b: string, t: number) => "#" + new T.Color(a).lerp(new T.Color(b), t).getHexString(T.SRGBColorSpace);
export interface Made { body: T.BufferGeometry; glow: T.BufferGeometry; board: { at: V3; size: [number, number] } }

// Stronger than they look on screen: these walls face away from the sun.
const WALLS = ["#9ed8f4", "#b6e39a", "#ffdc82", "#ffb3ae", "#c8b2f5", "#ffc08a", "#98e3cf", "#fbb6d4"];
function shell(k: Kit, glow: Kit, tone: string, half: number, style: number, seed: number, paint = WALLS[seed % 8]) {
  const wall = paint,
    low = mix(mix(paint, tone, 0.35), "#fff1dd", 0.1),
    { h, d } = CELL,
    w = half * 2;
  // Floor: planks, checks or straw mats.
  if (style === 0) for (let i = 0; i < w / 0.5; i++) k.box([-half + 0.25 + i * 0.5, -0.06, d / 2], [0.48, 0.12, d], ["#d9a878", "#cf9b6b", "#e0b286"][(i * 7 + seed) % 3]);
  else if (style === 1) for (let i = 0; i < w; i++) for (let j = 0; j < 7; j++) k.box([-half + 0.5 + i, -0.06, 0.45 + j * 0.886], [0.99, 0.12, 0.88], (i + j) % 2 ? "#f6ecdb" : mix(tone, "#fff5e6", 0.55));
  else for (let i = 0; i < w / 2; i++) for (let j = 0; j < 3; j++) {
    k.box([-half + 1 + i * 2, -0.06, 1.03 + j * 2.06], [1.96, 0.12, 2.02], (i + j) % 2 ? "#dfe0a4" : "#d3d695");
    k.box([-half + 1 + i * 2, 0.005, 1.03 + j * 2.06 - 0.98], [1.96, 0.02, 0.08], "#6f8f5a");
  }
  k.box([0, h / 2, -0.08], [w, h, 0.16], wall);
  for (const s of [-1, 1]) k.box([s * (half + 0.08), h / 2, d / 2 - 0.08], [0.16, h, d + 0.16], s < 0 ? wall : mix(wall, "#e2cfc4", 0.25));
  if (style !== 2) {
    k.box([0, 0.55, 0.03], [w, 1.1, 0.06], low);
    k.box([0, 1.13, 0.06], [w, 0.08, 0.12], CREAM);
    for (const s of [-1, 1]) {
      k.box([s * (half - 0.03), 0.55, d / 2], [0.06, 1.1, d], low);
      k.box([s * (half - 0.06), 1.13, d / 2], [0.12, 0.08, d], CREAM);
    }
  } else for (let i = 0; i <= w / 2; i++) k.box([-half + i * 2, h / 2, 0.05], [0.12, h, 0.1], DARKWOOD);
  k.box([0, h - 0.04, d / 2], [w, 0.06, d], mix(paint, "#fffdf6", 0.75));
  k.box([0, 0.1, 0.08], [w, 0.2, 0.1], CREAM);
  k.box([0, h - 0.08, 0.1], [w, 0.16, 0.2], CREAM);
  if (seed % 3 === 0 && style !== 2) for (let i = 0; i < w / 0.8; i++) k.box([-half + 0.4 + i * 0.8, 2.85, 0.012], [0.26, 3.35, 0.02], mix(wall, "#ffffff", 0.45));
}
/** A window with sky behind it. */
function pane(k: Kit, glow: Kit, x: number, y: number, w: number, h: number, sky: string[] = ["#7cc4ef", "#a9dcf5", "#dff3f3"]) {
  k.box([x, y, 0.05], [w + 0.28, h + 0.28, 0.14], CREAM);
  sky.forEach((c, i) => glow.box([x, y + h / 2 - ((i + 0.5) * h) / sky.length, 0.1], [w, h / sky.length, 0.08], c));
  for (const [dx, dy, s] of [[-0.24, -0.16, 0.5], [-0.05, -0.06, 0.62], [0.2, -0.17, 0.46]]) glow.ball([x + dx * w, y + dy * h, 0.12], [s * h * 0.62, s * h * 0.44, 0.08], "#ffffff");
  k.box([x, y, 0.17], [0.07, h, 0.07], CREAM);
  k.box([x, y + h * 0.12, 0.17], [w, 0.07, 0.07], CREAM);
  k.box([x, y - h / 2 - 0.13, 0.25], [w + 0.44, 0.1, 0.4], CREAM);
}
function rug(k: Kit, x: number, z: number, w: number, d: number, a: string, round = false) {
  if (round) {
    k.tube([x, 0.02, z], [w, 0.05, d], a);
    k.tube([x, 0.035, z], [w * 0.78, 0.05, d * 0.78], CREAM);
    k.tube([x, 0.05, z], [w * 0.58, 0.05, d * 0.58], a);
  } else {
    k.box([x, 0.02, z], [w, 0.05, d], a);
    k.box([x, 0.035, z], [w - 0.4, 0.05, d - 0.4], CREAM);
    k.box([x, 0.05, z], [w - 0.6, 0.05, d - 0.6], a);
  }
}
/** Lines of code on a screen. */
function screen(k: Kit, glow: Kit, at: V3, w: number, h: number, tone: string, seed: number, stand = true) {
  const [x, y, z] = at;
  k.box([x, y, z], [w + 0.12, h + 0.12, 0.09], INK);
  glow.box([x, y, z + 0.045], [w, h, 0.02], mix(tone, "#2c2f56", 0.72));
  for (let i = 0; i < floor(h / 0.1) - 1; i++) {
    const long = (0.2 + ((hash("l" + seed + i) % 60) / 100)) * w,
      inset = (hash("i" + seed + i) % 3) * 0.08 * w;
    glow.box([x - w / 2 + 0.07 + inset + long / 2, y + h / 2 - 0.12 - i * 0.1, z + 0.062], [min(long, w - 0.16 - inset), 0.04, 0.01], [tone, "#fff3cf", "#9fe0c6", "#f7a8b8"][(i * 3 + seed) % 4]);
  }
  if (stand) {
    k.box([x, y - h / 2 - 0.13, z], [0.1, 0.24, 0.08], STEEL);
    k.box([x, y - h / 2 - 0.25, z + 0.05], [0.5, 0.04, 0.3], STEEL);
  }
}
function desk(k: Kit, x: number, z: number, w: number, top = "#e3bd8b") {
  k.box([x, 1.02, z], [w, 0.1, 1.15], top);
  for (const s of [-1, 1]) for (const q of [-0.45, 0.45]) k.box([x + s * (w / 2 - 0.12), 0.5, z + q], [0.1, 1, 0.1], DARKWOOD);
  k.box([x + w / 2 - 0.42, 0.72, z], [0.62, 0.5, 0.9], mix(top, "#ffffff", 0.35));
  k.box([x + w / 2 - 0.42, 0.72, z + 0.47], [0.2, 0.05, 0.05], INK);
}
function keys(k: Kit, x: number, z: number) {
  k.box([x, 1.09, z], [0.78, 0.05, 0.27], CREAM);
  for (let i = 0; i < 3; i++) k.box([x, 1.12, z - 0.08 + i * 0.08], [0.7, 0.02, 0.055], i % 2 ? "#cdd5de" : "#b9c4d0");
  k.ball([x + 0.56, 1.1, z], [0.15, 0.08, 0.22], CREAM);
}
function mug(k: Kit, x: number, y: number, z: number, c: string) {
  k.tube([x, y + 0.09, z], [0.16, 0.18, 0.16], c);
  k.tube([x, y + 0.178, z], [0.12, 0.01, 0.12], "#7a4c38");
}
function chair(k: Kit, x: number, z: number, c: string, yaw = 0) {
  k.at(x, 0, z, yaw, () => {
    k.tube([0, 0.08, 0], [0.75, 0.08, 0.75], INK);
    k.tube([0, 0.35, 0], [0.09, 0.5, 0.09], STEEL);
    k.box([0, 0.64, 0], [0.72, 0.15, 0.7], c);
    k.box([0, 1.13, 0.34], [0.7, 0.8, 0.13], c);
  });
}
function shelf(k: Kit, x: number, y: number, z: number, w: number, rows: number, seed: number, fill: "books" | "boxes" = "books") {
  const h = rows * 0.62;
  k.box([x, y + h / 2, z - 0.2], [w, h + 0.1, 0.05], DARKWOOD);
  for (const s of [-1, 1]) k.box([x + (s * w) / 2, y + h / 2, z], [0.08, h + 0.12, 0.46], WOOD);
  for (let r = 0; r <= rows; r++) k.box([x, y + r * 0.62, z], [w, 0.07, 0.46], WOOD);
  for (let r = 0; r < rows; r++)
    for (let i = 0, p = -w / 2 + 0.1; p < w / 2 - 0.12; i++) {
      const n = hash(seed + ":" + r + ":" + i),
        t = fill === "books" ? 0.07 + (n % 7) / 100 : 0.26 + (n % 16) / 100,
        tall = fill === "books" ? 0.36 + (n % 15) / 100 : 0.24 + (n % 20) / 100;
      if (n % 9 && p + t < w / 2 - 0.05) k.box([x + p + t / 2, y + r * 0.62 + 0.04 + tall / 2, z + 0.02], [t - 0.012, tall, fill === "books" ? 0.3 : 0.36], [...MIXED, CREAM][(n >> 3) % 7], n % 11 === 1 ? [0, 0, -0.16] : [0, 0, 0]);
      p += t + 0.006;
    }
}
function lampStand(k: Kit, glow: Kit, x: number, z: number, c: string) {
  k.tube([x, 0.04, z], [0.5, 0.08, 0.5], INK);
  k.tube([x, 1, z], [0.06, 2, 0.06], INK);
  k.tube([x, 2.12, z], [0.62, 0.5, 0.62], c);
  glow.tube([x, 2.12, z], [0.5, 0.54, 0.5], "#fff0b8");
}
function beanbag(k: Kit, x: number, z: number, c: string) {
  k.ball([x, 0.34, z], [1.25, 0.8, 1.2], c);
  k.ball([x, 0.72, z - 0.26], [0.95, 0.75, 0.7], mix(c, "#ffffff", 0.12));
}
function sofa(k: Kit, x: number, z: number, w: number, c: string, yaw = 0) {
  k.at(x, 0, z, yaw, () => {
    k.box([0, 0.38, 0], [w, 0.46, 1.05], c);
    k.box([0, 0.9, -0.42], [w, 0.85, 0.3], c);
    for (const s of [-1, 1]) {
      k.box([s * (w / 2 - 0.12), 0.62, 0.02], [0.28, 0.66, 1.1], mix(c, INK, 0.12));
      k.box([s * (w / 4 - 0.05), 0.66, 0.1], [w / 2 - 0.26, 0.18, 0.86], mix(c, "#ffffff", 0.25));
    }
    k.box([-w * 0.25, 0.98, -0.14], [0.5, 0.48, 0.18], "#ffd77a", [-0.3, 0.1, 0.2]);
    k.box([w * 0.28, 0.98, -0.14], [0.5, 0.48, 0.18], "#f29bb0", [-0.3, -0.1, -0.15]);
  });
}
/** A person at rest: hoodie, big hair, dot eyes. Sits when `seat` is set. */
export function person(k: Kit, x: number, y: number, z: number, yaw: number, seed: number, seat = true) {
  const top = MIXED[seed % 6],
    hair = ["#4a3a4c", "#6b4636", "#3b3f63", "#8a5a3c", "#c98a4a", "#5d4a7a"][(seed >> 3) % 6],
    skin = ["#f3cba8", "#dba57c", "#b67c58"][(seed >> 5) % 3];
  k.at(x, y, z, yaw, () => {
    const b = seat ? 0.72 : 1.05;
    k.tube([0, b + 0.33, 0], [0.5, 0.72, 0.38], top);
    k.ball([0, b + 0.66, 0], [0.56, 0.3, 0.42], top);
    k.ball([0, b + 1.05, 0.02], [0.56, 0.58, 0.54], skin);
    k.ball([0, b + 1.17, -0.05], [0.66, 0.54, 0.62], hair);
    for (let i = 0; i < 5; i++) k.cone([-0.24 + i * 0.12, b + 1.14, 0.25], [0.17, 0.3, 0.1], hair, [0.3, 0, PI]);
    if (seed % 2) for (const s of [-1, 1]) k.ball([s * 0.32, b + 0.84, -0.1], [0.2, 0.56, 0.22], hair);
    for (const s of [-1, 1]) {
      k.ball([s * 0.12, b + 1, 0.27], [0.08, 0.12, 0.04], INK);
      k.ball([s * 0.19, b + 0.92, 0.25], [0.09, 0.04, 0.03], "#f29b95");
      k.tube([s * 0.3, b + 0.42, 0.18], [0.16, 0.5, 0.16], top, [-0.9, 0, s * 0.12]);
      k.ball([s * 0.27, b + 0.27, 0.4], [0.15, 0.14, 0.15], skin);
      if (seat) {
        k.tube([s * 0.14, b + 0.02, 0.28], [0.2, 0.6, 0.2], "#4f6d9a", [PI / 2, 0, 0]);
        k.tube([s * 0.14, b - 0.3, 0.56], [0.17, 0.6, 0.17], "#4f6d9a");
        k.box([s * 0.14, b - 0.64, 0.63], [0.18, 0.12, 0.36], CREAM);
      } else {
        k.tube([s * 0.13, b - 0.5, 0], [0.19, 1, 0.19], "#4f6d9a");
        k.box([s * 0.13, 0.05, 0.06], [0.19, 0.12, 0.38], CREAM);
      }
    }
  });
}

const FLOORS: Record<Theme, number> = { game: 1, robot: 1, data: 0, web: 0, phone: 1, server: 1, study: 0, studio: 0, shop: 1, tea: 2, garden: 1, art: 0 };
type Paint = (k: Kit, glow: Kit, tone: string, n: number) => void;
/** What each kind of room is furnished with. Boards hang at the middle of the back wall. */
const FURNISH: Record<Theme, Paint> = {
  game(k, glow, tone, n) {
    k.at(-3.1, 0, 1, 0.35, () => {
      k.box([0, 1.25, 0], [1.1, 2.5, 0.9], tone);
      k.box([0, 2.62, 0.1], [1.16, 0.34, 1], "#e8806c");
      glow.box([0, 2.62, 0.61], [1, 0.22, 0.02], "#fff0b8");
      k.box([0, 1.72, 0.44], [0.96, 0.84, 0.06], INK);
      glow.box([0, 1.72, 0.48], [0.82, 0.68, 0.02], "#5a63b8");
      for (let i = 0; i < 5; i++) glow.box([-0.28 + i * 0.14, 1.86 - (i % 2) * 0.12, 0.5], [0.1, 0.08, 0.01], MIXED[i]);
      glow.box([0, 1.5, 0.5], [0.16, 0.08, 0.01], "#ffffff");
      k.box([0, 1.16, 0.56], [1, 0.1, 0.44], INK, [0.25, 0, 0]);
      k.tube([-0.26, 1.3, 0.58], [0.05, 0.22, 0.05], STEEL);
      k.ball([-0.26, 1.42, 0.58], [0.13, 0.13, 0.13], "#ff6b5f");
      for (const [x, c] of [[0.1, "#ffd36b"], [0.28, "#6fb7d6"]] as const) k.tube([x, 1.23, 0.62], [0.11, 0.06, 0.11], c);
    });
    k.box([1.9, 0.45, 0.62], [2.9, 0.9, 0.8], WOOD);
    screen(k, glow, [1.9, 1.62, 0.62], 1.9, 1.05, "#f7a8d0", n);
    k.box([0.95, 1, 0.7], [0.46, 0.2, 0.46], CREAM);
    k.box([2.9, 0.98, 0.7], [0.5, 0.16, 0.36], INK);
    for (let i = 0; i < 9; i++) k.box([0.75 + i * 0.25, 0.4, 0.98], [0.2, 0.62, 0.12], MIXED[(i + n) % 6]);
    rug(k, 1, 3.4, 4.4, 2.6, tone, true);
    beanbag(k, 0.2, 3.5, "#e8806c");
    beanbag(k, 1.9, 3.7, "#6fb7d6");
    for (const x of [0.4, 1.5]) k.box([x, 0.12, 2.5], [0.5, 0.1, 0.3], INK, [0, x, 0]);
    if (n % 2) person(k, 1.9, -0.12, 3.75, PI, n);
    glow.box([0, 4.3, 0.2], [7.4, 0.07, 0.07], "#ff9fd0");
  },
  robot(k, glow, tone, n) {
    k.at(-2, 0, 0.85, 0, () => bench(k, 3.6));
    k.at(2.35, 0, 0.1, 0, () => toolboard(k, 2.6, 2.9));
    // The arm.
    k.at(-1.6, 1.36, 0.8, 0.5, () => {
      k.tube([0, 0.1, 0], [0.5, 0.2, 0.5], INK);
      k.box([0, 0.5, 0], [0.2, 0.8, 0.2], tone, [0, 0, 0.3]);
      k.ball([-0.14, 0.9, 0], [0.26, 0.26, 0.26], CREAM);
      k.box([0.2, 1.08, 0], [0.8, 0.17, 0.17], tone, [0, 0, 0.35]);
      for (const s of [-1, 1]) k.box([0.66, 1.1 + s * 0.08, 0], [0.24, 0.05, 0.1], STEEL, [0, 0, s * 0.3 - 0.5]);
    });
    k.at(1.5, 0, 2.6, -0.35, () => {
      // A small helper with round eyes.
      k.box([0, 0.86, 0], [0.86, 0.86, 0.62], CREAM);
      k.box([0, 1.62, 0], [0.96, 0.62, 0.66], tone);
      k.box([0, 1.6, 0.31], [0.76, 0.4, 0.06], INK);
      for (const s of [-1, 1]) {
        glow.tube([s * 0.19, 1.62, 0.35], [0.19, 0.03, 0.19], "#9ff0e0", [PI / 2, 0, 0]);
        k.tube([s * 0.56, 0.92, 0.06], [0.17, 0.72, 0.17], STEEL, [0.3, 0, s * 0.25]);
        k.tube([s * 0.24, 0.24, 0], [0.24, 0.44, 0.3], INK);
      }
      k.tube([0, 2.06, 0], [0.04, 0.3, 0.04], STEEL);
      glow.ball([0, 2.24, 0], [0.16, 0.16, 0.16], "#ff8f7f");
      glow.box([0, 0.94, 0.32], [0.34, 0.2, 0.02], "#ffd36b");
    });
    k.at(3.1, 0, 1, 0, () => {
      k.box([0, 0.5, 0], [1.2, 1, 0.9], "#8b95a5");
      for (const s of [-1, 1]) k.box([s * 0.5, 1.6, 0], [0.1, 1.2, 0.1], INK);
      k.box([0, 2.2, 0], [1.1, 0.12, 0.3], INK);
      k.box([0, 1.72, 0], [1, 0.08, 0.1], STEEL);
      k.box([0.1, 1.6, 0.04], [0.2, 0.26, 0.2], tone);
      k.box([0, 1.06, 0], [0.9, 0.06, 0.8], INK);
      k.cone([0.1, 1.26, 0], [0.34, 0.36, 0.34], "#f29bb0");
    });
    for (let i = 0; i < 4; i++) k.box([-3.2 + (i % 2) * 0.72, 0.28 + floor(i / 2) * 0.5, 3.3], [0.66, 0.46, 0.6], MIXED[(i + n) % 6]);
    k.ring([-0.6, 0.1, 4.2], [1.2, 0.9, 1.2], "#f0944d");
  },
  data(k, glow, tone, n) {
    desk(k, -1.9, 1, 3.2);
    screen(k, glow, [-2.55, 1.82, 0.85], 1.15, 0.72, tone, n);
    screen(k, glow, [-1.2, 1.82, 0.85], 1.15, 0.72, "#9fe0c6", n + 4);
    keys(k, -1.9, 1.3);
    chair(k, -1.9, 2.2, tone);
    // Bars on the wall and a net of glowing points overhead.
    for (let i = 0; i < 7; i++) {
      const h = 0.3 + (hash("b" + n + i) % 100) / 80;
      glow.box([1.55 + i * 0.32, 1.35 + h / 2, 0.12], [0.22, h, 0.08], MIXED[i % 6]);
    }
    k.box([2.5, 1.3, 0.14], [2.5, 0.06, 0.1], INK);
    const nodes: V3[] = Array.from({ length: 13 }, (_, i) => [-2.6 + (i % 5) * 1.3 + 0.4 * sin(i * 5 + n), 3.75 + 0.42 * sin(i * 2.3), 2.1 + (i % 3) * 1.1]);
    nodes.forEach((p, i) => {
      glow.ball(p, [0.17, 0.17, 0.17], i % 3 ? "#ffe6a0" : "#a9dcf5");
      const q = nodes[(i * 4 + 3) % 13],
        a = new T.Vector3(...p),
        b = new T.Vector3(...q),
        long = a.distanceTo(b);
      if (long > 3.4) return;
      const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()), "YXZ");
      k.tube(a.add(b).multiplyScalar(0.5).toArray() as V3, [0.02, long, 0.02], "#8a8fc0", [e.x, e.y, e.z]);
    });
    k.at(1.9, 0, 2.9, 0, () => {
      k.tube([0, 0.4, 0], [0.8, 0.8, 0.8], WOOD);
      k.ball([0, 1.3, 0], [1.15, 1.15, 1.15], "#3f4a8c");
      k.ring([0, 1.3, 0], [1.9, 0.35, 1.9], "#ffc94d", [0.35, 0, 0.2]);
      for (let i = 0; i < 16; i++) glow.ball([0.57 * sin(i * 2.4) * cos(i), 1.3 + 0.57 * sin(i), 0.57 * cos(i * 2.4) * cos(i)], [0.07, 0.07, 0.07], "#fff3cf");
    });
    rug(k, 1.9, 3, 2.8, 2.8, "#8f92cf", true);
    if (n % 2) person(k, -1.9, 0, 2.15, PI, n);
  },
  web(k, glow, tone, n) {
    desk(k, 1.8, 1, 3.3, CREAM);
    screen(k, glow, [1.7, 1.95, 0.8], 1.75, 1.02, tone, n);
    keys(k, 1.7, 1.32);
    mug(k, 2.85, 1.07, 1.3, "#e8806c");
    chair(k, 1.7, 2.2, "#f29bb0");
    // Colour cards pinned to a board.
    k.box([-2.7, 2.7, 0.08], [2, 1.7, 0.08], "#e9cfa4");
    for (let i = 0; i < 9; i++) k.box([-3.3 + (i % 3) * 0.6, 3.25 - floor(i / 3) * 0.52, 0.14], [0.46, 0.4, 0.02], [tone, ...MIXED, CREAM, "#a9dcf5"][i], [0, 0, 0.08 * sin(i * 3 + n)]);
    sofa(k, -2.45, 2.2, 2.5, "#8fb7dc", 0.2);
    rug(k, -1.4, 3.6, 3.6, 2.1, tone);
    k.box([-1.3, 0.4, 3.7], [1.5, 0.1, 0.85], WOOD);
    for (const s of [-1, 1]) k.box([-1.3 + s * 0.6, 0.2, 3.7], [0.1, 0.4, 0.7], DARKWOOD);
    k.box([-1.4, 0.49, 3.7], [0.6, 0.06, 0.4], "#6fb7d6", [0, 0.3, 0]);
    k.plant([3.4, 0, 3.6], 1.5, "#cf8058");
    if (n % 2) person(k, 1.7, 0, 2.15, PI, n);
  },
  phone(k, glow, tone, n) {
    // A phone taller than a person.
    k.at(-2.3, 0, 1, 0.18, () => {
      k.box([0, 2, 0], [1.9, 3.7, 0.22], INK);
      glow.box([0, 2.02, 0.12], [1.7, 3.3, 0.02], mix(tone, "#fff8ec", 0.55));
      glow.box([0, 3.35, 0.14], [1.5, 0.42, 0.02], tone);
      for (let i = 0; i < 9; i++) glow.box([-0.5 + (i % 3) * 0.5, 2.7 - floor(i / 3) * 0.5, 0.14], [0.38, 0.38, 0.02], MIXED[(i + n) % 6]);
      glow.box([0, 1.1, 0.14], [1.4, 0.34, 0.02], "#ffffff");
      glow.box([0, 0.68, 0.14], [1.4, 0.34, 0.02], CREAM);
      k.box([0, 0.08, 0.2], [2.1, 0.16, 0.8], WOOD);
    });
    for (const [x, z, c] of [[0.6, 2.6, tone], [2.2, 3.1, "#f29bb0"], [0.9, 4, "#79cfa6"]] as const) {
      k.tube([x, 0.28, z], [1, 0.56, 1], c);
      k.tube([x, 0.58, z], [0.92, 0.1, 0.92], mix(c, "#ffffff", 0.35));
    }
    k.tube([1.6, 0.6, 3.5], [0.9, 0.06, 0.9], CREAM);
    k.tube([1.6, 0.3, 3.5], [0.1, 0.6, 0.1], INK);
    k.box([2.5, 0.95, 0.5], [2.4, 0.12, 0.7], WOOD);
    for (let i = 0; i < 5; i++) {
      k.box([1.65 + i * 0.42, 1.3, 0.5], [0.3, 0.58, 0.06], INK, [-0.2, 0, 0]);
      glow.box([1.65 + i * 0.42, 1.3, 0.54], [0.25, 0.48, 0.02], MIXED[(i + n) % 6], [-0.2, 0, 0]);
    }
    k.box([2.5, 0.45, 0.4], [2.3, 0.9, 0.5], CREAM);
    lampStand(k, glow, 3.4, 2.2, "#f4b84a");
    if (n % 2) person(k, 2.2, -0.14, 3.1, 0.3, n);
  },
  server(k, glow, tone, n) {
    for (let r = 0; r < 3; r++)
      k.at(-3.2 + r * 1.12, 0, 0.75, 0, () => {
        k.box([0, 1.6, 0], [1.02, 3.2, 1], "#5a6180");
        for (let i = 0; i < 9; i++) {
          k.box([0, 0.4 + i * 0.32, 0.5], [0.88, 0.26, 0.04], i % 4 === 2 ? tone : "#434968");
          for (let j = 0; j < 4; j++) if (hash("s" + n + r + i + j) % 3) glow.box([-0.32 + j * 0.13, 0.4 + i * 0.32, 0.53], [0.06, 0.06, 0.01], ["#8ff0b8", "#ffd36b", "#ff8f7f", "#9fd8ff"][(i + j + r) % 4]);
        }
      });
    for (let i = 0; i < 5; i++) k.tube([-3.3 + i * 0.52, 3.72, 0.75], [0.09, 1, 0.09], MIXED[i % 6]);
    k.box([-1.6, 4.2, 0.75], [4.4, 0.12, 0.9], STEEL);
    desk(k, 2.2, 1, 2.8);
    screen(k, glow, [2.1, 1.85, 0.85], 1.4, 0.8, "#8ff0b8", n);
    keys(k, 2.1, 1.3);
    mug(k, 3, 1.07, 1.35, CREAM);
    chair(k, 2.1, 2.2, "#6d78a8", 0.3);
    for (let i = 0; i < 12; i++) k.ball([-2.4 + i * 0.34, 0.04, 2 + 0.36 * sin(i * 0.8)], [0.38, 0.08, 0.1], MIXED[2], [0, 0.6 * cos(i * 0.8), 0]);
    k.box([-2.7, 0.35, 3.7], [0.9, 0.7, 0.8], "#d2a374");
    k.box([-2.7, 0.72, 3.7], [0.92, 0.04, 0.2], CREAM);
    if (n % 2) person(k, 2.1, 0, 2.15, PI + 0.3, n);
  },
  study(k, glow, tone, n) {
    shelf(k, -2.95, 0.06, 0.34, 1.9, 6, n);
    shelf(k, 2.95, 0.06, 0.34, 1.9, 6, n + 9);
    k.at(-1.7, 0, 0.95, 0, () => {
      for (const s of [-1, 1]) k.box([s * 0.26, 2, 0], [0.08, 4, 0.1], WOOD, [-0.12, 0, 0]);
      for (let i = 0; i < 8; i++) k.box([0, 0.4 + i * 0.46, 0.19 - i * 0.055], [0.5, 0.06, 0.08], WOOD);
    });
    rug(k, 0.2, 3.1, 4.2, 2.8, tone, true);
    k.at(1.1, 0, 2.9, -0.5, () => {
      k.box([0, 0.4, 0], [1.15, 0.5, 1.05], "#c9705c");
      k.box([0, 1.05, -0.42], [1.15, 1.2, 0.28], "#c9705c");
      for (const s of [-1, 1]) k.box([s * 0.55, 0.72, 0.02], [0.24, 0.5, 1.05], "#b9614f");
    });
    lampStand(k, glow, 2.15, 2.3, "#f4e3b0");
    k.tube([-0.6, 0.62, 3.1], [0.95, 0.07, 0.95], WOOD);
    k.tube([-0.6, 0.3, 3.1], [0.12, 0.6, 0.12], DARKWOOD);
    for (let i = 0; i < 4; i++) k.box([-0.7, 0.7 + i * 0.09, 3.1], [0.5, 0.08, 0.36], MIXED[(i + n) % 6], [0, i * 0.3, 0]);
    mug(k, -0.32, 0.66, 3.3, CREAM);
    for (let i = 0; i < 6; i++) k.box([-2.9, 0.05 + i * 0.1, 2.6], [0.62, 0.09, 0.44], MIXED[(i * 2 + n) % 6], [0, i * 0.22, 0]);
    if (n % 2) person(k, 1.1, 0, 2.95, -0.5, n);
    else cat(k, 1.1, 0.66, 2.95, -0.4, "#f0a55c");
  },
  studio(k, glow, tone, n) {
    k.box([-2.3, 1.2, 0.9], [2.6, 0.14, 0.8], INK);
    k.box([-2.3, 1.3, 1], [2.5, 0.06, 0.5], CREAM);
    for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) k.box([-3.44 + i * 0.176, 1.35, 0.9], [0.09, 0.06, 0.3], INK);
    for (const s of [-1, 1]) k.box([-2.3 + s * 0.95, 0.56, 0.9], [0.1, 1.2, 0.6], INK, [0, 0, s * 0.18]);
    for (const x of [-3.4, -1.2]) {
      k.box([x, 2.2, 0.5], [0.7, 1.05, 0.55], INK);
      k.tube([x, 2.02, 0.79], [0.5, 0.05, 0.5], STEEL, [PI / 2, 0, 0]);
      k.tube([x, 2.02, 0.81], [0.24, 0.06, 0.24], tone, [PI / 2, 0, 0]);
      k.tube([x, 2.5, 0.79], [0.25, 0.05, 0.25], STEEL, [PI / 2, 0, 0]);
    }
    // Guitar on a stand.
    k.at(1.25, 0, 0.9, 0.2, () => {
      k.ball([0, 0.75, 0], [0.86, 0.9, 0.18], "#d98a4a");
      k.ball([0, 1.25, 0], [0.64, 0.66, 0.18], "#d98a4a");
      k.tube([0, 0.98, 0.08], [0.26, 0.05, 0.26], INK, [PI / 2, 0, 0]);
      k.box([0, 2.05, 0.02], [0.11, 1.4, 0.07], DARKWOOD);
      k.box([0, 2.85, 0], [0.2, 0.32, 0.07], INK);
    });
    k.box([2.7, 0.5, 0.7], [1.6, 1, 0.85], WOOD);
    k.box([2.7, 1.07, 0.75], [1.1, 0.14, 0.8], CREAM);
    k.tube([2.6, 1.17, 0.75], [0.72, 0.04, 0.72], INK);
    k.tube([2.6, 1.2, 0.75], [0.24, 0.03, 0.24], tone);
    k.box([3.06, 1.22, 0.75], [0.05, 0.05, 0.5], STEEL, [0, 0.4, 0]);
    for (let i = 0; i < 6; i++) k.box([2.1 + i * 0.22, 0.42, 1.14], [0.05, 0.6, 0.05], MIXED[(i + n) % 6]);
    for (let i = 0; i < 24; i++) k.box([-3.7 + (i % 12) * 0.26, 3.4 + floor(i / 12) * 0.5, 0.1], [0.24, 0.46, 0.12 + 0.08 * ((i * 5) % 3)], i % 2 ? "#8f7fb8" : "#a998cf");
    rug(k, 0, 3.4, 5, 2.4, tone);
    k.at(-0.9, 0, 3.6, 0.5, () => {
      for (let i = 0; i < 3; i++) k.tube([0.26 * sin(i * 2.1), 0.6, 0.26 * cos(i * 2.1)], [0.05, 1.3, 0.05], INK, [0.35 * cos(i * 2.1), 0, -0.35 * sin(i * 2.1)]);
      k.box([0, 1.42, 0], [0.5, 0.36, 0.34], INK);
      k.tube([0, 1.42, 0.28], [0.27, 0.26, 0.27], STEEL, [PI / 2, 0, 0]);
      glow.ball([0.18, 1.66, 0.1], [0.08, 0.08, 0.08], "#ff6b5f");
    });
    if (n % 2) person(k, 1.4, 0, 3.4, -0.4, n, false);
  },
  shop(k, glow, tone, n) {
    shelf(k, -2.6, 0.9, 0.34, 2.4, 4, n, "boxes");
    shelf(k, 2.6, 0.9, 0.34, 2.4, 4, n + 3, "boxes");
    for (const x of [-2.6, 2.6]) k.box([x, 0.45, 0.4], [2.5, 0.9, 0.6], mix(tone, "#ffffff", 0.3));
    k.box([0.2, 0.62, 2.7], [4, 1.24, 0.95], tone);
    k.box([0.2, 1.28, 2.7], [4.2, 0.1, 1.15], WOOD);
    for (let i = 0; i < 9; i++) k.box([-1.64 + i * 0.46, 0.62, 3.19], [0.08, 1.1, 0.03], CREAM);
    k.at(1.5, 1.33, 2.65, PI, () => {
      k.box([0, 0.2, 0], [0.7, 0.4, 0.6], CREAM);
      k.box([0, 0.55, 0.12], [0.6, 0.34, 0.1], INK, [-0.3, 0, 0]);
    });
    for (let i = 0; i < 4; i++) {
      k.tube([-1.4 + i * 0.42, 1.55, 2.7], [0.34, 0.44, 0.34], "#e4f3f5");
      k.tube([-1.4 + i * 0.42, 1.5, 2.7], [0.3, 0.3, 0.3], MIXED[(i + n) % 6]);
      k.tube([-1.4 + i * 0.42, 1.8, 2.7], [0.36, 0.06, 0.36], WOOD);
    }
    for (let i = 0; i < 13; i++) k.box([-3.6 + i * 0.6, 4.06, 0.55], [0.6, 0.06, 1.1], i % 2 ? CREAM : tone, [0.3, 0, 0]);
    k.box([-3, 0.3, 3.9], [1, 0.6, 0.8], WOOD);
    for (let i = 0; i < 8; i++) k.ball([-3.3 + (i % 4) * 0.2, 0.66 + floor(i / 4) * 0.12, 3.8 + (i % 2) * 0.2], [0.24, 0.24, 0.24], n % 2 ? "#f08a4f" : "#e8605c");
    person(k, 0.5, 0, 1.9, 0, n, false);
  },
  tea(k, glow, tone, n) {
    k.box([0.2, 0.42, 3], [2.3, 0.1, 1.5], DARKWOOD);
    for (const s of [-1, 1]) for (const q of [-1, 1]) k.box([0.2 + s * 1, 0.2, 3 + q * 0.6], [0.12, 0.4, 0.12], DARKWOOD);
    k.tube([0, 0.6, 3], [0.36, 0.26, 0.36], "#5f8f86");
    k.tube([0.24, 0.62, 3], [0.06, 0.2, 0.06], "#5f8f86", [0, 0, -0.9]);
    for (const [x, z] of [[0.75, 2.8], [-0.55, 3.35], [0.6, 3.4]]) mug(k, x, 0.47, z, CREAM);
    for (const [x, z, c] of [[-1.5, 3, tone], [1.9, 3, "#e8806c"], [0.2, 4.3, "#f4b84a"]] as const) k.box([x, 0.09, z], [0.95, 0.16, 0.95], c, [0, 0.1, 0]);
    // Paper screens and a scroll.
    for (const s of [-1, 1]) {
      glow.box([s * 2.85, 2, 0.12], [1.9, 3.3, 0.04], "#fff3d6");
      for (let i = 0; i <= 3; i++) k.box([s * 2.85 - 0.95 + i * 0.633, 2, 0.17], [0.07, 3.3, 0.06], DARKWOOD);
      for (let i = 0; i <= 5; i++) k.box([s * 2.85, 0.4 + i * 0.64, 0.17], [1.96, 0.06, 0.06], DARKWOOD);
    }
    k.at(-3.2, 0, 1.6, 0, () => {
      k.box([0, 0.35, 0], [1.1, 0.7, 0.7], DARKWOOD);
      k.box([0, 0.8, 0], [0.8, 0.2, 0.44], "#6f8fa5");
      k.tube([0.02, 1.1, 0], [0.12, 0.6, 0.12], "#7b543c", [0, 0, 0.4]);
      k.tube([-0.2, 1.42, 0], [0.09, 0.5, 0.09], "#7b543c", [0, 0, -0.7]);
      for (const [x, y, s] of [[-0.02, 1.62, 0.62], [0.36, 1.46, 0.46], [-0.36, 1.4, 0.44]]) k.leaf([x, y, 0], [s, s * 0.55, s * 0.8], GREEN);
    });
    for (const x of [-1.9, 1.9]) {
      k.tube([x, 4, 2.6], [0.03, 0.8, 0.03], INK);
      glow.ball([x, 3.35, 2.6], [0.78, 0.7, 0.78], "#ffe6b0");
      for (const y of [3.02, 3.68]) k.tube([x, y, 2.6], [0.34, 0.06, 0.34], INK);
    }
    cat(k, 1.9, 0.17, 3, -0.8, n % 2 ? "#6b7086" : "#f6efe2");
    if (n % 2) person(k, -1.5, -0.5, 3, PI / 2, n);
  },
  garden(k, glow, tone, n) {
    k.at(-2.2, 0, 0.9, 0, () => {
      k.box([0, 1, 0], [3.1, 0.1, 1], WOOD);
      k.box([0, 0.35, 0], [2.9, 0.08, 0.9], WOOD);
      for (const s of [-1, 1]) k.box([s * 1.45, 0.5, 0], [0.12, 1, 0.9], DARKWOOD);
    });
    for (let i = 0; i < 6; i++) k.plant([-3.4 + i * 0.5, i % 2 ? 1.05 : 0.4, 0.95], 0.62 + 0.12 * (i % 3), MIXED[(i + n) % 6], GREEN, i % 3 ? undefined : "#f291ad");
    for (let i = 0; i < 5; i++) {
      const x = -3 + i * 1.5,
        z = 2 + (i % 2) * 1.2;
      k.tube([x, 4.2, z], [0.03, 0.8, 0.03], WOOD);
      k.tube([x, 3.7, z], [0.5, 0.3, 0.5], "#d99a6c");
      for (let j = 0; j < 7; j++) k.leaf([x + 0.3 * sin(j * 2.1), 3.7 - 0.1 * j, z + 0.3 * cos(j * 2.1)], [0.36, 0.3, 0.36], j % 2 ? GREEN : "#93c95c");
    }
    for (const [x, z, s] of [[2.9, 1, 2.6], [3.3, 2.7, 1.7], [-3.3, 3.4, 1.9], [1.7, 0.9, 1.5]]) k.plant([x, 0, z], s, x > 2 ? "#6f9fb0" : "#cf8058", "#5a9e55", x < 0 ? "#ffd36b" : undefined);
    k.at(0.7, 0, 3.1, -0.3, () => {
      k.tube([0, 0.7, 0], [1.3, 0.08, 1.3], CREAM);
      k.tube([0, 0.35, 0], [0.12, 0.7, 0.12], INK);
      k.box([-0.1, 0.8, 0], [0.8, 0.05, 0.5], STEEL);
      k.box([-0.1, 1.05, -0.24], [0.8, 0.5, 0.05], INK, [-0.2, 0, 0]);
      glow.box([-0.1, 1.05, -0.2], [0.7, 0.4, 0.03], tone, [-0.2, 0, 0]);
    });
    k.at(-0.7, 0, 3.5, 1, () => {
      k.tube([0, 0.34, 0], [0.42, 0.5, 0.42], "#6fb7d6");
      k.tube([0.32, 0.46, 0], [0.09, 0.5, 0.09], "#6fb7d6", [0, 0, -0.9]);
    });
    if (n % 2) person(k, 0.75, 0, 4, PI, n);
  },
  art(k, glow, tone, n) {
    k.at(-1.9, 0, 2.1, 0.35, () => {
      for (const s of [-1, 1]) k.box([s * 0.5, 1.3, 0], [0.1, 2.7, 0.1], WOOD, [0, 0, s * 0.12]);
      k.box([0, 1.3, -0.4], [0.1, 2.7, 0.1], WOOD, [0.3, 0, 0]);
      k.box([0, 0.9, 0.1], [1.7, 0.1, 0.26], WOOD);
      k.box([0, 1.72, 0.1], [1.5, 1.5, 0.08], CREAM);
      k.box([0, 2.05, 0.16], [1.36, 0.72, 0.02], "#8fd0ee");
      k.box([0, 1.36, 0.16], [1.36, 0.66, 0.02], "#9fce74");
      k.ball([0.35, 2.15, 0.17], [0.34, 0.34, 0.03], "#ffd36b");
      k.ball([-0.3, 1.66, 0.17], [0.7, 0.44, 0.03], tone);
    });
    for (let i = 0; i < 4; i++) k.box([2.2 + i * 0.32, 0.75, 0.4 + i * 0.16], [1.2, 1.4 - i * 0.16, 0.07], [tone, "#f29bb0", "#8fd0ee", "#ffd36b"][i], [-0.14, 0, 0]);
    k.box([1.9, 0.9, 2.2], [1.7, 0.1, 0.9], WOOD);
    for (const s of [-1, 1]) k.box([1.9 + s * 0.7, 0.45, 2.2], [0.1, 0.9, 0.7], DARKWOOD);
    for (let i = 0; i < 6; i++) {
      k.tube([1.3 + i * 0.24, 1.06, 2.1 + (i % 2) * 0.22], [0.2, 0.22, 0.2], MIXED[i]);
      if (i % 2) k.tube([1.3 + i * 0.24, 1.3, 2.1 + (i % 2) * 0.22], [0.035, 0.5, 0.035], WOOD, [0.1, 0, 0.14]);
    }
    for (let i = 0; i < 16; i++) k.ball([-2.6 + (hash("p" + n + i) % 240) / 100, 0.01, 2.2 + (hash("q" + n + i) % 200) / 100], [0.26, 0.03, 0.22], MIXED[i % 6]);
    k.tube([-0.4, 0.4, 3.2], [0.5, 0.8, 0.5], WOOD);
    k.at(3.1, 0, 3.7, -0.5, () => k.plant([0, 0, 0], 1.5, "#e0b089"));
    if (n % 2) person(k, -0.6, 0.06, 3.3, PI - 0.8, n);
  },
};

const YEAR = 365 * 864e5;
/** One project's room. */
export function projectRoom(p: Project, theme: Theme, now = Date.now()): Made {
  const glow = new Kit(),
    k = new Kit(glow),
    tone = toneOf(p),
    n = hash(p.name) % 997,
    age = p.updated_at ? (now - Date.parse(p.updated_at)) / YEAR : 2;
  shell(k, glow, tone, CELL.w, FLOORS[theme], n, WALLS[(Object.keys(FLOORS).indexOf(theme) * 3 + (n % 2)) % 8]);
  if (!["study", "shop", "tea", "studio"].includes(theme)) pane(k, glow, theme === "game" || theme === "robot" ? 0 : -0.1, 3.05, 1.7, 1.3);
  FURNISH[theme](k, glow, tone, n);
  if (theme !== "tea" && theme !== "garden") hangingLamp(k, glow, 0, CELL.h, 3, 0.5, tone, 0.8);
  // Stars hang from the ceiling. One for each of the first dozen.
  const stars = min(12, p.stars ?? 0);
  for (let i = 0; i < stars; i++) {
    const x = -3.3 + (i * 6.6) / max(1, stars - 1 || 1);
    k.tube([x, CELL.h - 0.24 - 0.12 * (i % 3), 4.6], [0.015, 0.5 + 0.24 * (i % 3), 0.015], INK);
    const y = CELL.h - 0.6 - 0.24 * (i % 3);
    glow.slab(Array.from({ length: 10 }, (_, j) => [x + (j % 2 ? 0.1 : 0.23) * sin((j * PI) / 5), y + (j % 2 ? 0.1 : 0.23) * cos((j * PI) / 5)] as [number, number]), 4.56, 4.64, "#ffd24d");
  }
  // Fresh work has flowers out. Work left alone for years is half packed away.
  if (age < 1) {
    k.tube([3.5, 0.3, 4.9], [0.32, 0.6, 0.32], "#6fb7d6");
    for (let i = 0; i < 7; i++) {
      k.tube([3.5 + 0.12 * sin(i * 2), 0.8, 4.9 + 0.12 * cos(i * 2)], [0.03, 0.5, 0.03], GREEN, [0.3 * cos(i * 2), 0, -0.3 * sin(i * 2)]);
      k.ball([3.5 + 0.24 * sin(i * 2), 1.1, 4.9 + 0.24 * cos(i * 2)], [0.22, 0.2, 0.22], ["#f291ad", "#ffd36b", "#fff3ee"][i % 3]);
    }
  } else if (age > 4)
    for (const [x, y, z, s, a] of [[3.3, 0.32, 4.6, 0.64, 0.2], [3.35, 0.9, 4.6, 0.52, -0.2], [2.6, 0.27, 5, 0.54, 0.5]]) {
      k.box([x, y, z], [s * 1.2, s, s], "#d2a374", [0, a, 0]);
      k.box([x, y + s / 2, z], [s * 1.21, 0.02, s * 0.22], CREAM, [0, a, 0]);
    }
  const high = ["study", "shop", "tea"].includes(theme);
  return { body: k.geometry(), glow: glow.geometry(), board: high ? { at: [0, 3.05, 0.2], size: [2.5, 1.56] } : theme === "studio" ? { at: [1.9, 3.3, 0.14], size: [2.6, 1.62] } : { at: [theme === "robot" ? -2.35 : theme === "phone" || theme === "server" || theme === "web" ? 2.45 : theme === "data" ? -2.3 : -2.35 + (theme === "game" ? 4.75 : 0), 3.35, 0.14], size: [2.2, 1.38] } };
}

/** The room the person lives in, twice as wide. */
export function livingRoom(name: string, commits: number): Made {
  const glow = new Kit(),
    k = new Kit(glow),
    n = hash(name) % 997,
    tone = MIXED[n % 6];
  shell(k, glow, tone, CELL.w * 2, 0, n);
  pane(k, glow, 0.6, 2.75, 4.4, 2.3);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box([0.6 + s * (2.35 + i * 0.17), 2.55, 0.32 + 0.06 * (i % 2)], [0.2, 3.2, 0.14], mix(tone, "#ffffff", 0.35 + 0.1 * i));
  k.tube([0.6, 4.15, 0.32], [0.07, 6, 0.07], WOOD, [0, 0, PI / 2]);
  // Desk by the window with its owner at work.
  desk(k, -5.6, 1, 3.4);
  screen(k, glow, [-6.2, 1.9, 0.82], 1.3, 0.82, tone, n);
  screen(k, glow, [-4.75, 1.9, 0.82], 1.3, 0.82, "#9fe0c6", n + 7);
  keys(k, -5.6, 1.32);
  mug(k, -4.4, 1.07, 1.35, "#e8806c");
  chair(k, -5.6, 2.25, "#6d78a8");
  person(k, -5.6, 0, 2.2, PI, n);
  // Shelves fill up with the work done.
  shelf(k, 5.9, 0.06, 0.34, 1.9, 3 + min(3, floor(Math.log10(commits + 1))), n);
  k.plant([4.4, 0, 0.8], 2.1, "#cf8058", "#5a9e55");
  rug(k, 0.7, 3.4, 5.4, 2.9, tone);
  sofa(k, 0.6, 2.2, 3.4, mix(tone, "#8fa5c8", 0.55));
  k.box([0.6, 0.42, 3.9], [2, 0.1, 0.95], WOOD);
  for (const s of [-1, 1]) k.box([0.6 + s * 0.85, 0.2, 3.9], [0.1, 0.4, 0.8], DARKWOOD);
  k.box([0.2, 0.52, 3.9], [0.66, 0.06, 0.46], "#6fb7d6", [0, 0.3, 0]);
  mug(k, 1.1, 0.47, 3.8, CREAM);
  cat(k, 1.7, 0.74, 2.3, 0.3, n % 2 ? "#f0a55c" : "#6b7086");
  lampStand(k, glow, -1.9, 2, "#f4e3b0");
  // Kitchen corner.
  k.at(6.9, 0, 3.4, -PI / 2, () => {
    k.box([0, 0.5, 0.2], [3, 1, 0.9], CREAM);
    k.box([0, 1.03, 0.22], [3.1, 0.08, 1], WOOD);
    for (let i = 0; i < 3; i++) k.box([-1 + i, 0.5, 0.67], [0.9, 0.84, 0.04], mix(tone, "#ffffff", 0.4));
    k.ball([-0.7, 1.25, 0.2], [0.44, 0.4, 0.44], "#e8806c");
    k.tube([0.5, 1.14, 0.2], [0.5, 0.14, 0.5], INK);
    k.box([0, 2.6, 0], [3, 0.8, 0.5], CREAM);
  });
  k.at(6.85, 0, 1.4, -PI / 2, () => {
    k.box([0, 1.35, 0], [1.1, 2.7, 0.9], "#a9d8d0");
    k.box([0, 1.7, 0.46], [1.1, 0.04, 0.03], INK);
    for (const y of [1.2, 2.1]) k.box([0.4, y, 0.5], [0.07, 0.5, 0.07], STEEL);
    for (let i = 0; i < 4; i++) k.box([-0.3 + i * 0.16, 2.2 - (i % 2) * 0.3, 0.47], [0.13, 0.16, 0.02], MIXED[i]);
  });
  for (let i = 0; i < 3; i++) k.box([-7.2, 0.3 + i * 0.5, 3.6], [0.9, 0.48, 0.8], MIXED[(i + n) % 6]);
  k.plant([-7.2, 1.54, 3.6], 0.9, "#6f9fb0", GREEN, "#f291ad");
  for (const x of [-5.6, 0.6, 5]) hangingLamp(k, glow, x, CELL.h, 3.2, 0.45, tone, 0.8);
  for (let i = 0; i < 27; i++) glow.ball([-7.6 + i * 0.585, 4.2 - 0.26 * abs(sin((i * PI) / 6)), 0.3], [0.1, 0.12, 0.1], i % 2 ? "#fff0b8" : "#ffc9b8");
  return { body: k.geometry(), glow: glow.geometry(), board: { at: [-5.5, 3.45, 0.14], size: [2.9, 1.4] } };
}

/** An empty room, freshly swept, waiting for the next project. */
export function spareRoom(name: string, i: number): Made {
  const glow = new Kit(),
    k = new Kit(glow),
    n = hash(name + i) % 997,
    tone = ["#a9cfe0", "#e7c79a", "#b9d3a4", "#d6bcdc"][n % 4];
  shell(k, glow, tone, CELL.w, 0, n);
  pane(k, glow, -1.9, 2.7, 2.6, 2);
  // Sun on the floor, a ladder, paint and boxes.
  k.box([-1.3, 0.01, 3], [2.4, 0.02, 2.4], "#f6dca2", [0, 0.25, 0]);
  k.at(2.9, 0, 1.3, 0.3, () => {
    for (const q of [-1, 1]) {
      for (const s of [-1, 1]) k.box([s * 0.38, 1.2, q * 0.42], [0.09, 2.5, 0.12], "#f0b65a", [-q * 0.32, 0, 0]);
      for (let j = 0; j < 5; j++) k.box([0, 0.35 + j * 0.45, q * (0.7 - j * 0.15)], [0.76, 0.07, 0.16], WOOD);
    }
    k.box([0, 2.42, 0], [0.9, 0.08, 0.5], WOOD);
  });
  for (let j = 0; j < 3; j++) k.tube([1.5 + 0.5 * j, 0.2, 2.6 + (j % 2) * 0.3], [0.38, 0.4, 0.38], [tone, CREAM, "#f29bb0"][j]);
  for (const [x, y, z, s, a] of [[-3.1, 0.36, 1, 0.72, 0.1], [-3, 1, 1, 0.56, -0.2], [-2.1, 0.3, 1.2, 0.6, 0.5]]) {
    k.box([x, y, z], [s * 1.25, s, s], "#d2a374", [0, a, 0]);
    k.box([x, y + s / 2, z], [s * 1.26, 0.02, s * 0.22], CREAM, [0, a, 0]);
  }
  if (n % 3 === 0) cat(k, -1.2, 0.02, 3, 0.4, "#f0a55c");
  hangingLamp(k, glow, 0, CELL.h, 3, 0.5, tone, 0.8);
  return { body: k.geometry(), glow: glow.geometry(), board: { at: [1.7, 3.2, 0.14], size: [2.2, 1.38] } };
}

/** Walls, slabs and roof that hold the rooms together, plus the street in front. */
export function flatShell(cols: number, rows: number, tone: string) {
  const glow = new Kit(),
    k = new Kit(glow),
    pitch = CELL.w * 2 + 0.44,
    rise = CELL.h + 0.5,
    w = cols * pitch + 0.3,
    h = rows * rise,
    wall = mix(tone, "#fff3df", 0.6);
  for (let r = 0; r <= rows; r++) {
    k.box([0, r * rise - 0.32, CELL.d / 2 - 0.1], [w, 0.4, CELL.d + 0.5], CREAM);
    k.box([0, r * rise - 0.32, CELL.d + 0.18], [w + 0.1, 0.22, 0.12], tone);
  }
  for (let c = 0; c <= cols; c++) if (c === 0 || c === cols) k.box([-w / 2 + 0.05 + c * pitch + (c ? 0.2 : 0), h / 2 - 0.3, CELL.d / 2 - 0.1], [0.4, h, CELL.d + 0.4], wall);
  k.box([0, h / 2 - 0.3, -0.36], [w + 0.4, h, 0.3], wall);
  // Roof garden.
  const y = h - 0.12;
  for (let i = 0; i <= w / 1.1; i++) k.box([-w / 2 + i * 1.1, y + 0.45, CELL.d], [0.08, 0.9, 0.08], INK);
  k.box([0, y + 0.9, CELL.d], [w, 0.09, 0.12], INK);
  k.box([-w * 0.3, y + 1.5, 1.6], [3.4, 3, 2.6], wall);
  k.box([-w * 0.3, y + 3.1, 1.6], [3.8, 0.26, 3], tone);
  k.box([-w * 0.3 + 0.4, y + 1.1, 2.94], [1.1, 2.1, 0.08], tone);
  k.tube([w * 0.33, y + 1.7, 1.6], [2.1, 1.9, 2.1], "#c98f6d");
  k.cone([w * 0.33, y + 3.1, 1.6], [2.4, 0.9, 2.4], tone);
  for (const s of [-1, 1]) k.box([w * 0.33 + s * 0.7, y + 0.4, 1.6], [0.14, 0.8, 1.4], INK);
  for (const x of [-0.08, 0.14]) k.tube([w * x, y + 1.1, 3.4], [0.08, 2.2, 0.08], WOOD);
  k.box([w * 0.03, y + 2.1, 3.4], [w * 0.23, 0.03, 0.03], INK);
  for (let i = 0; i < 5; i++) k.box([w * (-0.055 + i * 0.042), y + 1.66, 3.4], [0.6, 0.8 + 0.2 * (i % 2), 0.04], [...MIXED, CREAM][(i * 2) % 7], [0, 0, 0.05 * sin(i * 4)]);
  for (let i = 0; i < 6; i++) k.plant([-w / 2 + 0.8 + (i * (w - 1.6)) / 5, y + 0.08, CELL.d - 0.7], 0.85 + 0.25 * (i % 2), MIXED[i], GREEN, i % 2 ? "#f291ad" : "#ffd36b");
  // Street.
  k.box([0, -0.75, 8], [170, 0.5, 5], "#efe1c8");
  k.box([0, -0.9, 14], [170, 0.4, 7.5], "#9a9ab2");
  k.box([0, -0.75, 58], [190, 0.5, 80.5], "#a9cf7c");
  k.box([0, -1, -8], [170, 0.5, 40], "#b5d489");
  k.box([0, -0.6, 17.9], [170, 0.3, 0.4], CREAM);
  for (let i = 0; i < 36; i++) k.box([-78 + i * 4.4, -0.68, 14], [2, 0.04, 0.2], CREAM);
  for (let i = 0; i < 46; i++) {
    const x = -80 + i * 3.6 + sin(i * 7),
      z = 20.5 + 3 * abs(sin(i * 3.7));
    if (i % 3) for (let j = 0; j < 5; j++) k.ball([x + 0.5 * cos(j * 2.4), -0.3 + 0.08 * (j % 2), z + 0.4 * sin(j * 2.4)], [0.24, 0.24, 0.24], ["#fff6ea", "#f291ad", "#ffd36b"][i % 3]);
    else for (let j = 0; j < 4; j++) k.leaf([x + 0.7 * cos(j * 1.7), 0, z + 0.5 * sin(j * 1.7)], [1.5, 1.2, 1.4], j % 2 ? GREEN : "#8cc152", [0, j, 0]);
  }
  // A row of far roofs and trees where the lawn ends.
  for (let i = 0; i < 26; i++) {
    const x = -82 + i * 6.5 + 2 * sin(i * 5),
      q = 5 + 3 * abs(sin(i * 2.3));
    if (abs(x) < w / 2 + 1) continue;
    k.box([x, q / 2 - 1, -16 - 3 * abs(sin(i))], [5.6, q, 5], ["#f3dcc4", "#d9e6ec", "#f6e8c8", "#e8cfd3"][i % 4]);
    k.cone([x, q + 0.2, -16 - 3 * abs(sin(i))], [8.4, 2.6, 7.6], ["#d98b7c", "#7fa6c8", "#c98f6d"][i % 3], [0, PI / 4, 0]);
    for (let j = 0; j < 4; j++) k.leaf([x + 3 + cos(j * 2), 0.6 + (j % 3) * 0.9, -11 + sin(j * 2)], [2.6, 2.2, 2.5], j % 2 ? GREEN : "#8cc152", [0, j, 0]);
  }
  for (const s of [-1, 1]) {
    k.box([s * (w / 2 + 9.4), 1.2, 2], [18, 4.6, 6], s > 0 ? "#f3d4c4" : "#cfe0ea");
    k.box([s * (w / 2 + 9.4), 3.7, 2.2], [18.6, 0.5, 6.8], s > 0 ? "#d98b7c" : "#7fa6c8");
    for (let i = 0; i < 4; i++) {
      k.box([s * (w / 2 + 3 + i * 4), 1.5, 5.02], [2, 1.9, 0.12], CREAM);
      glow.box([s * (w / 2 + 3 + i * 4), 1.5, 5.06], [1.7, 1.6, 0.12], i % 2 ? "#bfe3ee" : "#ffe9b0");
    }
    k.tube([s * (w / 2 + 2.6), 1, 8.6], [0.5, 3.4, 0.5], "#8a6248");
    for (let i = 0; i < 12; i++) k.leaf([s * (w / 2 + 2.6) + 1.7 * cos(i * 2.4) * (1 - (i % 4) * 0.16), 3 + (i % 5) * 0.56, 8.6 + 1.5 * sin(i * 2.4)], [2, 1.5, 1.9], i % 3 ? "#f3a9bd" : "#f9c9d4", [0, i, 0.2]);
  }
  return { body: k.geometry(), glow: glow.geometry(), w, h, pitch, rise };
}

/** The board on a room's wall, written by hand. */
export function boardTexture(title: string, lines: string, foot: string, tone: string, ratio: number, stars = 0) {
  const W = 1024,
    H = Math.round(W / ratio),
    c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!,
    font = getComputedStyle(document.body).getPropertyValue("--font-geist-sans") || "Arial";
  x.fillStyle = "#38365a";
  x.fillRect(0, 0, W, H);
  x.fillStyle = "#fff8e9";
  x.fillRect(16, 16, W - 32, H - 32);
  x.fillStyle = tone;
  x.fillRect(16, 16, W - 32, 150);
  x.fillStyle = "#38365a";
  x.fillRect(16, 162, W - 32, 8);
  let size = 92;
  do x.font = `900 ${size}px ${font}, sans-serif`;
  while (x.measureText(title).width > W - (stars ? 260 : 110) && (size -= 3) > 34);
  x.textBaseline = "middle";
  x.lineJoin = "round";
  x.strokeStyle = "#38365a";
  x.lineWidth = 14;
  x.strokeText(title, 48, 93);
  x.fillStyle = "#fffaf0";
  x.fillText(title, 48, 93);
  if (stars) {
    star(x, W - 170, 92, 38, "#ffd24d", "#38365a");
    x.font = `900 60px ${font}, sans-serif`;
    x.lineWidth = 12;
    x.strokeText(String(stars), W - 120, 95);
    x.fillText(String(stars), W - 120, 95);
  }
  x.fillStyle = "#38365a";
  // The biggest writing that fits. Short notes fill the board, long ones shrink, then get cut.
  const wrap = (px: number) => {
    x.font = `800 ${px}px ${font}, sans-serif`;
    const rows: string[] = [];
    let row = "";
    for (const word of lines.split(/\s+/)) {
      if (row && x.measureText(row + " " + word).width > W - 100) {
        rows.push(row);
        row = word;
      } else row = row ? row + " " + word : word;
    }
    return row ? [...rows, row] : rows;
  };
  const room = H - 122 - 182;
  let px = 88,
    rows = wrap(px);
  while (px > 50 && (rows.length * px * 1.2 > room || rows.some((r) => x.measureText(r).width > W - 90))) rows = wrap((px -= 4));
  const fit = Math.max(1, Math.floor(room / (px * 1.2)));
  if (rows.length > fit) {
    rows.length = fit;
    rows[fit - 1] += "…";
  }
  rows.forEach((r, i) => x.fillText(r, 48, 186 + px * (0.6 + i * 1.2)));
  x.font = `800 48px ${font}, sans-serif`;
  x.fillStyle = "#5a5680";
  x.fillText(foot, 48, H - 62);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
