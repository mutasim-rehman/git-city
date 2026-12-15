import type { Building } from "../types";
import { district, ownerIndex } from "./district";

export function allocateCommunityLots(buildings: Building[]): Building[] {
  const groups = new Map<number, Building[]>();
  const lots: Building[] = [];
  for (const resident of buildings) {
    const owner = ownerIndex.get(resident.username.toLowerCase());
    if (owner === undefined) {
      lots.push(resident);
      continue;
    }
    const group = groups.get(owner) ?? [];
    group.push(resident);
    groups.set(owner, group);
  }
  for (const [index, members] of groups) {
    const block = district[index];
    const anchor = members[0];
    lots.push({
      ...anchor,
      id: block.id,
      communityIndex: index,
      communityName: block.name,
      communityMembers: members,
      height: Math.max(16, block.height * 2.4),
      floors: block.workspaces.at(-1)!.end,
      publicRepos: members.reduce((n, m) => n + m.publicRepos, 0),
      lifetimeCommits: members.reduce((n, m) => n + m.lifetimeCommits, 0),
    });
  }
  return lots;
}
