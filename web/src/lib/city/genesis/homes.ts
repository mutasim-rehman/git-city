import type { Building, CityId, PositionedBuilding } from "../../types";
import type { RoadSegment } from "../layout";
import { CURVED_CORRIDORS, nearestNetworkRoad } from "../roadNetwork";
import { FOUNDERS, along } from "./drive";
import { GROUNDS, PAD, RESIDENCES, type Residence, type Tier } from "./index";
import * as palaceGrounds from "./palace";

/**
 * The homes on Genesis Heights as places people live: who is at home, what the panels say,
 * where a car stops, and how big the house is. Everything comes from RESIDENCES and the
 * layouts, so a new line there is found by search, the map, the profile and the route finder.
 */
export const HILL = {
  name: "Genesis Heights",
  drive: "Founder's Drive",
  /** The owners are on this city's list. The other cities have the hill too, but nobody they know lives on it. */
  city: "islamabad" as CityId,
};
const { cos, sin, abs, max, hypot } = Math;

const byKey = new Map(RESIDENCES.map((r) => [r.key, r]));
/** The line in RESIDENCES behind a building, if it is a home on the hill. */
export const residenceAt = (b: { home?: string } | null | undefined): Residence | undefined => (b?.home === undefined ? undefined : byKey.get(b.home));

/** A point in the home's own coordinates, on the map of the world. */
export function outside(r: Residence, x: number, z: number): [number, number] {
  const c = cos(r.yaw), s = sin(r.yaw);
  return [r.x + c * x + s * z, r.z - s * x + c * z];
}
/** Where a car stops: on the driveway, just outside the gate, facing the house. */
export function gateOf(r: Residence) {
  const [x, z] = outside(r, r.gate, PAD[r.tier][1] + 7);
  return { x, z, yaw: r.yaw };
}
/** Where a helicopter lands at the palace, in the west garden. The palace draws the pad. Its layout can move it with `helipad`: x and z in its own coordinates. */
export function landing() {
  const r = RESIDENCES.find((r) => r.tier === "palace");
  if (!r) return null;
  const [x, z] = outside(r, ...((palaceGrounds as { helipad?: readonly [number, number] }).helipad ?? ([-62, -36] as const)));
  // The floor of the pad is a step above the grass.
  return { name: "Palace Helipad", x, z, y: r.y + 0.2 };
}
const USUAL: Record<Tier, number> = { palace: 34, mansion: 15, villa: 11 };
/** Height of the house above its own ground. */
export function heightOfHome(r: Residence) {
  const tops = (GROUNDS[r.key]?.solids ?? []).map(([, , , , h, , foot = 0]) => foot + h);
  return tops.length ? max(4, ...tops) : USUAL[r.tier];
}

const ABOUT: Record<Tier, string> = { palace: "The palace at the top of Founder's Drive.", mansion: "A mansion on the upper hill.", villa: "A villa on Founder's Drive." };
/** One short line about the home for the panels. It names the tier. */
export const aboutHome = (r: Residence) => ABOUT[r.tier];
/** Whose home it is, the way the game writes names. */
export const ownerOf = (r: Residence) => r.guest ?? "@" + r.owner;

/**
 * A home as an address in the city. `person` is the owner's line on the city's list.
 * A guest, or an owner the list has lost, still gets the house, with no numbers made up.
 */
export function homeLot(city: CityId, r: Residence, person?: Building): Building {
  const owner: Building = person && !r.guest ? person : {
    id: city + "-" + r.owner.toLowerCase(), city, username: r.owner, profileUrl: r.guest ? "" : "https://github.com/" + r.owner, githubId: 0, yearGroup: "",
    sectorId: -1, sectorLabel: "", field: "", fieldStyle: "other", publicRepos: 0, lifetimeCommits: 0,
    width: 0, depth: 0, height: 0, floors: 1, windowsPerFloor: 3, sideWindowsPerFloor: 2, litPercentage: 0.5, ...(r.guest ? { guest: r.guest } : {}),
  };
  return {
    ...owner, id: "home-" + r.key, home: r.key, communityName: HILL.name + " · " + r.title, communityMembers: [owner],
    workspaces: [{ person: owner, start: 1, end: 1 }], floors: r.tier === "villa" ? 2 : 3, height: heightOfHome(r),
  };
}
/** Stand the home on its plot. Its size is the whole plot, so that you can ask who lives there from the gate. */
export function plantHome(lot: Building): PositionedBuilding[] {
  const r = residenceAt(lot);
  if (!r) return [];
  const [w, d] = PAD[r.tier];
  return [{ ...lot, sectorId: -1, sectorLabel: HILL.name, x: r.x, y: r.y, z: r.z, width: w * 2, depth: d * 2, rotationY: r.yaw, gate: gateOf(r) }];
}

/**
 * The driveways and Palace Way, for the route finder and the minimap. Each one starts
 * in the middle of the road it leaves, so that a route can turn into it.
 */
export function privateRoads(): RoadSegment[] {
  return CURVED_CORRIDORS.filter((c) => c.quiet).flatMap((c) => {
    const [first] = c.points, road = along(FOUNDERS, first!.x, first!.z), line = road.d > 1 ? [road, ...c.points] : c.points;
    return line.slice(1).map((b, i): RoadSegment => {
      const a = line[i]!;
      return { id: c.id + "_" + i, kind: "local", roadClass: c.roadClass, lanes: c.lanes, speedLimit: c.speedLimit, wear: c.wear, x1: a.x, z1: a.z, y1: a.y, x2: b.x, z2: b.z, y2: b.y, width: c.width };
    });
  });
}

/** How far a point is from the walls of a building, or from the edge of a home's plot. Zero inside. */
export function awayFrom(b: Pick<PositionedBuilding, "x" | "z" | "width" | "depth" | "rotationY">, x: number, z: number) {
  const c = cos(b.rotationY ?? 0), s = sin(b.rotationY ?? 0), dx = x - b.x, dz = z - b.z;
  return hypot(max(0, abs(dx * c - dz * s) - b.width / 2), max(0, abs(dx * s + dz * c) - b.depth / 2));
}
const reach = RESIDENCES.map((r) => hypot(...PAD[r.tier]) + 120), side = (of: (r: Residence) => number) => [max(...RESIDENCES.map((r, i) => of(r) + reach[i]!)), -max(...RESIDENCES.map((r, i) => reach[i]! - of(r)))] as const;
const [east, west] = side((r) => r.x), [south, north] = side((r) => r.z);
/** Is this point in the district: on a home's plot, beside it, or on Founder's Drive? */
export function onHill(x: number, z: number) {
  if (x > east || x < west || z > south || z < north) return false;
  if (RESIDENCES.some((r) => awayFrom({ x: r.x, z: r.z, width: PAD[r.tier][0] * 2, depth: PAD[r.tier][1] * 2, rotationY: r.yaw }, x, z) < 45)) return true;
  const road = nearestNetworkRoad(x, z);
  return road.corridorId.startsWith("founders") && road.distance < road.width;
}
/** Height of the roof in the world. Homes stand on the hill, everything else at street level. */
export const roofOf = (b: PositionedBuilding) => (b.y ?? 0) + b.height;
