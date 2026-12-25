// Drives a whole route with real key presses and writes down what went wrong.
// Paste after capture.js. Routes come from qa/ink/tmp/pad/route.mjs as [[x, z], ...].
// await __pilot("palace", points, { top: 26, shots: 6 }) starts it. window.__trip has the log.
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const press = (type, code) => document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code.replace("Key", "").toLowerCase(), bubbles: true }));
  const held = new Set();
  const want = (code, on) => { if (on === held.has(code)) return; press(on ? "keydown" : "keyup", code); on ? held.add(code) : held.delete(code); };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  /** The point `ahead` further along the line than the place nearest to (x, z), looking only forward from `from`. */
  function aim(points, from, x, z, ahead) {
    let best = Infinity, at = from, part = 0;
    for (let i = from; i < Math.min(points.length - 1, from + 14); i++) {
      const [ax, az] = points[i], [bx, bz] = points[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best - 0.01) { best = d; at = i; part = t; }
    }
    let i = at, left = ahead + part * Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    while (i < points.length - 2) { const l = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]); if (left < l) break; left -= l; i++; }
    const [ax, az] = points[i], [bx, bz] = points[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, t = Math.min(1, left / l);
    // Traffic keeps to the right, and so does the pilot.
    const side = points.lane ?? 4.4, rx = -(bz - az) / l, rz = (bx - ax) / l;
    return { at, off: best, x: ax + (bx - ax) * t + rx * side, z: az + (bz - az) * t + rz * side };
  }

  window.__pilot = async (name, points, { top = 24, shots = 0, lane = 4.4, limit = 240 } = {}) => {
    points.lane = lane;
    const trip = (window.__trip = { name, done: false, rows: [], stops: [], bumps: [], drops: [], slow: 0, frames: 0 });
    const born = performance.now(), length = points.length;
    let at = 0, last = born, still = 0, wear = northstarProbe().wear, y = northstarProbe().pose.y, next = shots ? 1 : Infinity, back = 0;
    while (at < length - 2 && (performance.now() - born) / 1000 < limit && !trip.stop) {
      await new Promise(requestAnimationFrame);
      const now = performance.now(), dt = (now - last) / 1000, probe = northstarProbe(), p = probe.pose, speed = Math.abs(p.speed);
      last = now; trip.frames++; if (dt > 0.1) trip.slow++;
      const goal = aim(points, at, p.x, p.z, 7 + speed * 0.62);
      at = Math.max(at, goal.at);
      const far = aim(points, at, p.x, p.z, 16 + speed * 1.5);
      // The car looks along -z when its yaw is 0.
      const to = (g) => wrap(Math.atan2(-(g.x - p.x), -(g.z - p.z)) - p.yaw), turn = to(goal), bend = Math.abs(to(far));
      const pace = Math.max(7, top * (1 - Math.min(0.72, bend * 1.05)));
      if (back > 0) {
        back -= dt;
        want("KeyW", false); want("KeyS", true); want("KeyA", turn < 0); want("KeyD", turn > 0);
      } else {
        want("KeyW", speed < pace); want("KeyS", speed > pace + 5);
        want("KeyA", turn > 0.035); want("KeyD", turn < -0.035);
        still = speed < 0.8 ? still + dt : 0;
        if (still > 3) { trip.stops.push([at, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]); still = 0; back = 1.6; }
      }
      if (JSON.stringify(probe.wear) !== JSON.stringify(wear)) { wear = probe.wear; trip.bumps.push([at, +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]); }
      if (Math.abs(p.y - y) > 1.6 + speed * dt * 0.4) trip.drops.push([at, +p.x.toFixed(1), +y.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]);
      y = p.y;
      const t = (now - born) / 1000, r = trip.rows;
      if (!r.length || t - r[r.length - 1][0] > 1) r.push([+t.toFixed(1), at, +p.x.toFixed(0), +p.y.toFixed(1), +p.z.toFixed(0), +speed.toFixed(1), +goal.off.toFixed(1)]);
      if (at / length > next / (shots + 1)) { await window.__snap(`${name}-${next}.jpg`); next++; last = performance.now(); }
    }
    [...held].forEach((c) => want(c, false));
    trip.at = at; trip.of = length; trip.seconds = Math.round((performance.now() - born) / 1000); trip.done = true;
    await sleep(50);
    return trip;
  };
})();
