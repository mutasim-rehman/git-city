// Paste after capture.js, on a page opened with ?room=tab. A second driver that loops round you,
// so multiplayer can be checked with one browser. __bot("name", "cm3", "#e88", path) where path(t)
// returns [x, y, z, yaw, vx, vz]. window.__bots.stop() ends them all.
(() => {
  const live = [];
  window.__bot = (name, car, paint, path, every = 100) => {
    const id = "bot-" + name.toLowerCase(), wire = new BroadcastChannel("northstar-islamabad"), born = performance.now();
    const hello = () => wire.postMessage({ kind: "here", id, me: { name, car, paint } });
    const step = () => {
      const t = (performance.now() - born) / 1000, p = path(t);
      if (p) wire.postMessage({ kind: "pose", id, p: [t, ...p, 0] });
    };
    hello(); step();
    const a = setInterval(hello, 2000), b = setInterval(step, every);
    const bot = { id, stop() { clearInterval(a); clearInterval(b); wire.close(); } };
    live.push(bot);
    return bot;
  };
  window.__bots = { live, stop: () => live.splice(0).forEach((b) => b.stop()) };
  // Straight runs up and down a line through (x, z) facing north, at the given speed.
  window.__lane = (x, z, y, speed, length) => (t) => {
    const s = (t * speed) % length;
    return [x, y, z - s, 0, 0, -speed];
  };
})();
