import assert from "node:assert/strict";
import { Steward, defaults } from "../src/game/racing/server";
import { tracks, distance } from "../src/game/racing/tracks";
import { cityRoads } from "../src/lib/city/sound";
import { extraRoadSegments } from "../src/lib/city/roadNetwork";
const roads = cityRoads().concat(extraRoadSegments());
function onRoad(p: { x: number; z: number }) {
  return roads.some(({ x1, x2, z1, z2, width }) => {
    const dx = x2 - x1,
      dz = z2 - z1;
    const u = Math.min(
      1,
      Math.max(
        0,
        ((p.x - x1) * dx + (p.z - z1) * dz) / (dx * dx + dz * dz || 1),
      ),
    );
    return Math.hypot(p.x - x1 - u * dx, p.z - z1 - u * dz) <= width / 2;
  });
}
let now = 1700000000000;
const s = new Steward();
function send(
  action: string,
  session?: ReturnType<Steward["handle"]>,
  extra = {},
) {
  return s.handle(
    {
      action,
      city: "lahore",
      code: session?.state.code ?? "999",
      key: session?.key ?? "",
      name: "Test",
      car: "cm1",
      rules: defaults,
      p: { x: 0, z: 0 },
      revision: 1,
      ...extra,
    },
    now,
  )!;
}
assert.throws(() => send("join"));
const a = send("create"),
  b = send("create");
assert.notEqual(a.state.code, b.state.code);
const other = send("join", a, { key: "" });
now += 6000;
send("poll", other);
now += 5000;
assert.equal(send("poll", other).state.host, other.state.me);
now += 30001;
assert.throws(() => send("join", b));
for (const [track, t] of tracks.entries()) {
  const host = send("create"),
    guest = send("join", host, { key: "" });
  send("rules", host, {
    rules: { ...defaults, track, circuit: t.closed, laps: 2 },
  });
  for (const gate of t.gates)
    assert(onRoad(gate), t.name + " " + JSON.stringify(gate));
  send("ready", host);
  send("ready", guest);
  const race = send("start", host).state;
  assert.equal(
    send("pose", guest, { p: t.gates[1] }).state.players[1].passed,
    0,
  );
  now = race.start + 100;
  assert.equal(
    send("pose", guest, { p: { x: 5000, z: 5000 } }).state.players.find(
      (d) => d.id === guest.state.me,
    )!.revision,
    2,
  );
  for (const [i, p] of t.grid.entries()) {
    assert(t.grid.slice(0, i).every((q) => distance(p, q) > 5));
    assert(onRoad(p), t.name + " grid");
  }
  let p = t.grid[0],
    last = now;
  for (let lap = 0; lap < (t.closed ? 2 : 1); lap++) {
    for (const [index, q] of t.gates.entries()) {
      const n = Math.ceil(distance(p, q) / 4);
      for (let j = 1; j <= n; j++) {
        now += 200;
        send("pose", host, {
          p: { x: p.x + ((q.x - p.x) * j) / n, z: p.z + ((q.z - p.z) * j) / n },
        });
        if (now - last > 2000) {
          send("poll", guest);
          last = now;
        }
      }
      p = { ...q, yaw: 0 };
      const d = send("poll", host).state.players.find(
        (d) => d.id === host.state.me,
      )!;
      assert.equal(d.passed, lap * (t.gates.length - 1) + index, t.name);
    }
  }
  send("leave", guest);
  const final = send("poll", host).state;
  assert(final.end && final.players[0].finish && final.players[1].dnf);
  assert.equal(send("rematch", host).state.code, host.state.code);
  console.log(t.name, "passed");
}
