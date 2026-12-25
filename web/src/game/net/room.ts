/**
 * The other players in this city. A `Wire` carries the messages: Supabase in the
 * real game, or this browser's own tabs in a test build.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { box, type Moving } from "@/game/physics/Footprints";
import { BODIES, baseOf, isCar, service, shapeOf, type Ride, type Service } from "@/game/content/rides";
import { CAR_VARIANTS, DEFAULT_CAR_VARIANT, type CarVariant } from "@/game/content/cars";
import { Track, type Mode, type Packet } from "./track";

export interface Me { name: string; car: CarVariant; paint: string; /** Set when they drive something that is not a car of the garage. */ body?: Service; look?: number }
/** How to tell the others what you drive. */
export const wearing = (car: CarVariant, paint: string, ride: Ride | null): Omit<Me, "name"> => (!ride ? { car, paint } : { car: baseOf(ride), paint: ride.paint ?? paint, ...(service(ride) ? { body: service(ride)!, look: ride.look ?? 0 } : {}) });
/** What somebody else drives. */
export const rideOf = (m: Me): Ride | null => (m.body ? { body: m.body, look: m.look } : null);
export interface Peer extends Me { id: string; track: Track; solid: Moving; apart: boolean; left: number }
export type Status = "joining" | "online" | "offline";
export interface Wire { send(p: Packet): void; tell(me: Me): void; close(): void }
export interface Ears { pose(id: string, p: Packet): void; roll(who: Map<string, Me>): void; state(s: Status): void }
export type OpenWire = (city: string, id: string, me: Me, ears: Ears) => Wire;
export interface Place { x: number; y: number; z: number; yaw: number; mode: Mode }

const round = (n: number, k: number) => Math.round(n * k) / k;
const FULL = 12;
/** Someone who drops out for a moment is not removed at once. */
const GRACE = 5;
export const clean = (m: Partial<Me> | undefined): Me => ({
  name: String(m?.name ?? "").trim().slice(0, 24) || "Driver",
  car: CAR_VARIANTS.includes(m?.car as CarVariant) ? (m!.car as CarVariant) : DEFAULT_CAR_VARIANT,
  paint: /^#[0-9a-f]{6}$/i.test(String(m?.paint)) ? String(m!.paint) : "#e9ac58",
  ...(m?.body && BODIES.includes(m.body) && !isCar(m.body) ? { body: m.body, look: Math.min(3, Math.max(0, Math.floor(Number(m.look)) || 0)) } : {}),
});
const same = (a: Me, b: Me) => a.car === b.car && a.name === b.name && a.paint === b.paint && a.body === b.body && a.look === b.look;

export interface Seen { peers: Peer[]; status: Status }

export class Room {
  readonly id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  readonly peers = new Map<string, Peer>();
  status: Status = "joining";
  /** What the screens read: replaced whenever people come, go or change car. Movement does not count. */
  seen: Seen = { peers: [], status: "joining" };
  sent = 0;
  private wire: Wire;
  private hear = new Set<() => void>();
  private last: Packet | null = null;
  private before: { t: number; x: number; z: number; vx: number; vz: number } | null = null;

  constructor(readonly city: string, private me: Me, open: OpenWire) {
    const now = () => performance.now() / 1000;
    this.wire = open(city, this.id, me, {
      pose: (id, p) => void this.peers.get(id)?.track.push(p, now()),
      state: (s) => {
        if (s === this.status) return;
        this.status = s;
        this.last = null;
        this.tell();
      },
      roll: (who) => {
        let news = false;
        for (const [id, raw] of who) {
          if (id === this.id) continue;
          const old = this.peers.get(id),
            m = clean(raw);
          if (!old) {
            if (this.peers.size >= FULL) continue;
            this.peers.set(id, { ...m, id, track: new Track(), solid: this.body(id, m), apart: false, left: 0 });
            // Say where we are at once, so a newcomer does not see an empty street.
            this.last = null;
            news = true;
            continue;
          }
          old.left = 0;
          if (same(old, m)) continue;
          this.peers.set(id, { ...old, body: undefined, look: undefined, ...m, solid: this.body(id, m) });
          news = true;
        }
        for (const p of this.peers.values()) if (!who.has(p.id) && !p.left) p.left = now();
        if (news) this.tell();
      },
    });
  }
  private body(id: string, m: Me): Moving {
    const [w, l, h] = shapeOf(rideOf(m), m.car).size;
    return { body: box("npc", "player " + id, 0, 0, w, l, h), vx: 0, vz: 0, mass: 1500, push() {} };
  }
  private tell() {
    this.seen = { peers: [...this.peers.values()], status: this.status };
    this.hear.forEach((fn) => fn());
  }
  subscribe = (fn: () => void) => {
    this.hear.add(fn);
    return () => void this.hear.delete(fn);
  };
  introduce(me: Me) {
    if (same(me, this.me)) return;
    this.me = me;
    this.wire.tell(me);
  }
  /**
   * Tell the others where we are. Every message goes to everybody, so the more
   * people there are the less often each one speaks. Nobody listening, nothing sent.
   */
  say(at: Place, now = performance.now() / 1000) {
    const b = this.before,
      dt = b ? now - b.t : 0;
    if (!b || dt > 0.5) this.before = { t: now, x: at.x, z: at.z, vx: 0, vz: 0 };
    else if (dt > 0.02) {
      const k = 1 - Math.exp(-dt * 25);
      b.vx += ((at.x - b.x) / dt - b.vx) * k;
      b.vz += ((at.z - b.z) / dt - b.vz) * k;
      if (Math.hypot(at.x - b.x, at.z - b.z) > 6) b.vx = b.vz = 0;
      Object.assign(b, { t: now, x: at.x, z: at.z });
    }
    if (this.status !== "online" || !this.peers.size) return;
    const last = this.last,
      { vx, vz } = this.before!,
      n = this.peers.size + 1;
    let close = Infinity;
    for (const p of this.peers.values()) if (p.track.shown.ready) close = Math.min(close, Math.hypot(p.track.shown.x - at.x, p.track.shown.z - at.z));
    const rate = close > 450 && close < Infinity ? 2 : Math.max(3, Math.min(10, 90 / (n * n))),
      moved = !last || Math.hypot(at.x - last[1], at.z - last[3]) > 0.03 || Math.abs(at.yaw - last[4]) > 0.01 || Math.abs(at.y - last[2]) > 0.05 || (Math.hypot(vx, vz) < 0.05 && Math.hypot(last[5], last[6]) > 0.1),
      since = last ? now - last[0] : Infinity;
    if (last?.[7] === at.mode && since < (moved ? 1 / rate - 0.004 : 2)) return;
    this.last = [round(now, 1000), round(at.x, 100), round(at.y, 100), round(at.z, 100), round(at.yaw, 1000), round(vx, 100), round(vz, 100), at.mode];
    this.sent++;
    this.wire.send(this.last);
  }
  /** Move everybody on by one frame. */
  step(x: number, z: number, now = performance.now() / 1000) {
    for (const p of this.peers.values()) {
      const s = p.track.step(now),
        b = p.solid.body;
      Object.assign(b, { x: s.x, z: s.z, y: s.y, yaw: s.yaw });
      p.solid.vx = s.vx;
      p.solid.vz = s.vz;
      // Two cars may start on the same spot. They turn solid once they have parted.
      if (!p.apart && s.ready && Math.hypot(s.x - x, s.z - z) > 11) p.apart = true;
      if (p.left && now - p.left > GRACE) {
        this.peers.delete(p.id);
        this.tell();
      }
    }
  }
  /** Cars close enough to hit. */
  near(x: number, z: number, r: number) {
    const out: Moving[] = [];
    for (const p of this.peers.values()) if (p.apart && p.track.shown.mode === 0 && Math.hypot(p.solid.body.x - x, p.solid.body.z - z) < r) out.push(p.solid);
    return out;
  }
  close() {
    this.hear.clear();
    this.wire.close();
  }
}

