import { ground } from "@/game/airspace";
import { shapeOf, type Ride } from "@/game/content/rides";
import type { NpcCar, NpcTraffic } from "@/game/ai/NpcTraffic";

/**
 * Where every vehicle stands that somebody on foot could take: at the kerb and at the special
 * places, in traffic, and wherever the player left one. The car you came in is not in here: that
 * one is drawn by StreetView. Like plough.ts this is one object for the whole game.
 */
type At = { x: number; z: number; yaw: number };
/** A vehicle the player has driven and left. `wear` is its damage. */
export interface Left extends At { key: string; ride: Ride; wear: number; y?: number }
export interface Kerb extends At { ride: Ride; y: number; /** Lifts it out of the street. */ take: () => void }
export interface Found extends At { key: string; ride: Ride; label: string; wear: number; gap: number; from: "left" | "kerb" | "road"; busy: boolean }
/** The driver who had to get out. */
export interface Ousted { x: number; z: number; seed: number; until: number }

const SQUARE = 32, key = (x: number, z: number) => Math.floor(x / SQUARE) * 8192 + Math.floor(z / SQUARE);
/** At most this many cars stand about where the player left them. */
const MOST = 9;
/** The car from the garage. It is never cleared away. */
export const OWN = "own";

/** How far a point is from the body of a vehicle: 0 on it. */
export function gapTo(at: At, [w, l]: readonly number[], x: number, z: number) {
  const dx = x - at.x, dz = z - at.z, s = Math.sin(at.yaw), c = Math.cos(at.yaw);
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - w!), Math.max(0, Math.abs(dx * s + dz * c) - l!));
}

class Motorpool {
  left: Left[] = [];
  ousted: Ousted[] = [];
  traffic: NpcTraffic | null = null;
  /** Seconds on the clock of the picture. */
  now = 0;
  private kerb = new Map<number, [string, Kerb][]>();
  /** Taken from the kerb. They do not come back while the game runs. */
  private gone = new Set<string>();
  private hear = new Set<() => void>();
  private news() { this.left = [...this.left]; this.hear.forEach((f) => f()); }
  subscribe = (f: () => void) => { this.hear.add(f); return () => void this.hear.delete(f); };
  seen = () => this.left;

  /** A new city starts with full kerbs. */
  open() {
    this.gone.clear(); this.ousted.length = 0; this.left = [];
    this.news();
  }
  taken(id: string) { return this.gone.has(id); }
  /** Puts a vehicle at the kerb into the book. Returns how to take it out again. */
  park(id: string, k: Kerb) {
    const at = key(k.x, k.z), list = this.kerb.get(at) ?? [], entry: [string, Kerb] = [id, k];
    list.push(entry); this.kerb.set(at, list);
    return () => { const i = list.indexOf(entry); if (i >= 0) list.splice(i, 1); };
  }
  /** The player gets out for good, or something stands there from the start. */
  leave(car: Left) {
    this.left = this.left.filter((c) => c.key !== car.key);
    this.left.push(car);
    if (this.left.length > MOST) { const old = this.left.find((c) => c.key !== OWN && !c.key.startsWith("bay") && c !== car); if (old) this.left = this.left.filter((c) => c !== old); }
    this.news();
  }
  /** Something that stands there when the city opens. */
  stand(car: Left) { if (!this.gone.has(car.key) && !this.left.some((c) => c.key === car.key)) this.leave(car); }
  remove(id: string) { if (this.left.some((c) => c.key === id)) { this.left = this.left.filter((c) => c.key !== id); this.news(); } }

  /** The nearest vehicle within `reach` of its paint. */
  near(x: number, z: number, reach = 1.9): Found | null {
    let best: Found | null = null;
    const look = (id: string, at: At, ride: Ride, from: Found["from"], wear: number, busy: boolean) => {
      const shape = shapeOf(ride, "cm1"), gap = gapTo(at, shape.size, x, z);
      if (gap < reach && (!best || gap < best.gap)) best = { key: id, x: at.x, z: at.z, yaw: at.yaw, ride, label: shape.label, wear, gap, from, busy };
    };
    for (const c of this.left) look(c.key, c, c.ride, "left", c.wear, false);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [id, k] of this.kerb.get(key(x + i * SQUARE, z + j * SQUARE)) ?? [])
      // Up on a lift it stays where it is.
      if (Math.abs(k.y - ground(k.x, k.z)) < 0.9) look(id, k, k.ride, "kerb", 0, false);
    for (const c of this.traffic?.getCars() ?? []) { const p = c.vehicle.position; if (Math.abs(p.x - x) < 12 && Math.abs(p.z - z) < 12) look("road " + c.id + " " + c.life, { x: p.x, z: p.z, yaw: c.vehicle.yaw }, c.ride, "road", 0, c.vehicle.speed > 3.4); }
    return best;
  }
  /** Height of the vehicle that stands at this spot, or a very low number. */
  roof(x: number, z: number) {
    let top = -1e9;
    const look = (at: At, ride: Ride, y: number) => { const s = shapeOf(ride, "cm1").size; if (gapTo(at, s, x, z) < 0.7) top = Math.max(top, y + s[2]); };
    for (const c of this.left) look(c, c.ride, c.y ?? ground(c.x, c.z));
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [, k] of this.kerb.get(key(x + i * SQUARE, z + j * SQUARE)) ?? []) look(k, k.ride, k.y);
    return top;
  }
  /** One of the cars that were left, wherever it is. */
  find(id: string): Found | null {
    const c = this.left.find((c) => c.key === id);
    return c ? { key: id, x: c.x, z: c.z, yaw: c.yaw, ride: c.ride, label: shapeOf(c.ride, "cm1").label, wear: c.wear, gap: 0, from: "left", busy: false } : null;
  }
  /** Is somebody's car in the way of a person at this spot? */
  blocks(x: number, z: number, room = 0.35) {
    if (this.left.some((c) => gapTo(c, shapeOf(c.ride, "cm1").size, x, z) < room)) return true;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [, k] of this.kerb.get(key(x + i * SQUARE, z + j * SQUARE)) ?? []) if (k.y - ground(x, z) < 1.6 && gapTo(k, shapeOf(k.ride, "cm1").size, x, z) < room) return true;
    for (const c of this.traffic?.getCars() ?? []) { const p = c.vehicle.position; if (Math.abs(p.x - x) < 9 && Math.abs(p.z - z) < 9 && gapTo({ x: p.x, z: p.z, yaw: c.vehicle.yaw }, shapeOf(c.ride, "cm1").size, x, z) < room) return true; }
    return false;
  }
  /** Someone gets in: the vehicle leaves the place where it stood. */
  take(f: Found) {
    if (f.from === "left") { this.gone.add(f.key); return this.remove(f.key); }
    if (f.from === "kerb") {
      this.gone.add(f.key);
      for (const list of this.kerb.values()) { const i = list.findIndex(([id]) => id === f.key); if (i >= 0) { const [[, k]] = list.splice(i, 1) as [[string, Kerb]]; k.take(); return; } }
      return;
    }
    const id = Number(f.key.split(" ")[1]), car: NpcCar | undefined = this.traffic?.getCars().find((c) => c.id === id);
    if (!car) return;
    const [w] = shapeOf(f.ride, "cm1").size, side = w + 1.5;
    // Its driver steps out on the other side.
    this.ousted.push({ x: f.x + Math.cos(f.yaw) * side, z: f.z - Math.sin(f.yaw) * side, seed: id * 31 + 400, until: this.now + 45 });
    if (this.ousted.length > 6) this.ousted.shift();
    this.traffic!.release(car);
  }
}
export const pool = new Motorpool();
