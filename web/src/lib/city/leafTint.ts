/** Leaf colours. Pick with a stable random number from 0 to 1. */
export function leafTint(r: number, mix: "city" | "wild" | "blossom" | "autumn" = "wild") {
  const greens = ["#5FA648", "#79B548", "#4C9A58", "#8CBF4E", "#3F9068", "#A3C957"];
  const pinks = ["#F29BBB", "#F8BDD0", "#F5AFC8", "#FBD3DC"];
  const ambers = ["#EFA85A", "#F2C15C", "#E88A62", "#F6B6A0"];
  const from = (list: string[], k: number) => list[Math.min(list.length - 1, Math.floor(k * list.length))];
  if (mix === "blossom") return from(pinks, r);
  if (mix === "autumn") return from(ambers, r);
  const rare = mix === "city" ? 0.2 : 0.07;
  return r < rare ? from(pinks, r / rare) : from(greens, (r - rare) / (1 - rare));
}
