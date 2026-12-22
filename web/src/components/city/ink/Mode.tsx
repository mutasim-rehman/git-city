"use client";

export type InkMode = "off" | "lab" | "slice";

const ALLOWED_MODES = new Set<InkMode>(["off", "lab", "slice"]);

/**
 * Preview modes are disabled in default production builds unless explicitly
 * opted in via NEXT_PUBLIC_INK_PREVIEW=1 (or NEXT_PUBLIC_RENDER_TEST=1).
 */
export function isInkPreviewEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_INK_PREVIEW === "1" ||
    process.env.NEXT_PUBLIC_RENDER_TEST === "1"
  );
}

/**
 * Whitelist ?ink=off|lab|slice. Rejects legacy (?version=2) and unknown values.
 * Leaves destination, sandbox, hour, weather, and garage query params untouched.
 */
export function parseInkMode(search: string): InkMode {
  if (!isInkPreviewEnabled()) return "off";
  const q = new URLSearchParams(search);
  if (q.get("version") === "2") return "off";
  const raw = q.get("ink");
  if (!raw) return "off";
  const normalized = raw.trim().toLowerCase() as InkMode;
  return ALLOWED_MODES.has(normalized) ? normalized : "off";
}

/**
 * Monotonic session gate so stale layout, terrain, or detail worker completions
 * arriving after a session/city/mode change can never mark the new session ready.
 */
let nextSessionToken = 1;
export function allocateInkSessionToken(): number {
  return nextSessionToken++;
}

export interface InkSessionGate {
  current(): number;
  advance(): number;
  isCurrent(token: number): boolean;
}

export function createInkSessionGate(): InkSessionGate {
  let active = allocateInkSessionToken();
  return {
    current: () => active,
    advance: () => {
      active = allocateInkSessionToken();
      return active;
    },
    isCurrent: (token: number) => token === active,
  };
}

export function isInkModeActive(mode: InkMode): boolean {
  return mode === "lab" || mode === "slice";
}
