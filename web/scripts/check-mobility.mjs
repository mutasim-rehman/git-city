// Node 24, from web. Use the full generated region without a canvas or a server.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { Vector3 } from "three";

registerHooks({
  resolve(id, ctx, next) {
    if (id.startsWith("@/")) id = new URL("../src/" + id.slice(2), import.meta.url).href;
    if ((id.startsWith(".") || id.startsWith("file:")) && !/\.\w+$/.test(id)) id += ".ts";
    return next(id, ctx);
  },
});
const { FootTraffic } = await import("../src/game/ai/FootTraffic.ts");
const { civicSignals, crossingOffset, curbX, stopBar, walkSignal } = await import("../src/lib/city/civic.ts");
const { green, route: shuttle } = await import("../src/game/post.ts");
const { scenery } = await import("../src/lib/city/scenery.ts");
const { NpcTraffic, lanePath } = await import("../src/game/ai/NpcTraffic.ts");
const { createGridRoadGraph } = await import("../src/game/world/RoadGraph.ts");
const { createDefaultVehicleState } = await import("../src/game/state.ts");
const { soundLayout, parcels } = await import("../src/lib/city/sound.ts");
const { WORLD_DESTINATIONS } = await import("../src/lib/city/landUse.ts");
const { venueLayout } = await import("../src/lib/city/venues.ts");
const { citySchedule } = await import("../src/lib/city/schedule.ts");
const { airspace, ground } = await import("../src/game/airspace.ts");
const layout = soundLayout(parcels().map((_, id) => ({ id, height:45 })));
const graph = createGridRoadGraph(layout);
const space = airspace(layout.buildings);
for (const c of venueLayout().colliders)
  space.add(c.x, c.z, c.hw, c.hd, c.h, c.kind, c.label, c.y, c.yaw);
const blocked = (x, z) => space.block(x, z, 1.9) > ground(x, z) + .5;
const crowd = new FootTraffic(layout.roads);
const activity = (area, hour, rain = 0) => {
  const site = WORLD_DESTINATIONS.find(d => d.archetype === area);
  crowd.step(space, site, citySchedule(hour, rain), 0);
  return crowd.visible.filter(p => p.site === site);
};
for (const d of WORLD_DESTINATIONS) {
  const hour = ["night_market","cinema"].includes(d.archetype) ? 21 : 13;
  const people = activity(d.archetype, hour);
  assert.ok(people.length, d.archetype);
}
assert.equal(activity("cinema", 7).length, 0);
assert.ok(activity("cinema", 21).some(p => p.activity === "wait"));
assert.ok(activity("hospital", 3).length > 0);
assert.equal(activity("school", 21).length, 0);
assert.equal(activity("construction", 21).length, 0);
assert.ok(activity("construction", 12).length > activity("construction", 12, 1).length);
assert.ok(activity("night_market", 20).length > activity("night_market", 20, 1).length);
assert.ok(activity("markaz", 13).some(p=>p.activity==="sit"));
assert.equal(activity("markaz", 13, 1).filter(p=>p.activity==="sit").length, 0);

// A dense sample just 5 m short of the red light must not mask the stop line.
const signalGraph = createGridRoadGraph({
  roads: [-780, -835, -840].map((z1,i) => ({
    id: "test"+i, x1:0, z1, x2:0, z2:[-835,-840,-930][i], kind:"arterial",
    roadClass:"avenue", speedLimit:20, width:20,
  })),
});
function approach(rain=0, pedestrians=[]) {
  const model = new NpcTraffic(signalGraph,1,{x:0,z:-780});
  const car = model.getCars()[0];
  car.active = true;
  car.route = [...signalGraph.nodes.keys()];
  car.path = lanePath(signalGraph,car.route,car);
  car.vehicle.position.set(car.path[0].x,1.5,car.path[0].z);
  car.routeIdx = 1;
  const simulate = (time,seconds) => {
    for(let n=0;n<seconds*60;n++) model.step(1/60,null,time,undefined,13,rain,0,pedestrians);
    return car.vehicle;
  };
  simulate.halfLength=car.profile.d;
  return simulate;
}
const go = approach(), red = go(6,7);
const stopGap = red.position.z-go.halfLength-(-840+stopBar);
assert.ok(stopGap>0 && stopGap<1.2 && red.speed===0, "Bumper clearance "+stopGap);
assert.ok(go(12,4).position.z < -840);
assert.ok(approach(1)(12,5).speed < approach()(12,5).speed);
const yielding = approach(0,[{x:4.8,z:-808}])(12,6);
assert.ok(yielding.position.z > -807 && yielding.speed === 0);

