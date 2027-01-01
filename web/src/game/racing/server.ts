import { randomInt, randomUUID } from "node:crypto";
import { CAR_VARIANTS, streetTuning, type CarVariant } from "../content/cars";
import { distance, tracks, spawn, type Point } from "./tracks";

export const defaults = {
  track: 0,
  laps: 1,
  circuit: false,
  max: 12,
  traffic: false,
  contact: false,
  equal: false,
  hour: 16,
  rain: false,
};
type Rules = typeof defaults;
function valid(r: Rules) {
  return (
    r &&
    Object.keys(defaults).every(
      (k) => typeof r[k as keyof Rules] === typeof defaults[k as keyof Rules],
    ) &&
    Number.isInteger(r.track) &&
    tracks[r.track] &&
    (!r.circuit || tracks[r.track].closed) &&
    Number.isInteger(r.laps) &&
    r.laps >= 1 &&
    r.laps <= 5 &&
    Number.isInteger(r.max) &&
    r.max >= 2 &&
    r.max <= 12 &&
    [8, 16, 22].includes(r.hour)
  );
}
function driver(name: string, car: CarVariant, now: number) {
  return {
    id: randomUUID(),
    name: String(name || "Driver").slice(0, 24),
    car: CAR_VARIANTS.includes(car) ? car : CAR_VARIANTS[0],
    ready: false,
    seen: now,
    passed: 0,
    progress: 0,
    lapStart: 0,
    best: 0,
    finish: 0,
    dnf: false,
    miss: false,
    wrong: false,
    slot: 0,
    revision: 0,
    pose: [0, 0, 0, 0, 0, 0, 0, 0] as import("../net/track").Packet,
  };
}
type Driver = ReturnType<typeof driver>;
type Entry = { key: string; d: Driver; p: Point; time: number; credit: number };
type Race = {
  code: string;
  host: string;
  city: string;
  rules: Rules;
  players: Entry[];
  start: number;
  end: number;
  expires: number;
  round: number;
};
export type Snapshot = Omit<Race, "players" | "expires"> & {
  players: Driver[];
  now: number;
  me: string;
};
const active = (d: Driver) => !d.dnf && !d.finish;
function reset(r: Race, e: Entry, now: number) {
  e.p = spawn(tracks[r.rules.track], e.d.passed, e.d.slot);
  const at = spawn(tracks[r.rules.track], e.d.passed, e.d.slot);
  e.d.pose = [now / 1000, at.x, 0, at.z, at.yaw, 0, 0, 0];
  e.time = Math.max(now, r.start);
  e.credit = 0;
  e.d.revision++;
  e.d.wrong = e.d.miss = false;
}
function advance(r: Race, e: Entry, p: Point & { yaw?: number }, now: number) {
  const d = e.d,
    t = tracks[r.rules.track],
    n = t.gates.length - 1;
  if (
    !active(d) ||
    now < r.start ||
    !Number.isFinite(p?.x) ||
    !Number.isFinite(p?.z)
  )
    return;
  const limit =
    streetTuning(r.rules.equal ? r.players[0].d.car : d.car).maxSpeed * 1.16;
  const travel = distance(e.p, p);
  const budget = Math.min(
    limit * 1.2,
    e.credit + (limit * (now - e.time)) / 1000,
  );
  if (travel > budget + 1) {
    reset(r, e, now);
    return;
  }

  const dt = (now - e.time) / 1000;
  if (dt < 0.045) return;
  e.credit = Math.min(5, budget - travel);
  d.pose = [
    now / 1000,
    p.x,
    0,
    p.z,
    Number.isFinite(p.yaw) ? p.yaw! : d.pose[4],
    (p.x - e.p.x) / dt,
    (p.z - e.p.z) / dt,
    0,
  ];
  e.time = now;
  const i = d.passed % n,
    a = t.gates[i],
    b = t.gates[i + 1];
  const dx = b.x - a.x,
    dz = b.z - a.z,
    len = Math.hypot(dx, dz);
  const along = ((p.x - a.x) * dx + (p.z - a.z) * dz) / len;
  const across = Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / len;
  d.wrong =
    travel > 0.5 &&
    (p.x - e.p.x) * dx + (p.z - e.p.z) * dz < -travel * len * 0.45;
  d.miss = across > 16 || along > len + 10 || along < -75;
  e.p = { x: p.x, z: p.z };
  if (d.miss) return;
  d.progress =
    Math.floor(d.passed / n) * t.length +
    a.s +
    Math.max(0, Math.min(len, along));
  if (
    i === n - 1
      ? along < len - 0.001 || across > 9
      : distance(p, b) > 10 && !(along >= len && along < len + 10 && across < 9)
  )
    return;
  d.passed++;
  d.progress = Math.floor((d.passed - 1) / n) * t.length + b.s;
  if (d.passed % n === 0) {
    d.best = Math.min(d.best || Infinity, now - d.lapStart);
    d.lapStart = now;
    if (d.passed === n * (r.rules.circuit ? r.rules.laps : 1))
      d.finish = now - r.start;
  }
}

