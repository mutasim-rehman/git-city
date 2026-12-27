// Exercise the shipped send rate, local collision proxies and interpolation. In-memory
// fan-out excludes provider framing, round trips and network jitter.
import assert from "node:assert/strict";
import { Room } from "@/game/net/room";
import { DEFAULT_CAR_VARIANT } from "@/game/content/cars";
import fs from "node:fs";
const rows = [];
for (const players of [2, 4, 10, 12]) {
  const clients = new Map();
  let bytes = 0,
    packets = 0,
    now = 0;
  const clock = performance.now.bind(performance);
  const original = Object.getOwnPropertyDescriptor(performance, "now");
  Object.defineProperty(performance, "now", { configurable: true, value: () => now * 1000 });
  try {
    const wire = (city, id, me, ears) => {
      clients.set(id, { me, ears });
      return {
        send(p) {
          const msg = JSON.stringify({ i: id, p });
          bytes += Buffer.byteLength(msg);
          packets++;
          for (const [key, client] of clients) if (key !== id) client.ears.pose(id, JSON.parse(msg).p);
        },
        tell() {},
        close() {
          clients.delete(id);
        },
      };
    };
    const rooms = Array.from(
      { length: players },
      (_, i) => new Room("islamabad", { name: "Driver " + i, car: DEFAULT_CAR_VARIANT, paint: "#cfa425" }, wire),
    );
    const roster = new Map(Array.from(clients, ([id, c]) => [id, c.me]));
    for (const c of clients.values()) {
      c.ears.roll(roster);
      c.ears.state("online");
    }
    const start = clock();
    for (let f = 0; f < 3600; f++) {
      now = f / 60;
      for (const [i, r] of rooms.entries()) {
        const x = i * 14,
          z = now * 18;
        r.say({ x, y: 0, z, yaw: Math.PI, mode: 0 }, now);
        r.step(x, z, now);
      }
    }
    const ms = clock() - start;
    for (const r of rooms) {
      assert.equal(r.peers.size, players - 1);
      for (const p of r.peers.values()) assert.ok(p.track.shown.ready && Number.isFinite(p.solid.body.z));
      r.close();
    }
    assert.equal(clients.size, 0);
    rows.push({
      players,
      packets,
      bytes,
      bytesPerPlayerSecond: bytes / players / 60,
      msPerSimulatedFrameAllClients: ms / 3600,
    });
  } finally {
    if (original) Object.defineProperty(performance, "now", original);
    else delete performance.now;
  }
}
console.table(rows);
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(rows, null, 2));
