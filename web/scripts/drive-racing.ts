// Run the actual controller against terrain, without a renderer or NPCs.
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { ground } from "../src/game/airspace";
import { VehicleController } from "../src/game/physics/VehicleController";
import {
  createDefaultVehicleState,
  DEFAULT_VEHICLE_TUNING,
} from "../src/game/state";
import { streetTuning } from "../src/game/content/cars";
import { tracks, distance } from "../src/game/racing/tracks";
import { Steward, defaults } from "../src/game/racing/server";

for (const [track, t] of tracks.entries()) {
  const server = new Steward();
  let now = 1700000000000;
  const request = {
    city: "islamabad",
    code: "",
    key: "",
    name: "QA",
    car: "cm1" as const,
    rules: { ...defaults, track },
    revision: 1,
    p: { x: 0, z: 0, yaw: 0 },
  };
  const send = (action: string, key = "") =>
    server.handle({ ...request, action, key }, now)!;
  const a = send("create");
  request.code = a.state.code;
  const b = send("join");
  send("rules", a.key);
  send("ready", a.key);
  send("ready", b.key);
  now = send("start", a.key).state.start;
  const start = t.grid[0],
    wheel = new VehicleController({
      ...DEFAULT_VEHICLE_TUNING,
      ...streetTuning("cm1"),
    });
  const car = createDefaultVehicleState(
    new Vector3(start.x, 0, start.z),
    start.yaw,
  );
  let driver = send("poll", a.key).state.players[0];
  const p = car.position;
  for (let step = 0; step < t.length * 6 && !driver.finish; step++) {
    const q = t.gates[driver.passed + 1];
    const angle = Math.atan2(p.x - q.x, p.z - q.z) - car.yaw;
    const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
    const target = Math.abs(turn) > 0.45 ? 6 : distance(p, q) < 16 ? 9 : 13;
    if (step % 3 === 0) {
      wheel.slopeX = (ground(p.x + 2.6, p.z) - ground(p.x - 2.6, p.z)) / 5.2;
      wheel.slopeZ = (ground(p.x, p.z + 2.6) - ground(p.x, p.z - 2.6)) / 5.2;
    }
    wheel.step(
      car,
      {
        throttle: Number(car.speed < target),
        brake: Number(car.speed > target + 1),
        handbrake: false,
        steer: turn * 3,
      },
      1 / 30,
    );
    now += 1000 / 30;
    if (step % 60 === 0) send("poll", b.key);
    if (step % 5 === 4) {
      request.p = { x: p.x, z: p.z, yaw: car.yaw };
      driver = send("pose", a.key).state.players.find(
        (v) => v.id === a.state.me,
      )!;
      assert.equal(driver.revision, 1, t.name + " unexpected reset");
    }
  }
  assert(
    driver.finish,
    t.name +
      " stalled at gate " +
      driver.passed +
      " of " +
      (t.gates.length - 1),
  );
  console.log(t.name, Math.round(driver.finish / 1000), "seconds");
}