export class Steward {
  rooms = new Map<string, Race>();
  sweep(now: number, only?: string) {
    for (const [code, r] of only
      ? [[only, this.rooms.get(only)!] as const]
      : this.rooms) {
      if (now >= r.expires) {
        this.rooms.delete(code);
        continue;
      }
      if (!r.start) r.players = r.players.filter((e) => now - e.d.seen < 30000);
      else
        for (const { d } of r.players)
          if (active(d) && (now - d.seen >= 30000 || now - r.start >= 3600000))
            d.dnf = true;
      const online = r.players.filter((e) => now - e.d.seen < 10000);
      if (
        !r.players.length ||
        r.players.every((e) => now - e.d.seen >= 30000)
      ) {
        this.rooms.delete(code);
        continue;
      }
      if (online.length && !online.some((e) => e.d.id === r.host))
        r.host = online[0].d.id;
      if (r.start && !r.end && !r.players.some((e) => active(e.d))) {
        r.end = now;
        r.expires = now + 300000;
      }
    }
  }
  handle(
    m: {
      action: string;
      code: string;
      key: string;
      city: string;
      name: string;
      car: CarVariant;
      rules: Rules;
      patch?: Partial<Rules>;
      p: Point;
      revision: number;
    },
    now = Date.now(),
  ) {
    const { action, city } = m;
    if (action === "create" || this.rooms.has(String(m.code)))
      this.sweep(now, action === "create" ? undefined : String(m.code));
    let code = String(m.code);
    if (action === "create") {
      if (
        this.rooms.size >= 500 ||
        typeof city !== "string" ||
        city.length > 64
      )
        throw Error("Race unavailable");
      do {
        code = String(randomInt(10000, 100000));
      } while (this.rooms.has(code));
      this.rooms.set(code, {
        code,
        city,
        players: [],
        start: 0,
        end: 0,
        round: 1,
        host: "",
        rules: { ...defaults },
        expires: now + 1800000,
      });
    }
    const r = this.rooms.get(code);
    if (!r || r.city !== city)
      throw Error("Invalid or expired code for this city");
    let e = r.players.find((v) => v.key && v.key === m.key);
    if (action === "create" || action === "join") {
      if (r.start || r.players.length >= r.rules.max)
        throw Error("Race full or already started");
      e = {
        key: randomUUID(),
        d: driver(m.name, m.car, now),
        p: { x: 0, z: 0 },
        time: now,
        credit: 0,
      };
      r.players.push(e);
      if (!r.host) r.host = e.d.id;
    }
    if (!e) throw Error("Session expired");
    const d = e.d,
      host = r.host === d.id;
    d.seen = now;
    if (action === "leave" || (action === "cancel" && host && !r.start)) {
      if (action === "cancel") {
        this.rooms.delete(code);
        return null;
      } else if (!r.start) r.players = r.players.filter((v) => v !== e);
      else {
        if (active(d)) d.dnf = true;
        e.key = "";
        d.seen = now - 30001;
      }
      this.sweep(now, code);
      return null;
    }
    if (!r.start) {
      if (action === "rules" && host) {
        const next = m.patch ? { ...r.rules, ...m.patch } : m.rules;
        if (!valid(next) || next.max < r.players.length)
          throw Error("Invalid race settings");
        for (const k of Object.keys(defaults) as (keyof Rules)[])
          Object.assign(r.rules, { [k]: next[k] });
        for (const v of r.players) v.d.ready = false;
      }
      if (action === "car" && CAR_VARIANTS.includes(m.car)) {
        d.car = m.car;
        d.ready = false;
        if (host && r.rules.equal) for (const v of r.players) v.d.ready = false;
      }
      if (action === "ready") d.ready = !d.ready;
      if (action === "start" && host) {
        if (
          r.players.length < 2 ||
          r.players.some((v) => !v.d.ready || now - v.d.seen > 5000)
        )
          throw Error("All drivers must be ready");
        if (r.rules.equal)
          r.players.sort(
            (a, b) => Number(b.d.id === r.host) - Number(a.d.id === r.host),
          );
        r.start = now + 6000;
        r.expires = r.start + 3900000;
        r.players.forEach((v, i) => {
          v.d.slot = i;
          v.d.lapStart = r.start;
          reset(r, v, now);
        });
      }
    } else if (r.end && action === "rematch" && host) {
      r.players = r.players.filter((v) => now - v.d.seen < 10000);
      for (const v of r.players) {
        const old = v.d;
        v.d = { ...driver(old.name, old.car, old.seen), id: old.id };
      }
      r.round++;
      r.start = r.end = 0;
      r.expires = now + 1800000;
    } else if (!r.end && active(d)) {
      if (action === "reset") reset(r, e, now);
      if (action === "pose" && m.revision === d.revision)
        advance(r, e, m.p, now);
      this.sweep(now, code);
    }
    const { players, expires, ...publicRace } = r;
    void expires;
    const state: Snapshot = {
      ...publicRace,
      now,
      me: d.id,
      players: players
        .map((v) => v.d)
        .sort(
          (a, b) =>
            Number(a.dnf) - Number(b.dnf) ||
            (a.finish || Infinity) - (b.finish || Infinity) ||
            b.progress - a.progress,
        ),
    };
    return { state, key: e.key };
  }
}
