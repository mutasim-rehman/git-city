import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(id, ctx, next) {
    if (id.startsWith("@/")) id=new URL("../src/"+id.slice(2),import.meta.url).href;
    return next((id.startsWith(".")||id.startsWith("file:")) && !/\.[jt]s$/.test(id) ? id+".ts":id,ctx);
  },
});
const { soundLayout } = await import("../src/lib/city/sound.ts");
const { createGridRoadGraph, nearestRoadNode, snapToDrivingLane } = await import("../src/game/world/RoadGraph.ts");
const { aStar } = await import("../src/game/routing/aStar.ts");
const { WORLD_DESTINATIONS } = await import("../src/lib/city/landUse.ts");
const { CURVED_CORRIDORS, ROUNDABOUTS } = await import("../src/lib/city/roadNetwork.ts");
const { ground } = await import("../src/game/airspace.ts");
const { surface } = await import("../src/lib/city/relief.ts");
const { citySchedule } = await import("../src/lib/city/schedule.ts");

const layout = soundLayout([]);
const graph = createGridRoadGraph(layout);
console.log(`RoadGraph: ${graph.nodes.size} nodes, ${graph.segments.length} segments`);

// 1. Verify A* GPS reachability from Crown Park to all 14 destinations
const startNode = nearestRoadNode(graph, 0, -120);
let reached = 0;
for (const d of WORLD_DESTINATIONS) {
  const goalNode = nearestRoadNode(graph, d.x, d.z);
  const path = aStar(graph, startNode, goalNode);
  assert.ok(path.length >= 2, `Destination unreachable by A*: ${d.name} (${d.x}, ${d.z})`);
  const snap = snapToDrivingLane(graph, d.x, d.z);
  assert.ok(Number.isFinite(snap.x) && Number.isFinite(snap.z), `Invalid lane snap for ${d.name}`);
  reached++;
}
console.log(`Navigation: ${reached}/${WORLD_DESTINATIONS.length} destinations reachable via A* GPS`);

// 2. Verify all 3 roundabouts are properly connected to the road graph
for (const rb of ROUNDABOUTS) {
  const n = nearestRoadNode(graph, rb.x + rb.radius, rb.z);
  const edges = graph.edges.get(n) ?? [];
  assert.ok(edges.length >= 2, `Roundabout disconnected: ${rb.name}`);
  const path = aStar(graph, startNode, n);
  assert.ok(path.length >= 2, `Roundabout unreachable: ${rb.name}`);
}
console.log(`Roundabouts: ${ROUNDABOUTS.length}/${ROUNDABOUTS.length} connected and routable`);

// 3. Verify all curved highways, rural roads, viaducts & dirt tracks have smooth drivable ground above water
let corridorSamples = 0;
for (const c of CURVED_CORRIDORS) {
  for (let i = 0; i < c.points.length - 1; i++) {
    const a = c.points[i];
    const b = c.points[i + 1];
    for (let s = 0; s <= 4; s++) {
      const t = s / 4;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const gy = ground(x, z);
      const sy = surface(x, z);
      assert.ok(
        gy >= sy + 0.5,
        `Corridor ${c.id} submerged at (${x.toFixed(1)}, ${z.toFixed(1)}): ground=${gy.toFixed(2)} < surface=${sy.toFixed(2)}`,
      );
      corridorSamples++;
    }
  }
}
console.log(`Corridor elevation integrity: ${corridorSamples} samples verified above water`);

// 4. Verify daily activity schedule & weather modulation curves
const morning = citySchedule(8.5, 0, 0);
const afternoon = citySchedule(14, 0, 0);
const evening = citySchedule(20.5, 0, 0);
const lateNight = citySchedule(3, 0, 0);
const rainyAfternoon = citySchedule(14, 0.85, 0);

assert.ok(morning.commute > 0.7, "Morning rush should peak");
assert.ok(afternoon.construction > 0.7, "Afternoon construction should be active");
assert.ok(evening.nightlife > 0.7 && evening.dining > 0.6, "Evening dining & nightlife should peak");
assert.ok(lateNight.trafficDensity < morning.trafficDensity, "Late night traffic should drop");
assert.ok(rainyAfternoon.umbrellaChance > 0.8, "Rainy afternoon should trigger umbrellas");
assert.ok(rainyAfternoon.outdoorSeatingFactor < 0.35, "Rain should reduce outdoor dining");
assert.ok(rainyAfternoon.trafficSpeedScale < 0.85, "Rain should reduce NPC cruise speed");
console.log("Daily schedule & weather modulation checks PASSED");
