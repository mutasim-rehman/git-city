import type { Quality } from "@/ink/Finish";

// How finely the city is drawn. A computer starts on Medium, a phone on Low.
// What the player picks in the View menu counts at the next visit too.
const KEY = "northstar.quality", LEVELS: Quality[] = ["low", "medium", "high", "ultra"];

export const keepQuality = (q: Quality) => { try { localStorage.setItem(KEY, q); } catch {} };
export const firstQuality = (): Quality => {
  if (typeof window === "undefined") return "medium";
  try { const kept = LEVELS.find((q) => q === localStorage.getItem(KEY)); if (kept) return kept; } catch {}
  return window.matchMedia("(max-width: 768px)").matches ? "low" : "medium";
};
