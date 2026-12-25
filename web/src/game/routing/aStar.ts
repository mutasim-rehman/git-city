import type { RoadGraph, RoadNodeId } from "../world/RoadGraph";

/** The cheapest way from one junction to another. The open list is a heap: the best candidate is always at the top. */
export function aStar(graph: RoadGraph, start: RoadNodeId, goal: RoadNodeId): RoadNodeId[] {
  if (start === goal) return [start];
  const end = graph.nodes.get(goal);
  const left = (id: RoadNodeId) => {
    const n = graph.nodes.get(id);
    return n && end ? Math.hypot(n.x - end.x, n.z - end.z) : 0;
  };
  const ids: RoadNodeId[] = [], cost: number[] = [];
  const push = (id: RoadNodeId, f: number) => {
    let i = ids.length;
    ids.push(id);
    cost.push(f);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (cost[up]! <= f) break;
      ids[i] = ids[up]!;
      cost[i] = cost[up]!;
      i = up;
    }
    ids[i] = id;
    cost[i] = f;
  };
  const pop = () => {
    const best = ids[0]!, id = ids.pop()!, f = cost.pop()!, n = ids.length;
    if (n) {
      let i = 0;
      for (;;) {
        let kid = i * 2 + 1;
        if (kid >= n) break;
        if (kid + 1 < n && cost[kid + 1]! < cost[kid]!) kid++;
        if (cost[kid]! >= f) break;
        ids[i] = ids[kid]!;
        cost[i] = cost[kid]!;
        i = kid;
      }
      ids[i] = id;
      cost[i] = f;
    }
    return best;
  };
  const from = new Map<RoadNodeId, RoadNodeId>(), spent = new Map<RoadNodeId, number>([[start, 0]]), closed = new Set<RoadNodeId>();
  push(start, left(start));
  while (ids.length) {
    const here = pop();
    if (here === goal) {
      const path = [here];
      for (let at = here; from.has(at); ) path.push((at = from.get(at)!));
      return path.reverse();
    }
    // A place can be listed twice when a cheaper way turned up. The first one out is the cheap one.
    if (closed.has(here)) continue;
    closed.add(here);
    const sofar = spent.get(here)!;
    for (const e of graph.edges.get(here) ?? []) {
      const total = sofar + e.cost, known = spent.get(e.to);
      if (known !== undefined && total >= known) continue;
      closed.delete(e.to);
      from.set(e.to, here);
      spent.set(e.to, total);
      push(e.to, total + left(e.to));
    }
  }
  return [];
}
