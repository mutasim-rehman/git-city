import { RESIDENCES, residenceOf } from "../city/genesis";
import { HILL, homeLot } from "../city/genesis/homes";
import { heightOf } from "../city/massing";
import { parcels, shores } from "../city/sound";
import { csvParse } from "d3-dsv";
import { loadCityData } from "../data/csvClient";
import { mapCsvToBuildings } from "../city/scaling";
import type { Building, CityId, CsvUser } from "../types";
import { hash } from "./architecture";

interface Manifest {
  groups: string[][];
}
/** With `hill` off, everyone still lives in town, as if Genesis Heights had never been built. Only scripts/check-genesis.mjs asks for that. */
export async function loadWorld(city: CityId, legacy: boolean, hill = true) {
  if (legacy) return mapCsvToBuildings(city, await loadCityData(city));
  const [roster, manifest, live] = await Promise.all([
    fetch(`/world/${city}/roster.csv`).then(async (res) => {
      if (!res.ok) throw Error("City roster unavailable");
      return csvParse(await res.text()) as unknown as CsvUser[];
    }).catch(() => []),
    fetch(`/world/${city}/communities.json`).then(async (res) => {
      if (!res.ok) throw Error("Community assignments unavailable");
      return res.json() as Promise<Manifest>;
    }),
    loadCityData(city).catch(() => []),
  ]);
  if (!roster.length && !live.length) throw Error("No city roster or backup available");
  const indexed = new Map(
    roster.map((row) => [row.Username.toLowerCase(), row]),
  );
  for (const row of live) {
    const uid = row.Username.toLowerCase();
    const previous = indexed.get(uid);
    indexed.set(uid, {
      ...previous,
      ...row,
      Field: row.Field || previous?.Field,
    });
  }
  const buildings = mapCsvToBuildings(city, [...indexed.values()], true);
  const people = new Map(buildings.map((b) => [b.username.toLowerCase(), b]));
  const remaining = new Set(people.keys());
  const groups: Building[][] = [];
  for (const group of manifest.groups) {
    const occupants = group.flatMap((uid) => {
      const b = people.get(uid);
      if (!b || !remaining.delete(uid)) return [];
      return [b];
    });
    if (occupants.length) groups.push(occupants);
  }
  for (const uid of remaining) groups.push([people.get(uid)!]);
  const lots = house(city, groups);
  return hill ? moveUp(city, lots, people) : lots;
}

/**
 * Owners of a home on Genesis Heights leave the building they had in town. The flats are shared
 * out before this, as if nobody had left, so everyone else keeps their building, floor and number.
 */
export function moveUp(city: CityId, lots: Building[], people: Map<string, Building>): Building[] {
  if (city !== HILL.city) return lots;
  const town = lots.map((lot) => {
    const stay = lot.workspaces?.filter((w) => !residenceOf(w.person.username)) ?? [];
    if (stay.length === lot.workspaces?.length) return lot;
    const rest = stay.map((w) => w.person), sum = (of: (b: Building) => number) => rest.reduce((n, b) => n + of(b), 0);
    return {
      ...(rest[0] ?? { ...lot, username: "", profileUrl: "", githubId: 0 }),
      id: lot.id, communityName: lot.communityName, floors: lot.floors, height: lot.height,
      communityMembers: rest, workspaces: stay, publicRepos: sum((b) => b.publicRepos), lifetimeCommits: sum((b) => b.lifetimeCommits),
    };
  });
  return [...town, ...RESIDENCES.map((r) => homeLot(city, r, people.get(r.owner.toLowerCase())))];
}

export function house(city: CityId, groups: Building[][]) {
  // Preserve evidence-linked groups. Remaining neighbours are tenants, not inferred collaborators.
  groups.sort(
    ([a], [b]) =>
      a.fieldStyle.localeCompare(b.fieldStyle) ||
      a.field.localeCompare(b.field) ||
      b.publicRepos - a.publicRepos ||
      a.username.localeCompare(b.username),
  );
  const slots = parcels(),
    lots: Building[] = [];
  let weight = slots.reduce((sum, p) => sum + p.weight, 0),
    left = groups.reduce((sum, g) => sum + g.length, 0),
    cursor = 0;
  for (const [i, p] of slots.entries()) {
    if (cursor >= groups.length) break;
    const count = Math.max(1, Math.round((left * p.weight) / weight));
    const tenants = groups[cursor++].slice();
    while (
      tenants.length < count &&
      tenants.length + (groups[cursor]?.length ?? 0) <= p.floors &&
      groups.length - cursor > slots.length - i - 1
    )
      tenants.push(...groups[cursor++]);
    if (i === slots.length - 1)
      while (cursor < groups.length) tenants.push(...groups[cursor++]);
    weight -= p.weight;
    left -= tenants.length;
    const lot = makeLot(city, tenants[0].username.toLowerCase(), tenants);
    lot.communityName =
      shores[p.id].name + " · " + names[city][hash(lot.id) % 4] + " " + (i + 1);
    // The allocation above remains stable. Remove unoccupied storeys at
    // the garden edge and along the old city without evicting any suite.
    const scale = p.id===1 ? 1 : p.id===3 ? .46 : p.id===0 ?
      (city==="lahore"?.39:city==="islamabad"?.54:.76) :
      city==="karachi"&&p.id===4?1:city==="lahore"&&p.id===2?.76:.86;
    const floors=Math.max(Math.min(tenants.length,p.floors),Math.round(p.floors*scale));
    lot.floors = floors;
    lot.height = heightOf(floors);
    lot.workspaces?.forEach((suite, j) => {
      suite.start = suite.end =
        1 + Math.floor((j * floors) / Math.max(tenants.length, floors));
    });
    lots.push(lot);
  }
  return lots;
}

const names = {
  islamabad: [
    "Margalla House",
    "Saidpur Court",
    "Chinar Works",
    "Jasmine Exchange",
  ],
  lahore: ["Brick Court", "Jharoka House", "Ravi Workshop", "Garden Haveli"],
  karachi: [
    "Harbour Exchange",
    "Limestone Arcade",
    "Clifton Court",
    "Saddar Works",
  ],
};
function makeLot(
  city: CityId,
  anchor: string,
  occupants: Building[],
): Building {
  const id = city + "-address-" + anchor,
    seed = hash(id);
  const lifetimeCommits = occupants.reduce(
    (sum, b) => sum + b.lifetimeCommits,
    0,
  );
  const publicRepos = occupants.reduce((sum, b) => sum + b.publicRepos, 0);
  let floor = 1;
  const workspaces = occupants.map((person) => {
    const size = 1;
    const start = floor;
    floor += size;
    return { person, start, end: floor - 1 };
  });
  const floors = occupants.length + (seed % 4);
  return {
    ...occupants[0],
    id,
    communityName:
      occupants.length > 1
        ? names[city][seed % 4] + " · " + occupants[0].username
        : "@" + occupants[0].username,
    communityMembers: occupants,
    workspaces,
    floors,
    height: heightOf(floors),
    publicRepos,
    lifetimeCommits,
  };
}
