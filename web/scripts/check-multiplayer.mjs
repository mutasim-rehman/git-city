/**
 * Plays one drive to a listener over a bad connection and measures what is seen.
 * Compares the new playback with the old way of jumping to each message.
 * Run: node --experimental-strip-types scripts/check-multiplayer.mjs
 */
import { Track } from "../src/game/net/track.ts";

// A drive with bends, a hard stop and a restart: position as a function of time.
const dt = 1 / 240,
  path = [];
let x = 0, z = 0, yaw = 0, v = 0;
for (let t = 0; t < 40; t += dt) {
  const goal = t % 13 < 9 ? 26 : 0;
  v += Math.max(-16 * dt, Math.min(9 * dt, goal - v));
  yaw += 0.55 * Math.sin(t * 0.7) * dt * Math.min(1, v / 8);
  const vx = -Math.sin(yaw) * v, vz = -Math.cos(yaw) * v;
  x += vx * dt;
  z += vz * dt;
  path.push({ x, z, yaw, vx, vz });
}
const at = (t) => path[Math.max(0, Math.min(path.length - 1, Math.round(t / dt)))];

function run(rate, lag, shake, loss) {
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const post = [];
  for (let t = 0; t < 38; t += 1 / rate) {
    const s = at(t);
    // Their clock is 1000 seconds away from ours.
    if (r() >= loss) post.push({ when: t + lag + r() * shake, p: [t + 1000, s.x, 0, s.z, s.yaw, s.vx, s.vz, 0] });
  }
  post.sort((a, b) => a.when - b.when);
  const track = new Track();
  let i = 0, old = null, late = 0, n = 0;
  const seen = [], jumpy = [], err = [];
  for (let t = 2; t < 36; t += 1 / 60) {
    for (; i < post.length && post[i].when <= t; i++) {
      track.push(post[i].p, post[i].when);
      old = post[i].p;
    }
    const s = track.step(t);
    if (!old || t < 4) continue;
    seen.push([s.x, s.z]);
    jumpy.push([old[1], old[3]]);
    // Compare with the true path, at whatever moment it is nearest to.
    let best = Infinity, when = 0;
    for (let d = 0; d < 1.2; d += 0.01) {
      const q = at(t - d), e = Math.hypot(q.x - s.x, q.z - s.z);
      if (e < best) (best = e), (when = d);
    }
    err.push(best);
    if (Math.hypot(at(t).vx, at(t).vz) > 5) (late += when), n++;
  }
  // Shake: how much the step from frame to frame changes. A smooth drive is near zero.
  const shakeOf = (l) => {
    const steps = l.slice(1).map((p, k) => Math.hypot(p[0] - l[k][0], p[1] - l[k][1])),
      change = steps.slice(1).map((s, k) => Math.abs(s - steps[k])).sort((a, b) => a - b);
    return change[Math.floor(change.length * 0.95)];
  };
  err.sort((a, b) => a - b);
  return { off: err[Math.floor(err.length * 0.95)], delay: late / n, now: shakeOf(seen), was: shakeOf(jumpy) };
}
let bad = 0;
for (const [name, rate, lag, shake, loss] of [
  ["good line", 10, 0.05, 0.02, 0],
  ["home wifi", 10, 0.09, 0.08, 0.02],
  ["phone line", 10, 0.18, 0.2, 0.08],
  ["busy room", 3, 0.12, 0.08, 0.02],
]) {
  const r = run(rate, lag, shake, loss),
    ok = r.off < 0.6 && r.now < 0.06 && r.delay < 0.85;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name.padEnd(11)} off the true path ${r.off.toFixed(2)} m, ${(r.delay * 1000).toFixed(0)} ms behind, frame shake ${r.now.toFixed(3)} m (old way ${r.was.toFixed(3)} m)`);
}
process.exit(bad ? 1 : 0);