const leaving = new Map<string, Promise<unknown>>();
/** Live play. Messages go out only while the line is up; the library redials by itself. */
export const supabaseWire = (client: SupabaseClient): OpenWire => (city, id, me, ears) => {
  const topic = "drive-3-" + city;
  let channel: ReturnType<SupabaseClient["channel"]> | null = null,
    up = false,
    closed = false,
    who = me;
  const start = () => {
    if (closed) return;
    channel = client.channel(topic, { config: { broadcast: { self: false, ack: false }, presence: { key: id } } });
    channel
      .on("broadcast", { event: "p" }, ({ payload }) => ears.pose(String(payload?.i), payload?.p))
      .on("presence", { event: "sync" }, () => {
        if (!channel || !up) return;
        const all = channel.presenceState<Me>();
        ears.roll(new Map(Object.keys(all).flatMap((k) => (all[k]?.length ? [[k, all[k][all[k].length - 1]] as const] : []))));
      })
      .subscribe((status) => {
        if (closed) return;
        up = status === "SUBSCRIBED";
        ears.state(up ? "online" : "offline");
        if (up) void channel!.track({ ...who });
      });
  };
  // Leaving takes a moment. Joining the same room before it is done would hand back the dead line.
  const old = leaving.get(topic);
  if (old) void old.finally(start);
  else start();
  return {
    send(p) {
      if (up) void channel!.send({ type: "broadcast", event: "p", payload: { i: id, p } });
    },
    tell(next) {
      who = next;
      if (up) void channel!.track({ ...next });
    },
    close() {
      closed = true;
      up = false;
      if (!channel) return;
      const line = channel,
        done = client.removeChannel(line).catch(() => {}).then(() => {
          if (client.getChannels().includes(line)) line.teardown();
          leaving.delete(topic);
        });
      leaving.set(topic, done);
    },
  };
};

/** Test play between tabs of one browser, with a bad connection on request. */
export const tabWire = (bad: { lag: number; shake: number; loss: number }): OpenWire => (city, id, me, ears) => {
  const line = new BroadcastChannel("northstar-" + city),
    who = new Map<string, Me>([[id, me]]),
    heard = new Map<string, number>();
  let mine = me;
  const post = (kind: string, more: object = {}) => line.postMessage({ kind, id, ...more });
  line.onmessage = ({ data }) => {
    if (data.kind === "pose") {
      if (Math.random() >= bad.loss) setTimeout(() => ears.pose(data.id, data.p), bad.lag + Math.random() * bad.shake);
      return;
    }
    if (data.kind === "bye") who.delete(data.id);
    else {
      heard.set(data.id, Date.now());
      const known = who.has(data.id);
      who.set(data.id, data.me);
      if (!known) post("here", { me: mine });
    }
    ears.roll(who);
  };
  post("here", { me });
  setTimeout(() => ears.state("online"), 50);
  const beat = setInterval(() => {
    post("here", { me: mine });
    for (const [k, t] of heard) {
      if (Date.now() - t < 9000) continue;
      who.delete(k);
      heard.delete(k);
      ears.roll(who);
    }
  }, 2000);
  return {
    send: (p) => post("pose", { p }),
    tell(next) {
      mine = next;
      post("here", { me: next });
    },
    close() {
      post("bye");
      clearInterval(beat);
      line.close();
    },
  };
};
