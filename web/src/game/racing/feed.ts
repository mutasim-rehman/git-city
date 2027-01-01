import type { Ears, Me, OpenWire } from "../net/room";
import { ground } from "../airspace";
import type { Snapshot } from "./server";

// Reuse Room's roster, collision bodies and interpolation. The timing endpoint
// already receives our pose, so a race needs no second broadcast channel.
export class RaceFeed {
  private ears?: Ears;
  private roster = "";
  open: OpenWire = (_, _id, _me, ears) => {
    this.ears = ears;
    this.roster = "";
    ears.state("online");
    return {
      send() {},
      tell() {},
      close: () => {
        if (this.ears === ears) this.ears = undefined;
      },
    };
  };
  update(r: Snapshot) {
    if (!this.ears) return;
    const peers = r.players.filter((p) => p.id !== r.me && !p.dnf && !p.finish);
    const ids = peers
      .map((p) => p.id)
      .sort()
      .join("/");
    if (ids !== this.roster) {
      this.roster = ids;
      const list = new Map<string, Me>();
      for (const p of peers)
        list.set(p.id, {
          name: p.name,
          car: r.rules.equal ? r.players.find((v) => !v.slot)!.car : p.car,
          paint: ["#ffbb58", "#42d5d9", "#f37165", "#7564e0"][p.slot % 4],
        });
      this.ears.roll(list);
    }
    for (const p of peers) {
      const [time, x, , z, yaw, vx, vz] = p.pose;
      this.ears.pose(p.id, [time, x, ground(x, z) + 0.1, z, yaw, vx, vz, 0]);
    }
  }
}
