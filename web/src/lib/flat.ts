import type { Project } from "@/lib/district/district";
import { hash } from "@/lib/district/architecture";

/** What kind of room a project gets. The choice comes from the project's own words. */
export type Theme = "game" | "robot" | "data" | "web" | "phone" | "server" | "study" | "studio" | "shop" | "tea" | "garden" | "art";
export const THEME_NAMES: Record<Theme, string> = {
  game: "Games room", robot: "Robot workshop", data: "Star lab", web: "Design studio", phone: "Phone repair shop", server: "Machine room", study: "Library",
  studio: "Sound studio", shop: "Corner shop", tea: "Tea kitchen", garden: "Plant room", art: "Painting loft",
};

const MIXED = ["#c2443c", "#2e7a78", "#dd9d2c", "#7a8038", "#3b4f8c", "#cc5a72"];
const LANGUAGE: Record<string, string> = {
  JavaScript: "#dd9d2c", TypeScript: "#3a5fa0", Python: "#2f6b8f", HTML: "#c9552f", CSS: "#5f4a94", SCSS: "#b34a74", "Jupyter Notebook": "#d0702c",
  Java: "#a5582e", Dart: "#2a8a92", "C++": "#a83c64", C: "#4c5870", "C#": "#4f8440", PHP: "#54589c", Kotlin: "#6d4aa0", Swift: "#cf5a34", Go: "#2b8a9c",
  Shell: "#5f8a3c", Ruby: "#a52f34", Rust: "#9a5432", Vue: "#33866a", Blade: "#bb4038", R: "#38629c", MATLAB: "#b8602c",
};
/** A strong colour for the project's language. */
export const toneOf = (p: Project) => LANGUAGE[p.language ?? ""] ?? MIXED[hash(p.name) % 6]!;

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
  return (["tea", "garden", "art", "study"] as const)[hash(p.name) % 4]!;
}

/** When a house already has that kind of room, take the closest one it does not have. */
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
      least = Math.min(...order.map((t) => used.get(t) ?? 0)),
      pick = order.find((t) => (used.get(t) ?? 0) === least)!;
    used.set(pick, (used.get(pick) ?? 0) + 1);
    return pick;
  });
}
