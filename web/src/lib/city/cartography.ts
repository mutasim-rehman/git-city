/**
 * How the drawn map is coloured. The picture in public/world comes from
 * scripts/map, and the big map lays sharp streets and roofs over it when you
 * zoom in. Both read this file, so nothing changes colour on the way.
 */
export const SHEET = { x: -3200, z: -3760, side: 6400, large: "/world/island.webp", small: "/world/island-small.webp" } as const;
export const INK = "#17181d";

const ROOFS: Record<string, readonly string[]> = {
  row: ["#c9603f", "#b8513a", "#dd9152", "#e6bd85", "#a8452f"],
  mill: ["#94492f", "#3f6f72", "#a9583b", "#7d3f2f"],
  loft: ["#b8543a", "#cd7f4d", "#8f4633", "#e0b681"],
  gothic: ["#dba85f", "#c98d4d", "#ab5b3e"],
  deco: ["#f3e0b6", "#e9c88e", "#dba35f"],
  prism: ["#438a90", "#2f6975", "#63a29c"],
  slab: ["#efdcb6", "#dcbf8d", "#d2925f"],
};
const dim = (hex: string) => "#" + [0.56, 0.52, 0.62].map((k, i) => Math.round(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * k).toString(16).padStart(2, "0")).join("");

/** A building seen from high up in the south: its front wall below, its roof pushed up by its height. */
export function roofOn(kind: string | undefined, floors: number, x: number, z: number) {
  const list = ROOFS[kind ?? "loft"] ?? ROOFS.loft!,
    paint = list[Math.abs(Math.round(x * 7.3 + z * 3.1)) % list.length]!;
  return { paint, wall: dim(paint), lift: 4 + Math.min(floors, 90) * 0.62 };
}

/** Width of the ink under a road, width of the road, and its colour. */
export function roadPaint(id: string, width: number, kind?: string): readonly [ink: number, road: number, paint: string] {
  if (id.startsWith("pier")) return [27, 21, "#c08a58"];
  if (kind === "dirt" || /^(farmtrack|pinetrail)/.test(id)) return [13, 9, "#c08d55"];
  if (/^(chinar|founders|palaceway)/.test(id)) return [18, 12, "#f6e4bb"];
  if (id.startsWith("drive-")) return [11, 6.5, "#f6e4bb"];
  if (/^(calder|ringway|corniche|southspur)/.test(id)) return [width + 7, width, "#e9ac3b"];
  if (id.startsWith("span")) return [32, 24, "#f0cf86"];
  return width >= 20 ? [25, 19, "#f3d28a"] : [width + 3.6, width - 1.4, "#f7e8c6"];
}
