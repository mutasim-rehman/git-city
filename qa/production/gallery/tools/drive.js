// Drives the car with real key presses and logs what happened.
// __hold(["KeyW"], 3000) presses keys. __ride(name, x, z, yaw, plan) runs [[keys, ms, shot?], ...].
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code === "Space" ? " " : code.replace("Key", "").toLowerCase(), bubbles: true }));
  window.__hold = async (codes, ms) => { codes.forEach((c) => key("keydown", c)); await sleep(ms); codes.forEach((c) => key("keyup", c)); };
  window.__rides = {};
  window.__ride = async (name, x, z, yaw, plan, hour = 11) => {
    const log = (window.__rides[name] = { rows: [], done: false });
    window.northstarSet(x, z, hour, 0, "high", yaw);
    await sleep(3000);
    let on = true, last = performance.now(), lp = null;
    const shake = [];
    const watch = () => {
      if (!on) return;
      const now = performance.now(), p = window.northstarProbe(), c = p.camera, dt = now - last;
      if (lp) {
        const v = [c.x - lp.c.x, c.y - lp.c.y, c.z - lp.c.z].map((d) => d / dt);
        if (lp.v) shake.push(Math.hypot(v[0] - lp.v[0], v[2] - lp.v[2]) * 1000);
        lp = { c, v };
      } else lp = { c };
      last = now;
      const r = log.rows;
      if (!r.length || now - r[r.length - 1].at > 180) r.push({ at: now, x: +p.pose.x.toFixed(1), y: +p.pose.y.toFixed(2), z: +p.pose.z.toFixed(1), v: +p.pose.speed.toFixed(1), wear: p.wear, dt: +dt.toFixed(0) });
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
    for (const [keys, ms, shot] of plan) {
      await window.__hold(keys, ms);
      if (shot) await window.__shot(shot);
    }
    on = false;
    log.done = true;
    log.shake = shake.sort((a, b) => a - b)[Math.floor(shake.length * 0.95)];
    log.rows.forEach((r, i) => (r.at = Math.round(r.at - log.rows[0].at)));
  };
})();
