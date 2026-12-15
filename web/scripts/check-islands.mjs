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
const { loadWorld } = load(path.resolve("src/lib/district/world"));
const { computeCityLayout } = load(path.resolve("src/lib/city/layout"));
const { createGridRoadGraph } = load(path.resolve("src/game/world/RoadGraph"));
(async () => {
  for (const city of ["islamabad", "karachi", "lahore"]) {
    const lots = await loadWorld(city, false),
      layout = computeCityLayout(lots),
      g = createGridRoadGraph(layout);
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
