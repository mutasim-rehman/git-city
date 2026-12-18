import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import assert from "node:assert/strict";
import { csvParse } from "d3-dsv";
import { createRequire } from "node:module";
const dependency = createRequire(import.meta.url);
// Run the client layout directly, with the shipped roster and no optional live overlay.
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const exp = {};
  cache.set(name, exp);
  const js = ts.transpileModule(fs.readFileSync(name + ".ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const resolve = (id) =>
    id.endsWith("csvClient")
      ? { loadCityData: async () => [] }
      : id.startsWith("@/")
        ? load(path.resolve("src", id.slice(2)))
        : id.startsWith(".")
          ? load(path.resolve(path.dirname(name), id))
          : dependency(id);
  new Function("exports", "require", "fetch", js)(
    exp,
    resolve,
    async (url) => new Response(fs.readFileSync("public" + url)),
  );
  return exp;
}
const {job,deliver,stops,route,empty,nearest,green}=load(path.resolve("src/game/post"));
let profile=empty;
for(let day=0;day<stops.length;day++){
 assert.equal(job(profile,123).goal,day);
 const letter=deliver(profile,123);
 assert.ok(letter.carrying);
 assert.equal(job(letter,123).goal,(day+1)%stops.length);
 profile=deliver(letter,123);
}
assert.equal(profile.credits,450);
const outgoing=deliver(profile,124);
assert.equal(job(outgoing,124).goal,job(outgoing,125).goal);
const completed=deliver(outgoing,125);
assert.ok(job(completed,124).finished&&!job(completed,125).finished);
assert.equal(deliver(completed,124),completed);
for(let t=0;t<96;t+=.05){
 const a=route(t),b=route(t+.05);
 assert.ok(Math.hypot(b.x-a.x,b.z-a.z)<2.6);
 if(a.open)assert.equal(nearest({x:11,z:a.z}),a.at);
}
assert.notEqual(green(0,-315,0),green(0,-315,9));
const { loadWorld } = load(path.resolve("src/lib/district/world"));
const { computeCityLayout } = load(path.resolve("src/lib/city/layout"));
const { createGridRoadGraph } = load(path.resolve("src/game/world/RoadGraph"));
(async () => {
  for (const city of ["islamabad", "karachi", "lahore"]) {
    const lots = await loadWorld(city, false),
      layout = computeCityLayout(lots),
      g = createGridRoadGraph(layout);
    const {airspace,craft,tick,distance}=load(path.resolve("src/game/airspace"));
    const region=airspace(layout.buildings);
    const {turnInfo}=load(path.resolve("src/game/directions"));
    const {nearestRoadNode,snapToDrivingLane}=load(path.resolve("src/game/world/RoadGraph"));
    const {aStar}=load(path.resolve("src/game/routing/aStar"));
    const start=nearestRoadNode(g,0,-200)
    for(const place of [...stops,...layout.buildings.filter((_,i)=>i%23===0)]){
      const lane=snapToDrivingLane(g,place.x,place.z)
      const end=nearestRoadNode(g,lane.x,lane.z)
      const pathIds=aStar(g,start,end)
      assert.equal(pathIds.at(-1),end,city+" "+(place.name||place.username))
      assert.ok(Number.isFinite(turnInfo(g,pathIds,{x:0,z:-200,yaw:0},place).dist))
    }
    const grid={nodes:new Map([["a",{x:0,z:0}],["b",{x:0,z:-60}],["c",{x:50,z:-60}]])}
    const hint=turnInfo(grid,["a","b","c"],{x:0,z:0,yaw:0},grid.nodes.get("c"))
    assert.equal(hint.dist,60)
    assert.match(hint.turn,/Right/)

    assert.equal(region.pads.length,8);
    for(const stop of stops)assert.ok(region.block(stop.x,stop.z,.45)<1,stop.name);
    function advance(s,seconds,input=[],pad=null){
      const keys=new Set(input);
      for(let i=0;i<90*seconds;i++)tick(s,keys,region,1/90,pad);
    }
    const ship=craft({x:0,z:-200,yaw:0});
    advance(ship,3,["KeyW"]);
    assert.ok(!ship.landed&&ship.y>55);
    advance(ship,1,["ArrowRight","ArrowUp"]);
    assert.ok(ship.x>0&&ship.z< -200&&ship.roll<0);
    advance(ship,2,["KeyX"]);
    assert.ok(ship.speed<.05);
    advance(ship,12,["KeyS"]);
    assert.ok(ship.landed);
    for(const pad of region.pads){
      const inbound=craft({...pad,yaw:0,x:pad.x+18});
      Object.assign(inbound,{landed:false,y:pad.y+55,assist:true,rpm:1});
      advance(inbound,16,[],pad);
      assert.ok(inbound.landed&&distance(pad,inbound)<1&&Math.abs(inbound.y-pad.y)<.1,pad.name+" "+JSON.stringify(inbound));
    }
    const tower=region.pads[5];
    const low=craft({x:tower.x,z:tower.z+50,yaw:0});
    Object.assign(low,{y:10,landed:false,rpm:1});
    advance(low,3,["ArrowUp"]);
    assert.ok(low.z>tower.z+10);
    const {Vector3}=dependency("three");
    const eye=new Vector3(tower.x,10,tower.z-20);
    region.clip(eye,new Vector3(tower.x,10,tower.z+50));
    assert.ok(eye.z>tower.z+10);
    eye.set(0,1,-221);
    region.clip(eye,new Vector3(0,2,-200),[{x:0,z:-210}]);
    assert.ok(eye.z> -210);
    const lake=region.pads[1];
    const drift=craft({x:lake.x+54,z:lake.z,yaw:0});
    Object.assign(drift,{rpm:1,landed:false,y:100});
    advance(drift,10,["KeyS"]);
    assert.ok(!drift.landed&&drift.y>=60);
    drift.assist=true;
    advance(drift,.2,["KeyA"],lake);
    assert.ok(!drift.assist&&drift.spin>0);
    const roster = csvParse(
      fs.readFileSync("public/world/" + city + "/roster.csv", "utf8"),
    ).map((p) => p.Username.toLowerCase());
    const ids = layout.buildings.flatMap((b) =>
      b.workspaces.map((w) => w.person.username.toLowerCase()),
    );
    assert.deepEqual(ids.sort(), roster.sort());
    const address = new Map(layout.buildings.flatMap(b =>
      b.workspaces.map(w => [w.person.username.toLowerCase(), b.id]),
    ));
    const { groups } = JSON.parse(
      fs.readFileSync("public/world/" + city + "/communities.json", "utf8"),
    );
    for (const group of groups)
      assert.equal(new Set(group.map(name => address.get(name))).size, 1);
    const { makeCourse } = load(path.resolve("src/game/skyline"));
    const ceiling = Math.max(...lots.map(b => b.height));
    for (let day = 0; day < 14; day++) {
      const course = makeCourse(layout.park, layout.buildings, day);
      assert.ok(course.altitude - 32 > ceiling);
      assert.ok(course.distance > 800);
    }
    const queue = [g.nodes.keys().next().value],
      seen = new Set(queue);
    for (const node of queue)
      for (const { to } of g.edges.get(node))
        if (!seen.has(to)) {
          queue.push(to);
          seen.add(to);
        }
    assert.equal(seen.size, g.nodes.size);
    for (const [i, b] of layout.buildings.entries()) {
      assert.ok(
        b.workspaces.every((w, j) => w.start === j + 1 && w.end === j + 1 && w.end<=b.floors),
      );
      for (const a of layout.buildings.slice(0, i))
        assert.ok(
          Math.abs(a.x - b.x) > (a.width + b.width) / 2 ||
            Math.abs(a.z - b.z) > (a.depth + b.depth) / 2,
        );
    }
    console.log(
      city,
      ids.length,
      lots.length,
      seen.size,
      Math.max(...lots.map((b) => b.height)),
    );
  }
})().catch((e) => {
  console.error(e.message.slice(0, 300), e.stack.slice(-380));
  process.exitCode = 1;
});
