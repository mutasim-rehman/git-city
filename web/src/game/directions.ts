import type { PositionedBuilding as Building } from "@/lib/types";
import { distance, type Point, type Pad } from "./airspace";
import type { RoadGraph } from "./world/RoadGraph";
export type Place = Point & { name: string; yaw?:number; building?: Building; pad?: Pad; garage?: string; /** Drawn as a palace on the map. */ palace?: boolean };
/** Someone's address. For a home on the hill it is the spot outside the gate, so routes end there and not behind the house. */
export const address = (building: Building): Place => ({
  ...(building.gate ?? { x: building.x, z: building.z }),
  name: nameOf(building),
  building,
});
/** The name on the doorbell. An empty building goes by its own name. */
export const nameOf = (b: Pick<Building, "username" | "guest" | "communityName">) => b.guest ?? (b.username ? "@" + b.username : (b.communityName ?? ""));
/** Everyone in these buildings, one line each, with the building they live in. This is the list that search looks through. */
export const residents = (buildings: Building[]) => buildings.flatMap((b) => b.communityMembers?.map((m) => ({
  ...b, username: m.username, profileUrl: m.profileUrl, githubId: m.githubId,
  field: m.field, fieldStyle: m.fieldStyle, publicRepos: m.publicRepos, lifetimeCommits: m.lifetimeCommits,
})) ?? [b]);
/** Only the letters and digits, so "Iffah Kashif", "iffah-kashif" and "@IffahKashif" are the same person. */
export const plain = (s: string) => s.toLowerCase().replace(/[\s@_.·'’-]/g, "");
/** People whose own name, or whose building's name, has this text in it. The exact name comes first, then the homes on the hill. */
export function lookUp(addresses: Building[], text: string, most = 20): Place[] {
  const q = plain(text), has = (s = "") => plain(s).includes(q), rank = (b: Building) => (plain(b.username) === q ? 2 : 0) + (b.home ? 1 : 0);
  return addresses.filter((b) => has(b.username) || has(b.guest) || has(b.communityName)).sort((a, b) => rank(b) - rank(a)).slice(0, most).map(address);
}
export function turnInfo(
  graph: RoadGraph,
  route: string[],
  p: Point & { yaw: number },
  goal: Point,
) {
  const nodes = route.map((id) => graph.nodes.get(id)!);
  let d = 0;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i],
      b = nodes[i + 1],
      prev = nodes[i - 1] || p;
    d += distance(prev, a);
    if (!b) break;
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const incoming = i
      ? Math.atan2(a.x - prev.x, a.z - prev.z)
      : p.yaw + Math.PI;
    const angle = Math.atan2(dx, dz) - incoming,
      delta = Math.atan2(Math.sin(angle), Math.cos(angle));
    if (Math.abs(delta) > 0.65)
      return {
        turn:
          Math.abs(delta) > 2.65
            ? "↶ Turn around"
            : delta > 0
              ? "← Left"
              : "Right →",
        dist: d,
      };
  }
  return {
    turn: route.length ? "↑ Continue" : "Direct",
    dist: distance(p, goal),
  };
}
