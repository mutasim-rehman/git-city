/**
 * Smooth playback of another player's movement.
 *
 * Each message says where they were at a moment on their own clock. We play the
 * messages back slightly late, so the next one has usually arrived before it is
 * needed, and draw a curve between the two. Late, lost and doubled messages then
 * no longer show up as jumps.
 */
export type Mode = 0 | 1 | 2; // driving, on foot, flying
/** Time in seconds, x, y, z, heading, speed along x and z, mode. */
export type Packet = [number, number, number, number, number, number, number, Mode];
export interface Shown { x: number; y: number; z: number; yaw: number; vx: number; vz: number; mode: Mode; ready: boolean }

const { min, max, abs, exp, hypot, atan2, sin, cos } = Math;
const near = (from: number, to: number) => from + atan2(sin(to - from), cos(to - from));
/** Carry on in a straight line this long when messages stop, easing to a halt. */
const COAST = 0.5;

export class Track {
  private list: Packet[] = [];
  private lags: number[] = [];
  private gaps: number[] = [];
  private lead = 0;
  private wait = 0.2;
  private clock = NaN;
  private seen = 0;
  private slip = { x: 0, y: 0, z: 0, yaw: 0 };
  readonly shown: Shown = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, mode: 0, ready: false };

  push(p: Packet, now: number) {
    if (!Array.isArray(p) || p.length < 8 || !p.every(Number.isFinite)) return;
    const list = this.list,
      last = list[list.length - 1];
    if (last && p[0] <= last[0]) {
      // A clock far behind means they reloaded. Anything else is old news.
      if (last[0] - p[0] < 5) return;
      this.restart();
    } else if (last && hypot(p[1] - last[1], p[3] - last[3]) > 25 + 75 * (p[0] - last[0])) {
      // They used the map to travel. Do not slide them across town.
      list.length = 0;
      this.slip = { x: 0, y: 0, z: 0, yaw: 0 };
    }
    const waiting = list.length && this.clock > last[0] ? this.read(this.clock) : null;
    if (last && list.length) {
      const gap = p[0] - last[0];
      if (gap < 1.2) {
        this.gaps.push(gap);
        if (this.gaps.length > 12) this.gaps.shift();
      } else {
        // They stood still in between, so hold the old spot until just before this one.
        list.push([p[0] - 0.15, last[1], last[2], last[3], last[4], 0, 0, last[7]]);
      }
    }
    list.push(p);
    if (list.length > 24) list.shift();
    this.lags.push(now - p[0]);
    if (this.lags.length > 40) this.lags.shift();
    const sorted = [...this.lags].sort((a, b) => a - b),
      pace = this.gaps.length ? [...this.gaps].sort((a, b) => a - b)[this.gaps.length >> 1] : 0.12;
    this.lead = sorted[0];
    this.wait = min(0.8, max(0.1, pace * 1.15 + (sorted[Math.floor((sorted.length - 1) * 0.92)] - sorted[0])));
    if (waiting) {
      // We had guessed ahead. Fold the difference in gently.
      const real = this.read(this.clock);
      this.slip.x += waiting.x - real.x;
      this.slip.y += waiting.y - real.y;
      this.slip.z += waiting.z - real.z;
      this.slip.yaw += near(0, waiting.yaw - real.yaw);
    }
  }
  private restart() {
    this.list.length = this.lags.length = this.gaps.length = 0;
    this.clock = NaN;
    this.slip = { x: 0, y: 0, z: 0, yaw: 0 };
  }
  private read(t: number) {
    const list = this.list,
      end = list[list.length - 1];
    let i = list.length - 1;
    while (i > 0 && list[i][0] > t) i--;
    const a = list[i],
      b = list[i + 1];
    if (t <= a[0]) return { x: a[1], y: a[2], z: a[3], yaw: a[4], vx: a[5], vz: a[6], mode: a[7] };
    if (!b) {
      const s = min(t - end[0], COAST * 3),
        go = (1 - exp(-s / COAST)) * COAST,
        fade = exp(-s / COAST);
      return { x: end[1] + end[5] * go, y: end[2], z: end[3] + end[6] * go, yaw: end[4], vx: end[5] * fade, vz: end[6] * fade, mode: end[7] };
    }
    const span = b[0] - a[0],
      u = (t - a[0]) / span,
      u2 = u * u,
      u3 = u2 * u,
      p = 2 * u3 - 3 * u2 + 1,
      q = u3 - 2 * u2 + u,
      r = 3 * u2 - 2 * u3,
      s = u3 - u2;
    return {
      x: p * a[1] + q * span * a[5] + r * b[1] + s * span * b[5],
      y: a[2] + (b[2] - a[2]) * u,
      z: p * a[3] + q * span * a[6] + r * b[3] + s * span * b[6],
      yaw: a[4] + (near(a[4], b[4]) - a[4]) * u,
      vx: a[5] + (b[5] - a[5]) * u,
      vz: a[6] + (b[6] - a[6]) * u,
      mode: u < 0.5 ? a[7] : b[7],
    };
  }
  /** Where to draw them now. Call once a frame. */
  step(now: number) {
    const out = this.shown;
    if (!this.list.length) return out;
    const dt = min(0.25, max(0, now - this.seen)),
      goal = now - this.lead - this.wait;
    this.seen = now;
    if (!(abs(goal - this.clock) < 1)) this.clock = goal;
    else {
      // Catch up or fall back by a tenth at most, which nobody can see.
      this.clock += dt;
      this.clock += max(-dt * 0.1, min(dt * 0.1, goal - this.clock));
    }
    const s = this.slip,
      keep = exp(-dt * 7);
    s.x *= keep;
    s.y *= keep;
    s.z *= keep;
    s.yaw *= keep;
    const r = this.read(this.clock);
    out.x = r.x + s.x;
    out.y = r.y + s.y;
    out.z = r.z + s.z;
    out.yaw = r.yaw + s.yaw;
    out.vx = r.vx;
    out.vz = r.vz;
    out.mode = r.mode;
    out.ready = true;
    return out;
  }
}