function gap(p, r) {
  const dx = r.x2-r.x1, dz = r.z2-r.z1;
  const t = Math.min(1, Math.max(0, ((p.x-r.x1)*dx + (p.z-r.z1)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(p.x-r.x1-t*dx,p.z-r.z1-t*dz)-r.width/2;
}
const traffic = new NpcTraffic(graph, 20);
const player = createDefaultVehicleState(new Vector3(),0);
const samples = [];
let steps = 0, lanes = 0, moved = 0;
const routes = new WeakSet();
for (const [x,z] of [[0,-200],[1820,540],[-1150,0]]) {
  player.position.set(x,1.5 + ground(x,z),z);
  for (let i = 0; i < 360; i++) {
    crowd.step(space, player.position, citySchedule(13), 1/60);
    assert.ok(space.pedestrians.length <= 96);
    for (const p of space.pedestrians) {
      assert.ok(Number.isFinite(p.x+p.z+p.base+p.yaw));
      if (p.moving > .5) moved++;
      assert.ok(space.block(p.x,p.z,p.activity === "sit" ? .17 : .29) <= p.base + .32);
    }
    const start = performance.now();
    traffic.step(1/60,player,steps++/60,blocked,13,0,0,space.pedestrians);
    samples.push(performance.now()-start);
    space.traffic.length = 0;
    for (const c of traffic.getCars()) {
      if (!c.active) continue;
      const pos = c.vehicle.position;
      space.traffic.push(pos);
      assert.ok(Number.isFinite(pos.x+pos.y+pos.z+c.vehicle.yaw+c.pitch));
      if (routes.has(c.route)) continue;
      routes.add(c.route);
      for (let j=1;j<c.route.length;j++) {
        const edge = graph.edges.get(c.route[j-1]).find(e=>e.to===c.route[j]);
        assert.ok(edge?.segment);
        const a = c.path[j-1], b = c.path[j];
        for (let k = 0; k <= 4; k++) {
          const p = {x:a.x+(b.x-a.x)*k/4,z:a.z+(b.z-a.z)*k/4};
          lanes++;
          assert.ok(gap(p, edge.segment)<=0 || layout.roads.some(r=>gap(p,r)<=0),
            "Lane left drivable roads at "+edge.segment.id);
        }
      }
    }
  }
  assert.ok(space.traffic.length>0 && space.pedestrians.length>0);
  assert.ok(space.traffic.every(p=>Math.hypot(p.x-x,p.z-z)<736));
  console.log("neighborhood",x,z,"vehicles",space.traffic.length,"walkers",space.pedestrians.length);
}
samples.sort((a,b)=>a-b);
const quantile = f => samples[Math.floor(f*samples.length)].toFixed(3);
console.log({lanes,moved,steps,medianMs:quantile(.5),p95Ms:quantile(.95)});
assert.ok(lanes>500 && moved>0);
// All generated paths, including off-screen homes. Cull by bounding box first.
let checked=0;
for (const group of crowd.bins.values()) for (const p of group) {
  const {a,b}=p;
  for (const r of layout.roads) {
    const h=r.width/2;
    if (Math.max(r.x1,r.x2)+h<Math.min(a.x,b.x) || Math.min(r.x1,r.x2)-h>Math.max(a.x,b.x) ||
        Math.max(r.z1,r.z2)+h<Math.min(a.z,b.z) || Math.min(r.z1,r.z2)-h>Math.max(a.z,b.z)) continue;
    const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z))+1;
    for(let i=0;i<=n;i++) {
      const pt={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};
      assert.ok(gap(pt,r)>=0, p.area+" walk enters "+r.id);
    }
  }
  checked++;
}
console.log(checked,"pedestrian paths clear of carriageways");

// Exercise both banks of every timed crossing, including the shared
// sector edge. Ordinary approach strips still pass the test above.
const paint = scenery(layout,127).stone.filter(part=>part[6]==="#efdcb4");
const walkers = new FootTraffic(layout.roads);
const curbRoutes = [...walkers.bins.values()].flat().filter(p=>p.crossing);
assert.equal(curbRoutes.length,civicSignals.length*2);
const clear=airspace(layout.buildings);
const daytime=citySchedule(13);
let traversals=0;
for (const route of curbRoutes) {
  // Each run has its own clock and includes normal sidewalk traffic.
  const trial = new FootTraffic(layout.roads);
  const p = [...trial.bins.values()].flat().find(walker=>walker.id===route.id);
  const z=p.crossing.junction, crossingZ=p.b.z;
  assert.equal(Math.abs(crossingZ-z),crossingOffset);
  assert.equal(paint.filter(part=>part[2]===crossingZ && Math.abs(part[0])<10).length,9);
  const observer={x:0,z:z+28};
  const startX=p.b.x;
  p.forward=true;
  p.x=startX;
  p.z=crossingZ;
  p.wait=0;
  p.probability=0;
  // The observer and any vehicle occupying the stripes veto a start.
  const phaseStart=(9.5-Math.abs(Math.round(z/100))*3+36)%18;
  clear.traffic.push({x:0,z:crossingZ});
  trial.step(clear,observer,daytime,1/30,phaseStart);
  assert.equal(p.crossing.started,undefined);
  clear.traffic.length=0;
  p.wait=0;
  trial.step(clear,{x:3,z:crossingZ},daytime,1/30,phaseStart);
  assert.equal(p.crossing.started,undefined);
  let started=false;
  for(let f=0;f<30*96;f++){
    const t=phaseStart+f/30;
    trial.step(clear,observer,daytime,1/30,t);
    if (p.crossing.started!==undefined) {
      started=true;
      assert.ok(walkSignal(z,p.crossing.started));
      assert.ok(!green(0,z,t));
      assert.equal(p.z,crossingZ);
      assert.ok(Math.abs(p.x)<=curbX);
      const bus=shuttle(t);
      assert.ok(Math.abs(bus.x-p.x)>2 || Math.abs(bus.z-p.z)>6);
    } else if(started) {
      assert.equal(p.b.x,-startX);
      assert.equal(p.x,p.b.x);
      traversals++;
      break;
    }
  }
  assert.ok(started,"No launch at "+crossingZ);
}
assert.equal(traversals,curbRoutes.length);
console.log(traversals,"signal crossings cleared before green");
